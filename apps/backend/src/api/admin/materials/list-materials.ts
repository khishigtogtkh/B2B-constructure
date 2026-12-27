import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { AdminGetMaterialsType, NO_CATEGORY } from "./validators";

export type AdminMaterial = {
  id: string;
  title: string;
  thumbnail: string | null;
  status: "draft" | "proposed" | "published" | "rejected";
  categories: string[];
  category_ids: string[];
  min_price: number | null;
  max_price: number | null;
  /** What can still be sold. Null when no variant's stock is tracked. */
  stock: number | null;
};

const ORDERS: Record<AdminGetMaterialsType["order"], string> = {
  new: "m.created_at desc",
  title: "m.title",
  stock: "s.stock nulls last, m.title",
};

/** The conditions of the list's search and filters, with their values. */
const buildFilters = ({ q, category_id, status }: AdminGetMaterialsType) => {
  const conditions: string[] = [];
  const values: string[] = [];

  // Every word has to be in the name, or in the name or code of a variant
  for (const word of q.split(/\s+/).filter(Boolean)) {
    const pattern = `%${word.replace(/[\\%_]/g, "\\$&")}%`;

    conditions.push(`(p.title ilike ? or exists (
      select 1 from product_variant v
      where v.product_id = p.id and v.deleted_at is null
        and (v.sku ilike ? or v.title ilike ?)
    ))`);
    values.push(pattern, pattern, pattern);
  }

  if (category_id === NO_CATEGORY) {
    conditions.push(`not exists (
      select 1 from product_category_product cp
      join product_category c on c.id = cp.product_category_id
      where cp.product_id = p.id and c.deleted_at is null
    )`);
  } else if (category_id) {
    // Products of its sub-categories too
    conditions.push(`exists (
      with recursive branch as (
        select id from product_category where id = ? and deleted_at is null
        union
        select c.id from product_category c
        join branch b on b.id = c.parent_category_id
        where c.deleted_at is null
      )
      select 1 from product_category_product cp
      join branch b on b.id = cp.product_category_id
      where cp.product_id = p.id
    )`);
    values.push(category_id);
  }

  if (status) {
    conditions.push("p.status = ?");
    values.push(status);
  }

  return {
    where: conditions.map((condition) => `and ${condition}`).join("\n"),
    values,
  };
};

/**
 * A page of products with what the admin looks for in the list. Read with one
 * query, as sorting by stock needs the stock of every matching product.
 */
export const listMaterials = async (
  input: AdminGetMaterialsType,
  container: MedusaContainer
): Promise<{ materials: AdminMaterial[]; count: number }> => {
  const db = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);
  const { where, values } = buildFilters(input);

  const { rows } = await db.raw(
    `
    with matching as (
      select p.id, p.title, p.thumbnail, p.status, p.created_at
      from product p
      where p.deleted_at is null and not p.is_giftcard ${where}
    ), variants as (
      select v.id, v.product_id, v.manage_inventory
      from product_variant v
      join matching m on m.id = v.product_id
      where v.deleted_at is null
    ), prices as (
      select v.product_id, min(p.amount) min_price, max(p.amount) max_price
      from variants v
      join product_variant_price_set s
        on s.variant_id = v.id and s.deleted_at is null
      join price p on p.price_set_id = s.price_set_id
      where p.deleted_at is null and p.currency_code = 'mnt'
        and p.price_list_id is null and coalesce(p.rules_count, 0) = 0
        and coalesce(p.min_quantity, 1) <= 1
      group by v.product_id
    ), items as (
      select i.variant_id, floor(
        coalesce(sum(l.stocked_quantity - l.reserved_quantity), 0)
          / greatest(i.required_quantity, 1)
      ) available
      from product_variant_inventory_item i
      join variants v on v.id = i.variant_id and v.manage_inventory
      left join inventory_level l
        on l.inventory_item_id = i.inventory_item_id and l.deleted_at is null
      where i.deleted_at is null
      group by i.variant_id, i.inventory_item_id, i.required_quantity
    ), variant_stocks as (
      select variant_id, min(available) available from items group by variant_id
    ), stocks as (
      select v.product_id, sum(coalesce(vs.available, 0)) stock
      from variants v
      left join variant_stocks vs on vs.variant_id = v.id
      where v.manage_inventory
      group by v.product_id
    ), page as (
      select m.id, m.title, m.thumbnail, m.status,
        pr.min_price, pr.max_price, s.stock,
        row_number() over (order by ${ORDERS[input.order]}, m.id) row_no
      from matching m
      left join prices pr on pr.product_id = m.id
      left join stocks s on s.product_id = m.id
      order by row_no limit ? offset ?
    )
    select
      (select count(*)::int from matching) count,
      (
        select coalesce(json_agg(json_build_object(
          'id', page.id,
          'title', page.title,
          'thumbnail', page.thumbnail,
          'status', page.status,
          'min_price', page.min_price,
          'max_price', page.max_price,
          'stock', page.stock,
          'categories', (
            select coalesce(json_agg(c.name order by c.name), '[]')
            from product_category_product cp
            join product_category c on c.id = cp.product_category_id
            where cp.product_id = page.id and c.deleted_at is null
          ),
          'category_ids', (
            select coalesce(json_agg(c.id), '[]')
            from product_category_product cp
            join product_category c on c.id = cp.product_category_id
            where cp.product_id = page.id and c.deleted_at is null
          )
        ) order by page.row_no), '[]') from page
      ) materials
    `,
    [...values, input.limit, input.offset]
  );

  return rows[0];
};
