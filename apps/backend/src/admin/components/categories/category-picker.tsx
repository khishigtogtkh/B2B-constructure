import { Plus } from "@medusajs/icons";
import { Button, Hint, Input, Text, toast } from "@medusajs/ui";
import { KeyboardEvent, useState } from "react";
import {
  cleanName,
  useCategories,
  useCreateCategory,
} from "../../hooks/api/categories";
import { byParent } from "./by-parent";
import { CategoryOptions } from "./category-options";

/** Picks the category by name, or creates a new one without leaving the form. */
export const CategoryPicker = ({
  value,
  onChange,
}: {
  value?: string;
  onChange: (categoryId?: string) => void;
}) => {
  const { data: categories = [], isPending, isError } = useCategories();
  const { mutateAsync, isPending: isCreating } = useCreateCategory();
  const [newName, setNewName] = useState<string>();
  const [error, setError] = useState<string>();

  const handleCreate = async () => {
    const name = cleanName(newName ?? "");

    if (!name) {
      setError("Ангиллын нэрээ бичнэ үү.");
      return;
    }

    const existing = categories.find(
      (category) => category.name.toLowerCase() === name.toLowerCase()
    );

    if (existing?.is_active) {
      onChange(existing.id);
      setNewName(undefined);
      toast.info(`«${existing.name}» ангилал байсан тул түүнийг сонголоо`);
      return;
    }

    if (existing) {
      setError("Ийм нэртэй нуусан ангилал байна. Ангилал цэснээс дэлгүүрт харуулна уу.");
      return;
    }

    try {
      const { product_category } = await mutateAsync({ name });
      onChange(product_category.id);
      setNewName(undefined);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleCreate();
    }
  };

  const options = byParent(categories.filter(({ is_active }) => is_active));
  const selected = options.find(({ id }) => id === value);

  return (
    <div role="group" aria-label="Ангилал" className="flex flex-col gap-y-3">
      <div className="shadow-elevation-card-rest overflow-hidden rounded-lg">
        <CategoryOptions
          options={options}
          value={value}
          isPending={isPending}
          isError={isError}
          onSelect={(id) => onChange(value === id ? undefined : id)}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Text size="small" className="text-ui-fg-subtle">
          Сонгосон: {selected?.label ?? "байхгүй"}
        </Text>
        {newName === undefined ? (
          <Button
            type="button"
            size="small"
            variant="transparent"
            onClick={() => {
              setNewName("");
              setError(undefined);
            }}
          >
            <Plus />
            Шинэ ангилал
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Input
              size="small"
              autoFocus
              aria-label="Шинэ ангиллын нэр"
              placeholder="Цемент, хольц"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setError(undefined);
              }}
              onKeyDown={handleKeyDown}
            />
            <Button
              type="button"
              size="small"
              variant="secondary"
              isLoading={isCreating}
              onClick={handleCreate}
            >
              Нэмэх
            </Button>
            <Button
              type="button"
              size="small"
              variant="transparent"
              onClick={() => {
                setNewName(undefined);
                setError(undefined);
              }}
            >
              Болих
            </Button>
          </div>
        )}
      </div>
      {error && <Hint variant="error">{error}</Hint>}
    </div>
  );
};
