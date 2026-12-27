import EmptyState from "@/modules/common/components/empty-state"
import Link from "@/modules/common/components/localized-client-link"

export const metadata = { title: "Бараа олдсонгүй" }

export default function NotFound() {
  return (
    <div className="store-ui mx-auto max-w-xl px-4 py-12">
      <EmptyState heading="h1" icon="search" title="Бараа олдсонгүй" description="Барааны холбоос өөрчлөгдсөн эсвэл худалдаанаас гарсан байж болно.">
        <Link className="store-button" href="/categories">Бүх ангиллыг үзэх</Link>
      </EmptyState>
    </div>
  )
}
