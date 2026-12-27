import { Button, Drawer, Input, toast } from "@medusajs/ui";
import { FormEvent, useState } from "react";
import {
  cleanName,
  useCategories,
  useCreateCategory,
} from "../../hooks/api/categories";
import { Field } from "./field";
import { ParentSelect } from "./parent-select";

export const CategoryCreateDrawer = () => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const { data: categories = [] } = useCategories();
  const { mutateAsync, isPending } = useCreateCategory();

  const handleOpenChange = (open: boolean) => {
    setOpen(open);
    setName("");
    setParentId(null);
    setError(undefined);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const newName = cleanName(name);

    if (!newName) {
      setError("Ангиллын нэрээ бичнэ үү.");
      return;
    }

    if (
      categories.some(
        (category) => category.name.toLowerCase() === newName.toLowerCase()
      )
    ) {
      setError(`«${newName}» ангилал аль хэдийн байна.`);
      return;
    }

    try {
      await mutateAsync({
        name: newName,
        parentId: parentId ?? undefined,
      });
      handleOpenChange(false);
      toast.success(`«${newName}» ангилал үүслээ`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <Drawer.Trigger asChild>
        <Button size="small">Ангилал үүсгэх</Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <form onSubmit={handleSubmit} className="flex h-full flex-col">
          <Drawer.Header>
            <Drawer.Title>Ангилал үүсгэх</Drawer.Title>
            <Drawer.Description>
              Худалдан авагч барааг дэлгүүрт ангиллаар нь олно.
            </Drawer.Description>
          </Drawer.Header>
          <Drawer.Body className="flex flex-1 flex-col gap-y-6">
            <Field id="category-name" label="Ангиллын нэр" error={error}>
              <Input
                id="category-name"
                autoFocus
                placeholder="Цемент, хольц"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(undefined);
                }}
              />
            </Field>
            <Field id="category-parent" label="Аль ангиллын доор?" optional>
              <ParentSelect
                id="category-parent"
                value={parentId}
                onChange={setParentId}
              />
            </Field>
          </Drawer.Body>
          <Drawer.Footer>
            <Drawer.Close asChild>
              <Button type="button" size="small" variant="secondary">
                Цуцлах
              </Button>
            </Drawer.Close>
            <Button type="submit" size="small" isLoading={isPending}>
              Хадгалах
            </Button>
          </Drawer.Footer>
        </form>
      </Drawer.Content>
    </Drawer>
  );
};
