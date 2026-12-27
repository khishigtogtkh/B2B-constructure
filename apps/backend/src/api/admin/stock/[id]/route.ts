import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import {
  getStockItem,
  StockItem,
} from "../../../../workflows/product/get-stock-item";
import { updateStockWorkflow } from "../../../../workflows/product/workflows";
import type { AdminUpdateStockType } from "../validators";

export type AdminStockItem = StockItem & {
  /** The orders that hold what is reserved, oldest first. */
  orders: {
    id: string;
    display_id: number;
    buyer: string | null;
    quantity: number;
  }[];
};

const listOrders = async (
  { id, location }: StockItem,
  container: MedusaContainer
): Promise<AdminStockItem["orders"]> => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);
  const { rows } = await pg.raw(
    `select o.id, o.display_id, o.email, sum(r.quantity) as quantity
     from reservation_item r
     join order_item i on i.item_id = r.line_item_id and i.deleted_at is null
     join "order" o on o.id = i.order_id and o.version = i.version
     where r.inventory_item_id = ? and r.location_id = ?
       and r.deleted_at is null and o.deleted_at is null
     group by o.id
     order by o.display_id`,
    [id, location.id]
  );

  if (!rows.length) {
    return [];
  }

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "company.name"],
    filters: { id: rows.map(({ id }: { id: string }) => id) },
  });
  const companies = new Map(
    // The types don't know the links between modules
    orders.map((order: any) => [order.id, order.company?.name])
  );

  return rows.map(({ id, display_id, email, quantity }: any) => ({
    id,
    display_id,
    buyer: companies.get(id) ?? email,
    quantity: Number(quantity),
  }));
};

const respond = async (
  id: string,
  container: MedusaContainer,
  res: MedusaResponse
) => {
  const item = await getStockItem(id, container);

  res.json({ item: { ...item, orders: await listOrders(item, container) } });
};

export const GET = (req: AuthenticatedMedusaRequest, res: MedusaResponse) =>
  respond(req.params.id, req.scope, res);

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminUpdateStockType>,
  res: MedusaResponse
) => {
  await updateStockWorkflow(req.scope).run({
    input: { ...req.validatedBody, id: req.params.id },
  });

  await respond(req.params.id, req.scope, res);
};
