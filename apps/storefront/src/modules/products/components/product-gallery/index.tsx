"use client"

import StoreIcon from "@/modules/common/icons/store-icon"
import PlaceholderImage from "@/modules/common/icons/placeholder-image"
import type { StoreProduct } from "@medusajs/types"
import Image from "next/image"
import { useRef, useState } from "react"
import styles from "./product-gallery.module.css"

export default function ProductGallery({ product }: { product: StoreProduct }) {
  const images = product.images?.length
    ? product.images.map((image) => image.url)
    : product.thumbnail
    ? [product.thumbnail]
    : []
  const [index, setIndex] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const url = images[index]
  const many = images.length > 1

  function step(by: number) {
    const next = (index + by + images.length) % images.length
    setIndex(next)
    const row = strip.current
    const thumb = row?.children[next] as HTMLElement | undefined
    if (row && thumb) {
      row.scrollLeft =
        thumb.offsetLeft - (row.clientWidth - thumb.clientWidth) / 2
    }
  }

  const swipe = {
    onTouchStart(e: React.TouchEvent) {
      const touch = e.touches[0]
      start.current =
        e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
      swiped.current = false
    },
    onTouchEnd(e: React.TouchEvent) {
      const from = start.current
      start.current = null
      if (!many || !from) return
      const dx = e.changedTouches[0].clientX - from.x
      const dy = e.changedTouches[0].clientY - from.y
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        step(dx > 0 ? -1 : 1)
        swiped.current = true
      }
    },
  }

  if (!url) {
    return (
      <div className={styles.photo} data-empty>
        <PlaceholderImage size={48} />
      </div>
    )
  }

  return (
    <div className={styles.gallery}>
      <div className={styles.stage}>
        <button
          type="button"
          className={styles.photo}
          aria-label="Зургийг томоор харах"
          {...swipe}
          onClick={(event) => {
            if (event.detail && swiped.current) return
            setZoomed(true)
            dialog.current?.showModal()
          }}
        >
          <Image
            key={url}
            src={url}
            alt={product.title}
            fill
            priority
            sizes="(max-width: 767px) 100vw, (max-width: 1500px) 50vw, 680px"
          />
          <span className={styles.zoom}>
            <StoreIcon name="zoom" size={21} />
          </span>
          {many && (
            <span className={styles.indicator} aria-live="polite">
              {index + 1} / {images.length}
            </span>
          )}
        </button>
        {many && (
          <div className={styles.arrows}>
            <button type="button" aria-label="Өмнөх зураг" onClick={() => step(-1)}>
              <StoreIcon name="left" />
            </button>
            <button type="button" aria-label="Дараагийн зураг" onClick={() => step(1)}>
              <StoreIcon name="right" />
            </button>
          </div>
        )}
      </div>
      {many && (
        <div className={styles.thumbs} ref={strip}>
          {images.map((image, i) => (
            <button
              key={image + i}
              type="button"
              aria-label={"Зураг " + (i + 1)}
              aria-current={i === index}
              onClick={() => setIndex(i)}
            >
              <Image src={image} alt="" fill sizes="76px" />
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label={product.title}
        onClose={() => setZoomed(false)}
        {...swipe}
        onKeyDown={(e) => {
          if (many && e.key === "ArrowLeft") step(-1)
          if (many && e.key === "ArrowRight") step(1)
        }}
      >
        {zoomed && (
          <button
            className={styles.large}
            type="button"
            aria-label="Зургийг хураах"
            onClick={(event) => {
              if (!event.detail || !swiped.current) dialog.current?.close()
            }}
          >
            <Image key={url} src={url} alt={product.title} fill sizes="100vw" />
          </button>
        )}
        <button
          type="button"
          className={styles.close}
          aria-label="Хаах"
          onClick={() => dialog.current?.close()}
        >
          <StoreIcon name="close" />
        </button>
        {many && (
          <div className={styles.steps} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              aria-label="Өмнөх зураг"
              onClick={() => step(-1)}
            >
              <StoreIcon name="left" />
            </button>
            <span>
              {index + 1} / {images.length}
            </span>
            <button
              type="button"
              aria-label="Дараагийн зураг"
              onClick={() => step(1)}
            >
              <StoreIcon name="right" />
            </button>
          </div>
        )}
      </dialog>
    </div>
  )
}
