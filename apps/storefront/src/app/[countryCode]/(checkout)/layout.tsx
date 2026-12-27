import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import styles from "./layout.module.css"

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <header className={styles.header}>
        <div>
          <LocalizedClientLink href="/" className={styles.brand}>
            Барилга
          </LocalizedClientLink>
          <LocalizedClientLink href="/cart" className={styles.back}>
            Сагс руу буцах
          </LocalizedClientLink>
        </div>
      </header>
      <div data-testid="checkout-container">{children}</div>
    </>
  )
}
