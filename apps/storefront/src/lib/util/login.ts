let typed = ""
let password = ""

/**
 * The email somebody typed on one of the login pages, so the next one has it.
 * It lives until the page is reloaded, and stays out of the address bar.
 */
export const typedEmail = {
  get: () => typed,
  set: (email: string) => {
    typed = email
  },
}

/** Kept the same way, only for going on with a sign up that stopped halfway. */
export const unfinishedPassword = {
  get: () => password,
  set: (value: string) => {
    password = value
  },
}

export const CONNECTION_LOST =
  "Холболт тасарлаа. Интернэт холболтоо шалгаад дахин оролдоно уу."

/** Next.js redirects by throwing, anything else is a request that failed. */
export const isRedirect = (error: any) =>
  !!error?.digest?.startsWith?.("NEXT_REDIRECT")

const LOGIN_PAGES = /^\/(login|register|forgot-password|reset-password)(\/|$)/

/**
 * Where to go after logging in, as a path in this store without its country.
 * Anyone can write a link, so whatever could lead to another site is dropped.
 */
export const safeNext = (value: unknown): string | undefined => {
  if (typeof value !== "string" || !/^\/(?![/\\])/.test(value)) return undefined

  try {
    const url = new URL(value, "http://store")
    const path = url.pathname + url.search
    const isUsable =
      url.origin === "http://store" &&
      path.length > 1 &&
      path.length <= 1000 &&
      !path.startsWith("//") &&
      !LOGIN_PAGES.test(path)

    return isUsable ? path : undefined
  } catch {
    return undefined
  }
}

type LoginPage = "login" | "register" | "forgot-password"

/** A login page that leads to `next` in the end. */
export const loginHref = (next?: string, page: LoginPage = "login") => {
  const path = safeNext(next)

  return `/${page}${path ? "?next=" + encodeURIComponent(path) : ""}`
}

/** The path of a page without its country, such as /products/cement. */
export const withoutCountry = (path: string) =>
  path.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/"
