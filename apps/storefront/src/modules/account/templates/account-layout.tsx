import { listApprovals } from "@/lib/data/approvals"
import { QUOTES_APPROVALS_ENABLED } from "@/lib/features"
import AccountNav from "@/modules/account/components/account-nav"
import { B2BCustomer } from "@/types"
import { ApprovalStatusType, ApprovalType } from "@/types/approval"
import React from "react"
import styles from "./account-layout.module.css"

interface AccountLayoutProps {
  customer: B2BCustomer | null
  children: React.ReactNode
}

const AccountLayout: React.FC<AccountLayoutProps> = async ({
  customer,
  children,
}) => {
  let numPendingApprovals = 0

  if (QUOTES_APPROVALS_ENABLED) {
    const { carts_with_approvals } = await listApprovals({
      type: ApprovalType.ADMIN,
      status: ApprovalStatusType.PENDING,
    })

    numPendingApprovals = carts_with_approvals?.length || 0
  }

  return (
    <div className={"store-ui " + styles.background} data-testid="account-page">
      <div className={styles.account}>
        <div className={styles.menu}>
          {customer && (
            <AccountNav
              customer={customer}
              numPendingApprovals={numPendingApprovals}
            />
          )}
        </div>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  )
}

export default AccountLayout
