import { Check } from "@medusajs/icons";
import { clx, Input, Text } from "@medusajs/ui";
import { useState } from "react";

type Option = { id?: string; label: string };

/** A list of categories to pick from, narrowed down by typing. */
export const CategoryOptions = ({
  options,
  value,
  isPending,
  isError,
  onSelect,
}: {
  options: Option[];
  value?: string;
  isPending: boolean;
  isError: boolean;
  onSelect: (id?: string) => void;
}) => {
  const [search, setSearch] = useState("");
  const matching = options.filter(({ label }) =>
    label.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <>
      <div className="border-b p-2">
        <Input
          size="small"
          type="search"
          autoFocus
          aria-label="Ангилал хайх"
          placeholder="Ангилал хайх"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="flex max-h-[320px] flex-col overflow-y-auto p-1">
        {matching.map(({ id, label }) => (
          <button
            key={id ?? "all"}
            type="button"
            aria-pressed={id === value}
            onClick={() => onSelect(id)}
            className="txt-compact-small hover:bg-ui-bg-component-hover focus-visible:bg-ui-bg-component-hover flex items-center gap-x-2 rounded-md px-2 py-1.5 text-left outline-none"
          >
            <Check className={clx("shrink-0", { invisible: id !== value })} />
            <span>{label}</span>
          </button>
        ))}
        {(isPending || isError || !matching.length) && (
          <Text size="small" className="text-ui-fg-subtle px-2 py-1.5">
            {isPending
              ? "Уншиж байна…"
              : isError
              ? "Ангиллыг ачаалж чадсангүй."
              : "Ийм ангилал олдсонгүй."}
          </Text>
        )}
      </div>
    </>
  );
};
