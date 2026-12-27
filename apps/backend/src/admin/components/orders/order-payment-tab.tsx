import type { AdminOrder } from "@medusajs/framework/types";
import { ArrowDownTray } from "@medusajs/icons";
import { Button, StatusBadge, Text, toast, usePrompt } from "@medusajs/ui";
import { useState } from "react";
import { useMarkAsPaid } from "../../hooks/api/orders";
import { formatAmount } from "../../utils";
import { DetailRow } from "../common";
import { formatDate, formatDateTime, OrderState } from "./order-state";

const downloadInvoice = async (orderId: string, number: string) => {
  const response = await fetch(`/admin/orders/${orderId}/invoice`, {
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
};

/** The invoice, and whether it is paid. */
export const OrderPaymentTab = ({
  order,
  state: {
    invoice,
    number,
    total: amountDue,
    payments,
    openPayment,
    paidAt,
    isPaid,
    isCanceled,
    isOverdue,
  },
}: {
  order: AdminOrder;
  state: OrderState;
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const { mutateAsync: markAsPaid, isPending } = useMarkAsPaid();
  const prompt = usePrompt();

  const total = formatAmount(amountDue, order.currency_code);
  const refunded = payments
    .flatMap(({ refunds }) => refunds ?? [])
    .reduce((sum, { amount }) => sum + Number(amount ?? 0), 0);

  const handleDownload = async () => {
    setIsDownloading(true);

    try {
      await downloadInvoice(order.id, number);
    } catch (e) {
      toast.error("Нэхэмжлэх татаж чадсангүй", {
        description: (e as Error).message,
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePaid = async () => {
    if (!openPayment) {
      return;
    }

    const isConfirmed = await prompt({
      title: "Төлбөр төлсөн үү?",
      description: "",
      confirmText: "Тийм",
      cancelText: "Үгүй",
      variant: "confirmation",
    });

    if (!isConfirmed) {
      return;
    }

    try {
      await markAsPaid(openPayment.id);
      toast.success("Төлбөр орсон гэж тэмдэглэлээ");
    } catch (e) {
      toast.error("Тэмдэглэж чадсангүй", {
        description: (e as Error).message,
      });
    }
  };

  return (
    <div className="divide-y">
      {invoice && (
        <>
          <DetailRow label="Нэхэмжлэх">
            <div className="flex flex-wrap items-center gap-3">
              {number}
              <Button
                type="button"
                size="small"
                variant="secondary"
                isLoading={isDownloading}
                onClick={handleDownload}
              >
                <ArrowDownTray />
                PDF татах
              </Button>
            </div>
          </DetailRow>
          <DetailRow label="Төлөх хугацаа">
            <span className={isOverdue ? "text-ui-fg-error" : undefined}>
              {formatDate(invoice.due_at)}
              {isOverdue && " · хугацаа хэтэрсэн"}
            </span>
          </DetailRow>
        </>
      )}
      <DetailRow label="Төлөх дүн">
        <span className="txt-compact-medium-plus">{total}</span>
      </DetailRow>
      <DetailRow label="Төлөв">
        <StatusBadge color={isPaid ? "green" : isCanceled ? "grey" : "orange"}>
          {isPaid
            ? "Төлсөн"
            : isCanceled
            ? "Төлөөгүй, цуцалсан"
            : "Төлбөр хүлээгдэж байна"}
        </StatusBadge>
      </DetailRow>
      {paidAt && (
        <DetailRow label="Тэмдэглэсэн огноо">
          {formatDateTime(paidAt)}
        </DetailRow>
      )}
      {refunded > 0 && (
        <DetailRow label="Буцаалт бүртгэсэн">
          {formatAmount(refunded, order.currency_code)}
          <Text size="small" className="text-ui-fg-muted mt-1">
            Систем мөнгө шилжүүлдэггүй. Банкаараа өөрөө буцаана уу.
          </Text>
        </DetailRow>
      )}
      {!isPaid && !isCanceled && (
        <div className="flex justify-end px-6 py-4">
          {openPayment ? (
            <Button
              type="button"
              size="small"
              isLoading={isPending}
              onClick={handlePaid}
            >
              Төлбөр төлсөн
            </Button>
          ) : (
            <Text size="small" className="text-ui-fg-subtle">
              Энэ захиалгад төлбөрийн бүртгэл алга.
            </Text>
          )}
        </div>
      )}
    </div>
  );
};
