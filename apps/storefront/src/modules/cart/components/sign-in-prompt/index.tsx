import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import styles from "../../cart.module.css"

export default function SignInPrompt() {
  return (
    <div className={styles.prompt}>
      <span>Захиалга хийхийн тулд нэвтэрнэ үү.</span>
      <LocalizedClientLink href="/login?next=/checkout" data-testid="sign-in-button">
        Нэвтрэх
      </LocalizedClientLink>
    </div>
  )
}
