import EmptyState from "@/modules/common/components/empty-state"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"

export default function EmptyCartMessage({ onBrowse }: { onBrowse?: () => void }) {
  return (
    <EmptyState
      icon="cart"
      testId="empty-cart-message"
      title="Таны сагс хоосон байна"
      description="Хэрэгтэй бараагаа сонгоод сагсандаа нэмээрэй."
    >
      <LocalizedClientLink className="store-button" href="/categories" onClick={onBrowse}>
        Бараа үзэх
      </LocalizedClientLink>
    </EmptyState>
  )
}
