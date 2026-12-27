"use client"

import { storeErrorMessage } from "@/lib/util/store-error-message"
import { HttpTypes } from "@medusajs/types"
import { ArrowDownTray } from "@medusajs/icons"
import { toast } from "@medusajs/ui"
import { useState } from "react"

const InvoiceButton = ({
  order,
  variant = "secondary",
  className,
}: {
  order: Pick<HttpTypes.StoreOrder, "id" | "display_id">
  variant?: "primary" | "secondary"
  className?: string
}) => {
  const [isDownloading, setIsDownloading] = useState(false)

  const handleDownload = async () => {
    setIsDownloading(true)

    try {
      const response = await fetch(`/api/invoice/${order.id}`)

      if (!response.ok) {
        const { message } = await response.json().catch(() => ({}))
        throw new Error(message)
      }

      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement("a")
      link.href = url
      link.download = `INV-${order.display_id}.pdf`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error(storeErrorMessage((error as Error).message))
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <button
      type="button"
      className={["store-button", className].filter(Boolean).join(" ")}
      data-tone={variant}
      disabled={isDownloading}
      aria-busy={isDownloading}
      aria-label={`№${order.display_id} нэхэмжлэх татах`}
      onClick={handleDownload}
      data-testid="invoice-button"
    >
      <ArrowDownTray />
      {isDownloading ? "Татаж байна…" : "Нэхэмжлэх татах"}
    </button>
  )
}

export default InvoiceButton
