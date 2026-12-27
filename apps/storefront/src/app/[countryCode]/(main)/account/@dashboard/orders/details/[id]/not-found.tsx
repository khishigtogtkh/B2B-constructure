import EmptyState from "@/modules/common/components/empty-state"
import Link from "@/modules/common/components/localized-client-link"

export const metadata = { title: "Захиалга олдсонгүй" }

export default function NotFound() {
  return (
    <div className="store-ui mx-auto max-w-xl px-4 py-12">
      <EmptyState heading="h1" icon="search" title="Захиалга олдсонгүй" description="Захиалгын дугаараа түүхээс шалгана уу.">
        <Link className="store-button" href="/account/orders">Захиалгын түүх</Link>
      </EmptyState>
    </div>
  )
}
