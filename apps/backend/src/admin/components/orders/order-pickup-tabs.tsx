import type { AdminOrder } from "@medusajs/framework/types";
import { ArrowUturnLeft } from "@medusajs/icons";
import {
  Alert,
  Button,
  Heading,
  Hint,
  StatusBadge,
  Table,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { ReactNode, useState } from "react";
import {
  useHandOver,
  usePrepareItems,
  useUndoPreparation,
} from "../../hooks/api/orders";
import { ActionMenu } from "../common";
import { NumberInput, toNumber } from "../materials/number-input";
import { ItemName } from "./order-items-tab";
import { Fulfillment, formatDateTime, OrderState } from "./order-state";

/** Items still to be taken out of the warehouse. All of them unless changed. */
const PrepareForm = ({
  orderId,
  state: { items, isPaid },
}: {
  orderId: string;
  state: OrderState;
}) => {
  const [changed, setChanged] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const { mutateAsync, isPending } = usePrepareItems(orderId);
  const prompt = usePrompt();

  const open = items
    .filter((item) => item.prepared < item.quantity)
    .map((item) => {
      const left = item.quantity - item.prepared;

      return { ...item, left, value: changed[item.id] ?? String(left) };
    });

  const handlePrepare = async () => {
    const tooMany = open.find(({ value, left }) => toNumber(value) > left);

    if (tooMany) {
      setError(
        `«${[tooMany.name, tooMany.variant]
          .filter(Boolean)
          .join(" · ")}»: хамгийн ихдээ ${tooMany.left}.`
      );
      return;
    }

    const chosen = open.filter(({ value }) => toNumber(value) > 0);

    if (!chosen.length) {
      setError("Гаргах тоогоо бичнэ үү.");
      return;
    }

    if (
      !isPaid &&
      !(await prompt({
        title: "Төлбөр ороогүй байна",
        description: "Төлөөгүй захиалгын барааг агуулахаас гаргах уу?",
        confirmText: "Гаргах",
        cancelText: "Болих",
      }))
    ) {
      return;
    }

    try {
      await mutateAsync(
        chosen.map(({ id, value, requires_shipping }) => ({
          id,
          quantity: toNumber(value),
          requires_shipping,
        }))
      );
      setChanged({});
      setError(undefined);
      toast.success("Бараа агуулахаас гарлаа");
    } catch (e) {
      toast.error("Гаргаж чадсангүй", { description: (e as Error).message });
    }
  };

  return (
    <div>
      <div className="px-6 py-4">
        <Heading level="h2">Агуулахаас гаргах бараа</Heading>
      </div>
      <div className="overflow-x-auto border-t">
        <Table>
          <Table.Header className="border-t-0">
            <Table.Row>
              <Table.HeaderCell>Бараа</Table.HeaderCell>
              <Table.HeaderCell className="hidden md:table-cell">
                Код
              </Table.HeaderCell>
              <Table.HeaderCell className="text-right">
                Захиалсан тоо
              </Table.HeaderCell>
              <Table.HeaderCell className="text-right">
                Гаргах тоо
              </Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body className="border-b-0">
            {open.map((item) => (
              <Table.Row key={item.id}>
                <Table.Cell>
                  <ItemName item={item} />
                </Table.Cell>
                <Table.Cell className="hidden md:table-cell">
                  {item.sku || "-"}
                </Table.Cell>
                <Table.Cell className="text-right">
                  {item.quantity}
                  {item.prepared > 0 && (
                    <div className="text-ui-fg-muted txt-compact-xsmall">
                      {item.prepared} гаргасан
                    </div>
                  )}
                </Table.Cell>
                <Table.Cell>
                  <div className="ml-auto w-[88px]">
                    <NumberInput
                      size="small"
                      className="text-right"
                      aria-label={`${item.name}: гаргах тоо`}
                      value={item.value}
                      onChange={(value) => {
                        setChanged((changed) => ({
                          ...changed,
                          [item.id]: value,
                        }));
                        setError(undefined);
                      }}
                    />
                  </div>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3 border-t px-6 py-4">
        {error && (
          <Hint variant="error" className="mr-auto" role="alert">
            {error}
          </Hint>
        )}
        <Button
          type="button"
          size="small"
          isLoading={isPending}
          onClick={handlePrepare}
        >
          Агуулахаас гаргасан
        </Button>
      </div>
    </div>
  );
};

/** Items taken out together, waiting for the customer or handed over. */
const PreparedItems = ({
  orderId,
  fulfillment: { id, created_at, delivered_at, items: prepared },
  state: { items, canHandOver },
}: {
  orderId: string;
  fulfillment: Fulfillment;
  state: OrderState;
}) => {
  const { mutateAsync: handOver, isPending } = useHandOver(orderId);
  const { mutateAsync: undo } = useUndoPreparation(orderId);
  const prompt = usePrompt();

  const handleHandOver = async () => {
    const isConfirmed = await prompt({
      title: "Худалдан авагч барааг авсан уу?",
      description: "Үүнийг буцаах боломжгүй.",
      confirmText: "Тийм, авсан",
      cancelText: "Болих",
      variant: "confirmation",
    });

    if (!isConfirmed) {
      return;
    }

    try {
      await handOver(id);
      toast.success("Барааг хүлээлгэж өглөө");
    } catch (e) {
      toast.error("Тэмдэглэж чадсангүй", {
        description: (e as Error).message,
      });
    }
  };

  const handleUndo = async () => {
    const isConfirmed = await prompt({
      title: "Барааг агуулахад буцаах уу?",
      description: "Үлдэгдэл буцаж нэмэгдэнэ.",
      confirmText: "Буцаах",
      cancelText: "Болих",
    });

    if (!isConfirmed) {
      return;
    }

    try {
      await undo(id);
      toast.success("Бараа агуулахад буцлаа");
    } catch (e) {
      toast.error("Буцааж чадсангүй", { description: (e as Error).message });
    }
  };

  return (
    <div className="px-6 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[220px] flex-1">
          <Heading level="h2">{delivered_at ? "Хүлээлгэж өгсөн бараа" : "Гаргасан бараа"}</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {delivered_at
              ? `${formatDateTime(delivered_at)}-д өгсөн`
              : `${formatDateTime(created_at)}-д гаргасан`}
          </Text>
        </div>
        <StatusBadge color={delivered_at ? "green" : "blue"}>
          {delivered_at ? "Өгсөн" : "Худалдан авагч ирээгүй"}
        </StatusBadge>
        {!delivered_at && (
          <>
            <Button
              type="button"
              size="small"
              isLoading={isPending}
              disabled={!canHandOver}
              onClick={handleHandOver}
            >
              Хүлээлгэж өгсөн
            </Button>
            <ActionMenu
              groups={[
                {
                  actions: [
                    {
                      icon: <ArrowUturnLeft />,
                      label: "Агуулахад буцаах",
                      onClick: handleUndo,
                    },
                  ],
                },
              ]}
            />
          </>
        )}
      </div>
      <ul className="txt-compact-small text-ui-fg-subtle mt-3 flex flex-col gap-y-2">
        {prepared.map((line) => {
          const item = items.find(({ id }) => id === line.line_item_id);

          return (
            <li key={line.id} className="flex gap-x-3">
              <span className="text-ui-fg-base w-10 shrink-0 text-right">
                {line.quantity} ×
              </span>
              <span className="min-w-0 break-words">
                {[item?.name, item?.variant].filter(Boolean).join(" · ") || "-"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const UnpaidWarning = ({
  state: { isPaid, canHandOver, isCanceled, isHandedOver },
}: {
  state: OrderState;
}) =>
  !canHandOver &&
  !isCanceled &&
  !isHandedOver && (
    <div className="px-6 py-4">
      <Alert variant="warning">
        {isPaid
          ? "Төлбөрийг буцаасан тул барааг хүлээлгэж өгөх боломжгүй."
          : "Төлбөр ороогүй тул барааг хүлээлгэж өгөх боломжгүй. Төлбөр орсон бол «Төлбөр» хуудсанд тэмдэглэнэ үү."}
      </Alert>
    </div>
  );

const Message = ({ children }: { children: ReactNode }) => (
  <Text size="small" className="text-ui-fg-subtle px-6 py-8 text-center">
    {children}
  </Text>
);

type TabProps = { order: AdminOrder; state: OrderState };

/** Taking the items out of the warehouse. */
export const OrderPrepareTab = ({ order, state }: TabProps) => {
  if (state.isCanceled) {
    return <Message>Захиалга цуцлагдсан тул гаргах бараа алга.</Message>;
  }

  if (state.isPrepared) {
    return (
      <Message>
        Бүх барааг агуулахаас гаргасан.
        {!state.isHandedOver &&
          " Буцаах бол «Хүлээлгэж өгөх» хуудасны ⋯ цэснээс буцаана."}
      </Message>
    );
  }

  return (
    <div className="divide-y">
      <UnpaidWarning state={state} />
      <PrepareForm orderId={order.id} state={state} />
    </div>
  );
};

/** Handing the prepared items to the customer. */
export const OrderHandoverTab = ({ order, state }: TabProps) => {
  if (!state.fulfillments.length) {
    return (
      <Message>
        {state.isCanceled
          ? "Захиалга цуцлагдсан тул өгөх бараа алга."
          : "Өгөх бараа алга. Эхлээд «Бараа гаргах» хуудсанд агуулахаас гаргана уу."}
      </Message>
    );
  }

  return (
    <div className="divide-y">
      <UnpaidWarning state={state} />
      {[...state.fulfillments]
        // What waits for the customer goes first
        .sort((a, b) => +Boolean(a.delivered_at) - +Boolean(b.delivered_at))
        .map((fulfillment) => (
          <PreparedItems
            key={fulfillment.id}
            orderId={order.id}
            fulfillment={fulfillment}
            state={state}
          />
        ))}
    </div>
  );
};
