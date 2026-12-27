import { convertToLocale } from "@/lib/util/money"
import Link from "next/link"
import { useState } from "react"
import s from "./filters.module.css"
import type { Results } from "./index"

export type Facet = NonNullable<Results["facets"]>[number]
type PriceRange = { min: number; max: number | null }

const SHOWN = 6
const CATEGORIES_SHOWN = 8
/** Past this many, a group only starts with what several products share. */
const LONG = 8
const SEARCHABLE = 15
const ORDER = ["Брэнд", "Материал", "Зориулалт", "Өнгө", "Марк, бат бэх"]
const LAST = "Хэмжээ, төрөл"

export const choiceValue = ({ k, val }: Pick<Facet, "k" | "val">) =>
  JSON.stringify([k, val])
export const priceValue = ({ min, max }: PriceRange) => `${min}-${max ?? ""}`

export const priceLabel = (value: string, currency: string) => {
  const [min, max] = value.split("-")
  const money = (amount: string) =>
    convertToLocale({ amount: Number(amount), currency_code: currency })
  if (!max) return `${money(min)}-аас дээш`
  if (!Number(min)) return `${money(max)} хүртэл`
  return `${money(min)} – ${money(max).replace(/^\D+/, "")}`
}

/** Groups in the order they matter, without those that can't narrow anything. */
function facetGroups(facets: Facet[], chosen: string[]) {
  const groups = new Map<string, Facet[]>()
  for (const facet of facets) {
    groups.set(facet.k, [...(groups.get(facet.k) ?? []), facet])
  }
  const place = (name: string) =>
    name === LAST
      ? ORDER.length + 1
      : ORDER.includes(name)
      ? ORDER.indexOf(name)
      : ORDER.length
  return [...groups]
    .filter(
      ([, options]) =>
        options.length > 1 || chosen.includes(choiceValue(options[0]))
    )
    .sort(([a], [b]) => place(a) - place(b))
}

export default function Filters({
  results,
  currency,
  stock,
  prices,
  choices,
  count,
  categoryHref,
  onChange,
}: {
  results: Results
  currency: string
  stock: boolean
  prices: string[]
  choices: string[]
  /** How many are applied. */
  count: number
  /** Without a handle, the page with every category. */
  categoryHref: (handle?: string) => string
  onChange: (key: "stock" | "price" | "f" | "clear", value?: string) => void
}) {
  const ranges = results.prices ?? []

  return (
    <div className={s.filters}>
      <div className={s.head}>
        <b>Шүүлтүүр</b>
        {count > 0 && (
          <button type="button" onClick={() => onChange("clear")}>
            Цэвэрлэх ({count})
          </button>
        )}
      </div>

      <label className={s.switch}>
        Бэлэн бараа
        <input
          type="checkbox"
          role="switch"
          checked={stock}
          onChange={() => onChange("stock", stock ? "" : "1")}
        />
      </label>

      <Categories
        // Starts folded again in every category
        key={results.trail?.at(-1)?.id}
        results={results}
        href={categoryHref}
      />

      {(ranges.length > 1 || prices.length > 0) && (
        <details open>
          <summary>Үнэ</summary>
          {ranges.map((range) => {
            const value = priceValue(range)
            return (
              <Option
                key={value}
                label={priceLabel(value, currency)}
                count={range.n}
                checked={prices.includes(value)}
                onChange={() => onChange("price", value)}
              />
            )
          })}
        </details>
      )}

      {facetGroups(results.facets ?? [], choices).map(([title, options]) => (
        <Group
          key={title}
          title={title}
          options={options}
          choices={choices}
          onToggle={(value) => onChange("f", value)}
        />
      ))}
    </div>
  )
}

/** The way back up, and the categories one step further down. */
function Categories({
  results,
  href,
}: {
  results: Results
  href: (handle?: string) => string
}) {
  const [isExpanded, setExpanded] = useState(false)
  const children = results.children ?? []
  const parent = results.trail?.at(-2)

  if (!children.length && !results.trail?.length) return null

  return (
    <details open>
      <summary>Ангилал</summary>
      {!!results.trail?.length && (
        <Link prefetch={false} href={href(parent?.handle)} className={s.back}>
          ‹ {parent?.name ?? "Бүх ангилал"}
        </Link>
      )}
      <ul>
        {children
          .slice(0, isExpanded ? undefined : CATEGORIES_SHOWN)
          .map((child) => (
            <li key={child.id}>
              <Link
                prefetch={false}
                href={href(child.handle)}
                className={s.row}
              >
                <span>{child.name}</span>
                <small>{child.n}</small>
              </Link>
            </li>
          ))}
      </ul>
      {children.length > CATEGORIES_SHOWN && (
        <button
          type="button"
          className={s.more}
          onClick={() => setExpanded(!isExpanded)}
        >
          {isExpanded ? "Хураах" : `Бүгдийг харах (${children.length})`}
        </button>
      )}
    </details>
  )
}

function Group({
  title,
  options,
  choices,
  onToggle,
}: {
  title: string
  options: Facet[]
  choices: string[]
  onToggle: (value: string) => void
}) {
  const [isExpanded, setExpanded] = useState(false)
  const [term, setTerm] = useState("")

  const isChosen = (option: Facet) => choices.includes(choiceValue(option))
  const common =
    options.length > LONG ? options.filter(({ n }) => n > 1) : options
  // What is chosen stays in sight, however rare it is
  const short = options.filter(
    (option) => isChosen(option) || common.slice(0, SHOWN).includes(option)
  )
  const all = [...options].sort((a, b) =>
    a.val.localeCompare(b.val, "mn", { numeric: true })
  )
  const shown = isExpanded
    ? all.filter(({ val }) =>
        val.toLowerCase().includes(term.trim().toLowerCase())
      )
    : short

  return (
    <details open>
      <summary>{title}</summary>
      {isExpanded && options.length > SEARCHABLE && (
        <input
          className="store-field"
          type="search"
          aria-label={title + " хайх"}
          placeholder="Хайх"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      )}
      {!shown.length && isExpanded && <p role="status">Сонголт олдсонгүй</p>}
      {shown.map((option) => (
        <Option
          key={option.val}
          label={option.val}
          count={option.n}
          checked={isChosen(option)}
          onChange={() => onToggle(choiceValue(option))}
        />
      ))}
      {options.length > short.length && (
        <button
          type="button"
          className={s.more}
          onClick={() => {
            setExpanded(!isExpanded)
            setTerm("")
          }}
        >
          {isExpanded ? "Хураах" : `Бүгдийг харах (${options.length})`}
        </button>
      )}
    </details>
  )
}

function Option({
  label,
  count,
  checked,
  onChange,
}: {
  label: string
  count: number
  checked: boolean
  onChange: () => void
}) {
  return (
    <label className={s.row} data-empty={(!count && !checked) || undefined}>
      <input
        type="checkbox"
        checked={checked}
        disabled={!count && !checked}
        onChange={onChange}
      />
      <span>{label}</span>
      <small>{count}</small>
    </label>
  )
}
