"use server"

import { headers } from "next/headers"

const TAX_OFFICE = "https://api.ebarimt.mn/api/info/check"

const DAY = 24 * 60 * 60 * 1000
const WINDOW = 15 * 60 * 1000
const MAX_LOOKUPS = 30
const MAX_KEPT = 5000

const names = new Map<string, { name: string; until: number }>()
const lookups = new Map<string, { count: number; until: number }>()

/** Whoever is signing up isn't logged in yet, so this is open to everyone. */
const mayLookUp = async () => {
  const visitor =
    (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? ""
  const now = Date.now()
  const current = lookups.get(visitor)

  if (current && current.until > now) {
    return ++current.count <= MAX_LOOKUPS
  }
  if (lookups.size >= MAX_KEPT) lookups.clear()
  lookups.set(visitor, { count: 1, until: now + WINDOW })
  return true
}

/**
 * The name the tax office has for a registration number, or null. It only saves
 * typing: the service is public but undocumented, so nothing may depend on it.
 */
export const lookUpCompanyName = async (
  registrationNumber: string
): Promise<string | null> => {
  if (!/^\d{7}$/.test(registrationNumber)) return null

  const known = names.get(registrationNumber)
  if (known && known.until > Date.now()) return known.name
  if (!(await mayLookUp())) return null

  // Shared by both requests, so nobody waits longer than this.
  const signal = AbortSignal.timeout(3000)
  const get = async (path: string) => {
    const response = await fetch(`${TAX_OFFICE}/${path}`, {
      signal,
      cache: "no-store",
    })
    return response.ok ? (await response.json())?.data : null
  }

  try {
    const tin = await get(`getTinInfo?regNo=${registrationNumber}`)
    if (!/^\d+$/.test(String(tin ?? ""))) return null

    const info = await get(`getInfo?tin=${tin}`)
    const name = info?.found && typeof info.name === "string" ? info.name : ""
    const cleaned = name.trim().slice(0, 200)
    if (!cleaned) return null

    if (names.size >= MAX_KEPT) names.clear()
    names.set(registrationNumber, { name: cleaned, until: Date.now() + DAY })
    return cleaned
  } catch {
    return null
  }
}
