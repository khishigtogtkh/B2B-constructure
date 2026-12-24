import { getAuthHeaders } from "@/lib/data/cookies"
import { NextRequest, NextResponse } from "next/server"

/** Downloads an order's invoice with the login that's kept in the cookies. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL}/store/orders/${encodeURIComponent(
      orderId
    )}/invoice`,
    {
      headers: {
        ...(await getAuthHeaders()),
        "x-publishable-api-key":
          process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? "",
      },
      cache: "no-store",
    }
  ).catch(() => null)

  if (!response?.ok) {
    const { message } = (await response?.json().catch(() => null)) ?? {}

    return NextResponse.json({ message }, { status: response?.status ?? 502 })
  }

  return new NextResponse(response.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition":
        response.headers.get("Content-Disposition") ?? "attachment",
      "Cache-Control": "private, no-store",
    },
  })
}
