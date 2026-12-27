import type { MedusaContainer } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  generateEntityId,
  MedusaError,
} from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { latinHandle, makeUnique } from "../../../utils/latin-handle";

export type UpdateCategoryInput = {
  id: string;
  name: string;
  is_visible: boolean;
  parent_category_id: string | null;
  add_product_ids: string[];
  remove_product_ids: string[];
  /** Everything under it, in order. New ones have a name. */
  descendants?: { id: string; parent_id: string; name?: string }[];
};

type Category = {
  id: string;
  name: string;
  handle: string;
  is_visible: boolean;
  parent_category_id: string | null;
};

const invalid = (message: string) =>
  new MedusaError(MedusaError.Types.INVALID_DATA, message);

const cleanName = (name: string) => name.trim().replace(/\s+/g, " ");

const listCategories = async (container: MedusaContainer) => {
  const db = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);
  const { rows } = await db.raw(`
    select id, name, handle, parent_category_id,
      is_active and not is_internal is_visible
    from product_category where deleted_at is null
    order by rank, name, id
  `);

  return rows as Category[];
};

/** The categories under a parent, each followed by what is under it. */
const flatten = (categories: Category[], rootId: string | null) => {
  const childrenOf = new Map<string | null, Category[]>();

  for (const category of categories) {
    const siblings = childrenOf.get(category.parent_category_id);

    if (siblings) {
      siblings.push(category);
    } else {
      childrenOf.set(category.parent_category_id, [category]);
    }
  }

  const collect = (parentId: string | null): Category[] =>
    (childrenOf.get(parentId) ?? []).flatMap((child) => [
      child,
      ...collect(child.id),
    ]);

  return collect(rootId);
};

const checkNames = (names: string[], categories: Category[]) => {
  const taken = new Set(
    categories.map(({ name }) => cleanName(name).toLowerCase())
  );

  for (const name of names) {
    if (taken.has(name.toLowerCase())) {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        `«${name}» ангилал аль хэдийн байна.`
      );
    }

    taken.add(name.toLowerCase());
  }
};

/** Everything under the category, as it was arranged on its page. */
const arrange = (
  category: Category,
  descendants: NonNullable<UpdateCategoryInput["descendants"]>,
  categories: Category[]
) => {
  const saved = new Map(categories.map((other) => [other.id, other]));
  const handles = new Set(categories.map(({ handle }) => handle));
  const ids = new Map([[category.id, category.id]]);

  for (const { id, name } of descendants) {
    if (ids.has(id) || (!name && !saved.has(id))) {
      throw invalid(
        "Дэд ангиллын зарим нь энэ хооронд өөрчлөгдсөн байна. Хуудсаа дахин ачаална уу."
      );
    }

    ids.set(id, name ? generateEntityId(undefined, "pcat") : id);
  }

  return descendants.map(({ id, parent_id, name }): Category => {
    const parentId = ids.get(parent_id);

    if (!parentId) {
      throw invalid("Дэд ангиллын байрлал буруу байна.");
    }

    if (!name) {
      return { ...saved.get(id)!, parent_category_id: parentId };
    }

    const handle = makeUnique(latinHandle(name) || "angilal", handles);
    handles.add(handle);

    return {
      id: ids.get(id)!,
      name: cleanName(name),
      handle,
      is_visible: true,
      parent_category_id: parentId,
    };
  });
};

