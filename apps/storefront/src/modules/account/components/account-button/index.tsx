"use client"

import { loginHref, withoutCountry } from "@/lib/util/login"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import StoreIcon from "@/modules/common/icons/store-icon"
import styles from "@/modules/layout/templates/nav/nav.module.css"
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
      className={styles.action}
      aria-label={customer ? "Миний бүртгэл" : "Нэвтрэх"}
      // Whoever logs in comes back to the page they were looking at
      href={customer ? "/account" : loginHref(path + (search && "?" + search))}
    >
      <StoreIcon name="user" size={22} />
      <span>
        {customer ? customer.first_name || customer.email : "Нэвтрэх"}
      </span>
    </LocalizedClientLink>
  )
}
