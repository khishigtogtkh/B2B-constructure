import { Hint, Label, Text } from "@medusajs/ui";
import { ReactNode } from "react";

/** A labelled input with an optional explanation and error below it. */
export const Field = ({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id?: string;
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col gap-y-2">
    <div>
      <div className="flex items-center gap-x-1">
        <Label htmlFor={id} size="small" weight="plus">
          {label}
        </Label>
        {optional && (
          <Text size="small" leading="compact" className="text-ui-fg-muted">
            (Заавал биш)
          </Text>
        )}
      </div>
      {hint && (
        <Text size="small" className="text-ui-fg-subtle">
          {hint}
        </Text>
      )}
    </div>
    {children}
    {error && <Hint variant="error">{error}</Hint>}
  </div>
);
