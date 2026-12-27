import { updateLineItem } from "@/lib/data/cart"
import { StoreCartLineItem } from "@medusajs/types"
import { useState } from "react"
import styles from "../../cart.module.css"

export default function AddNoteButton({
  item, disabled,
}: {
  item: StoreCartLineItem
  disabled?: boolean
}) {
  const [note, setNote] = useState(String(item.metadata?.note || ""))
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  async function save(value: string) {
    setEditing(false)
    if (value === note) return
    setSaving(true)
    setFailed(false)
    try {
      await updateLineItem({
        lineId: item.id,
        data: { quantity: item.quantity, metadata: { note: value } },
      })
      setNote(value)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.note}>
      {editing ? (
        <input
          autoFocus
          defaultValue={note}
          aria-label="Барааны тэмдэглэл"
          placeholder="Тэмдэглэл бичих"
          onBlur={(e) => save(e.currentTarget.value.trim())}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur()
            if (e.key === "Escape") {
              e.stopPropagation()
              e.currentTarget.value = note
              e.currentTarget.blur()
            }
          }}
        />
      ) : (
        <button type="button" disabled={disabled || saving} onClick={() => setEditing(true)}>
          {saving ? "Хадгалж байна…" : note || "+ Тэмдэглэл нэмэх"}
        </button>
      )}
      {failed && <p role="alert">Тэмдэглэл хадгалагдсангүй.</p>}
    </div>
  )
}
