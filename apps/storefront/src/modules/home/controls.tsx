"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import styles from "./catalog.module.css"

export function SortMenu({ sort }: { sort: string }) {
  const router = useRouter()
  const path = usePathname()
  const params = useSearchParams()
  return (
    <label className={styles.sort}>
      Эрэмбэлэх
      <select
        value={sort}
        onChange={(e) => {
          const q = new URLSearchParams(params)
          q.set("sort", e.target.value)
          q.delete("page")
          router.push(path + "?" + q)
        }}
      >
        <option value="default">Санал болгох</option>
        <option value="new">Шинээр нэмэгдсэн</option>
        <option value="title">Нэрээр (А–Я)</option>
      </select>
    </label>
  )
}
