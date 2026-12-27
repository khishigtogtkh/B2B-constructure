"use client"

import { safeNext } from "@/lib/util/login"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { useSearchParams } from "next/navigation"

/** Leaves without logging in, to where that is possible. */
export default function BackToStore({ className }: { className: string }) {
  const next = safeNext(useSearchParams().get("next"))

  if (next === "/checkout") {
    return (
      <LocalizedClientLink href="/cart" className={className}>
        Сагс руу буцах
      </LocalizedClientLink>
    )
  }

  return (
    <LocalizedClientLink
      href={next && !next.startsWith("/account") ? next : "/"}
      className={className}
    >
      Дэлгүүр рүү буцах
    </LocalizedClientLink>
  )
}
