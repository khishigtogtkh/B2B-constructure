import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { z } from "@medusajs/framework/zod";

const input = z.object({
  // Without it, products of every category are listed.
  handle: z.string().min(1).max(512).optional(),
  currency: z.string().regex(/^[a-z]{3}$/),
  page: z.number().int().min(1).max(100000),
  limit: z.union([z.literal(24), z.literal(48), z.literal(96)]),
  sort: z.enum(["new", "title", "asc", "desc"]),
  stock: z.boolean(),
  // From `min` up to, but not including, `max`. No `max` means "and more".
  prices: z
    .array(
      z.object({
        min: z.number().nonnegative(),
        max: z.number().positive().nullable(),
      })
    )
    .max(10),
  choices: z.array(z.tuple([z.string().max(120), z.string().max(250)])).max(60),
});
const orders = {
  new: "created_at desc",
  title: "title asc",
  asc: "amount asc nulls last",
  desc: "amount desc nulls last",
};

// The details of a product that are worth filtering by. Others, like its size or
// how much of it is used, are different for nearly every product.
const SPECS = [
  "Брэнд",
  "Материал",
  "Зориулалт",
  "Өнгө",
  "Марк, бат бэх",
  "Үйлдвэрлэсэн улс",
];
// A variant is named "size / unit", and "9.5 мм, 1.2 × 2.5 м" has two sizes.
const PACKAGING = "Савлагаа";
const SIZE = "Хэмжээ, төрөл";
const UNIT =
  " / (ширхэг|ш|уут|сав|хайрцаг|боодол|багц|хос|рулон|хуудас|комплект|м|м²|м³|кг|т|тн|л)$";

