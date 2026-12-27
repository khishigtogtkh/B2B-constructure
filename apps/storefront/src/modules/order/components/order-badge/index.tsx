import type { getOrderStatus } from "@/lib/util/order-status"
import styles from "./badge.module.css"

export default function OrderBadge({ status }: { status: ReturnType<typeof getOrderStatus> }) {
  return (
    <span className={styles.badge} data-status={status.color} data-testid="order-status">
      {status.label}
    </span>
  )
}
