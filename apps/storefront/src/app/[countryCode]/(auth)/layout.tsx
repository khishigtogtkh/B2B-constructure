import BackToStore from "@/modules/account/components/login/back-to-store"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { Suspense } from "react"
import styles from "./layout.module.css"

/** Logging in has one thing to do, so the store's menu and footer stay away. */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className={styles.page}>
      <div className={styles.side}>
        <header className={styles.header}>
          <LocalizedClientLink href="/" className={styles.brand}>
            Барилга
          </LocalizedClientLink>
          <Suspense>
            <BackToStore className={styles.back} />
          </Suspense>
        </header>
        <div className={styles.content}>{children}</div>
      </div>
      <div className={styles.picture} aria-hidden="true" />
    </div>
  )
}
