import styles from "@/modules/account/components/order-overview/order-overview.module.css"
import { listApprovals } from "@/lib/data/approvals"
import { retrieveCompany } from "@/lib/data/companies"
import { retrieveCustomer } from "@/lib/data/customer"
import { listOrders } from "@/lib/data/orders"
import { QUOTES_APPROVALS_ENABLED } from "@/lib/features"
import OrderOverview from "@/modules/account/components/order-overview"
import PendingCustomerApprovals from "@/modules/account/components/pending-customer-approvals"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ApprovalStatusType } from "@/types/approval"
import { Heading } from "@medusajs/ui"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Захиалгын түүх",
  description: "Өмнөх захиалгуудын тойм.",
}

const PendingApprovals = async () => {
  const customer = await retrieveCustomer()
  const companyId = customer?.employee?.company_id

  if (!companyId) {
    return null
  }

  const { approval_settings } = await retrieveCompany(companyId)

  if (
    !approval_settings?.requires_admin_approval &&
    !approval_settings?.requires_sales_manager_approval
  ) {
    return null
  }

  const { carts_with_approvals } = await listApprovals({
    status: ApprovalStatusType.PENDING,
  })

  return (
    <div>
      <Heading level="h2" className="text-neutral-700 mb-4">
        Зөвшөөрөл хүлээж буй хүсэлт
      </Heading>

      <PendingCustomerApprovals cartsWithApprovals={carts_with_approvals} />
    </div>
  )
}

const PAGE_SIZE = 10

export default async function Orders(props: {
  searchParams: Promise<{ page?: string }>
}) {
  const { page: pageParam } = await props.searchParams
  const page = /^[1-9]\d{0,4}$/.test(pageParam ?? "") ? Number(pageParam) : 1
  // One more than is shown tells whether there is a next page
  const orders = await listOrders(PAGE_SIZE + 1, (page - 1) * PAGE_SIZE)
  const href = (number: number) => `/account/orders?page=${number}`

  return (
    <div data-testid="orders-page-wrapper">
      <h1 className="store-heading">Захиалгын түүх</h1>
      {QUOTES_APPROVALS_ENABLED && <PendingApprovals />}
      <OrderOverview orders={orders.slice(0, PAGE_SIZE)} page={page} />
      {(page > 1 || orders.length > PAGE_SIZE) && (
        <nav
          className={styles.pages}
          aria-label="Хуудас"
        >
          {page > 1 && (
            <LocalizedClientLink href={href(page - 1)}>
              ← Өмнөх
            </LocalizedClientLink>
          )}
          <span aria-current="page">{page}-р хуудас</span>
          {orders.length > PAGE_SIZE && (
            <LocalizedClientLink href={href(page + 1)}>
              Дараах →
            </LocalizedClientLink>
          )}
        </nav>
      )}
    </div>
  )
}
