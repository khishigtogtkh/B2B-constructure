"use client"

import EmptyState from "@/modules/common/components/empty-state"

import { productHref } from "@/lib/util/catalog-variant"
import CatalogPath from "@/modules/common/components/catalog-path"
import StoreIcon from "@/modules/common/icons/store-icon"
import Thumbnail from "@/modules/products/components/thumbnail"
import { ViewMode } from "@/modules/home/controls"
import catalog from "@/modules/home/catalog.module.css"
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
        const pair = JSON.parse(val)
        if (Array.isArray(pair) && typeof pair[1] === "string") label = pair[1]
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
    <div className={`store-ui ${s.wrap}`} data-testid="category-container">
      <div className={s.container}>
        <CatalogPath
          items={[
            { label: "Нүүр", href: base },
            {
              label: "Бүх ангилал",
              href: trail.length ? category() : undefined,
            },
            ...trail.map((c, i) => ({
              label: c.name,
              href: i === trail.length - 1 ? undefined : category(c.handle),
            })),
          ]}
        />
        <div className={s.top}>
          <div className={catalog.title}>
            <h1 className="store-heading">{name}</h1>
            <span aria-live="polite">{results.total} бараа</span>
          </div>
          <div className={s.controls}>
            <button
              type="button"
              className={`store-field ${s.mobile}`}
              aria-haspopup="dialog"
              aria-label={`Шүүлтүүр, ${chips.length} сонгосон`}
              onClick={() => sheet.current?.showModal()}
            >
              <StoreIcon name="filter" size={18} />
              <span>Шүүлтүүр</span>
              {!!chips.length && <b>{chips.length}</b>}
            </button>
            <label className={`store-field ${catalog.sort}`}>
              <StoreIcon name="sort" size={18} />
              <select
                value={params.get("sort") ?? sort}
                aria-label="Эрэмбэлэх"
                onChange={(e) => update("sort", e.target.value)}
              >
                <option value="new">Шинэ эхэнд</option>
                <option value="title">Нэрээр</option>
                <option value="asc">Суурь үнэ ↑</option>
                <option value="desc">Суурь үнэ ↓</option>
              </select>
              <StoreIcon name="down" size={16} />
            </label>
            <ViewMode list={list} onChange={(mode) => update("view", mode)} />
          </div>
        </div>
        {!!results.children?.length && (
          <div className={s.children}>
            {results.children.map((c) => (
              <Link prefetch={false} href={category(c.handle)} key={c.id}>
                {c.name} <StoreIcon name="right" size={14} />
              </Link>
            ))}
          </div>
        )}
        <div className={s.layout}>
          <aside aria-label="Бараа шүүх">{sidebar}</aside>
          <dialog
            className={s.sheet}
            ref={sheet}
            aria-label="Шүүлтүүр"
            onClick={(e) => {
              if (
                e.target === e.currentTarget ||
                (e.target as HTMLElement).closest("a")
              )
                sheet.current?.close()
            }}
          >
            <div className={s.sheetBody}>
              <button
                className={s.close}
                aria-label="Шүүлтүүр хаах"
                onClick={() => sheet.current?.close()}
              >
                <StoreIcon name="close" />
              </button>
              {sidebar}
              <div className={s.apply}>
                <button
                  className="store-button"
                  disabled={pending}
                  onClick={() => sheet.current?.close()}
                >
                  {pending ? "Шүүж байна…" : results.total + " бараа харах"}
                </button>
              </div>
            </div>
          </dialog>
          <section ref={section} aria-busy={pending}>
            {!!chips.length && (
              <div className={s.chips}>
                {chips.map((c) => (
                  <button
                    key={c.key + c.val}
                    aria-label={c.label + " шүүлтүүрийг хасах"}
                    onClick={() => update(c.key, c.val)}
                  >
                    {c.label} <StoreIcon name="close" size={14} />
                  </button>
                ))}
                <button onClick={() => update("clear")}>
                  Бүгдийг цэвэрлэх
                </button>
              </div>
            )}
            {(prices.length > 0 || sort === "asc" || sort === "desc") && (
              <p>Суурь үнээр тооцов. Таны гэрээний үнэ өөр байж болно.</p>
            )}
            {!products.length && (
              <EmptyState
                title={chips.length ? "Тохирох бараа олдсонгүй" : "Энд харуулах бараа алга"}
                description={chips.length ? "Шүүлтүүрээ цэвэрлээд дахин үзээрэй." : "Өөр ангилал сонгох эсвэл барааны нэрээр хайгаарай."}
              >
                {chips.length ? (
                  <button className="store-button" onClick={() => update("clear")}>
                    Шүүлтүүр цэвэрлэх
                  </button>
                ) : (
                  <Link className="store-button" href={base + (trail.length || page > 1 ? "/categories" : "/search")}>
                    {trail.length || page > 1 ? "Бүх ангиллыг үзэх" : "Бараа хайх"}
                  </Link>
                )}
              </EmptyState>
            )}
            <div className={list ? s.list : s.grid}>
              {products.map((p) => {
                const vid = results.items!.find((i) => i.id === p.id)!.vid
                const url = (id?: string) => base + productHref(p.handle, id)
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
                          aria-label={p.title + " харьцуулах"}
                          checked={checked}
                          disabled={compare.length >= 4 && !checked}
                          onChange={() =>
                            setCompare((prev) =>
                              prev.some((c) => c.id === p.id)
                                ? prev.filter((c) => c.id !== p.id)
                                : [
                                    ...prev,
                                    comparison(p, variant, url(variant?.id)),
                                  ]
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
            {!!products.length && (
              <nav className={s.pages} aria-label="Хуудас">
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
                      aria-label="Өмнөх хуудас"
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
                      aria-label="Дараах хуудас"
                      disabled={page === last}
                      onClick={() => update("page", String(page + 1))}
                    >
                      →
                    </button>
                  </>
                )}
              </nav>
            )}
          </section>
        </div>
        {!!compare.length && (
          <div className={s.bar}>
            <ul className={s.selected} aria-label="Сонгосон бараа">
              {compare.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    title={item.name + " · " + item.variant}
                    aria-label={item.name + " — харьцуулалтаас хасах"}
                    onClick={() =>
                      setCompare((items) => items.filter((c) => c.id !== item.id))
                    }
                  >
                    <Thumbnail size="square" thumbnail={item.thumbnail} />
                    <StoreIcon name="close" size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <button
              className="store-button"
              disabled={compare.length < 2}
              onClick={() => dialog.current?.showModal()}
            >
              {compare.length === 1 ? "Дахин 1 сонгоно уу" : `Харьцуулах (${compare.length}/4)`}
            </button>
            <button onClick={() => setCompare([])}>
              Цэвэрлэх <StoreIcon name="close" size={15} />
            </button>
          </div>
        )}
        <dialog
          ref={dialog}
          className={s.comparison}
          aria-label="Бараа харьцуулах"
        >
          <div className={s.dialogTitle}>
            <h2>Бараа харьцуулах ({compare.length})</h2>
            <button
              className={s.close}
              aria-label="Харьцуулалтыг хаах"
              onClick={() => dialog.current?.close()}
            >
              <StoreIcon name="close" />
            </button>
          </div>
          <div
            className={s.scroll}
            tabIndex={0}
            role="region"
            aria-label="Харьцуулсан барааны мэдээлэл"
          >
            <table data-pair={compare.length === 2 || undefined}>
              <tbody>
                {(["name", "sku", "variant", "price", "stock"] as const).map(
                  (k, i) => (
                    <tr key={k}>
                      <th scope="row">
                        {["Бараа", "Код", "Хувилбар", "Үнэ", "Үлдэгдэл"][i]}
                      </th>
                      {compare.map((c) => (
                        <td key={c.id}>
                          {k === "name" ? (
                            <Link href={c.url}>
                              <Thumbnail
                                className={s.thumb}
                                size="square"
                                thumbnail={c.thumbnail}
                              />
                              {c.name}
                            </Link>
                          ) : (
                            c[k]
                          )}
                        </td>
                      ))}
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </dialog>
      </div>
    </div>
  )
}

type Comparison = {
  thumbnail?: string | null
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
    thumbnail: product.thumbnail,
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
