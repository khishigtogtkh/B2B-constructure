"use client"

import StoreIcon from "@/modules/common/icons/store-icon"
import styles from "@/modules/layout/templates/nav/nav.module.css"
import s from "./search.module.css"
import { useParams, usePathname, useSearchParams } from "next/navigation"
import { useRef, useState, useEffect } from "react"
import SearchPanel from "./panel"

export default function Search() {
  const params = useSearchParams()
  const path = usePathname()
  return (
    <SearchField
      key={path + "?" + params.toString()}
      initial={params.get("q") || ""}
    />
  )
}

function SearchField({ initial }: { initial: string }) {
  const { countryCode } = useParams<{ countryCode: string }>()
  const [value, setValue] = useState(initial)
  const [active, setActive] = useState(false)
  const [mobile, setMobile] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const query = value.trim()
  const show = active && !!query
  const action = "/" + countryCode + "/search"

  useEffect(() => {
    if (!show || mobile) return
    const outside = (event: PointerEvent) => {
      if (!form.current?.contains(event.target as Node)) setActive(false)
    }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [show, mobile])

  function moveFocus(event: React.KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    const hits = Array.from(event.currentTarget.querySelectorAll("input, ul a"))
    if (hits.length < 2) return
    const index = hits.indexOf(event.target as Element)
    if (index < 0) return
    event.preventDefault()
    const offset = event.key === "ArrowDown" ? 1 : -1
    const target = hits[(index + offset + hits.length) % hits.length]
    if (target instanceof HTMLElement) target.focus()
  }

  function close() {
    dialog.current?.close()
    setActive(false)
    setMobile(false)
  }

  const field = (full: boolean) => (
    <>
      <StoreIcon name="search" />
      <input
        type="search"
        name="q"
        maxLength={200}
        required
        enterKeyHint="search"
        placeholder="Барааны нэр, кодоор хайх…"
        aria-label="Барааны нэр эсвэл код"
        autoComplete="off"
        value={value}
        data-testid={full ? "mobile-search-input" : "search-input"}
        onFocus={() => setActive(true)}
        onClick={() => setActive(true)}
        onChange={(e) => {
          setActive(true)
          setValue(e.target.value)
        }}
      />
      {value && (
        <button
          type="button"
          aria-label="Хайлтыг цэвэрлэх"
          className={styles.clear}
          onClick={(e) => {
            setValue("")
            e.currentTarget.form?.querySelector("input")?.focus()
          }}
        >
          <StoreIcon name="close" size={16} />
        </button>
      )}
      <button
        className="store-button"
        type="submit"
        data-testid={full ? "mobile-search-button" : "nav-search-button"}
      >
        Хайх
      </button>
    </>
  )
  const results = show && (
    <div
      className={mobile ? s.mobileResults : styles.results}
      data-testid="search-drawer"
    >
      <SearchPanel
        key={query}
        query={query}
        countryCode={countryCode}
        onNavigate={close}
      />
    </div>
  )

  return (
    <>
      <form
        className={styles.search + " " + s.inline}
        ref={form}
        role="search"
        action={action}
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
            setActive(false)
        }}
        onKeyDown={(e) => {
          moveFocus(e)
          if (e.key === "Escape" && show) {
            e.preventDefault()
            form.current?.querySelector("input")?.focus()
            setActive(false)
          }
        }}
      >
        {field(false)}
        {!mobile && results}
      </form>
      <button
        type="button"
        className={styles.search + " " + s.trigger}
        aria-haspopup="dialog"
        aria-label="Бараа хайх"
        onClick={() => {
          setMobile(true)
          setActive(true)
          dialog.current?.showModal()
          dialog.current?.querySelector("input")?.focus()
        }}
      >
        <StoreIcon name="search" />
        <span>{value || "Барааны нэр, кодоор хайх…"}</span>
        <b>Хайх</b>
      </button>
      <dialog
        ref={dialog}
        className={s.full}
        aria-label="Бараа хайх"
        onClose={close}
      >
        <form role="search" action={action} onKeyDown={moveFocus}>
          <div className={s.heading}>
            <h2>Бараа хайх</h2>
            <button type="button" aria-label="Хайлтыг хаах" onClick={close}>
              <StoreIcon name="close" />
            </button>
          </div>
          <div className={styles.search + " " + s.mobileField}>
            {field(true)}
          </div>
          {mobile && results}
          {!query && (
            <p className={s.message}>Барааны нэр эсвэл кодоо бичнэ үү.</p>
          )}
        </form>
      </dialog>
    </>
  )
}
