"use client"

import BrandMark from "@/modules/common/icons/brand-mark"
import { useParams, useSearchParams, usePathname } from "next/navigation"
import * as Dialog from "@radix-ui/react-dialog"
import StoreIcon from "@/modules/common/icons/store-icon"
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
}: {
  categories: Category[]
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
  const [mobile, setMobile] = useState(false)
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
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 951px)")
    const reset = () => {
      clearTimeout(timer.current)
      setMobile(false)
      setOpen(null)
    }
    desktop.addEventListener("change", reset)
    return () => desktop.removeEventListener("change", reset)
  }, [])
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
    <header className={`store-ui ${styles.header}`}>
      <div className={styles.top}>
        <Dialog.Root open={mobile} onOpenChange={setMobile}>
          <Dialog.Trigger className={styles.hamburger} aria-label="Цэс нээх">
            <StoreIcon name="menu" size={23} />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className={styles.overlay} />
            <Dialog.Content
              className={`store-ui ${styles.drawer}`}
              aria-describedby={undefined}
            >
              <div className={styles.drawerTitle}>
                <Dialog.Title>Цэс</Dialog.Title>
                <Dialog.Close aria-label="Цэс хаах">
                  <StoreIcon name="close" />
                </Dialog.Close>
              </div>
              <nav
                aria-label="Үндсэн цэс"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a")) setMobile(false)
                }}
              >
                <Link href={base}>
                  <StoreIcon name="box" />
                  Бүх бараа
                </Link>
                <Link href={base + "/account/orders"}>
                  <StoreIcon name="history" />
                  Захиалгын түүх
                </Link>
                <Link href={everything}>
                  <StoreIcon name="grid" />
                  Бүх ангилал
                </Link>
                {roots.map((root) => {
                  const sub = children.get(root.id)
                  return sub?.length ? (
                    <details key={root.id}>
                      <summary>
                        {root.name}
                        <StoreIcon name="down" size={18} />
                      </summary>
                      <Link href={href(root)}>Бүгдийг харах</Link>
                      {sub.map((c) => (
                        <div key={c.id}>{link(c)}</div>
                      ))}
                    </details>
                  ) : (
                    <div key={root.id}>{link(root)}</div>
                  )
                })}
              </nav>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Link href={base} className={styles.brand} aria-label="Барилга — Нүүр">
          <BrandMark />
          Барилга
        </Link>
        <Search />
        <div className={styles.actions}>
          <NavSessionActions />
        </div>
      </div>
      <div className={styles.strip}>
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
          <button
            type="button"
            className={styles.browse}
            aria-expanded={open === "all"}
            aria-controls="categories-menu"
            onClick={() => show(open === "all" ? null : "all")}
          >
            <StoreIcon name="grid" size={17} />
            Бүх ангилал
            <StoreIcon name="down" size={16} />
          </button>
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
                onPointerEnter={(e) =>
                  hover(e, children.has(c.id) ? c.id : null)
                }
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
            <StoreIcon name="history" size={18} />
            Захиалгын түүх
          </Link>
        </nav>
      </div>
    </header>
  )
}
