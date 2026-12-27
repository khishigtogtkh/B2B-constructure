import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";

export type ReorderCategoriesInput = {
  /** Every category, in order. A parent comes before its sub-categories. */
  categories: { id: string; parent_category_id: string | null }[];
};

type Position = {
  id: string;
  parent_category_id: string | null;
  rank: number;
  mpath: string;
};

type Current = Position & { name: string; is_visible: boolean };

const SAVE = `
  update product_category c
  set parent_category_id = x.parent_category_id, rank = x.rank,
    mpath = x.mpath, updated_at = now()
  from jsonb_to_recordset(?::jsonb)
    as x(id text, parent_category_id text, rank int, mpath text)
  where c.id = x.id
`;

/**
 * Saves the order of all categories at once. The product module moves one
 * category at a time and shifts its siblings, which goes wrong when two of them
 * already share a rank, and could stop halfway.
 */
export const reorderCategoriesStep = createStep(
  "reorder-categories",
  async ({ categories }: ReorderCategoriesInput, { container }) => {
    const db = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);

    const previous = await db.transaction(async (trx) => {
      const { rows }: { rows: Current[] } = await trx.raw(`
        select id, parent_category_id, rank, mpath, name,
          is_active and not is_internal is_visible
        from product_category
        where deleted_at is null for update
      `);
      const current = new Map(rows.map((row) => [row.id, row]));
      const next = new Map<string, Position>();
      const nextRanks = new Map<string | null, number>();

      for (const { id, parent_category_id } of categories) {
        const parent = parent_category_id && next.get(parent_category_id);

        if (!current.has(id) || next.has(id) || (parent_category_id && !parent)) {
          break;
        }

        const rank = nextRanks.get(parent_category_id) ?? 0;

        nextRanks.set(parent_category_id, rank + 1);
        next.set(id, {
          id,
          parent_category_id,
          rank,
          mpath: parent ? `${parent.mpath}.${id}` : id,
        });
      }

      if (next.size !== current.size || next.size !== categories.length) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "Ангиллын жагсаалт энэ хооронд өөрчлөгдсөн байна. Цонхоо хаагаад дахин нээнэ үү."
        );
      }

      const changed = [...next.values()].filter((position) => {
        const before = current.get(position.id)!;

        return (
          before.rank !== position.rank ||
          before.parent_category_id !== position.parent_category_id ||
          before.mpath !== position.mpath
        );
      });

      for (const { id, parent_category_id } of changed) {
        const category = current.get(id)!;
        const parent = parent_category_id && current.get(parent_category_id);

        // The store would show it on the top level, as it can't see its parent
        if (
          parent &&
          parent_category_id !== category.parent_category_id &&
          category.is_visible &&
          !parent.is_visible
        ) {
          throw new MedusaError(
            MedusaError.Types.INVALID_DATA,
            `«${parent.name.trim()}» нуусан тул «${category.name.trim()}» ангиллыг дотор нь оруулах боломжгүй. Эхлээд түүнийг дэлгүүрт харуулна уу.`
          );
        }
      }

      await trx.raw(SAVE, [JSON.stringify(changed)]);

      return changed.map(({ id }): Position => current.get(id)!);
    });

    return new StepResponse(undefined, previous);
  },
  async (previous, { container }) => {
    if (previous?.length) {
      const db = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);
      await db.raw(SAVE, [JSON.stringify(previous)]);
    }
  }
);
