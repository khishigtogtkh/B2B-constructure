import {
  Button,
  FocusModal,
  Heading,
  Hint,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { useRef, useState } from "react";
import type { AdminCategory } from "../../../api/admin/category-list/list-categories";
import { useSaveCategoryOrder } from "../../hooks/api/categories";
import { flattenTree } from "./category-tree";
import type { TreeCategory } from "./drag-projection";
import { SortableCategoryTree } from "./sortable-category-tree";

const toOrder = (categories: TreeCategory[]) =>
  flattenTree(categories).map(({ category: { id, parent_category_id } }) => ({
    id,
    parent_category_id,
  }));

const isSameOrder = (a: TreeCategory[], b: TreeCategory[]) =>
  JSON.stringify(toOrder(a)) === JSON.stringify(toOrder(b));

/** Changes the order of the categories. Nothing changes until it is saved. */
export const CategoryOrderModal = ({
  categories: saved,
}: {
  categories: AdminCategory[];
}) => {
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState(saved);
  const [categories, setCategories] = useState<TreeCategory[]>(saved);
  const isDragging = useRef(false);
  const [error, setError] = useState<string>();
  const { mutateAsync, isPending } = useSaveCategoryOrder();
  const prompt = usePrompt();

  const isDirty = !isSameOrder(initial, categories);

  const update = (categories: TreeCategory[]) => {
    setCategories(categories);
    setError(undefined);
  };

  const handleOpenChange = async (open: boolean) => {
    if (isPending) {
      return;
    }

    if (!open && isDirty) {
      // Wait, or the Esc press that got here also dismisses the question
      await new Promise((resolve) => setTimeout(resolve));

      const isConfirmed = await prompt({
        title: "Хадгалахгүй гарах уу?",
        description: "Өөрчилсөн дараалал тань хадгалагдахгүй.",
        confirmText: "Гарах",
        cancelText: "Үргэлжлүүлэн засах",
      });

      if (!isConfirmed) {
        return;
      }
    }

    setInitial(saved);
    update(saved);
    setOpen(open);
  };

  const handleSave = async () => {
    try {
      await mutateAsync({ categories: toOrder(categories) });
      setOpen(false);
      toast.success("Ангиллын дараалал хадгалагдлаа");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <FocusModal open={open} onOpenChange={handleOpenChange}>
      <FocusModal.Trigger asChild>
        <Button size="small" variant="secondary">
          Дараалал өөрчлөх
        </Button>
      </FocusModal.Trigger>
      <FocusModal.Content
        onEscapeKeyDown={(event) => {
          // Only puts the dragged one back
          if (isDragging.current) {
            event.preventDefault();
          }
        }}
      >
        <FocusModal.Header />
        <FocusModal.Body className="flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-[840px] flex-col gap-y-6 px-4 py-12">
            <div>
              <FocusModal.Title asChild>
                <Heading>Ангиллын дараалал</Heading>
              </FocusModal.Title>
              <FocusModal.Description asChild>
                <Text size="small" className="text-ui-fg-subtle">
                  Дэлгүүрийн цэсэнд энэ дарааллаар харагдана. Чирж зөөнө. Баруун
                  тийш чирвэл дээд мөрийнхөө дотор, зүүн тийш чирвэл гадна нь гарна.
                </Text>
              </FocusModal.Description>
            </div>
            <div className="shadow-elevation-card-rest overflow-hidden rounded-lg">
              <SortableCategoryTree
                categories={categories}
                onChange={update}
                onDraggingChange={(dragging) => {
                  isDragging.current = dragging;
                }}
              />
            </div>
          </div>
        </FocusModal.Body>
        <FocusModal.Footer>
          {error && (
            <Hint variant="error" className="mr-auto">
              {error}
            </Hint>
          )}
          <Button
            type="button"
            size="small"
            variant="secondary"
            onClick={() => handleOpenChange(false)}
          >
            Цуцлах
          </Button>
          <Button
            type="button"
            size="small"
            disabled={!isDirty}
            isLoading={isPending}
            onClick={handleSave}
          >
            Хадгалах
          </Button>
        </FocusModal.Footer>
      </FocusModal.Content>
    </FocusModal>
  );
};
