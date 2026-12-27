import { TrianglesMini } from "@medusajs/icons";
import { Button, Popover } from "@medusajs/ui";
import { useState } from "react";
import { useCategoryTree } from "../../hooks/api/categories";
import { byParent } from "./by-parent";
import { CategoryOptions } from "./category-options";
import { getDescendants } from "./category-tree";
import { isVisible } from "./visibility";

const TOP_LEVEL = "Үндсэн ангилал болгох";

/** Picks what a category goes under, found by typing a part of its name. */
export const ParentSelect = ({
  id,
  categoryId,
  value,
  onChange,
}: {
  id?: string;
  /** The category being placed. It can't go under itself. */
  categoryId?: string;
  value: string | null;
  onChange: (parentId: string | null) => void;
}) => {
  const [open, setOpen] = useState(false);
  const { data: categories = [], isPending, isError } = useCategoryTree();
  const excluded = new Set(
    categoryId
      ? [
          categoryId,
          ...getDescendants(categories, categoryId).map(({ id }) => id),
        ]
      : []
  );
  const options = [
    { id: undefined, label: TOP_LEVEL },
    ...byParent(categories).filter(
      (category) =>
        !excluded.has(category.id) &&
        (isVisible(category) || category.id === value)
    ),
  ];
  const selected = options.find((option) => option.id === (value ?? undefined));

  return (
    // Modal, as it couldn't be scrolled from inside a drawer otherwise
    <Popover open={open} onOpenChange={setOpen} modal>
      <Popover.Trigger asChild>
        <Button
          id={id}
          type="button"
          size="small"
          variant="secondary"
          className="w-full max-w-[420px] justify-between"
        >
          <span className="truncate">{selected?.label ?? "…"}</span>
          <TrianglesMini className="text-ui-fg-muted shrink-0" />
        </Button>
      </Popover.Trigger>
      <Popover.Content align="start" className="w-[340px] p-0">
        <CategoryOptions
          options={options}
          value={value ?? undefined}
          isPending={isPending}
          isError={isError}
          onSelect={(id) => {
            onChange(id ?? null);
            setOpen(false);
          }}
        />
      </Popover.Content>
    </Popover>
  );
};
