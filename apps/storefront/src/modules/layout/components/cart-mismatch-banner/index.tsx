"use client"

import { useSession } from "@/lib/context/session-context"
import { transferCart } from "@/lib/data/customer"
import { ExclamationCircleSolid } from "@medusajs/icons"
import { Button } from "@medusajs/ui"
import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { B2BCart, B2BCustomer } from "@/types/global"

function CartMismatchBanner(props: { customer: B2BCustomer; cart: B2BCart }) {
  const { customer, cart } = props
  const router = useRouter()
  const { countryCode } = useParams<{ countryCode: string }>()
  const { refreshSession } = useSession()
  const [isPending, setIsPending] = useState(false)
  const [actionText, setActionText] = useState("Сагсаа холбох")

  if (!customer || !!cart.customer_id) {
    return
  }

  const handleSubmit = async () => {
    try {
      setIsPending(true)
      setActionText("Холбож байна…")

      const isKept = await transferCart()

      if (!isKept) {
        router.push(`/${countryCode}/cart?cart_reset=1`)
      }

      await refreshSession()
    } catch {
      setActionText("Сагсаа холбох")
      setIsPending(false)
    }
  }

  return (
    <div className="flex items-center justify-center small:p-4 p-2 text-center bg-orange-300 small:gap-2 gap-1 text-sm mt-2 text-orange-800">
      <div className="flex flex-col small:flex-row small:gap-2 gap-1 items-center">
        <span className="flex items-center gap-1">
          <ExclamationCircleSolid className="inline" />
          Сагсыг таны бүртгэлтэй холбоогүй байна.
        </span>

        <span>·</span>

        <Button
          variant="transparent"
          className="hover:bg-transparent active:bg-transparent focus:bg-transparent disabled:text-orange-500 text-orange-950 p-0 bg-transparent"
          size="small"
          disabled={isPending}
          onClick={handleSubmit}
        >
          {actionText}
        </Button>
      </div>
    </div>
  )
}

export default CartMismatchBanner
