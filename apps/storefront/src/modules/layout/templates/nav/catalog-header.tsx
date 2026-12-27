"use client"

import { useParams, useSearchParams, usePathname } from "next/navigation"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import NavSessionActions from "@/modules/layout/components/nav-session-actions"
import Search from "@/modules/layout/components/search"
import styles from "./nav.module.css"

type Category = {
  id: string
  handle: string
  name: string
  parent?: string | null
}

const PANEL_WIDTH = 280
const MAX_CHILDREN = 5
const MAX_LINKS = 10

export default function CatalogHeader({
  categories,
  currencyCode,
}: {
  categories: Category[]
  currencyCode: string
}) {
  const { countryCode } = useParams<{ countryCode: string }>()
  const base = "/" + countryCode
  const everything = base + "/categories"
  const params = useSearchParams()
  const path = usePathname()
  const href = (c: Category) =>
    base +
    "/categories/" +
    c.handle.split("/").map(encodeURIComponent).join("/")
  const active =
    categories.find((c) => href(c) === path)?.id || params.get("category")
  const ids = new Set(categories.map((c) => c.id))
  const children = new Map<string, Category[]>()
  for (const c of categories) {
    const parent = c.parent && ids.has(c.parent) ? c.parent : ""
    if (!children.has(parent)) children.set(parent, [])
    children.get(parent)!.push(c)
  }
  const roots = children.get("") || []

  // "all", a category id, or null when no dropdown is open.
  const [open, setOpen] = useState<string | null>(null)
  const [left, setLeft] = useState(0)
  const nav = useRef<HTMLElement>(null)
  const links = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(MAX_LINKS)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  function show(id: string | null, trigger?: HTMLElement) {
    clearTimeout(timer.current)
    if (trigger && nav.current) {
      const box = nav.current.getBoundingClientRect()
      const x = trigger.getBoundingClientRect().left - box.left
      setLeft(Math.max(0, Math.min(x, box.width - PANEL_WIDTH)))
    }
    setOpen(id)
  }
  // Short delays stop flicker and let the pointer cross to the panel.
  function hover(e: React.PointerEvent<HTMLElement>, id: string | null) {
    if (e.pointerType !== "mouse") return
    const trigger = e.currentTarget
    clearTimeout(timer.current)
    timer.current = setTimeout(
      () => show(id, id && id !== "all" ? trigger : undefined),
      id ? 120 : 200
    )
  }

  useEffect(() => () => clearTimeout(timer.current), [])
  // Links that don't fit wrap out of sight, so keep them out of the tab order.
  useEffect(() => {
    const row = links.current
    if (!row) return
    const observer = new ResizeObserver(() => {
      const items = Array.from(row.children) as HTMLElement[]
      setFit(items.filter((i) => i.offsetTop === items[0].offsetTop).length)
    })
    observer.observe(row)
    return () => observer.disconnect()
  }, [categories])
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setOpen(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null)
    }
    document.addEventListener("pointerdown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const link = (c: Category) => (
    <Link
      prefetch={false}
      href={href(c)}
      aria-current={active === c.id ? "page" : undefined}
    >
      {c.name}
    </Link>
  )
  const groups = (nodes: Category[]) =>
    nodes.map((c) => {
      const nested = children.get(c.id) || []
      return (
        <div key={c.id} className={styles.group}>
          {link(c)}
          {nested.length > 0 && (
            <ul>
              {nested.slice(0, MAX_CHILDREN).map((n) => (
                <li key={n.id}>{link(n)}</li>
              ))}
              {nested.length > MAX_CHILDREN && (
                <li>
                  <Link
                    prefetch={false}
                    href={href(c)}
                    className={styles.more}
                    aria-label={c.name + " — бүгдийг харах"}
                  >
                    Бүгдийг харах
                  </Link>
                </li>
              )}
            </ul>
          )}
        </div>
      )
    })

  return (
    <header className={styles.header}>
      <div className={styles.top}>
        <Link href={base} className={styles.brand}>
          Барилга
        </Link>
        <form role="search" action={base + "/search"} className={styles.search}>
          <Search currencyCode={currencyCode} />
          <input
            type="search"
            name="q"
            key={params.get("q")}
            defaultValue={params.get("q") || ""}
            maxLength={200}
            required
            aria-label="Барааны нэр эсвэл код"
            placeholder="Барааны нэр, кодоор хайх…"
          />
          <button type="submit">Хайх</button>
        </form>
        <div className={styles.actions}>
          <NavSessionActions />
        </div>
      </div>
      <nav
        ref={nav}
        aria-label="Барааны ангилал"
        className={styles.nav}
        onPointerLeave={(e) => hover(e, null)}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) show(null)
        }}
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
            show(null)
        }}
      >
        <Link
          href={everything}
          className={styles.browse}
          aria-current={path === everything ? "page" : undefined}
          data-open={open === "all" || undefined}
          onPointerEnter={(e) => hover(e, "all")}
        >
          Бүх ангилал
        </Link>
        <div
          id="categories-menu"
          hidden={!open}
          className={open === "all" ? styles.wide : styles.menu}
          style={open === "all" ? undefined : { left, width: PANEL_WIDTH }}
          onPointerEnter={() => clearTimeout(timer.current)}
        >
          {open === "all" ? (
            <>
              <Link href={everything} className={styles.more}>
                Бүх бараа
              </Link>
              <div className={styles.grid}>{groups(roots)}</div>
            </>
          ) : (
            open && groups(children.get(open) || [])
          )}
        </div>
        <div ref={links} className={styles.links}>
          {roots.slice(0, MAX_LINKS).map((c, i) => (
            <Link
              key={c.id}
              prefetch={false}
              href={href(c)}
              aria-current={active === c.id ? "page" : undefined}
              tabIndex={i < fit ? undefined : -1}
              aria-hidden={i < fit ? undefined : true}
              data-open={open === c.id || undefined}
              onPointerEnter={(e) => hover(e, children.has(c.id) ? c.id : null)}
            >
              {c.name}
            </Link>
          ))}
        </div>
        <Link
          href={base + "/account/orders"}
          className={styles.orders}
          onPointerEnter={(e) => hover(e, null)}
        >
          <svg
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <circle cx="9" cy="9" r="7.5" />
            <path d="M9 4v5l3 2" />
          </svg>
          Захиалгын түүх
        </Link>
      </nav>
    </header>
  )
}