/** Works out what has to change for a category to be as it is on its page. */
export const prepareCategoryUpdateStep = createStep(
  "prepare-category-update",
  async (input: UpdateCategoryInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const categories = await listCategories(container);
    const category = categories.find(({ id }) => id === input.id);

    if (!category) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Ангилал олдсонгүй.");
    }

    const saved = new Map(categories.map((other) => [other.id, other]));
    const name = cleanName(input.name);
    const parentId = input.parent_category_id;

    if (parentId && !saved.has(parentId)) {
      throw invalid("Сонгосон дээд ангилал олдсонгүй.");
    }

    const savedDescendants = flatten(categories, category.id);
    const arranged =
      input.descendants && arrange(category, input.descendants, categories);
    const arrangedIds = new Set(arranged?.map(({ id }) => id));

    if (arranged && savedDescendants.some(({ id }) => !arrangedIds.has(id))) {
      throw invalid(
        "Дэд ангиллын зарим нь энэ хооронд өөрчлөгдсөн байна. Хуудсаа дахин ачаална уу."
      );
    }

    const added = (arranged ?? []).filter(({ id }) => !saved.has(id));
    const isRenamed =
      cleanName(category.name).toLowerCase() !== name.toLowerCase();

    checkNames(
      [...(isRenamed ? [name] : []), ...added.map(({ name }) => name)],
      categories
    );

    const updated = { ...category, parent_category_id: parentId };
    const others = categories.filter(
      ({ id }) => id !== category.id && !arrangedIds.has(id)
    );
    const next = [
      ...(parentId === category.parent_category_id
        ? categories
            .filter(({ id }) => !arrangedIds.has(id))
            .map((other) => (other === category ? updated : other))
        : // Last among those it joins
          [...others, updated]),
      ...(arranged ?? []),
    ];
    const order = flatten(next, null);

    // What isn't reached from the top is under itself
    if (order.length !== next.length) {
      throw invalid("Ангиллыг өөрийнх нь дэд ангилал дотор оруулах боломжгүй.");
    }

    const descendants = flatten(next, category.id);
    const isToggled = category.is_visible !== input.is_visible;
    // Its sub-categories are shown and hidden along with it
    const visibilityIds = isToggled
      ? [category, ...descendants]
          .filter(
            ({ id, is_visible }) =>
              saved.has(id) && is_visible !== input.is_visible
          )
          .map(({ id }) => id)
      : [];

    updated.is_visible = input.is_visible;

    for (const child of descendants) {
      if (isToggled) {
        child.is_visible = input.is_visible;
      } else if (!saved.has(child.id)) {
        // Its parent comes before it, so is known already
        child.is_visible = next.find(
          ({ id }) => id === child.parent_category_id
        )!.is_visible;
      }
    }

    // The store would show it on the top level, as it can't see its parent
    const parent = parentId && saved.get(parentId);

    if (input.is_visible && parent && !parent.is_visible) {
      throw invalid(
        `«${cleanName(parent.name)}» ангилал нуусан байна. Эхлээд түүнийг дэлгүүрт харуулна уу.`
      );
    }

    const toPositions = (categories: Category[]) =>
      categories.map(({ id, parent_category_id }) => ({
        id,
        parent_category_id,
      }));
    const positions = toPositions(order);
    const isMoved =
      JSON.stringify(positions) !==
      JSON.stringify(toPositions(flatten(categories, null)));

    const removed = [...new Set(input.remove_product_ids)];
    const requested = [...new Set(input.add_product_ids)].filter(
      (id) => !removed.includes(id)
    );
    const { data: products } = requested.length
      ? await query.graph({
          entity: "product",
          filters: { id: requested },
          fields: ["id", "categories.id"],
        })
      : { data: [] };

    if (products.length !== requested.length) {
      throw invalid(
        "Нэмэх гэсэн барааны зарим нь устсан байна. Түүнийг хасаад дахин хадгална уу."
      );
    }

    return new StepResponse({
      details: { name },
      visibility_ids: visibilityIds,
      visibility: input.is_visible
        ? { is_active: true, is_internal: false }
        : { is_active: false },
      // On the top level at first, as they can be under one another
      added: added.map(({ id, name, handle, is_visible }) => ({
        id,
        name,
        handle,
        is_active: is_visible,
        is_internal: false,
      })),
      order: isMoved ? positions : [],
      products: {
        id: category.id,
        add: products
          .filter(
            (product) => !product.categories?.some((c) => c?.id === category.id)
          )
          .map(({ id }) => id),
        remove: removed,
      },
    });
  }
);
