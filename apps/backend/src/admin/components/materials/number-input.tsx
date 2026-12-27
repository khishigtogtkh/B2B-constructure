import { Input } from "@medusajs/ui";
import { ComponentProps } from "react";

export const toNumber = (digits: string) => Number(digits || 0);

export const formatNumber = (value: number | string) =>
  String(value).replace(/\B(?=(\d{3})+$)/g, ",");

/** Takes whole numbers only, and groups them the way prices are written. */
export const NumberInput = ({
  value,
  onChange,
  ...props
}: Omit<ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  value: string;
  onChange: (digits: string) => void;
}) => (
  <Input
    {...props}
    inputMode="numeric"
    autoComplete="off"
    value={formatNumber(value)}
    onChange={(e) =>
      onChange(
        e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 12)
      )
    }
  />
);
