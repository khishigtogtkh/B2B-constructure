import { TrianglesMini } from "@medusajs/icons";
import { Button, Popover } from "@medusajs/ui";
import { useState } from "react";
import { useCategories } from "../../hooks/api/categories";
import { byParent } from "./by-parent";
import { CategoryOptions } from "./category-options";

/** The filter's value for products without a category. */
const NO_CATEGORY = "none";

/** Narrows a list down to a category, found by typing a part of its name. */
export const CategoryFilter = ({
  value,
  onChange,
}: {
  value?: string;
  onChange: (categoryId?: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const { data: categories = [], isPending, isError } = useCategories();

  const options = [
    { id: undefined, label: "Бүгд" },
    { id: NO_CATEGORY, label: "Ангилалгүй" },
    ...byParent(categories).map(({ id, label, is_active }) => ({
      id,
      label: is_active ? label : `${label} (нуусан)`,
    })),
  ];
  const selected = options.find(({ id }) => id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button size="small" variant="secondary" className="max-w-[320px]">
          <span className="text-ui-fg-subtle">Ангилал:</span>
          <span className="truncate">{selected?.label ?? "…"}</span>
          <TrianglesMini className="text-ui-fg-muted" />
        </Button>
      </Popover.Trigger>
      <Popover.Content align="start" className="w-[320px] p-0">
        <CategoryOptions
          options={options}
          value={value}
          isPending={isPending}
          isError={isError}
          onSelect={(id) => {
            onChange(id);
            setOpen(false);
          }}
        />
      </Popover.Content>
    </Popover>
  );
};
