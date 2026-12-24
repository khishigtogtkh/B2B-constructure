import { QUOTES_APPROVALS_ENABLED } from "@/lib/features"
import ApprovedApprovalRequestsAdminList from "@/modules/account/components/approval-requests-admin-list/approved-list"
import PendingApprovalRequestsAdminList from "@/modules/account/components/approval-requests-admin-list/pending-list"
import RejectedApprovalRequestsAdminList from "@/modules/account/components/approval-requests-admin-list/rejected-list"
import { Heading } from "@medusajs/ui"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "Худалдан авах хүсэлт",
  description: "Шийдвэр хүлээж буй худалдан авах хүсэлтүүд.",
}

export default async function Approvals({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  if (!QUOTES_APPROVALS_ENABLED) {
    return notFound()
  }

  const urlSearchParams = await searchParams

  return (
    <div className="w-full flex flex-col gap-y-4">
      <Heading>Худалдан авах хүсэлт</Heading>

      <Heading level="h2" className="text-neutral-700">
        Хүлээгдэж буй
      </Heading>
      <Suspense fallback={<div>Уншиж байна…</div>}>
        <PendingApprovalRequestsAdminList searchParams={urlSearchParams} />
      </Suspense>

      <Heading level="h2" className="text-neutral-700">
        Зөвшөөрсөн
      </Heading>
      <Suspense fallback={<div>Уншиж байна…</div>}>
        <ApprovedApprovalRequestsAdminList searchParams={urlSearchParams} />
      </Suspense>

      <Heading level="h2" className="text-neutral-700">
        Татгалзсан
      </Heading>
      <Suspense fallback={<div>Уншиж байна…</div>}>
        <RejectedApprovalRequestsAdminList searchParams={urlSearchParams} />
      </Suspense>
    </div>
  )
}
