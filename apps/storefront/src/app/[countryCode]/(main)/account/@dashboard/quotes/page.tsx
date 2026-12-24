import { fetchQuotes } from "@/lib/data/quotes"
import { QUOTES_APPROVALS_ENABLED } from "@/lib/features"
import { Heading } from "@medusajs/ui"
import { notFound } from "next/navigation"
import QuotesOverview from "./components/quotes-overview"

export default async function Quotes() {
  if (!QUOTES_APPROVALS_ENABLED) {
    return notFound()
  }

  const { quotes } = await fetchQuotes()

  return (
    <div className="w-full" data-testid="quotes-page-wrapper">
      <div className="mb-4">
        <Heading>Үнийн санал</Heading>
      </div>

      <div>
        <QuotesOverview quotes={quotes!} />
      </div>
    </div>
  )
}