// Restrict products and inventory to the key's channels before computing any counts.
// All choices must match one variant. Across groups use AND, within a group use OR.
export async function POST(
  req: MedusaRequest & {
    publishable_key_context?: { sales_channel_ids: string[] };
  },
  res: MedusaResponse
) {
  const parsed = input.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: "Invalid catalog filters" });
  const q = parsed.data;
  const everything = !q.handle;
  const channels = req.publishable_key_context?.sales_channel_ids;
  if (!channels?.length)
    return res.status(403).json({ message: "Missing sales channel" });
  const db = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION);
  const { rows } = await db.raw(
    `
  with recursive visible as (
    select id,name,handle,parent_category_id,rank from product_category
    where deleted_at is null and is_active and not is_internal
  ), root as (select * from visible where handle = ?),
  branch as (
    select id from root union select c.id from visible c join branch b on c.parent_category_id=b.id
  ), trail as (
    select id,name,handle,parent_category_id,0 depth from root
    union all select c.id,c.name,c.handle,c.parent_category_id,t.depth+1
    from visible c join trail t on t.parent_category_id=c.id where t.depth<64
  ), eligible as (
    select p.id,p.title,p.created_at,p.metadata
    from product p
    where p.deleted_at is null and p.status='published' and not p.is_giftcard
      and (${everything} or exists(select 1 from product_category_product cp join branch b on b.id=cp.product_category_id where cp.product_id=p.id))
      and exists(select 1 from product_sales_channel sc where sc.product_id=p.id and sc.deleted_at is null and sc.sales_channel_id=any(?::text[]))
  ), variants as (
    select e.*, v.id vid,v.manage_inventory from eligible e join product_variant v on v.product_id=e.id and v.deleted_at is null
  ), prices as (
    select v.vid,min(p.amount) amount from variants v join product_variant_price_set s on s.variant_id=v.vid
    join price p on p.price_set_id=s.price_set_id
    where s.deleted_at is null and p.deleted_at is null and p.currency_code=?
      and p.price_list_id is null and coalesce(p.rules_count,0)=0
      and coalesce(p.min_quantity,1)<=1 and coalesce(p.max_quantity,1)>=1 group by v.vid
  ), inventory as (
    select i.variant_id, i.inventory_item_id,
      coalesce(sum(l.stocked_quantity-l.reserved_quantity),0)>=greatest(1,i.required_quantity) available
    from product_variant_inventory_item i join variants v on v.vid=i.variant_id
    left join inventory_level l on l.inventory_item_id=i.inventory_item_id and l.deleted_at is null
      and exists(select 1 from sales_channel_stock_location sl where sl.stock_location_id=l.location_id
        and sl.deleted_at is null and sl.sales_channel_id=any(?::text[]))
    where i.deleted_at is null group by i.variant_id,i.inventory_item_id,i.required_quantity
  ), ready as (
    select variant_id from inventory group by variant_id having bool_and(available)
  ), attrs as (
    select vo.variant_id vid,
      case when trim(o.title)=? then ? else trim(o.title) end k,
      case when trim(o.title)=? then trim(part) else trim(val.value) end val
    from product_variant_option vo
    join variants v on v.vid=vo.variant_id
    join product_option_value val on val.id=vo.option_value_id and val.deleted_at is null
    join product_option o on o.id=val.option_id and o.deleted_at is null
    cross join lateral regexp_split_to_table(
      case when trim(o.title)=? then regexp_replace(trim(val.value),?,'','i') else '' end, ', ') part
    where lower(trim(o.title)) not in ('default option','handle') and trim(val.value)<>''
    union all select v.vid,trim(spec.key),trim(spec.value) from variants v
    cross join lateral jsonb_each_text(case when jsonb_typeof(v.metadata)='object' then v.metadata else '{}' end) spec
    where trim(spec.key)=any(?::text[]) and trim(spec.value)<>'' and length(spec.value)<=60
  ), wanted as (
    select x->>0 k,x->>1 val from jsonb_array_elements(?::jsonb) x
  ), wanted_prices as (
    select (x->>'min')::numeric min,(x->>'max')::numeric max from jsonb_array_elements(?::jsonb) x
  ), matches as (
    select a.vid,count(distinct a.k) hits,array_agg(distinct a.k) matched from attrs a join wanted w using(k,val) group by a.vid
  ), candidates as (
    select v.*,p.amount,m.matched,(not v.manage_inventory or r.variant_id is not null) stocked,
      (select count(distinct k) from wanted)-coalesce(m.hits,0) missing,
      (not exists(select 1 from wanted_prices) or exists(select 1 from wanted_prices w
        where p.amount>=w.min and (w.max is null or p.amount<w.max))) affordable
    from variants v left join prices p using(vid) left join ready r on r.variant_id=v.vid left join matches m using(vid)
  ), in_stock as (select * from candidates where not ?::boolean or stocked),
  filtered as (select * from in_stock where affordable),
  -- Price steps split the whole category into even groups, at round numbers. They
  -- don't depend on the filters, so a chosen one stays where it is.
  steps as (
    select distinct round(amount,-floor(log(amount))::int) step from (
      select unnest(percentile_disc(array[0.2,0.4,0.6,0.8]) within group (order by amount)) amount
      from prices where amount>0
    ) t
  ), inner_steps as (
    -- Without the ones that would leave nothing in the range below them
    select step from (select step,lag(step) over(order by step) previous from steps) s
    where step<=(select max(amount) from prices)
      and exists(select 1 from prices where amount<step and amount>=coalesce(previous,0))
  ), price_ranges as (
    select coalesce(lag(step) over(order by step),0) min,step max from inner_steps
    union all select max(step),null from inner_steps having count(*)>0
  ), price_facets as (
    select r.min,r.max,count(distinct f.id)::int n from price_ranges r
    left join in_stock f on f.missing=0 and f.amount>=r.min and (r.max is null or f.amount<r.max)
    group by r.min,r.max
  ), below as (
    select id child,id from visible where ${
      everything
        ? "parent_category_id is null or parent_category_id not in (select id from visible)"
        : "parent_category_id=(select id from root)"
    }
    union select b.child,c.id from visible c join below b on c.parent_category_id=b.id
  ), child_counts as (
    select b.child,count(distinct e.id)::int n from below b
    join product_category_product cp on cp.product_category_id=b.id join eligible e on e.id=cp.product_id
    group by b.child
  ),
  facets as (
    select a.k,a.val,count(distinct f.id)::int n from attrs a join filtered f using(vid)
    where f.missing=0 or (f.missing=1 and exists(select 1 from wanted w where w.k=a.k)
      and not (a.k=any(coalesce(f.matched,'{}'::text[]))))
    group by a.k,a.val
  ), best as (
    select distinct on(id) id,title,created_at,vid,amount from filtered where missing=0
    order by id,amount asc nulls last,stocked desc,vid
  ), results as (
    select id,vid from best order by ${orders[q.sort]},id limit ? offset ?
  )
  select (select json_agg(t order by depth desc) from trail t) trail,
    (select json_agg(json_build_object('id',c.id,'name',c.name,'handle',c.handle,'n',n.n) order by c.rank,c.name,c.id)
      from visible c join child_counts n on n.child=c.id) children,
    (select count(*)::int from best) total,
    (select count(distinct id)::int from candidates where stocked and missing=0 and affordable) stocked,
    -- Sizes only mean something next to those of similar products
    (select json_agg(a order by k,n desc,val) from facets a where ${!everything} or a.k=any(?::text[])) facets,
    (select json_agg(p order by p.min) from price_facets p) prices,
    (select json_agg(r) from results r) items
  `,
    [
      q.handle ?? null,
      channels,
      q.currency,
      channels,
      PACKAGING,
      SIZE,
      PACKAGING,
      PACKAGING,
      UNIT,
      SPECS,
      JSON.stringify(q.choices),
      JSON.stringify(q.prices),
      q.stock,
      q.limit,
      (q.page - 1) * q.limit,
      SPECS,
    ]
  );
  res.json(rows[0]);
}
