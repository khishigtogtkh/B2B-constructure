"use client"

import { useRouter } from "next/navigation"
import { useEffect, useTransition } from "react"
import styles from "./error-page.module.css"

/** Shown by every `error.tsx` in place of a page that couldn't be loaded. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className={styles.error} role="alert">
      <h1>Алдаа гарлаа</h1>
      <p>
        Хуудсыг ачаалж чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу.
      </p>
      <div>
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            // Asks the server again, not only draws the same answer once more
            startTransition(() => {
              router.refresh()
              reset()
            })
          }
        >
          {isPending ? "Ачаалж байна…" : "Дахин оролдох"}
        </button>
        {/* Not a Link: a full load also recovers from a broken script */}
        <a href="/">Нүүр хуудас</a>
      </div>
      {error.digest && <small>Алдааны код: {error.digest}</small>}
    </div>
  )
}
