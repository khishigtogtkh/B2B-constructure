"use client"

import { signout } from "@/lib/data/customer"
import { QUOTES_APPROVALS_ENABLED } from "@/lib/features"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { B2BCustomer } from "@/types/global"
import { useParams, usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import styles from "./account-nav.module.css"

const AccountNav = ({
  customer,
  numPendingApprovals,
}: {
  customer: B2BCustomer
  numPendingApprovals: number
}) => {
  const { countryCode } = useParams<{ countryCode: string }>()
  const path = usePathname().replace(`/${countryCode}`, "")

  // On phones the menu scrolls sideways, so bring the current page into view
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const current = list.current?.querySelector<HTMLElement>("[aria-current]")
    if (current) list.current!.scrollLeft = current.offsetLeft - 16
  }, [path])

  const links = [
    { href: "/account", label: "Ерөнхий", id: "overview" },
    { href: "/account/profile", label: "Хувийн мэдээлэл", id: "profile" },
    { href: "/account/company", label: "Байгууллага", id: "company" },
    { href: "/account/addresses", label: "Хаяг", id: "addresses" },
    { href: "/account/orders", label: "Захиалга", id: "orders" },
    ...(QUOTES_APPROVALS_ENABLED && customer.employee?.is_admin
      ? [
          {
            href: "/account/approvals",
            label: "Худалдан авах хүсэлт",
            id: "approvals",
            count: numPendingApprovals,
          },
        ]
      : []),
    ...(QUOTES_APPROVALS_ENABLED
      ? [{ href: "/account/quotes", label: "Үнийн санал", id: "quotes" }]
      : []),
  ]

  return (
    <nav aria-label="Миний бүртгэл" data-testid="account-nav">
      <ul ref={list} className={styles.list}>
        {links.map(({ href, label, id, count }) => {
          const isCurrent =
            path === href || (href !== "/account" && path.startsWith(href))
          return (
            <li key={href}>
              <LocalizedClientLink
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                data-testid={`${id}-link`}
              >
                {label}
                {!!count && <span>{count}</span>}
              </LocalizedClientLink>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            onClick={() => signout(countryCode, customer.id)}
            data-testid="logout-button"
          >
            Гарах
          </button>
        </li>
      </ul>
    </nav>
  )
}

export default AccountNav
