// Keep server and browser output identical even without Mongolian ICU data.
const storeDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ulaanbaatar",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

export function formatStoreDate(
  value: string | Date | null | undefined,
  withTime = false
) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  const { year, month, day, hour, minute } = Object.fromEntries(
    storeDate.formatToParts(date).map(({ type, value }) => [type, value])
  )
  return `${year}.${month}.${day}${withTime ? ` ${hour}:${minute}` : ""}`
}
