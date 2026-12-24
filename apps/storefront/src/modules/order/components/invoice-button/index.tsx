"use client"

import { storeErrorMessage } from "@/lib/util/store-error-message"
import Button from "@/modules/common/components/button"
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
    <Button
      type="button"
      variant={variant}
      className={className}
      isLoading={isDownloading}
      onClick={handleDownload}
      data-testid="invoice-button"
    >
      <ArrowDownTray />
      Нэхэмжлэх татах
    </Button>
  )
}

export default InvoiceButton
