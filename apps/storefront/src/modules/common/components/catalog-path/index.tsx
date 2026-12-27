import Link from "next/link"
import StoreIcon from "@/modules/common/icons/store-icon"
import styles from "./path.module.css"

export default function CatalogPath({
  items,
}: {
  items: { label: string; href?: string }[]
}) {
  return (
    <nav className={styles.path} aria-label="Хуудасны зам">
      {items.map(({ label, href }, i) => (
        <span key={i}>
          {i > 0 && <StoreIcon name="right" size={14} />}
          {href ? (
            <Link href={href}>{label}</Link>
          ) : (
            <b aria-current="page">{label}</b>
          )}
        </span>
      ))}
    </nav>
  )
}
