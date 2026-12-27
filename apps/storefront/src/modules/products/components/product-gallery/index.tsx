"use client"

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
  // Long and tall photos are never cropped, not even on phones.
  const [uneven, setUneven] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const url = images[index]
  const many = images.length > 1

  function step(by: number) {
    setIndex((index + by + images.length) % images.length)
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
      <button
        type="button"
        className={styles.photo}
        aria-label="Зургийг томоор харах"
        onClick={() => {
          setZoomed(true)
          dialog.current?.showModal()
        }}
      >
        <Image
          key={url}
          src={url}
          alt={product.title}
          data-uneven={uneven || undefined}
          onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => {
            const ratio = naturalWidth / naturalHeight
            setUneven(ratio < 0.9 || ratio > 1.2)
          }}
          fill
          priority
          sizes="(max-width: 767px) 100vw, (max-width: 1500px) 50vw, 680px"
        />
        <span className={styles.zoom} aria-hidden="true">
          <svg width="18" height="18" fill="none" stroke="currentColor">
            <circle cx="8" cy="8" r="5.5" strokeWidth="1.8" />
            <path d="m12 12 5 5M8 5.6v4.8M5.6 8h4.8" strokeWidth="1.8" />
          </svg>
        </span>
      </button>
      {many && (
        <div className={styles.thumbs}>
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
        onClick={() => dialog.current?.close()}
        onKeyDown={(e) => {
          if (many && e.key === "ArrowLeft") step(-1)
          if (many && e.key === "ArrowRight") step(1)
        }}
      >
        {zoomed && (
          <Image key={url} src={url} alt={product.title} fill sizes="100vw" />
        )}
        <button type="button" className={styles.close} aria-label="Хаах">
          ✕
        </button>
        {many && (
          <div className={styles.steps} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              aria-label="Өмнөх зураг"
              onClick={() => step(-1)}
            >
              ‹
            </button>
            <span>
              {index + 1} / {images.length}
            </span>
            <button
              type="button"
              aria-label="Дараагийн зураг"
              onClick={() => step(1)}
            >
              ›
            </button>
          </div>
        )}
      </dialog>
    </div>
  )
}
