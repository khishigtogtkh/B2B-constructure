import { toast, usePrompt } from "@medusajs/ui";
import type { AdminCategory } from "../../../api/admin/category-list/list-categories";
import { useDeleteCategory } from "../../hooks/api/categories";

/** Deletes a category once confirmed. Tells whether it did. */
export const useDeleteCategoryPrompt = () => {
  const { mutateAsync: deleteCategory } = useDeleteCategory();
  const prompt = usePrompt();

  return async (
    { id, name, product_count }: AdminCategory,
    hasChildren: boolean
  ) => {
    if (hasChildren) {
      toast.error(`«${name}» дотор дэд ангилал байна`, {
        description: "Эхлээд дэд ангиллыг нь гаргах эсвэл устгана уу.",
      });
      return false;
    }

    const isConfirmed = await prompt({
      title: `«${name}» ангиллыг устгах уу?`,
      description: product_count
        ? `Буцаах боломжгүй. Доторх ${product_count} бараа устахгүй, энэ ангиллаас л гарна.`
        : "Буцаах боломжгүй.",
      confirmText: "Устгах",
      cancelText: "Цуцлах",
    });

    if (!isConfirmed) {
      return false;
    }

    try {
      await deleteCategory(id);
      toast.success(`«${name}» ангилал устлаа`);
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    }
  };
};
