"use client"

import { Analytics as VercelAnalytics } from "@vercel/analytics/next"

/** Without what's after the #, a link to reset a password has its key there. */
export default function Analytics() {
  return (
    <VercelAnalytics
      beforeSend={(event) => ({ ...event, url: event.url.split("#")[0] })}
    />
  )
}
