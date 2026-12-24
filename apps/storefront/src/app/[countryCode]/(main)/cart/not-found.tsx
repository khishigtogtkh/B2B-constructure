import InteractiveLink from "@/modules/common/components/interactive-link"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "404",
  description: "Алдаа гарлаа",
}

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)]">
      <h1 className="text-2xl-semi text-ui-fg-base">Хуудас олдсонгүй</h1>
      <p className="text-small-regular text-ui-fg-base">
        Сагс олдсонгүй. Хөтчийн күүкийг цэвэрлээд дахин оролдоно уу.
      </p>
      <InteractiveLink href="/">Нүүр хуудас руу буцах</InteractiveLink>
    </div>
  )
}
