import EmptyState from "@/modules/common/components/empty-state"
import Link from "@/modules/common/components/localized-client-link"

export const metadata = { title: "Сагс олдсонгүй" }

export default function NotFound() {
  return (
    <div className="store-ui mx-auto max-w-xl px-4 py-12">
      <EmptyState heading="h1" icon="search" title="Сагс олдсонгүй" description="Сагсаа дахин нээж үзнэ үү.">
        <Link className="store-button" href="/cart">Сагс руу буцах</Link>
      </EmptyState>
    </div>
  )
}
