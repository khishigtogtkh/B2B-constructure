import { Plus, Trash } from "@medusajs/icons";
import { Button, Hint, IconButton, Input, Table } from "@medusajs/ui";
import { createSpecRow, SPEC_EXAMPLES, SpecRow } from "./specs";

/** Facts about the product, shown under "Үзүүлэлтүүд" in the store. */
export const SpecsTable = ({
  rows,
  errors,
  onChange,
}: {
  rows: SpecRow[];
  /** By row key, such as "spec-1". */
  errors: Record<string, string>;
  onChange: (rows: SpecRow[]) => void;
}) => {
  const update = (key: number, patch: Partial<SpecRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  return (
    <div className="flex flex-col gap-y-4">
      {rows.length > 0 && (
        <div className="shadow-elevation-card-rest overflow-x-auto rounded-lg">
          <Table className="min-w-[480px]">
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>Үзүүлэлт</Table.HeaderCell>
                <Table.HeaderCell>Утга</Table.HeaderCell>
                <Table.HeaderCell />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {rows.map(({ key, name, value }) => (
                <Table.Row key={key}>
                  <Table.Cell className="py-3 align-top">
                    <Input
                      aria-label="Үзүүлэлтийн нэр"
                      placeholder="Хатах хугацаа"
                      maxLength={100}
                      value={name}
                      onChange={(e) => update(key, { name: e.target.value })}
                    />
                    {errors[`spec-${key}`] && (
                      <Hint variant="error" className="mt-1">
                        {errors[`spec-${key}`]}
                      </Hint>
                    )}
                  </Table.Cell>
                  <Table.Cell className="py-3 align-top">
                    <Input
                      aria-label={`${name || "Үзүүлэлт"}: утга`}
                      placeholder={
                        SPEC_EXAMPLES[name] && `Жишээ: ${SPEC_EXAMPLES[name]}`
                      }
                      maxLength={500}
                      value={value}
                      onChange={(e) => update(key, { value: e.target.value })}
                    />
                  </Table.Cell>
                  <Table.Cell className="w-px py-3 align-top">
                    <IconButton
                      type="button"
                      variant="transparent"
                      aria-label="Үзүүлэлт хасах"
                      onClick={() =>
                        onChange(rows.filter((row) => row.key !== key))
                      }
                    >
                      <Trash />
                    </IconButton>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </div>
      )}
      <div>
        <Button
          type="button"
          size="small"
          variant="secondary"
          disabled={rows.length >= 50}
          onClick={() => onChange([...rows, createSpecRow()])}
        >
          <Plus />
          Үзүүлэлт нэмэх
        </Button>
      </div>
    </div>
  );
};
