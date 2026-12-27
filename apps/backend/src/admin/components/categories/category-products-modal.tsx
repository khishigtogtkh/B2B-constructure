import { Button, Checkbox, FocusModal, Heading, Text } from "@medusajs/ui";
import { useState } from "react";
import type { AdminMaterial } from "../../../api/admin/materials/list-materials";
import { cleanName } from "../../hooks/api/categories";
import { useMaterials } from "../../hooks/api/materials";
import { SearchInput, Thumbnail } from "../common";
import { formatPrice } from "../materials/format-price";
import { CategoryFilter } from "./category-filter";

const PAGE_SIZE = 20;

/** Picks products to add to a category. They are added when the page is saved. */
export const CategoryProductsModal = ({
  isAdded,
  onAdd,
  onClose,
}: {
  /** Whether the category has it already. */
  isAdded: (material: AdminMaterial) => boolean;
  onAdd: (materials: AdminMaterial[]) => void;
  onClose: () => void;
}) => {
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState<string>();
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<AdminMaterial[]>([]);
  const { data, isPending, isError } = useMaterials({
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    order: "title",
    ...(q && { q }),
    ...(categoryId && { category_id: categoryId }),
  });
  const materials = data?.materials ?? [];
  const pageCount = Math.max(Math.ceil((data?.count ?? 0) / PAGE_SIZE), 1);

  const toggle = (material: AdminMaterial) =>
    setSelected((selected) =>
      selected.some(({ id }) => id === material.id)
        ? selected.filter(({ id }) => id !== material.id)
        : [...selected, material]
    );

  return (
    <FocusModal open onOpenChange={(open) => !open && onClose()}>
      <FocusModal.Content>
        <FocusModal.Header />
        <FocusModal.Body className="flex flex-col items-center overflow-y-auto px-4 py-10">
          <div className="flex w-full max-w-[720px] flex-col gap-y-6">
            <FocusModal.Title asChild>
              <Heading>Бараа нэмэх</Heading>
            </FocusModal.Title>
            <FocusModal.Description className="sr-only">
              Ангилалд нэмэх бараагаа сонгоно уу.
            </FocusModal.Description>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CategoryFilter
                value={categoryId}
                onChange={(categoryId) => {
                  setCategoryId(categoryId);
                  setPage(0);
                }}
              />
              <SearchInput
                label="Нэр, кодоор хайх"
                value={q}
                onChange={(q) => {
                  setQ(q);
                  setPage(0);
                }}
              />
            </div>
            <ul className="shadow-elevation-card-rest divide-y rounded-lg">
              {materials.map((material) => {
                const added = isAdded(material);

                return (
                  <li key={material.id}>
                    <label className="hover:bg-ui-bg-base-hover flex cursor-pointer items-center gap-x-3 px-4 py-2">
                      <Checkbox
                        checked={
                          added || selected.some(({ id }) => id === material.id)
                        }
                        disabled={added}
                        onCheckedChange={() => toggle(material)}
                      />
                      <Thumbnail src={material.thumbnail} />
                      <span className="min-w-0 flex-1">
                        <span className="txt-compact-small block truncate">
                          {material.title}
                        </span>
                        <span className="txt-compact-xsmall text-ui-fg-muted block truncate">
                          {added
                            ? "Энэ ангилалд байгаа"
                            : material.categories.map(cleanName).join(", ") ||
                              "Ангилалгүй"}
                        </span>
                      </span>
                      <span className="txt-compact-small text-ui-fg-subtle whitespace-nowrap">
                        {formatPrice(material)}
                      </span>
                    </label>
                  </li>
                );
              })}
              {!materials.length && (
                <li className="px-4 py-8 text-center">
                  <Text size="small" className="text-ui-fg-subtle">
                    {isPending
                      ? "Уншиж байна…"
                      : isError
                      ? "Барааны жагсаалтыг ачаалж чадсангүй."
                      : "Тохирох бараа олдсонгүй."}
                  </Text>
                </li>
              )}
            </ul>
            {pageCount > 1 && (
              <div className="flex items-center justify-end gap-x-2">
                <Text size="small" className="text-ui-fg-subtle">
                  {page + 1} / {pageCount}
                </Text>
                <Button
                  type="button"
                  size="small"
                  variant="transparent"
                  disabled={!page}
                  onClick={() => setPage(page - 1)}
                >
                  Өмнөх
                </Button>
                <Button
                  type="button"
                  size="small"
                  variant="transparent"
                  disabled={page >= pageCount - 1}
                  onClick={() => setPage(page + 1)}
                >
                  Дараах
                </Button>
              </div>
            )}
          </div>
        </FocusModal.Body>
        <FocusModal.Footer>
          <Button
            type="button"
            size="small"
            variant="secondary"
            onClick={onClose}
          >
            Цуцлах
          </Button>
          <Button
            type="button"
            size="small"
            disabled={!selected.length}
            onClick={() => {
              onAdd(selected);
              onClose();
            }}
          >
            {selected.length ? `Нэмэх (${selected.length})` : "Нэмэх"}
          </Button>
        </FocusModal.Footer>
      </FocusModal.Content>
    </FocusModal>
  );
};
