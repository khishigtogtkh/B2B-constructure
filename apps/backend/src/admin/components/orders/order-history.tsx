import type { AdminOrder } from "@medusajs/framework/types";
import { Button, Heading, Hint, Text, Textarea } from "@medusajs/ui";
import { FormEvent, useState } from "react";
import { useCreateOrderNote, useOrderNotes } from "../../hooks/api/orders";
import { formatAmount } from "../../utils";
import { Fulfillment, formatDateTime, readOrder } from "./order-state";

type Event = { key: string; at: string; title: string; text?: string };

const listEvents = (order: AdminOrder): Event[] => {
  const { payments } = readOrder(order);
  const events: (Omit<Event, "at"> & { at?: string | Date | null })[] = [
    { key: "created", at: order.created_at, title: "Захиалга үүссэн" },
    ...payments.flatMap((payment) => [
      {
        key: `${payment.id}-paid`,
        at: payment.captured_at,
        title: `Төлбөр орсон гэж тэмдэглэсэн: ${formatAmount(
          payment.amount,
          order.currency_code
        )}`,
      },
      ...(payment.refunds ?? []).map((refund) => ({
        key: refund.id,
        at: refund.created_at,
        title: `Буцаалт бүртгэсэн: ${formatAmount(
          refund.amount ?? 0,
          order.currency_code
        )}`,
      })),
    ]),
    ...((order.fulfillments ?? []) as Fulfillment[]).flatMap((fulfillment) => [
      {
        key: `${fulfillment.id}-prepared`,
        at: fulfillment.created_at,
        title: "Барааг агуулахаас гаргасан",
      },
      {
        key: `${fulfillment.id}-canceled`,
        at: fulfillment.canceled_at,
        title: "Гаргасан барааг агуулахад буцаасан",
      },
      {
        key: `${fulfillment.id}-handed-over`,
        at: fulfillment.delivered_at,
        title: "Барааг хүлээлгэж өгсөн",
      },
    ]),
    {
      key: "canceled",
      // Loaded, but left out of its type
      at: (order as { canceled_at?: string | null }).canceled_at,
      title: "Захиалга цуцалсан",
    },
  ];

  return events.flatMap(({ at, ...event }) =>
    at ? [{ ...event, at: String(at) }] : []
  );
};

/** What happened to an order and when, along with the staff's own notes. */
export const OrderHistory = ({ order }: { order: AdminOrder }) => {
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const { data, isError } = useOrderNotes(order.id);
  const { mutateAsync, isPending } = useCreateOrderNote(order.id);

  const events = [
    ...listEvents(order),
    ...(data?.notes ?? []).map(
      (note): Event => ({
        key: note.id,
        at: note.created_at,
        title: ["Тэмдэглэл", note.author].filter(Boolean).join(" · "),
        text: note.text,
      })
    ),
  ].sort((a, b) => +new Date(b.at) - +new Date(a.at));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!text.trim()) {
      setError("Тэмдэглэлээ бичнэ үү.");
      return;
    }

    try {
      await mutateAsync(text.trim());
      setText("");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="flex flex-col gap-y-4 px-6 py-4">
      <Heading level="h2">Түүх</Heading>
      <form onSubmit={handleSubmit}>
        <div className="flex flex-col items-end gap-2 md:flex-row md:items-start">
          <div className="w-full flex-1">
            <Textarea
              aria-label="Дотоод тэмдэглэл"
              placeholder="Дотоод тэмдэглэл. Худалдан авагчид харагдахгүй."
              rows={2}
              maxLength={2000}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError(undefined);
              }}
            />
          </div>
          <Button
            type="submit"
            size="small"
            variant="secondary"
            isLoading={isPending}
          >
            Нэмэх
          </Button>
        </div>
        {error && (
          <Hint variant="error" className="mt-1">
            {error}
          </Hint>
        )}
      </form>
      {isError && (
        <Hint variant="error">Тэмдэглэлүүдийг ачаалж чадсангүй.</Hint>
      )}
      <ol className="flex flex-col gap-y-3">
        {events.map(({ key, at, title, text }) => (
          <li
            key={key}
            className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-[140px_minmax(0,1fr)]"
          >
            <Text size="small" className="text-ui-fg-muted">
              {formatDateTime(at)}
            </Text>
            <div className="min-w-0">
              <Text size="small" className={text ? "text-ui-fg-subtle" : ""}>
                {title}
              </Text>
              {text && (
                <Text size="small" className="whitespace-pre-line break-words">
                  {text}
                </Text>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};
