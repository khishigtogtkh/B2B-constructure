import { StatusBadge } from "@medusajs/ui";

const StatusTitles: Record<string, string> = {
  accepted: "Зөвшөөрсөн",
  customer_rejected: "Харилцагч татгалзсан",
  merchant_rejected: "Худалдаалагч татгалзсан",
  pending_merchant: "Худалдаалагчийн хариу хүлээж буй",
  pending_customer: "Харилцагчийн хариу хүлээж буй",
};

const StatusColors: Record<string, "green" | "orange" | "red" | "blue"> = {
  accepted: "green",
  customer_rejected: "orange",
  merchant_rejected: "red",
  pending_merchant: "blue",
  pending_customer: "blue",
};

export default function QuoteStatusBadge({ status }: { status: string }) {
  return (
    <StatusBadge color={StatusColors[status]}>
      {StatusTitles[status]}
    </StatusBadge>
  );
}
