import { listApprovals } from "@/lib/data/approvals"
import { retrieveCompany } from "@/lib/data/companies"
import { retrieveCustomer } from "@/lib/data/customer"
import { listOrders } from "@/lib/data/orders"
import { QUOTES_APPROVALS_ENABLED } from "@/lib/features"
import OrderOverview from "@/modules/account/components/order-overview"
import PendingCustomerApprovals from "@/modules/account/components/pending-customer-approvals"
import { ApprovalStatusType } from "@/types/approval"
import { Heading } from "@medusajs/ui"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Захиалга",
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

export default async function Orders() {
  const orders = await listOrders()

  return (
    <div
      className="w-full flex flex-col gap-y-4"
      data-testid="orders-page-wrapper"
    >
      <div className="mb-4">
        <Heading>Захиалга</Heading>
      </div>
      {QUOTES_APPROVALS_ENABLED && <PendingApprovals />}
      <div>
        <Heading level="h2" className="text-neutral-700 mb-4">
          Дууссан захиалга
        </Heading>

        <OrderOverview orders={orders} />
      </div>
    </div>
  )
}
