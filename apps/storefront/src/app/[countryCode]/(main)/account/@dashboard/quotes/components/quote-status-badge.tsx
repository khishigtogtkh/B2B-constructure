"use client"

import { StatusBadge } from "@medusajs/ui"

const StatusTitles: Record<string, string> = {
  accepted: "Зөвшөөрсөн",
  customer_rejected: "Харилцагч татгалзсан",
  merchant_rejected: "Борлуулагч татгалзсан",
  pending_merchant: "Борлуулагчийн хариуг хүлээж байна",
  pending_customer: "Харилцагчийн хариуг хүлээж байна",
}

const StatusColors: Record<string, "green" | "orange" | "red" | "blue"> = {
  accepted: "green",
  customer_rejected: "red",
  merchant_rejected: "red",
  pending_merchant: "orange",
  pending_customer: "orange",
}

export default function QuoteStatusBadge({ status }: { status: string }) {
  return (
    <StatusBadge color={StatusColors[status]}>
      {StatusTitles[status]}
    </StatusBadge>
  )
}
