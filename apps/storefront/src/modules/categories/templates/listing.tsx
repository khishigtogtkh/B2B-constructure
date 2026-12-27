"use client"

import { sizeAndUnit } from "@/lib/util/size-and-unit"
import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react"
import {
  usePathname,
  useSearchParams,
  useRouter,
  useParams,
} from "next/navigation"
import Link from "next/link"
import type { StoreProduct, StoreProductVariant } from "@medusajs/types"
import type { Results } from "./index"
import { canOrder } from "@/modules/home/availability"
import ProductCard, {
  priceOf,
} from "@/modules/products/components/product-card"
import Filters, { priceLabel } from "./filters"
import s from "./listing.module.css"

type Props = {
  results: Results
  products: StoreProduct[]
  page: number
  limit: number
  sort: string
  regionId: string
  currency: string
}
export default function Listing({
  results,
  products,
  page,
  limit,
  sort,
  regionId,
  currency,
}: Props) {
  const { countryCode } = useParams<{ countryCode: string }>()
  const base = "/" + countryCode
  const router = useRouter(),
    path = usePathname(),
    applied = useSearchParams()
  const [pending, start] = useTransition()
  // A choice shows at once, and more can be made while the products load.
  const [query, setQuery] = useOptimistic(applied.toString())
  const params = new URLSearchParams(query)
  const [compare, setCompare] = useState<Comparison[]>([])
  const dialog = useRef<HTMLDialogElement>(null)
  const sheet = useRef<HTMLDialogElement>(null)
  const section = useRef<HTMLElement>(null)
  const backToStart = useRef(false)
  const trail = results.trail ?? [],
    name = trail.at(-1)?.name ?? "Бүх бараа"
  const list = params.get("view") === "list"
  const stock = params.get("stock") === "1"
  const filters = params.getAll("f")
  const prices = params
    .getAll("price")
    .filter((value) => /^\d{1,12}-(\d{1,12})?$/.test(value))
  // What is on the page follows the products, not the choice still loading
  const narrowed = applied.has("f") || applied.has("price")
  function update(key: string, val = "") {
    const q = new URLSearchParams(params)
    if (key !== "view") q.delete("page")
    if (key === "clear") ["stock", "price", "f"].forEach((k) => q.delete(k))
    else if (key === "f" || key === "price") {
      const chosen = q.getAll(key)
      if (chosen.includes(val)) q.delete(key, val)
      else if (chosen.length < (key === "f" ? 60 : 10)) q.append(key, val)
    } else if (val) q.set(key, val)
    else q.delete(key)
    backToStart.current = key !== "page" && key !== "view"
    start(() => {
      setQuery(q.toString())
      router.push(path + "?" + q, { scroll: key === "page" })
    })
  }
  // Filters can be used from anywhere on the page. Other products then start
  // from the first one, instead of leaving the shopper somewhere in the middle.
  useEffect(() => {
    if (!backToStart.current) return
    backToStart.current = false
    if (section.current && section.current.getBoundingClientRect().top < 0)
      section.current.scrollIntoView()
  }, [results])
  const chips = [
    ...(stock ? [{ label: "Бэлэн бараа", key: "stock", val: "" }] : []),
    ...prices.map((val) => ({
      label: priceLabel(val, currency),
      key: "price",
      val,
    })),
    ...filters.map((val) => {
      let label = "Сонголт"
      try {
        label = JSON.parse(val)[1]
      } catch {}
      return { label, key: "f", val }
    }),
  ]
  // What means the same in every category goes along to the next one
  const kept = new URLSearchParams(
    ["stock", "sort", "view"].flatMap((key) => {
      const value = params.get(key)
      return value ? [[key, value]] : []
    })
  )
  const category = (handle?: string) =>
    base +
    "/categories" +
    (handle ? "/" + handle.split("/").map(encodeURIComponent).join("/") : "") +
    (kept.size ? "?" + kept : "")
  const sidebar = (
    <Filters
      results={results}
      currency={currency}
      stock={stock}
      prices={prices}
      choices={filters}
      count={chips.length}
      categoryHref={category}
      onChange={update}
    />
  )
  const last = Math.ceil(results.total / limit)
  return (
    <main className={s.wrap} data-testid="category-container">
      <nav className={s.crumbs} aria-label="Ангиллын зам">
        <Link href={base}>Нүүр</Link> /{" "}
        {trail.length ? (
          <Link href={category()}>Бүх ангилал</Link>
        ) : (
          <b>Бүх ангилал</b>
        )}
        {trail.map((c, i) => (
          <span key={c.id}>
            {" "}
            /{" "}
            {i === trail.length - 1 ? (
              <b>{c.name}</b>
            ) : (
              <Link href={category(c.handle)}>{c.name}</Link>
            )}
          </span>
        ))}
      </nav>
      {!!results.children?.length && (
        <div className={s.children}>
          {results.children.map((c) => (
            <Link prefetch={false} href={category(c.handle)} key={c.id}>
              {c.name} ›
            </Link>
          ))}
        </div>
      )}
      <div className={s.layout}>
        <aside>{sidebar}</aside>
        <dialog ref={sheet}>
          <button className={s.close} onClick={() => sheet.current?.close()}>
            Хаах ×
          </button>
          {sidebar}
          <button className={s.primary} onClick={() => sheet.current?.close()}>
            {results.total} бараа харах
          </button>
        </dialog>
        <section ref={section} aria-busy={pending}>
          <div className={s.top}>
            <h1>
              {name} <span aria-live="polite">{results.total} бараа</span>
            </h1>
            <button
              className={s.mobile}
              onClick={() => sheet.current?.showModal()}
            >
              Шүүлтүүр{chips.length > 0 && ` (${chips.length})`}
            </button>
            <select
              value={sort}
              aria-label="Эрэмбэлэх"
              onChange={(e) => update("sort", e.target.value)}
            >
              <option value="new">Шинэ эхэнд</option>
              <option value="title">Нэрээр</option>
              <option value="asc">Суурь үнэ ↑</option>
              <option value="desc">Суурь үнэ ↓</option>
            </select>
            <div className={s.mode}>
              {["grid", "list"].map((m) => (
                <button
                  key={m}
                  aria-label={m === "list" ? "Жагсаалт" : "Карт"}
                  aria-pressed={list === (m === "list")}
                  onClick={() => update("view", m)}
                >
                  <svg viewBox="0 0 20 20" width="18" fill="currentColor">
                    <path
                      d={
                        m === "list"
                          ? "M1 2h18v3H1zM1 9h18v3H1zM1 16h18v3H1z"
                          : "M1 1h8v8H1zM11 1h8v8h-8zM1 11h8v8H1zM11 11h8v8h-8z"
                      }
                    />
                  </svg>
                </button>
              ))}
            </div>
          </div>
          <div className={s.chips}>
            {chips.map((c) => (
              <button key={c.key + c.val} onClick={() => update(c.key, c.val)}>
                {c.label} ×
              </button>
            ))}
          </div>
          {(prices.length > 0 || sort === "asc" || sort === "desc") && (
            <p>Суурь үнээр тооцов. Таны гэрээний үнэ өөр байж болно.</p>
          )}
          {!products.length && (
            <div className={s.empty}>
              Тохирох бараа олдсонгүй.{" "}
              <button onClick={() => update("clear")}>Шүүлтүүр цэвэрлэх</button>{" "}
              · <Link href={base + "/categories"}>Бүх бараа</Link>
            </div>
          )}
          <div className={list ? s.list : s.grid}>
            {products.map((p) => {
              const vid = results.items!.find((i) => i.id === p.id)!.vid
              const url = base + "/products/" + p.handle
              // With filters on, show the size that matched them even when
              // it is sold out, not another one.
              const match = p.variants?.find((v) => v.id === vid)
              const initial =
                narrowed || (match && canOrder(match)) ? vid : undefined
              const checked = compare.some((c) => c.id === p.id)
              return (
                <ProductCard
                  key={p.id + vid + narrowed}
                  product={p}
                  regionId={regionId}
                  initialVariantId={initial}
                  list={list}
                  locked={checked}
                  footer={(variant) => (
                    <label>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={compare.length >= 4 && !checked}
                        onChange={() =>
                          setCompare((prev) =>
                            prev.some((c) => c.id === p.id)
                              ? prev.filter((c) => c.id !== p.id)
                              : [...prev, comparison(p, variant, url)]
                          )
                        }
                      />
                      Харьцуулах
                    </label>
                  )}
                />
              )
            })}
          </div>
          <div className={s.pages}>
            <select
              aria-label="Хуудас тутамд"
              value={limit}
              onChange={(e) => update("limit", e.target.value)}
            >
              {[24, 48, 96].map((n) => (
                <option value={n} key={n}>
                  {n} бараа
                </option>
              ))}
            </select>
            {last > 1 && (
              <>
                <button
                  disabled={page === 1}
                  onClick={() => update("page", String(page - 1))}
                >
                  ←
                </button>
                <select
                  aria-label="Хуудас"
                  value={page}
                  onChange={(e) => update("page", e.target.value)}
                >
                  {Array.from({ length: last }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1} / {last}
                    </option>
                  ))}
                </select>
                <button
                  disabled={page === last}
                  onClick={() => update("page", String(page + 1))}
                >
                  →
                </button>
              </>
            )}
          </div>
        </section>
      </div>
      {!!compare.length && (
        <div className={s.bar}>
          <button
            disabled={compare.length < 2}
            onClick={() => dialog.current?.showModal()}
          >
            Харьцуулах ({compare.length}/4)
          </button>
          <button onClick={() => setCompare([])}>Цэвэрлэх ×</button>
        </div>
      )}
      <dialog ref={dialog}>
        <button className={s.close} onClick={() => dialog.current?.close()}>
          Хаах ×
        </button>
        <h2>Бараа харьцуулах</h2>
        <table>
          <tbody>
            {(["name", "sku", "variant", "price", "stock"] as const).map(
              (k, i) => (
                <tr key={k}>
                  <th>{["Бараа", "Код", "Хувилбар", "Үнэ", "Үлдэгдэл"][i]}</th>
                  {compare.map((c) => (
                    <td key={c.id}>
                      {k === "name" ? <Link href={c.url}>{c.name}</Link> : c[k]}
                    </td>
                  ))}
                </tr>
              )
            )}
          </tbody>
        </table>
      </dialog>
    </main>
  )
}

type Comparison = {
  id: string
  name: string
  sku: string
  price: string
  variant: string
  stock: string
  url: string
}

function comparison(
  product: StoreProduct,
  variant: StoreProductVariant | undefined,
  url: string
): Comparison {
  const { size, unit } = sizeAndUnit(variant)
  const price = priceOf(variant)
  return {
    id: product.id,
    name: product.title,
    sku: variant?.sku || "—",
    price: price ? price + (unit && " / " + unit) : "Үнэ оруулаагүй",
    variant: size || "—",
    stock: !variant
      ? "Дууссан"
      : !variant.manage_inventory
      ? "Захиалах боломжтой"
      : (variant.inventory_quantity || 0) > 0
      ? "Бэлэн · " + variant.inventory_quantity
      : variant.allow_backorder
      ? "Урьдчилан захиална"
      : "Дууссан",
    url,
  }
}
