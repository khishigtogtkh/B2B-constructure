import type { AdminOrder } from "@medusajs/framework/types";
import { Table } from "@medusajs/ui";
import { ReactNode } from "react";
import { formatAmount } from "../../utils";
import { DetailRow, Thumbnail } from "../common";
import { OrderHistory } from "./order-history";
import type { OrderState } from "./order-state";

/** What was ordered, by whom, and what has happened since. */
export const OrderItemsTab = ({
  order,
  state: { items, invoice, total },
}: {
  order: AdminOrder;
  state: OrderState;
}) => {
  const buyer = invoice?.buyer;
  const customer = order.customer;
  const rows: [string, ReactNode][] = [
    ["Байгууллага", buyer?.name],
    ["Регистр", buyer?.registration_number],
    [
      "Хариуцсан хүн",
      buyer?.contact_name ||
        [customer?.last_name, customer?.first_name].filter(Boolean).join(" "),
    ],
    [
      "Утас",
      (buyer?.phone || customer?.phone) && (
        <a
          href={`tel:${buyer?.phone || customer?.phone}`}
          className="text-ui-fg-interactive"
        >
          {buyer?.phone || customer?.phone}
        </a>
      ),
    ],
    ["Имэйл", buyer?.email || order.email],
    ["Хаяг", buyer?.address],
    [
      "Худалдан авагчийн тэмдэглэл",
      Boolean(order.metadata?.notes) && (
        <span className="whitespace-pre-line break-words">
          {String(order.metadata?.notes)}
        </span>
      ),
    ],
  ];

  return (
    <div className="divide-y">
      <div className="overflow-x-auto">
        <Table>
          <Table.Header className="border-t-0">
            <Table.Row>
              <Table.HeaderCell>Бараа</Table.HeaderCell>
              <Table.HeaderCell>Код</Table.HeaderCell>
              <Table.HeaderCell className="text-right">Тоо</Table.HeaderCell>
              <Table.HeaderCell className="text-right">
                Нэгж үнэ
              </Table.HeaderCell>
              <Table.HeaderCell className="text-right">Дүн</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body className="border-b-0">
            {items.map((item) => (
              <Table.Row key={item.id}>
                <Table.Cell>
                  <ItemName item={item} />
                </Table.Cell>
                <Table.Cell>{item.sku || "-"}</Table.Cell>
                <Table.Cell className="text-right">{item.quantity}</Table.Cell>
                <Table.Cell className="whitespace-nowrap text-right">
                  {formatAmount(item.unit_price, order.currency_code)}
                </Table.Cell>
                <Table.Cell className="whitespace-nowrap text-right">
                  {formatAmount(
                    item.unit_price * item.quantity,
                    order.currency_code
                  )}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      </div>
      <div className="txt-compact-small flex flex-col items-end gap-y-2 px-6 py-4">
        {order.discount_total > 0 && (
          <span className="text-ui-fg-subtle">
            Хямдрал: {formatAmount(-order.discount_total, order.currency_code)}
          </span>
        )}
        {order.shipping_total > 0 && (
          <span className="text-ui-fg-subtle">
            Хүргэлт: {formatAmount(order.shipping_total, order.currency_code)}
          </span>
        )}
        <span className="txt-compact-medium-plus">
          Нийт: {formatAmount(total, order.currency_code)}
        </span>
      </div>
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <DetailRow key={label} label={label}>
            {value}
          </DetailRow>
        ))}
      <OrderHistory order={order} />
    </div>
  );
};

/** A product and which variant of it. */
export const ItemName = ({
  item: { name, variant, thumbnail },
}: {
  item: OrderState["items"][number];
}) => (
  <div className="flex min-w-[130px] max-w-[420px] items-center gap-x-3 py-2">
    <Thumbnail src={thumbnail} />
    <div className="min-w-0">
      <div className="text-ui-fg-base truncate" title={name}>
        {name}
      </div>
      {variant && (
        <div className="text-ui-fg-muted truncate" title={variant}>
          {variant}
        </div>
      )}
    </div>
  </div>
);
