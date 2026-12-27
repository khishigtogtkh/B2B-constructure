"use client"

import { suggestProducts } from "@/lib/data/catalog-search"
import StoreIcon from "@/modules/common/icons/store-icon"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Thumbnail from "@/modules/products/components/thumbnail"
import { useState, useEffect } from "react"
import s from "./search.module.css"

type Suggestions = Awaited<ReturnType<typeof suggestProducts>>

function Match({ text, query }: { text: string; query: string }) {
  const index = text.toLowerCase().indexOf(query.toLowerCase())
  if (index < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + query.length)}</mark>
      {text.slice(index + query.length)}
    </>
  )
}

export default function SearchPanel({
  query,
  countryCode,
  onNavigate,
}: {
  query: string
  countryCode: string
  onNavigate: () => void
}) {
  const [data, setData] = useState<Suggestions | null>()
  const [attempt, setAttempt] = useState(0)
  // The parent keys this panel by query. Ignore a response after the term changes.
  useEffect(() => {
    let current = true
    const timer = setTimeout(() => {
      suggestProducts(countryCode, query)
        .then((result) => {
          if (current) setData(result)
        })
        .catch(() => {
          if (current) setData(null)
        })
    }, 250)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [countryCode, query, attempt])

  if (data === undefined)
    return (
      <div role="status" className={s.loading} data-testid="search-loading">
        <span className="sr-only">Хайж байна…</span>
        {[1, 2, 3].map((n) => (
          <div key={n} className="store-skeleton" />
        ))}
      </div>
    )
  if (!data)
    return (
      <div className={s.message} role="alert" data-testid="search-error">
        Хайлт амжилтгүй боллоо.
        <button
          type="button"
          onClick={() => {
            setData(undefined)
            setAttempt((n) => n + 1)
          }}
        >
          Дахин оролдох
        </button>
      </div>
    )
  if (!data.items.length)
    return (
      <div className={s.message} role="status" data-testid="search-no-results">
        <b>«{query}» гэсэн хайлтад бараа олдсонгүй.</b>
        Нэрийг товчилж эсвэл кодоор нь хайгаарай.
        <LocalizedClientLink href="/categories" onClick={onNavigate}>
          Бүх ангиллыг үзэх
        </LocalizedClientLink>
      </div>
    )
  return (
    <>
      <div role="status" className={s.count}>
        {data.count} бараа олдлоо
      </div>
      <ul className={s.hits} data-testid="search-results">
        {data.items.map((item) => (
          <li key={item.id}>
            <LocalizedClientLink
              href={item.href}
              onClick={onNavigate}
              prefetch={false}
              data-testid="search-hit-link"
            >
              <Thumbnail
                thumbnail={item.thumbnail}
                size="square"
                className={s.thumb}
              />
              <div>
                <b data-testid="search-hit-title">
                  <Match text={item.title} query={query} />
                </b>
                <small>
                  {item.sku && <>Код · <Match text={item.sku} query={query} /></>}
                  {item.sku && item.size && " · "}
                  {item.size}
                </small>
              </div>
              <strong>
                {item.price ?? "Үнэ оруулаагүй"}
                {item.unit && item.price && <small> / {item.unit}</small>}
              </strong>
            </LocalizedClientLink>
          </li>
        ))}
      </ul>
      <button type="submit" className={s.all}>
        Бүх үр дүнг харах <StoreIcon name="right" size={16} />
      </button>
    </>
  )
}
