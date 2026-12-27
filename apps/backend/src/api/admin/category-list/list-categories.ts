import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

export type AdminCategory = {
  id: string;
  name: string;
  handle: string;
  is_active: boolean;
  is_internal: boolean;
  parent_category_id: string | null;
  /** With the products of its sub-categories, as the product list shows. */
  product_count: number;
};

/** Every category in its saved order, with how many products it has. */
export const listCategories = async (
  container: MedusaContainer
): Promise<AdminCategory[]> => {
  const db = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);
  const { rows } = await db.raw(`
    with recursive branches as (
      select id root_id, id from product_category where deleted_at is null
      union
      select b.root_id, c.id from branches b
      join product_category c on c.parent_category_id = b.id
      where c.deleted_at is null
    ), counts as (
      select b.root_id, count(distinct p.id)::int product_count
      from branches b
      join product_category_product cp on cp.product_category_id = b.id
      join product p on p.id = cp.product_id
      where p.deleted_at is null and not p.is_giftcard
      group by b.root_id
    )
    select c.id, c.name, c.handle, c.is_active, c.is_internal,
      c.parent_category_id, coalesce(n.product_count, 0) product_count
    from product_category c
    left join counts n on n.root_id = c.id
    where c.deleted_at is null
    order by c.rank, c.name, c.id
  `);

  return rows;
};
