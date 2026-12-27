import { PencilSquare, Trash, TriangleRightMini } from "@medusajs/icons";
import {
  clx,
  Container,
  Heading,
  IconButton,
  Input,
  StatusBadge,
  Table,
  Text,
} from "@medusajs/ui";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCategoryTree } from "../../hooks/api/categories";
import { ActionMenu } from "../common";
import { byParent } from "./by-parent";
import { CategoryCreateDrawer } from "./category-create-drawer";
import { CategoryOrderModal } from "./category-order-modal";
import { flattenTree, groupByParent } from "./category-tree";
import { useDeleteCategoryPrompt } from "./use-delete-category-prompt";
import { HIDDEN, isVisible, VISIBLE } from "./visibility";

/**
 * The category list. Stands in for the dashboard's own, which can't show how
 * many products a category has, and where dragging saves the order right away.
 */
export const CategoriesTable = () => {
  const { data: categories = [], isPending, isError } = useCategoryTree();
  const deleteCategory = useDeleteCategoryPrompt();
  const [search, setSearch] = useState("");
  const [openIds, setOpenIds] = useState<string[]>([]);
  const navigate = useNavigate();

  const childrenOf = groupByParent(categories);
  const term = search.trim().toLowerCase();
  // What matches a search is shown on its own, with the name of its parent
  const rows = term
    ? byParent(categories)
        .filter(({ name }) => name.toLowerCase().includes(term))
        .map((category) => ({ category, depth: 0, label: category.label }))
    : flattenTree(categories, ({ id }) => openIds.includes(id)).map((row) => ({
        ...row,
        label: row.category.name,
      }));

  const toggle = (id: string) =>
    setOpenIds((ids) =>
      ids.includes(id) ? ids.filter((openId) => openId !== id) : [...ids, id]
    );

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading>Ангилал</Heading>
          <Text className="text-ui-fg-subtle" size="small">
            Бүтээгдэхүүний ангилал, дэд ангилал, харагдах дарааллыг тохируулна.
          </Text>
        </div>
        <div className="flex items-center gap-x-2">
          {categories.length > 1 && (
            <CategoryOrderModal categories={categories} />
          )}
          <CategoryCreateDrawer />
        </div>
      </div>
      <div className="flex justify-end px-6 py-4">
        <Input
          size="small"
          type="search"
          className="w-[200px]"
          aria-label="Ангилал хайх"
          placeholder="Ангилал хайх"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <Table>
            <Table.Header className="border-t-0">
              <Table.Row>
                <Table.HeaderCell>Нэр</Table.HeaderCell>
                <Table.HeaderCell>Бараа</Table.HeaderCell>
                <Table.HeaderCell>URL нэр</Table.HeaderCell>
                <Table.HeaderCell>Төлөв</Table.HeaderCell>
                <Table.HeaderCell />
              </Table.Row>
            </Table.Header>
            <Table.Body className="border-b-0">
              {rows.map(({ category, depth, label }) => (
                <Table.Row
                  key={category.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/categories/${category.id}`)}
                >
                  <Table.Cell>
                    <div
                      className="flex max-w-[360px] items-center gap-x-3"
                      style={{ paddingLeft: depth * 24 }}
                    >
                      {!term && (
                        <div className="flex size-7 shrink-0 items-center justify-center">
                          {childrenOf(category.id).length > 0 && (
                            <IconButton
                              type="button"
                              size="small"
                              variant="transparent"
                              aria-label={`${category.name}: дэд ангилал`}
                              aria-expanded={openIds.includes(category.id)}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggle(category.id);
                              }}
                            >
                              <TriangleRightMini
                                className={clx("transition-transform", {
                                  "rotate-90": openIds.includes(category.id),
                                })}
                              />
                            </IconButton>
                          )}
                        </div>
                      )}
                      <Link
                        to={`/categories/${category.id}`}
                        title={label}
                        className="truncate"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {label}
                      </Link>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    {category.product_count ? (
                      <Link
                        to={`/products?category_id=${category.id}`}
                        title="Барааг нь харах"
                        className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {category.product_count.toLocaleString("en-US")}
                      </Link>
                    ) : (
                      <span className="text-ui-fg-muted">0</span>
                    )}
                  </Table.Cell>
                  <Table.Cell>
                    <div className="max-w-[200px] truncate">
                      /{category.handle}
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <StatusBadge
                      color={(isVisible(category) ? VISIBLE : HIDDEN).color}
                    >
                      {(isVisible(category) ? VISIBLE : HIDDEN).label}
                    </StatusBadge>
                  </Table.Cell>
                  <Table.Cell
                    className="w-px"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ActionMenu
                      groups={[
                        {
                          actions: [
                            {
                              icon: <PencilSquare />,
                              label: "Засварлах",
                              to: `/categories/${category.id}?edit=1`,
                            },
                          ],
                        },
                        {
                          actions: [
                            {
                              icon: <Trash />,
                              label: "Устгах",
                              onClick: () => {
                                deleteCategory(
                                  category,
                                  childrenOf(category.id).length > 0
                                );
                              },
                            },
                          ],
                        },
                      ]}
                    />
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </div>
      ) : (
        <div className="flex h-[200px] items-center justify-center">
          <Text
            size="small"
            className={isError ? "text-ui-fg-error" : "text-ui-fg-subtle"}
          >
            {isPending
              ? "Уншиж байна…"
              : isError
              ? "Ангиллын жагсаалтыг ачаалж чадсангүй."
              : term
              ? "Ийм ангилал олдсонгүй."
              : "Ангилал алга. «Ангилал үүсгэх» дарж нэмнэ үү."}
          </Text>
        </div>
      )}
    </Container>
  );
};
