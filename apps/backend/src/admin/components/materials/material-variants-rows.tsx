import { Trash } from "@medusajs/icons";
import { Button, Hint, IconButton, Input, Table, toast } from "@medusajs/ui";
import { useState } from "react";
import type { Material } from "../../hooks/api/materials";
import { formatAmount } from "../../utils";
import type { SavedVariantRow } from "./material-form";
import { NumberInput } from "./number-input";

const SHOWN = 10;

const Head = ({ editing }: { editing?: boolean }) => (
  <Table.Header className="border-t-0">
    <Table.Row>
      <Table.HeaderCell className="w-1/4">Савлагаа, хэмжээ</Table.HeaderCell>
      <Table.HeaderCell>Код (SKU)</Table.HeaderCell>
      <Table.HeaderCell>Үнэ (₮)</Table.HeaderCell>
      <Table.HeaderCell>Агуулахад</Table.HeaderCell>
      <Table.HeaderCell title="Захиалсан ч хараахан аваагүй тоо">
        Нөөцөлсөн
      </Table.HeaderCell>
      {editing && <Table.HeaderCell />}
    </Table.Row>
  </Table.Header>
);

/** Every way the product is sold, with its price and stock. */
export const VariantsView = ({
  variants,
}: {
  variants: Material["variants"];
}) => {
  const [showsAll, setShowsAll] = useState(false);
  const shown = showsAll ? variants : variants.slice(0, SHOWN);

  return (
    <>
      <div className="overflow-x-auto">
        <Table className="min-w-[640px]">
          <Head />
          <Table.Body className="border-b-0">
            {shown.map(({ id, name, sku, price, stock, reserved }) => (
              <Table.Row key={id}>
                <Table.Cell className="text-ui-fg-base">{name}</Table.Cell>
                <Table.Cell>{sku ?? "-"}</Table.Cell>
                <Table.Cell className="text-ui-fg-base">
                  {price === null ? (
                    <span className="text-ui-fg-error">Үнэ оруулаагүй</span>
                  ) : (
                    formatAmount(price, "mnt")
                  )}
                </Table.Cell>
                <Table.Cell
                  className={
                    stock === null || stock > reserved
                      ? "text-ui-fg-base"
                      : "text-ui-fg-error"
                  }
                >
                  {stock?.toLocaleString("en-US") ?? "-"}
                </Table.Cell>
                <Table.Cell>{reserved.toLocaleString("en-US")}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      </div>
      {variants.length > SHOWN && (
        <div className="px-6 py-2">
          <Button
            type="button"
            size="small"
            variant="transparent"
            onClick={() => setShowsAll(!showsAll)}
          >
            {showsAll ? "Хураах" : `Бүгдийг харах (${variants.length})`}
          </Button>
        </div>
      )}
    </>
  );
};

/** The same rows to fill in. */
export const VariantsEdit = ({
  rows,
  errors,
  onChange,
}: {
  rows: SavedVariantRow[];
  /** By field and row key, such as "price-1". */
  errors: Record<string, string>;
  onChange: (rows: SavedVariantRow[]) => void;
}) => {
  const update = (key: number, patch: Partial<SavedVariantRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const remove = ({ key, saved }: SavedVariantRow) => {
    if (saved?.reserved) {
      toast.error(`«${saved.name}» хувилбарыг хасах боломжгүй`, {
        description: `Захиалсан ${saved.reserved} ширхэг хүлээгдэж байна.`,
      });
      return;
    }

    onChange(rows.filter((row) => row.key !== key));
  };

  const renderError = (field: "name" | "price" | "stock", key: number) =>
    errors[`${field}-${key}`] && (
      <Hint variant="error" className="mt-1">
        {errors[`${field}-${key}`]}
      </Hint>
    );

  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[720px]">
        <Head editing />
        <Table.Body className="border-b-0">
          {rows.map((row) => {
            const { key, name, price, stock, sku, saved } = row;

            return (
              <Table.Row key={key} className="hover:bg-ui-bg-base">
                <Table.Cell className="py-2 align-top">
                  <Input
                    size="small"
                    aria-label="Савлагаа, хэмжээ"
                    placeholder="25 кг / уут"
                    maxLength={100}
                    value={name}
                    onChange={(e) => update(key, { name: e.target.value })}
                  />
                  {renderError("name", key)}
                </Table.Cell>
                <Table.Cell className="py-2 align-top">
                  <Input
                    size="small"
                    aria-label="Код (SKU)"
                    placeholder={saved?.sku ?? "Автоматаар"}
                    maxLength={100}
                    value={sku}
                    onChange={(e) => update(key, { sku: e.target.value })}
                  />
                </Table.Cell>
                <Table.Cell className="py-2 align-top">
                  <NumberInput
                    size="small"
                    aria-label="Үнэ"
                    placeholder="30,000"
                    value={price}
                    onChange={(price) => update(key, { price })}
                  />
                  {renderError("price", key)}
                </Table.Cell>
                <Table.Cell className="py-2 align-top">
                  {saved && saved.stock === null ? (
                    <span className="flex h-7 items-center">-</span>
                  ) : (
                    <NumberInput
                      size="small"
                      aria-label="Агуулахад байгаа тоо"
                      placeholder="0"
                      value={stock}
                      onChange={(stock) => update(key, { stock })}
                    />
                  )}
                  {renderError("stock", key)}
                </Table.Cell>
                <Table.Cell className="py-2 align-top">
                  <span className="flex h-7 items-center">
                    {(saved?.reserved ?? 0).toLocaleString("en-US")}
                  </span>
                </Table.Cell>
                <Table.Cell className="w-px py-2 align-top">
                  {rows.length > 1 && (
                    <IconButton
                      type="button"
                      size="small"
                      variant="transparent"
                      aria-label={`${name || "Хувилбар"}: хасах`}
                      onClick={() => remove(row)}
                    >
                      <Trash />
                    </IconButton>
                  )}
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table>
    </div>
  );
};
