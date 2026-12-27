import StoreIcon from "@/modules/common/icons/store-icon"
import styles from "./empty-state.module.css"

export default function EmptyState({
  icon = "box", title, description, children, testId, heading: Heading = "h2",
}: {
  icon?: "box" | "search" | "cart"
  title: string
  description?: string
  children: React.ReactNode
  testId?: string
  heading?: "h1" | "h2"
}) {
  return (
    <section className={"store-ui store-panel " + styles.empty} data-testid={testId}>
      <div className={styles.icon}><StoreIcon name={icon} size={28} /></div>
      <div role="status">
        <Heading>{title}</Heading>
        {description && <p>{description}</p>}
      </div>
      {children}
    </section>
  )
}
