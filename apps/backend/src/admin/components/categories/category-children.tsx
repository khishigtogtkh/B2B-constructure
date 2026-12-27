import { Plus, XMarkMini } from "@medusajs/icons";
import { Button, Heading, Hint, IconButton, Input, Text } from "@medusajs/ui";
import { KeyboardEvent, useState } from "react";
import type { AdminCategory } from "../../../api/admin/category-list/list-categories";
import { cleanName } from "../../hooks/api/categories";
import { CategoryRow } from "./category-row";
import {
  flattenTree,
  getAncestors,
  getDescendants,
  groupByParent,
} from "./category-tree";
import { INDENT, TreeCategory } from "./drag-projection";
import { SortableCategoryTree } from "./sortable-category-tree";

let newCount = 0;

/** What is under a category, as it is saved. */
export const CategoryChildrenView = ({
  category,
  categories,
  onAdd,
}: {
  category: AdminCategory;
  categories: AdminCategory[];
  onAdd: () => void;
}) => {
  const [closedIds, setClosedIds] = useState<string[]>([]);
  const childrenOf = groupByParent(categories);
  const rows = flattenTree(
    categories,
    ({ id }) => !closedIds.includes(id),
    category.id
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
        <Heading level="h2">Дэд ангилал</Heading>
        <Button type="button" size="small" variant="secondary" onClick={onAdd}>
          <Plus />
          Дэд ангилал нэмэх
        </Button>
      </div>
      {rows.length ? (
        <ul className="divide-y border-t">
          {rows.map(({ category, depth }) => (
            <li key={category.id} style={{ paddingLeft: depth * INDENT }}>
              <CategoryRow
                linked
                category={category}
                hasChildren={childrenOf(category.id).length > 0}
                isOpen={!closedIds.includes(category.id)}
                onToggle={() =>
                  setClosedIds((ids) =>
                    ids.includes(category.id)
                      ? ids.filter((id) => id !== category.id)
                      : [...ids, category.id]
                  )
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <Text size="small" className="text-ui-fg-muted border-t px-6 py-4">
          «{category.name}» дотор дэд ангилал алга.
        </Text>
      )}
    </div>
  );
};

/** Adds to, and rearranges, what is under a category. Saved with its page. */
export const CategoryChildrenEdit = ({
  category,
  categories,
  value,
  autoFocus,
  onChange,
}: {
  category: AdminCategory;
  /** Every category as it is saved. */
  categories: AdminCategory[];
  /** Everything under this one, at any depth. */
  value: TreeCategory[];
  autoFocus: boolean;
  onChange: (value: TreeCategory[]) => void;
}) => {
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [existing, setExisting] = useState<AdminCategory>();

  const reset = () => {
    setName("");
    setError(undefined);
    setExisting(undefined);
  };

  const handleAdd = () => {
    const newName = cleanName(name);
    const isSame = (other: { name: string }) =>
      other.name.toLowerCase() === newName.toLowerCase();

    if (!newName) {
      setError("Дэд ангиллын нэрээ бичнэ үү.");
      return;
    }

    if (value.some(isSame)) {
      setError(`«${newName}» энд аль хэдийн байна.`);
      return;
    }

    const found = categories.find(isSame);

    if (!found) {
      onChange([
        ...value,
        {
          id: `new-${++newCount}`,
          name: newName,
          is_active: true,
          is_internal: false,
          parent_category_id: category.id,
          product_count: 0,
          is_new: true,
        },
      ]);
      reset();
      return;
    }

    if (
      found.id === category.id ||
      getAncestors(categories, category.parent_category_id).includes(found)
    ) {
      setError(
        `«${found.name}» нь энэ ангилал өөрөө эсвэл дээд ангилал нь тул дотор нь оруулах боломжгүй.`
      );
      return;
    }

    setExisting(found);
  };

  /** Brings a category that is elsewhere, with what is under it. */
  const handleMoveHere = (moved: AdminCategory) => {
    const present = new Set(value.map(({ id }) => id));

    onChange([
      ...value,
      { ...moved, parent_category_id: category.id, is_moved_in: true },
      ...getDescendants(categories, moved.id).filter(
        ({ id }) => !present.has(id)
      ),
    ]);
    reset();
  };

  /** Only what isn't saved here yet. What was put under it stays. */
  const handleUndo = ({ id, is_moved_in }: TreeCategory) => {
    const own = new Set([
      id,
      ...(is_moved_in
        ? getDescendants(categories, id).map((child) => child.id)
        : []),
    ]);

    onChange(
      value
        .filter((child) => !own.has(child.id))
        .map((child) =>
          child.parent_category_id && own.has(child.parent_category_id)
            ? { ...child, parent_category_id: category.id }
            : child
        )
    );
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAdd();
    }
  };

  const existingPath =
    existing &&
    getAncestors(categories, existing.parent_category_id)
      .map(({ name }) => name)
      .join(" › ");

  return (
    <div>
      <div className="px-6 py-4">
        <Heading level="h2">Дэд ангилал</Heading>
        {value.length > 0 && (
          <Text size="small" className="text-ui-fg-subtle">
            Чирж дарааллыг солино. Баруун тийш чирвэл дээд мөрийнхөө дотор орно.
          </Text>
        )}
      </div>
      {value.length > 0 && (
        <div className="border-t">
          <SortableCategoryTree
            isOpenAtFirst
            categories={value}
            rootId={category.id}
            onChange={onChange}
            renderEnd={(child) => (
              <div className="size-7 shrink-0">
                {(child.is_new || child.is_moved_in) && (
                  <IconButton
                    type="button"
                    size="small"
                    variant="transparent"
                    aria-label={`${child.name}: болих`}
                    onClick={() => handleUndo(child)}
                  >
                    <XMarkMini />
                  </IconButton>
                )}
              </div>
            )}
          />
        </div>
      )}
      <div className="border-t px-6 py-4">
        <div className="flex items-start gap-2">
          <div className="flex-1">
            <Input
              size="small"
              autoFocus={autoFocus}
              aria-label="Шинэ дэд ангиллын нэр"
              placeholder="Дэд ангиллын нэр бичээд Enter дарна"
              maxLength={200}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(undefined);
                setExisting(undefined);
              }}
              onKeyDown={handleKeyDown}
            />
          </div>
          <Button
            type="button"
            size="small"
            variant="secondary"
            onClick={handleAdd}
          >
            <Plus />
            Нэмэх
          </Button>
        </div>
        {error ? (
          <Hint variant="error" className="mt-2">
            {error}
          </Hint>
        ) : existing ? (
          <div className="mt-2 flex flex-wrap items-center gap-2" role="alert">
            <Text size="small" className="text-ui-fg-subtle">
              «{existing.name}» ангилал аль хэдийн байна
              {existingPath ? ` (${existingPath} дотор)` : " (үндсэн ангилал)"}.
            </Text>
            <Button
              type="button"
              size="small"
              variant="secondary"
              onClick={() => handleMoveHere(existing)}
            >
              Энд зөөх
            </Button>
          </div>
        ) : (
          cleanName(name) && (
            <Text size="small" className="text-ui-fg-muted mt-2">
              Дэлгүүрт: {category.name} › {cleanName(name)}
            </Text>
          )
        )}
      </div>
    </div>
  );
};
