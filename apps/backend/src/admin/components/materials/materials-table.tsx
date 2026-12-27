import { PencilSquare, Trash } from "@medusajs/icons";
import {
  Button,
  clx,
  Container,
  Heading,
  Input,
  Select,
  StatusBadge,
  Table,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { AdminMaterial } from "../../../api/admin/materials/list-materials";
import { cleanName } from "../../hooks/api/categories";
import { useDeleteMaterial, useMaterials } from "../../hooks/api/materials";
import { CategoryFilter } from "../categories/category-filter";
import { ActionMenu, Thumbnail } from "../common";
import { formatPrice } from "./format-price";
import { MaterialCreateModal } from "./material-create-modal";
import { STATUSES } from "./statuses";

const PAGE_SIZE = 20;
const ANY_STATUS = "any";
const NEWEST = "new";

const formatCategories = ({ categories }: AdminMaterial) =>
  categories.map(cleanName).join(", ");

/**
 * The product list. Stands in for the dashboard's own, which can't be filtered
 * by category and doesn't show the price or the stock. The filters are kept in
 * the address, so they are still there on the way back from a product.
 */
export const MaterialsTable = () => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const prompt = usePrompt();
  const { mutateAsync: deleteMaterial } = useDeleteMaterial();

  const q = params.get("q") ?? "";
  const categoryId = params.get("category_id") ?? undefined;
  const status = params.get("status") ?? undefined;
  const order = params.get("order") ?? NEWEST;
  const offset = Number(params.get("offset")) || 0;
  const isFiltered = Boolean(q || categoryId || status);

  const { data, isPending, isError } = useMaterials({
    limit: PAGE_SIZE,
    offset,
    order,
    ...(q && { q }),
    ...(categoryId && { category_id: categoryId }),
    ...(status && { status }),
  });
  const materials = data?.materials ?? [];
  const count = data?.count ?? 0;
  const pageIndex = Math.floor(offset / PAGE_SIZE);
  const pageCount = Math.max(Math.ceil(count / PAGE_SIZE), 1);

  const [search, setSearch] = useState(q);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => setSearch(q), [q]);
  useEffect(() => () => clearTimeout(searchTimer.current), []);

  /** Any change but the page itself starts over from the first page. */
  const update = (patch: Record<string, string | undefined>) =>
    setParams(
      (params) => {
        for (const [key, value] of Object.entries({
          offset: undefined,
          ...patch,
        })) {
          if (value) {
            params.set(key, value);
          } else {
            params.delete(key);
          }
        }

        return params;
      },
      { replace: true }
    );

  const goToPage = (index: number) =>
    update({ offset: index ? String(index * PAGE_SIZE) : undefined });

  const handleSearch = (value: string) => {
    setSearch(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => update({ q: value }), 300);
  };

  const handleClear = () => {
    clearTimeout(searchTimer.current);
    setSearch("");
    update({ q: undefined, category_id: undefined, status: undefined });
  };

  const handleDelete = async ({ id, title }: AdminMaterial) => {
    const isConfirmed = await prompt({
      title: `«${title}» барааг устгах уу?`,
      description:
        "Буцаах боломжгүй. Түр нуух бол барааг засаад «Ноорог» болгоно уу.",
      confirmText: "Устгах",
      cancelText: "Цуцлах",
    });

    if (!isConfirmed) {
      return;
    }

    try {
      await deleteMaterial(id);
      toast.success(`«${title}» устлаа`);

      // The last one of its page
      if (materials.length === 1 && pageIndex) {
        goToPage(pageIndex - 1);
      }
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const renderEmpty = () => {
    if (isPending) {
      return <Text size="small">Уншиж байна…</Text>;
    }

    if (isError) {
      return (
        <Text size="small" className="text-ui-fg-error">
          Барааны жагсаалтыг ачаалж чадсангүй.
        </Text>
      );
    }

    return (
      <>
        <Text size="small" className="text-ui-fg-subtle">
          {isFiltered
            ? "Тохирох бараа олдсонгүй."
            : "Бараа алга. «Үүсгэх» дарж нэмнэ үү."}
        </Text>
        {isFiltered && (
          <Button size="small" variant="secondary" onClick={handleClear}>
            Шүүлтүүр цэвэрлэх
          </Button>
        )}
      </>
    );
  };

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading>Бүтээгдэхүүн</Heading>
        <MaterialCreateModal />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryFilter
            value={categoryId}
            onChange={(category_id) => update({ category_id })}
          />
          <Select
            size="small"
            value={status ?? ANY_STATUS}
            onValueChange={(status) =>
              update({ status: status === ANY_STATUS ? undefined : status })
            }
          >
            <Select.Trigger aria-label="Төлөв" className="w-[160px]">
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              <Select.Item value={ANY_STATUS}>Төлөв: Бүгд</Select.Item>
              <Select.Item value="published">
                {STATUSES.published.label}
              </Select.Item>
              <Select.Item value="draft">{STATUSES.draft.label}</Select.Item>
            </Select.Content>
          </Select>
          {isFiltered && (
            <Button size="small" variant="transparent" onClick={handleClear}>
              Цэвэрлэх
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            size="small"
            type="search"
            className="w-[200px]"
            aria-label="Нэр, кодоор хайх"
            placeholder="Нэр, кодоор хайх"
            maxLength={200}
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
          <Select
            size="small"
            value={order}
            onValueChange={(order) =>
              update({ order: order === NEWEST ? undefined : order })
            }
          >
            <Select.Trigger aria-label="Эрэмбэ" className="w-[180px]">
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              <Select.Item value={NEWEST}>Сүүлд нэмсэн</Select.Item>
              <Select.Item value="title">Нэрээр</Select.Item>
              <Select.Item value="stock">Үлдэгдэл багаас</Select.Item>
            </Select.Content>
          </Select>
        </div>
      </div>
      {materials.length ? (
        <div className="overflow-x-auto">
          <Table>
            <Table.Header className="border-t-0">
              <Table.Row>
                <Table.HeaderCell>Бараа</Table.HeaderCell>
                <Table.HeaderCell>Ангилал</Table.HeaderCell>
                <Table.HeaderCell>Үнэ</Table.HeaderCell>
                <Table.HeaderCell>Үлдэгдэл</Table.HeaderCell>
                <Table.HeaderCell>Төлөв</Table.HeaderCell>
                <Table.HeaderCell />
              </Table.Row>
            </Table.Header>
            <Table.Body className="border-b-0">
              {materials.map((material) => (
                <Table.Row
                  key={material.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/products/${material.id}`)}
                >
                  <Table.Cell>
                    <div className="flex max-w-[280px] items-center gap-x-3">
                      <Thumbnail src={material.thumbnail} />
                      <Link
                        to={`/products/${material.id}`}
                        title={material.title}
                        className="truncate"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {material.title}
                      </Link>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <div
                      className={clx("max-w-[200px] truncate", {
                        "text-ui-fg-muted": !material.categories.length,
                      })}
                      title={formatCategories(material)}
                    >
                      {formatCategories(material) || "Ангилалгүй"}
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
                              to: `/products/${material.id}?edit=1`,
                            },
                          ],
                        },
                        {
                          actions: [
                            {
                              icon: <Trash />,
                              label: "Устгах",
                              onClick: () => handleDelete(material),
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
        <div className="flex h-[200px] flex-col items-center justify-center gap-y-3">
          {renderEmpty()}
        </div>
      )}
      <Table.Pagination
        count={count}
        pageSize={PAGE_SIZE}
        pageIndex={pageIndex}
        pageCount={pageCount}
        canPreviousPage={pageIndex > 0}
        canNextPage={pageIndex < pageCount - 1}
        previousPage={() => goToPage(pageIndex - 1)}
        nextPage={() => goToPage(pageIndex + 1)}
        translations={{
          of: "/",
          results: "бараа",
          pages: "хуудас",
          prev: "Өмнөх",
          next: "Дараах",
        }}
      />
    </Container>
  );
};
