import BrandMark from "@/modules/common/icons/brand-mark"
import StoreIcon from "@/modules/common/icons/store-icon"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import styles from "./layout.module.css"

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className={"store-ui " + styles.shell}>
      <header className={styles.header}>
        <div>
          <LocalizedClientLink href="/" className={styles.brand}>
            <BrandMark /> Барилга
          </LocalizedClientLink>
          <LocalizedClientLink href="/cart" className={styles.back}>
            <StoreIcon name="left" size={16} /> Сагс руу буцах
          </LocalizedClientLink>
        </div>
      </header>
      <div data-testid="checkout-container">{children}</div>
    </div>
  )
}
