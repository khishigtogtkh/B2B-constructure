import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types";
import { ArrowDownTray } from "@medusajs/icons";
import { Badge, Button, Container, Heading, Text, toast } from "@medusajs/ui";
import { useState } from "react";
import type { InvoiceDetails } from "../../utils/invoice/details";

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" })
    .format(new Date(value))
    .replace(/-/g, ".");

const OrderInvoiceWidget = ({ data: order }: DetailWidgetProps<AdminOrder>) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const invoice = order.metadata?.invoice as InvoiceDetails | undefined;

  // Orders that weren't placed by a company in the store have no invoice
  if (!invoice) {
    return null;
  }

  const number = `INV-${order.display_id}`;
  const isPaid = order.payment_status === "captured";
  const isCanceled = order.status === "canceled";
  const isOverdue =
    !isPaid && !isCanceled && new Date(invoice.due_at) < new Date();

  const handleDownload = async () => {
    setIsDownloading(true);

    try {
      const response = await fetch(`/admin/orders/${order.id}/invoice`, {
        credentials: "include",
      });

      if (!response.ok) {
        const { message } = await response.json().catch(() => ({}));
        throw new Error(message);
      }

      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `${number}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error("Нэхэмжлэх татаж чадсангүй", {
        description: (error as Error).message,
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const rows = [
    ["Байгууллага", invoice.buyer.name],
    ["Регистр", invoice.buyer.registration_number],
    ["Хариуцсан хүн", invoice.buyer.contact_name],
    ["Утас", invoice.buyer.phone],
    ["Төлөх хугацаа", formatDate(invoice.due_at)],
    ...(order.metadata?.notes
      ? [["Тэмдэглэл", String(order.metadata.notes)]]
      : []),
  ];

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Нэхэмжлэх {number}</Heading>
        {isCanceled ? (
          <Badge size="2xsmall">Цуцлагдсан</Badge>
        ) : isPaid ? (
          <Badge size="2xsmall" color="green">
            Төлсөн
          </Badge>
        ) : isOverdue ? (
          <Badge size="2xsmall" color="red">
            Хугацаа хэтэрсэн
          </Badge>
        ) : (
          <Badge size="2xsmall" color="orange">
            Төлбөр хүлээгдэж байна
          </Badge>
        )}
      </div>
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-2 gap-2 px-6 py-3">
          <Text size="small" weight="plus" className="text-ui-fg-subtle">
            {label}
          </Text>
          <Text size="small" className="whitespace-pre-line break-words">
            {value || "-"}
          </Text>
        </div>
      ))}
      <div className="px-6 py-4">
        <Button
          variant="secondary"
          size="small"
          className="w-full"
          isLoading={isDownloading}
          onClick={handleDownload}
        >
          <ArrowDownTray />
          Нэхэмжлэх татах (PDF)
        </Button>
      </div>
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "order.details.side",
});

export default OrderInvoiceWidget;
