import EmptyState from "@/modules/common/components/empty-state"
import Link from "@/modules/common/components/localized-client-link"

export const metadata = { title: "Хуудас олдсонгүй" }

export default function NotFound() {
  return (
    <div className="store-ui mx-auto max-w-xl px-4 py-12">
      <EmptyState heading="h1" icon="search" title="Хуудас олдсонгүй" description="Холбоос өөрчлөгдсөн эсвэл хуудас устсан байж болно.">
        <Link className="store-button" href="/">Нүүр хуудас руу буцах</Link>
      </EmptyState>
    </div>
  )
}
