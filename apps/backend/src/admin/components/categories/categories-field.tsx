import { Plus, XMarkMini } from "@medusajs/icons";
import { Badge, Button, Popover } from "@medusajs/ui";
import { useState } from "react";
import { useCategories } from "../../hooks/api/categories";
import { byParent } from "./by-parent";
import { CategoryOptions } from "./category-options";

/** The categories of a product, with more to add from a searchable list. */
export const CategoriesField = ({
  value,
  onChange,
}: {
  value: { id: string; name: string }[];
  onChange: (categories: { id: string; name: string }[]) => void;
}) => {
  const [open, setOpen] = useState(false);
  const { data: categories = [], isPending, isError } = useCategories();
  const options = byParent(
    categories.filter(
      ({ id, is_active }) => is_active && !value.some((c) => c.id === id)
    )
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {value.map(({ id, name }) => (
        <Badge key={id} size="small" className="gap-x-1">
          {name}
          <button
            type="button"
            aria-label={`${name}: хасах`}
            className="text-ui-fg-muted hover:text-ui-fg-base"
            onClick={() => onChange(value.filter((c) => c.id !== id))}
          >
            <XMarkMini />
          </button>
        </Badge>
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <Button type="button" size="small" variant="secondary">
            <Plus />
            Ангилал
          </Button>
        </Popover.Trigger>
        <Popover.Content align="start" className="w-[320px] p-0">
          <CategoryOptions
            options={options}
            isPending={isPending}
            isError={isError}
            onSelect={(id) => {
              const category = categories.find((c) => c.id === id);

              if (category) {
                onChange([...value, category]);
              }

              setOpen(false);
            }}
          />
        </Popover.Content>
      </Popover>
    </div>
  );
};
