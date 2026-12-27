"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import styles from "./catalog.module.css"
import StoreIcon from "@/modules/common/icons/store-icon"

export function SortMenu({ sort, list }: { sort: string; list: boolean }) {
  const router = useRouter()
  const path = usePathname()
  const params = useSearchParams()
  return (
    <div className={styles.controls}>
      <label className={`store-field ${styles.sort}`}>
        <StoreIcon name="sort" size={18} />
        <select
          aria-label="Эрэмбэлэх"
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
        <StoreIcon name="down" size={16} />
      </label>
      <ViewMode list={list} />
    </div>
  )
}

export function ViewMode({
  list,
  onChange,
}: {
  list: boolean
  onChange?: (mode: "grid" | "list") => void
}) {
  const router = useRouter()
  const path = usePathname()
  const params = useSearchParams()
  return (
    <div role="group" aria-label="Харагдац" className={styles.mode}>
      {(["grid", "list"] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          aria-label={mode === "list" ? "Жагсаалт" : "Карт"}
          aria-pressed={list === (mode === "list")}
          onClick={() => {
            if (onChange) return onChange(mode)
            const q = new URLSearchParams(params)
            if (mode === "list") q.set("view", "list")
            else q.delete("view")
            router.replace(path + (q.size ? "?" + q : ""), { scroll: false })
          }}
        >
          <StoreIcon name={mode} size={18} />
        </button>
      ))}
    </div>
  )
}
