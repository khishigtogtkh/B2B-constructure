import { PencilSquare, Photo } from "@medusajs/icons";
import {
  Button,
  Container,
  Heading,
  Hint,
  Input,
  StatusBadge,
  Table,
  Text,
  toast,
} from "@medusajs/ui";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useStockItem, useUpdateStock } from "../../hooks/api/stock";
import { useUnsavedChanges } from "../../hooks/use-unsaved-changes";
import { DetailRow } from "../common";
import { NumberInput, toNumber } from "../materials/number-input";

type StockForm = {
  sku: string;
  stock: string;
  /** What the stock was when the admin started to change it. */
  previousStock: number;
};

/**
 * What the warehouse has of one variant, in one table like the product's page.
 * Stands in for the separate sections of the dashboard's own page.
 */
export const StockPage = ({ id }: { id: string }) => {
  const { data, error } = useStockItem(id);
  const { mutateAsync: save, isPending: isSaving } = useUpdateStock(id);
  const [form, setForm] = useState<StockForm>();
  const [saveError, setSaveError] = useState("");
  const item = data?.item;
  const isDirty = Boolean(
    form &&
      item &&
      (form.sku !== (item.sku ?? "") ||
        toNumber(form.stock) !== form.previousStock)
  );
  const askToLeave = useUnsavedChanges(isDirty);

  if (!item) {
    return (
      <Container className="flex h-[200px] items-center justify-center">
        <Text
          size="small"
          className={error ? "text-ui-fg-error" : "text-ui-fg-subtle"}
        >
          {error ? error.message : "Уншиж байна…"}
        </Text>
      </Container>
    );
  }

  const { variants, reserved, orders } = item;
  const [variant] = variants;
  const thumbnail = variant?.product.thumbnail;
  const stock = form ? toNumber(form.stock) : item.stock;
  const available = stock - reserved;
  const stockError =
    form && stock !== form.previousStock && stock < reserved
      ? `${reserved.toLocaleString("en-US")}-аас бага байж болохгүй.`
      : "";

  const startEditing = () => {
    setForm({
      sku: item.sku ?? "",
      stock: String(item.stock),
      previousStock: item.stock,
    });
    setSaveError("");
  };

  const update = (patch: Partial<StockForm>) => {
    setForm((form) => form && { ...form, ...patch });
    setSaveError("");
  };

  const handleCancel = async () => {
    if (!isDirty || (await askToLeave())) {
      setForm(undefined);
    }
  };

  const handleSave = async () => {
    if (!form || stockError || isSaving) {
      return;
    }

    try {
      await save({
        sku: form.sku.trim() || undefined,
        // Left out when unchanged, not to undo what was handed over meanwhile
        ...(stock === form.previousStock
          ? {}
          : { stock, previous_stock: form.previousStock }),
      });
      setForm(undefined);
      toast.success("Үлдэгдэл хадгалагдлаа");
    } catch (e) {
      setSaveError((e as Error).message);
    }
  };

  return (
    <Container className="divide-y p-0" data-stock-page>
      <div className="flex flex-wrap items-center gap-4 px-6 py-4">
        <div className="bg-ui-bg-component shadow-elevation-card-rest flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md">
          {thumbnail ? (
            <img src={thumbnail} alt="" className="size-full object-cover" />
          ) : (
            <Photo className="text-ui-fg-subtle" />
          )}
        </div>
        <div className="min-w-[180px] flex-1">
          <Heading className="break-words">
            {variant?.product.title ?? item.title ?? item.sku}
          </Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {item.location.name}
          </Text>
        </div>
        {!form && (
          <>
            <StatusBadge color={available > 0 ? "green" : "red"}>
              {available > 0 ? "Үлдэгдэлтэй" : "Дууссан"}
            </StatusBadge>
            <Button
              type="button"
              size="small"
              variant="secondary"
              onClick={startEditing}
            >
              <PencilSquare />
              Засварлах
            </Button>
          </>
        )}
      </div>
      <div className="overflow-x-auto">
        <Table className="min-w-[640px]">
          <Table.Header className="border-t-0">
            <Table.Row>
              <Table.HeaderCell className="w-1/4">
                Савлагаа, хэмжээ
              </Table.HeaderCell>
              <Table.HeaderCell>Код (SKU)</Table.HeaderCell>
              <Table.HeaderCell>Агуулахад</Table.HeaderCell>
              <Table.HeaderCell title="Захиалсан ч хараахан аваагүй тоо">
                Нөөцөлсөн
              </Table.HeaderCell>
              <Table.HeaderCell title="Агуулахад байгаагаас нөөцөлснийг хассан тоо">
                Зарах боломжтой
              </Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body className="border-b-0">
            <Table.Row className="hover:bg-ui-bg-base">
              <Table.Cell className="text-ui-fg-base">
                {variants.length === 1 ? variant.name : item.title ?? "-"}
              </Table.Cell>
              <Table.Cell className={form && "py-2"}>
                {form ? (
                  <Input
                    size="small"
                    aria-label="Код (SKU)"
                    placeholder={item.sku ?? ""}
                    maxLength={100}
                    value={form.sku}
                    onChange={(e) => update({ sku: e.target.value })}
                    onKeyDown={(e) => e.key === "Enter" && handleSave()}
                  />
                ) : (
                  item.sku ?? "-"
                )}
              </Table.Cell>
              <Table.Cell className={form ? "py-2" : "text-ui-fg-base"}>
                {form ? (
                  <>
                    <NumberInput
                      autoFocus
                      size="small"
                      aria-label="Агуулахад байгаа нийт тоо"
                      placeholder="0"
                      value={form.stock}
                      onChange={(stock) => update({ stock })}
                      onKeyDown={(e) => e.key === "Enter" && handleSave()}
                    />
                    {stockError && (
                      <Hint variant="error" className="mt-1">
                        {stockError}
                      </Hint>
                    )}
                  </>
                ) : (
                  stock.toLocaleString("en-US")
                )}
              </Table.Cell>
              <Table.Cell>{reserved.toLocaleString("en-US")}</Table.Cell>
              <Table.Cell
                className={
                  available > 0 ? "text-ui-fg-base" : "text-ui-fg-error"
                }
              >
                {available.toLocaleString("en-US")}
              </Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table>
      </div>
      {variants.length > 0 && (
        <DetailRow label="Бараа">
          <div className="flex flex-col items-start gap-y-2">
            {variants.map(({ id, name, product }) => (
              <Link
                key={id}
                to={`/products/${product.id}`}
                className="text-ui-fg-interactive break-words"
              >
                {variants.length === 1
                  ? product.title
                  : `${product.title} · ${name}`}
              </Link>
            ))}
          </div>
        </DetailRow>
      )}
      {orders.length > 0 && (
        <DetailRow label="Нөөцөлсөн захиалга">
          <div className="flex flex-col gap-y-2">
            {orders.map(({ id, display_id, buyer, quantity }) => (
              <div key={id} className="flex flex-wrap gap-x-3">
                <Link to={`/orders/${id}`} className="text-ui-fg-interactive">
                  Захиалга #{display_id}
                </Link>
                {buyer && (
                  <span className="text-ui-fg-subtle break-words">{buyer}</span>
                )}
                <span>{quantity.toLocaleString("en-US")} ширхэг</span>
              </div>
            ))}
          </div>
        </DetailRow>
      )}
      {form && (
        <div className="bg-ui-bg-base sticky bottom-0 flex flex-wrap items-center justify-end gap-2 rounded-b-lg px-6 py-4">
          {saveError && (
            <Hint variant="error" className="mr-auto" role="alert">
              {saveError}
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
  );
};
