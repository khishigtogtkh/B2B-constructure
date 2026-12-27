import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createOrderNoteWorkflow } from "../../../../../workflows/order/workflows/create-order-note";
import type { AdminCreateOrderNoteType } from "../../validators";

export type AdminOrderNote = {
  id: string;
  text: string;
  created_at: string;
  author: string;
};

const listNotes = async (orderId: string, container: MedusaContainer) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: notes } = await query.graph({
    entity: "order_note",
    fields: ["id", "text", "created_at", "created_by"],
    filters: { order_id: orderId },
  });
  const { data: users } = notes.length
    ? await query.graph({
        entity: "user",
        fields: ["id", "email", "first_name", "last_name"],
        filters: { id: [...new Set(notes.map((note) => note.created_by))] },
      })
    : { data: [] };
  const authors = new Map(
    users.map(({ id, email, first_name, last_name }) => [
      id,
      [last_name, first_name].filter(Boolean).join(" ") || email,
    ])
  );

  return notes.map(({ id, text, created_at, created_by }) => ({
    id,
    text,
    created_at,
    author: authors.get(created_by) ?? "",
  }));
};

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) => {
  res.json({ notes: await listNotes(req.params.id, req.scope) });
};

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminCreateOrderNoteType>,
  res: MedusaResponse
) => {
  await createOrderNoteWorkflow(req.scope).run({
    input: {
      order_id: req.params.id,
      text: req.validatedBody.text,
      created_by: req.auth_context.actor_id,
    },
  });

  res.json({ notes: await listNotes(req.params.id, req.scope) });
};
