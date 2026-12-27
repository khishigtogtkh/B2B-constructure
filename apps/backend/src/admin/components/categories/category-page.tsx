import { ArrowUpRightOnBox, PencilSquare, Trash } from "@medusajs/icons";
import {
  Button,
  Container,
  Heading,
  Hint,
  Input,
  Select,
  StatusBadge,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { AdminCategory } from "../../../api/admin/category-list/list-categories";
import {
  cleanName,
  useCategoryDetails,
  useCategoryTree,
  useUpdateCategory,
} from "../../hooks/api/categories";
import { useUnsavedChanges } from "../../hooks/use-unsaved-changes";
import { ActionMenu, DetailRow } from "../common";
import { CategoryChildrenEdit, CategoryChildrenView } from "./category-children";
import { CategoryProducts, ProductChanges } from "./category-products";
import {
  flattenTree,
  getAncestors,
  getDescendants,
  groupByParent,
} from "./category-tree";
import type { TreeCategory } from "./drag-projection";
import { ParentSelect } from "./parent-select";
import { useDeleteCategoryPrompt } from "./use-delete-category-prompt";
import { HIDDEN, isVisible, VISIBLE } from "./visibility";

type CategoryForm = {
  name: string;
  isVisible: boolean;
  parentId: string | null;
  products: ProductChanges;
  /** Everything under it, in order. */
  descendants: TreeCategory[];
};

/**
 * Everything about a category in one table, changed and saved together. Stands
 * in for the separate sections of the dashboard's own category page.
 */
export const CategoryPage = ({ id }: { id: string }) => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const prompt = usePrompt();
  const { data, isError: hasDetailsError } = useCategoryDetails(id);
  const { data: categories, isError: hasTreeError } = useCategoryTree();
  const { mutateAsync: save, isPending: isSaving } = useUpdateCategory(id);
  const deleteCategory = useDeleteCategoryPrompt();
  const [form, setForm] = useState<CategoryForm>();
  const [addsChild, setAddsChild] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; save?: string }>({});
  const askToLeave = useUnsavedChanges(isDirty);
  const details = data?.category;
  const category = categories?.find((category) => category.id === id);
  // The category list opens it ready to change
  const opensForm = params.has("edit");

  const startEditing = (
    categories: AdminCategory[],
    category: AdminCategory,
    addsChild = false
  ) => {
    setAddsChild(addsChild);
    setForm({
      name: category.name,
      isVisible: isVisible(category),
      parentId: category.parent_category_id,
      products: { added: [], removed: [] },
      descendants: getDescendants(categories, category.id),
    });
    setErrors({});
    setIsDirty(false);
  };

  const stopEditing = () => {
    setForm(undefined);
    setErrors({});
    setIsDirty(false);
  };

  useEffect(() => {
    if (opensForm && categories && category) {
      startEditing(categories, category);
      setParams(
        (params) => {
          params.delete("edit");
          return params;
        },
        { replace: true }
      );
    }
  }, [opensForm, categories, category]);

  if (!categories || !category || !details) {
    const isError =
      hasDetailsError || hasTreeError || Boolean(categories && !category);

    return (
      <Container className="flex h-[200px] items-center justify-center">
        <Text
          size="small"
          className={isError ? "text-ui-fg-error" : "text-ui-fg-subtle"}
        >
          {isError ? "Ангиллыг ачаалж чадсангүй." : "Уншиж байна…"}
        </Text>
      </Container>
    );
  }

  const children = groupByParent(categories)(id);
  const ancestors = getAncestors(categories, category.parent_category_id);
  const parent = ancestors[ancestors.length - 1];
  const status = isVisible(category) ? VISIBLE : HIDDEN;

  const update = (patch: Partial<CategoryForm>) => {
    setForm((form) => form && { ...form, ...patch });
    setErrors({});
    setIsDirty(true);
  };

  const handleCancel = async () => {
    if (!isDirty || (await askToLeave())) {
      stopEditing();
    }
  };

  /** Asks about what the change does beyond the category itself. */
  const confirmEffects = async (form: CategoryForm) => {
    const affected = form.descendants.filter(
      (child) => !child.is_new && isVisible(child) !== form.isVisible
    );

    if (affected.length && form.isVisible !== isVisible(category)) {
      const isConfirmed = await prompt({
        title: form.isVisible
          ? "Дэд ангилалтай нь хамт харуулах уу?"
          : "Дэд ангилалтай нь хамт нуух уу?",
        description: `Доторх ${affected.length} дэд ангилал дэлгүүрт ${
          form.isVisible ? "хамт харагдана" : "хамт нуугдана"
        }.`,
        confirmText: form.isVisible ? "Хамт харуулах" : "Хамт нуух",
        cancelText: "Цуцлах",
        variant: "confirmation",
      });

      if (!isConfirmed) {
        return false;
      }
    }

    const orphans = form.products.removed.filter(
      ({ category_ids }) => category_ids.length === 1
    );

    if (orphans.length) {
      return prompt({
        title: "Ангилалгүй үлдэх бараа байна",
        description: `${orphans
          .slice(0, 5)
          .map(({ title }) => `«${title}»`)
          .join(", ")}${
          orphans.length > 5 ? ` болон өөр ${orphans.length - 5} бараа` : ""
        } өөр ангилалгүй тул худалдан авагч ангиллаар нь олохгүй. Бараа устахгүй.`,
        confirmText: "Хасаад хадгалах",
        cancelText: "Цуцлах",
      });
    }

    return true;
  };

  const handleSave = async () => {
    if (!form) {
      return;
    }

    const name = cleanName(form.name);

    if (!name) {
      setErrors({
        name: "Ангиллын нэрээ бичнэ үү.",
        save: "Улаанаар тэмдэглэсэн хэсгийг засна уу.",
      });
      return;
    }

    if (!(await confirmEffects(form))) {
      return;
    }

    try {
      await save({
        name,
        is_visible: form.isVisible,
        parent_category_id: form.parentId,
        add_product_ids: form.products.added.map(({ id }) => id),
        remove_product_ids: form.products.removed.map(({ id }) => id),
        descendants: flattenTree(form.descendants, undefined, id).map(
          ({ category }) => ({
            id: category.id,
            parent_id: category.parent_category_id!,
            ...(category.is_new && { name: category.name }),
          })
        ),
      });
      stopEditing();
      toast.success("Ангилал хадгалагдлаа");
    } catch (e) {
      setErrors({ save: (e as Error).message });
    }
  };

  const handleDelete = async () => {
    if (await deleteCategory(category, children.length > 0)) {
      navigate("/categories", { replace: true });
    }
  };

  return (
    <div data-category-page>
      <Container className="divide-y p-0">
        <div className="flex flex-wrap items-center gap-4 px-6 py-4">
          {form ? (
            <div className="flex min-w-0 flex-1 flex-wrap items-start gap-3">
              <div className="min-w-[200px] flex-1">
                <Input
                  autoFocus={!addsChild}
                  aria-label="Ангиллын нэр"
                  maxLength={200}
                  value={form.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
                {errors.name && (
                  <Hint variant="error" className="mt-1">
                    {errors.name}
                  </Hint>
                )}
              </div>
              <Select
                value={form.isVisible ? "visible" : "hidden"}
                onValueChange={(value) =>
                  update({ isVisible: value === "visible" })
                }
              >
                <Select.Trigger aria-label="Төлөв" className="w-[200px]">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="visible">{VISIBLE.label}</Select.Item>
                  <Select.Item value="hidden">{HIDDEN.label}</Select.Item>
                </Select.Content>
              </Select>
            </div>
          ) : (
            <>
              <div className="min-w-0 flex-1">
                {ancestors.length > 0 && (
                  <Text size="xsmall" className="text-ui-fg-muted">
                    {ancestors.map(({ name }) => `${name} › `).join("")}
                  </Text>
                )}
                <Heading className="break-words">{category.name}</Heading>
              </div>
              <StatusBadge color={status.color}>{status.label}</StatusBadge>
              <Button
                type="button"
                size="small"
                variant="secondary"
                onClick={() => startEditing(categories, category)}
              >
                <PencilSquare />
                Засварлах
              </Button>
              <ActionMenu
                groups={[
                  ...(details.store_url && isVisible(category)
                    ? [
                        {
                          actions: [
                            {
                              icon: <ArrowUpRightOnBox />,
                              label: "Дэлгүүрт үзэх",
                              onClick: () => {
                                window.open(
                                  details.store_url!,
                                  "_blank",
                                  "noreferrer"
                                );
                              },
                            },
                          ],
                        },
                      ]
                    : []),
                  {
                    actions: [
                      {
                        icon: <Trash />,
                        label: "Устгах",
                        onClick: handleDelete,
                      },
                    ],
                  },
                ]}
              />
            </>
          )}
        </div>
        <DetailRow label="Аль ангиллын доор">
          {form ? (
            <ParentSelect
              categoryId={id}
              value={form.parentId}
              onChange={(parentId) => update({ parentId })}
            />
          ) : parent ? (
            <Link
              to={`/categories/${parent.id}`}
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
            >
              {parent.name}
            </Link>
          ) : (
            "Үндсэн ангилал"
          )}
        </DetailRow>
        {form ? (
          <CategoryChildrenEdit
            category={category}
            categories={categories}
            value={form.descendants}
            autoFocus={addsChild}
            onChange={(descendants) => update({ descendants })}
          />
        ) : (
          <CategoryChildrenView
            category={category}
            categories={categories}
            onAdd={() => startEditing(categories, category, true)}
          />
        )}
        <CategoryProducts
          categoryId={id}
          changes={form?.products}
          onChange={(products) => update({ products })}
        />
        {form && (
          <div className="bg-ui-bg-base sticky bottom-0 flex flex-wrap items-center justify-end gap-2 rounded-b-lg px-6 py-4">
            {errors.save && (
              <Hint variant="error" className="mr-auto" role="alert">
                {errors.save}
              </Hint>
            )}
            <Button
              type="button"
              size="small"
              variant="secondary"
              disabled={isSaving}
              onClick={handleCancel}
            >
              Болих
            </Button>
            <Button
              type="button"
              size="small"
              isLoading={isSaving}
              onClick={handleSave}
            >
              Хадгалах
            </Button>
          </div>
        )}
      </Container>
    </div>
  );
};
