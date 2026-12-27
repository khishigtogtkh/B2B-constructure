import type { AdminOrder } from "@medusajs/framework/types";
import { ArrowRightMini, CheckCircleSolid, XCircle } from "@medusajs/icons";
import {
  Button,
  Container,
  Heading,
  StatusBadge,
  Tabs,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { useSearchParams } from "react-router-dom";
import { useCancelOrder } from "../../hooks/api/orders";
import { formatAmount } from "../../utils";
import { ActionMenu } from "../common";
import { OrderItemsTab } from "./order-items-tab";
import { OrderPaymentTab } from "./order-payment-tab";
import { OrderHandoverTab, OrderPrepareTab } from "./order-pickup-tabs";
import { formatDateTime, OrderState, OrderTab, readOrder } from "./order-state";

const TABS: OrderTab[] = ["order", "payment", "prepare", "handover"];

/** The steps of an order, each of which opens its own page. */
const listSteps = ({ items, isPaid, isPrepared, isHandedOver }: OrderState) => {
  const count = (key: "quantity" | "prepared" | "handed_over") =>
    items.reduce((sum, item) => sum + item[key], 0);
  const partly = (done: number) =>
    done > 0 && done < count("quantity") ? ` ${done}/${count("quantity")}` : "";

  return [
    { id: "order", label: "Захиалга", isDone: true },
    { id: "payment", label: isPaid ? "Төлсөн" : "Төлбөр", isDone: isPaid },
    {
      id: "prepare",
      label: `${isPrepared ? "Гаргасан" : "Бараа гаргах"}${partly(
        count("prepared")
      )}`,
      isDone: isPrepared,
    },
    {
      id: "handover",
      label: `${isHandedOver ? "Өгсөн" : "Хүлээлгэж өгөх"}${partly(
        count("handed_over")
      )}`,
      isDone: isHandedOver,
    },
  ];
};

/**
 * An order, a page for each of its steps, under a heading that always shows how
 * far it has come and what to do next. Stands in for the dashboard's sections.
 */
export const OrderPage = ({ order }: { order: AdminOrder }) => {
  const [params, setParams] = useSearchParams();
  const { mutateAsync: cancelOrder } = useCancelOrder();
  const prompt = usePrompt();
  const state = readOrder(order);
  const { invoice, fulfillments, isCanceled, isOverdue, isPaid, next } = state;
  // Kept in the address, so a page can be linked to and gone back from
  const tab = TABS.find((id) => id === params.get("tab")) ?? "order";
  const steps = listSteps(state);
  const current = steps.findIndex(({ isDone }) => !isDone);
  const buyer = [
    invoice?.buyer.name ?? order.email,
    invoice?.buyer.phone,
    formatDateTime(order.created_at),
  ];

  const openTab = (tab: OrderTab) =>
    setParams((params) => {
      if (tab === "order") {
        params.delete("tab");
      } else {
        params.set("tab", tab);
      }

      return params;
    });

  const handleCancel = async () => {
    if (fulfillments.length) {
      toast.error("Бараа нь агуулахаас гарсан тул цуцлах боломжгүй", {
        description: fulfillments.some(({ delivered_at }) => delivered_at)
          ? "Худалдан авагч барааг аваад явсан."
          : "Эхлээд «Хүлээлгэж өгөх» хуудасны ⋯ цэснээс барааг агуулахад буцаана уу.",
      });
      return;
    }

    const isConfirmed = await prompt({
      title: `Захиалга #${order.display_id}-г цуцлах уу?`,
      description: isPaid
        ? `Буцаах боломжгүй. Систем буцаалтыг зөвхөн бүртгэнэ, ${formatAmount(
            state.total,
            order.currency_code
          )}-г банкаараа өөрөө буцааж шилжүүлнэ.`
        : "Буцаах боломжгүй. Нөөцөлсөн бараа буцаж зарагдах боломжтой болно.",
      confirmText: "Захиалга цуцлах",
      cancelText: "Болих",
    });

    if (!isConfirmed) {
      return;
    }

    try {
      await cancelOrder(order);
      toast.success(`Захиалга #${order.display_id} цуцлагдлаа`);
    } catch (e) {
      toast.error("Цуцалж чадсангүй", { description: (e as Error).message });
    }
  };

  return (
    <Container className="divide-y p-0" data-order-page>
      <div className="flex flex-wrap items-center gap-4 px-6 py-4">
        <div className="min-w-[220px] flex-1">
          <Heading>Захиалга #{order.display_id}</Heading>
          <Text size="small" className="text-ui-fg-subtle break-words">
            {buyer.filter(Boolean).join(" · ")}
          </Text>
        </div>
        <span className="txt-compact-large-plus whitespace-nowrap">
          {formatAmount(state.total, order.currency_code)}
        </span>
        {isCanceled ? (
          <StatusBadge color="grey">Цуцалсан</StatusBadge>
        ) : isOverdue ? (
          <StatusBadge color="red">Төлөх хугацаа хэтэрсэн</StatusBadge>
        ) : (
          !next && <StatusBadge color="green">Дууссан</StatusBadge>
        )}
        {next && next.tab !== tab && (
          <Button type="button" size="small" onClick={() => openTab(next.tab)}>
            {next.label}
          </Button>
        )}
        {!isCanceled && !state.isHandedOver && (
          <ActionMenu
            groups={[
              {
                actions: [
                  {
                    icon: <XCircle />,
                    label: "Захиалга цуцлах",
                    onClick: handleCancel,
                  },
                ],
              },
            ]}
          />
        )}
      </div>
      <Tabs value={tab} onValueChange={(tab) => openTab(tab as OrderTab)}>
        <div className="overflow-x-auto border-b px-6 py-3">
          <Tabs.List className="w-max" aria-label="Захиалгын алхам">
            {steps.map(({ id, label, isDone }, index) => {
              const isCurrent = index === current && !isCanceled;

              return (
                <Tabs.Trigger
                  key={id}
                  value={id}
                  aria-current={isCurrent ? "step" : undefined}
                  className="gap-x-1.5"
                >
                  {isDone ? (
                    <CheckCircleSolid className="text-ui-tag-green-icon" />
                  ) : (
                    isCurrent && (
                      <ArrowRightMini className="text-ui-fg-interactive" />
                    )
                  )}
                  {label}
                </Tabs.Trigger>
              );
            })}
          </Tabs.List>
        </div>
        <Tabs.Content value="order">
          <OrderItemsTab order={order} state={state} />
        </Tabs.Content>
        <Tabs.Content value="payment">
          <OrderPaymentTab order={order} state={state} />
        </Tabs.Content>
        <Tabs.Content value="prepare">
          <OrderPrepareTab order={order} state={state} />
        </Tabs.Content>
        <Tabs.Content value="handover">
          <OrderHandoverTab order={order} state={state} />
        </Tabs.Content>
      </Tabs>
    </Container>
  );
};
