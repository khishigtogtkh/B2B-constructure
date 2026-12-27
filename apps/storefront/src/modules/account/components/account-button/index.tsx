"use client"

import { loginHref, withoutCountry } from "@/lib/util/login"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import User from "@/modules/common/icons/user"
import { B2BCustomer } from "@/types/global"
import { usePathname, useSearchParams } from "next/navigation"

export default function AccountButton({
  customer,
}: {
  customer: B2BCustomer | null
}) {
  const path = withoutCountry(usePathname())
  const search = useSearchParams().toString()

  return (
    <LocalizedClientLink
      className="hover:text-ui-fg-base"
      // Whoever logs in comes back to the page they were looking at
      href={customer ? "/account" : loginHref(path + (search && "?" + search))}
    >
      <button className="flex gap-1.5 items-center rounded-2xl bg-none shadow-none border-none hover:bg-neutral-100 px-2 py-1">
        <User />
        <span className="hidden small:inline-block max-w-44 truncate">
          {customer ? customer.first_name || customer.email : "Нэвтрэх"}
        </span>
      </button>
    </LocalizedClientLink>
  )
}
