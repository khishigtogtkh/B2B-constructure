import { listOrders } from "@/lib/data/orders"
import OrderOverview from "@/modules/account/components/order-overview"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import StoreIcon from "@/modules/common/icons/store-icon"
import styles from "@/modules/account/templates/account-layout.module.css"
import { Suspense } from "react"
import CompanyProfile from "@/modules/account/components/company-profile"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Миний бүртгэл",
  description: "Байгууллагын мэдээлэл, захиалга хийх эрхтэй хүмүүс.",
}

async function RecentOrders() {
  const orders = await listOrders(2).catch(() => null)
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2>Сүүлийн захиалгууд</h2>
        <LocalizedClientLink href="/account/orders">
          Бүгдийг харах <StoreIcon name="right" size={16} />
        </LocalizedClientLink>
      </div>
      {orders ? <OrderOverview orders={orders} /> : (
        <p role="status">Захиалгуудыг ачаалж чадсангүй.</p>
      )}
    </section>
  )
}

export default function Overview() {
  return (
    <>
      <h1 className="store-heading">Миний бүртгэл</h1>
      <CompanyProfile
        lines={["name", "number", "address", "person", "phone", "email"]}
        hasPeople
      />
      <Suspense fallback={<div className="store-skeleton mt-6 h-32" />}>
        <RecentOrders />
      </Suspense>
    </>
  )
}
