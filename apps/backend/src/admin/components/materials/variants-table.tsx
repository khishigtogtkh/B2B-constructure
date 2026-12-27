import { Plus, Trash } from "@medusajs/icons";
import { Button, Hint, IconButton, Input, Table, Text } from "@medusajs/ui";
import { NumberInput } from "./number-input";
import { createVariantRow, VariantRow } from "./variants";

/** Every way the product is sold: a row for each, with its price and stock. */
export const VariantsTable = ({
  rows,
  errors,
  onChange,
}: {
  rows: VariantRow[];
  /** By field and row key, such as "price-1". */
  errors: Record<string, string>;
  onChange: (rows: VariantRow[]) => void;
}) => {
  const update = (key: number, patch: Partial<VariantRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const renderError = (field: "name" | "price", key: number) =>
    errors[`${field}-${key}`] && (
      <Hint variant="error" className="mt-1">
        {errors[`${field}-${key}`]}
      </Hint>
    );

  return (
    <div className="flex flex-col gap-y-4">
      <div className="shadow-elevation-card-rest overflow-x-auto rounded-lg">
        <Table className="min-w-[680px]">
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Савлагаа, хэмжээ</Table.HeaderCell>
              <Table.HeaderCell>Үнэ (₮)</Table.HeaderCell>
              <Table.HeaderCell>Агуулахад</Table.HeaderCell>
              <Table.HeaderCell>Код (SKU)</Table.HeaderCell>
              <Table.HeaderCell />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.map(({ key, name, price, stock, sku }) => (
              <Table.Row key={key}>
                <Table.Cell className="py-3 align-top">
                  <Input
                    aria-label="Савлагаа, хэмжээ"
                    placeholder="25 кг / уут"
                    value={name}
                    onChange={(e) => update(key, { name: e.target.value })}
                  />
                  {renderError("name", key)}
                </Table.Cell>
                <Table.Cell className="py-3 align-top">
                  <NumberInput
                    aria-label="Үнэ"
                    placeholder="30,000"
                    value={price}
                    onChange={(price) => update(key, { price })}
                  />
                  {renderError("price", key)}
                </Table.Cell>
                <Table.Cell className="py-3 align-top">
                  <NumberInput
                    aria-label="Агуулахад байгаа тоо"
                    placeholder="0"
                    value={stock}
                    onChange={(stock) => update(key, { stock })}
                  />
                </Table.Cell>
                <Table.Cell className="py-3 align-top">
                  <Input
                    aria-label="Код (SKU)"
                    placeholder="Автоматаар"
                    value={sku}
                    onChange={(e) => update(key, { sku: e.target.value })}
                  />
                </Table.Cell>
                <Table.Cell className="py-3 align-top">
                  {rows.length > 1 && (
                    <IconButton
                      type="button"
                      variant="transparent"
                      aria-label="Хувилбар хасах"
                      onClick={() =>
                        onChange(rows.filter((row) => row.key !== key))
                      }
                    >
                      <Trash />
                    </IconButton>
                  )}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      </div>
      <div className="flex items-center gap-x-3">
        <Button
          type="button"
          size="small"
          variant="secondary"
          onClick={() => onChange([...rows, createVariantRow()])}
        >
          <Plus />
          Хувилбар нэмэх
        </Button>
        <Text size="small" className="text-ui-fg-subtle">
          Өөр савлагаа, хэмжээтэй бол нэмнэ.
        </Text>
      </div>
    </div>
  );
};
