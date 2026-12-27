import { Plus, XMarkMini } from "@medusajs/icons";
import {
  Badge,
  Button,
  clx,
  Heading,
  IconButton,
  StatusBadge,
  Table,
  Text,
} from "@medusajs/ui";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { AdminMaterial } from "../../../api/admin/materials/list-materials";
import { cleanName } from "../../hooks/api/categories";
import { useMaterials } from "../../hooks/api/materials";
import { SearchInput, Thumbnail } from "../common";
import { formatPrice } from "../materials/format-price";
import { STATUSES } from "../materials/statuses";
import { CategoryProductsModal } from "./category-products-modal";

const PAGE_SIZE = 10;

/** Products to put in and take out of a category when its page is saved. */
export type ProductChanges = {
  added: AdminMaterial[];
  removed: AdminMaterial[];
};

/**
 * The products of a category, with those of its sub-categories. Only its own
 * can be taken out here.
 */
export const CategoryProducts = ({
  categoryId,
  changes,
  onChange,
}: {
  categoryId: string;
  /** Given while the page is being changed. */
  changes?: ProductChanges;
  onChange: (changes: ProductChanges) => void;
}) => {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [isAdding, setIsAdding] = useState(false);
  const { data, isPending, isError } = useMaterials({
    category_id: categoryId,
    order: "title",
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    ...(q && { q }),
  });
  const count = data?.count ?? 0;
  const pageCount = Math.max(Math.ceil(count / PAGE_SIZE), 1);
  const added = changes?.added ?? [];
  const removed = changes?.removed ?? [];

  const isIn = (list: AdminMaterial[], { id }: AdminMaterial) =>
    list.some((material) => material.id === id);
  const isOwn = ({ category_ids }: AdminMaterial) =>
    category_ids.includes(categoryId);

  // One of a sub-category's products can be added too, but is listed once
  const rows = [
    ...added,
    ...(data?.materials ?? []).filter((material) => !isIn(added, material)),
  ];

  const handleAdd = (materials: AdminMaterial[]) =>
    onChange({
      // Picking one that was about to be taken out just keeps it
      added: [...added, ...materials.filter((material) => !isOwn(material))],
      removed: removed.filter((material) => !isIn(materials, material)),
    });

  const renderAction = (material: AdminMaterial) => {
    if (isIn(removed, material)) {
      return (
        <Button
          type="button"
          size="small"
          variant="transparent"
          onClick={() =>
            onChange({
              added,
              removed: removed.filter(({ id }) => id !== material.id),
            })
          }
        >
          Буцаах
        </Button>
      );
    }

    const isNew = isIn(added, material);

    if (!isNew && !isOwn(material)) {
      return null;
    }

    return (
      <IconButton
        type="button"
        size="small"
        variant="transparent"
        aria-label={`${material.title}: хасах`}
        title="Ангиллаас хасах"
        onClick={() =>
          onChange(
            isNew
              ? { added: added.filter(({ id }) => id !== material.id), removed }
              : { added, removed: [...removed, material] }
          )
        }
      >
        <XMarkMini />
      </IconButton>
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
        <Heading level="h2">Бараа</Heading>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            label="Нэр, кодоор хайх"
            value={q}
            onChange={(q) => {
              setQ(q);
              setPage(0);
            }}
          />
          {changes && (
            <Button
              type="button"
              size="small"
              variant="secondary"
              onClick={() => setIsAdding(true)}
            >
              <Plus />
              Бараа нэмэх
            </Button>
          )}
        </div>
      </div>
      {rows.length ? (
        <div className="overflow-x-auto border-t">
          <Table>
            <Table.Header className="border-t-0">
              <Table.Row>
                <Table.HeaderCell>Бараа</Table.HeaderCell>
                <Table.HeaderCell>Ангилал</Table.HeaderCell>
                <Table.HeaderCell>Үнэ</Table.HeaderCell>
                <Table.HeaderCell>Үлдэгдэл</Table.HeaderCell>
                <Table.HeaderCell>Төлөв</Table.HeaderCell>
                {changes && <Table.HeaderCell />}
              </Table.Row>
            </Table.Header>
            <Table.Body className="border-b-0">
              {rows.map((material) => {
                const isRemoved = isIn(removed, material);
                const categories = material.categories
                  .map(cleanName)
                  .join(", ");

                return (
                  <Table.Row
                    key={material.id}
                    className={clx({ "text-ui-fg-muted": isRemoved })}
                  >
                    <Table.Cell>
                      <div className="flex max-w-[320px] items-center gap-x-3">
                        <Thumbnail src={material.thumbnail} />
                        <Link
                          to={`/products/${material.id}`}
                          title={material.title}
                          className={clx("truncate", {
                            "line-through": isRemoved,
                          })}
                        >
                          {material.title}
                        </Link>
                        {isIn(added, material) && (
                          <Badge size="2xsmall" color="blue">
                            Шинэ
                          </Badge>
                        )}
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="max-w-[220px] truncate" title={categories}>
                        {categories || "Ангилалгүй"}
                      </div>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      {formatPrice(material)}
                    </Table.Cell>
                    <Table.Cell
                      className={clx({
                        "text-ui-fg-error":
                          material.stock !== null && material.stock <= 0,
                      })}
                    >
                      {material.stock?.toLocaleString("en-US") ?? "-"}
                    </Table.Cell>
                    <Table.Cell>
                      <StatusBadge color={STATUSES[material.status].color}>
                        {STATUSES[material.status].label}
                      </StatusBadge>
                    </Table.Cell>
                    {changes && (
                      <Table.Cell className="w-px whitespace-nowrap text-right">
                        {renderAction(material)}
                      </Table.Cell>
                    )}
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table>
        </div>
      ) : (
        <div className="flex h-[140px] items-center justify-center border-t">
          <Text
            size="small"
            className={isError ? "text-ui-fg-error" : "text-ui-fg-subtle"}
          >
            {isPending
              ? "Уншиж байна…"
              : isError
              ? "Барааны жагсаалтыг ачаалж чадсангүй."
              : q
              ? "Тохирох бараа олдсонгүй."
              : changes
              ? "Бараа алга. «Бараа нэмэх» дарж сонгоно уу."
              : "Бараа алга. «Засварлах», дараа нь «Бараа нэмэх» дарна уу."}
          </Text>
        </div>
      )}
      {count > PAGE_SIZE && (
        <Table.Pagination
          count={count}
          pageSize={PAGE_SIZE}
          pageIndex={page}
          pageCount={pageCount}
          canPreviousPage={page > 0}
          canNextPage={page < pageCount - 1}
          previousPage={() => setPage(page - 1)}
          nextPage={() => setPage(page + 1)}
          translations={{
            of: "/",
            results: "бараа",
            pages: "хуудас",
            prev: "Өмнөх",
            next: "Дараах",
          }}
        />
      )}
      {isAdding && (
        <CategoryProductsModal
          isAdded={(material) =>
            isIn(added, material) ||
            (isOwn(material) && !isIn(removed, material))
          }
          onAdd={handleAdd}
          onClose={() => setIsAdding(false)}
        />
      )}
    </div>
  );
};
