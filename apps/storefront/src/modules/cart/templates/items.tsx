import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import ItemFull from "@/modules/cart/components/item-full"
import { B2BCart } from "@/types/global"
import styles from "../cart.module.css"

export default function ItemsTemplate({ cart }: { cart: B2BCart }) {
  const { isPendingAdminApproval, isPendingSalesManagerApproval } =
    getCartApprovalStatus(cart)

  return (
    <ul className={styles.items} aria-label="Сагсан дахь бараа">
      {cart.items?.map((item) => (
        <ItemFull
          key={item.id}
          item={item}
          currencyCode={cart.currency_code}
          disabled={isPendingAdminApproval || isPendingSalesManagerApproval}
        />
      ))}
    </ul>
  )
}
