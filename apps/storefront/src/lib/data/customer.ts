"use server"

import { sdk } from "@/lib/config"
import {
  BUYER_FIELDS,
  BuyerErrors,
  buyerErrors,
  BuyerValues,
  cleanValue,
} from "@/lib/util/buyer"
import { safeNext } from "@/lib/util/login"
import medusaError from "@/lib/util/medusa-error"
import { emailError, newPasswordError } from "@/lib/util/password"
import { B2BCustomer } from "@/types/global"
import { HttpTypes } from "@medusajs/types"
import { track } from "@vercel/analytics/server"
import { revalidateTag } from "next/cache"
import { redirect } from "next/navigation"
import { retrieveCart, updateCart } from "./cart"
import { getRegion } from "./regions"
import {
  getAuthHeaders,
  getCacheOptions,
  getCacheTag,
  getCartId,
  removeAuthToken,
  removeCartId,
  setAuthToken,
} from "./cookies"

export const retrieveCustomer = async (): Promise<B2BCustomer | null> => {
  const authHeaders = await getAuthHeaders()

  if (!("authorization" in authHeaders)) return null

  const headers = {
    ...authHeaders,
  }

  const next = {
    ...(await getCacheOptions("customers")),
  }

  return await sdk.client
    .fetch<{ customer: B2BCustomer }>(`/store/customers/me`, {
      method: "GET",
      query: {
        fields: "*employee, *orders",
      },
      headers,
      next,
    })
    .then(({ customer }) => customer as B2BCustomer)
    .catch(() => null)
}

export const updateCustomer = async (body: HttpTypes.StoreUpdateCustomer) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const updateRes = await sdk.store.customer
    .update(body, {}, headers)
    .then(({ customer }) => customer)
    .catch(medusaError)

  const cacheTag = await getCacheTag("customers")
  revalidateTag(cacheTag, { expire: 0 })

  return updateRes
}

const GENERIC_ERROR = "Алдаа гарлаа. Дахин оролдоно уу."

// Our own errors are in Mongolian. Anything else isn't meant for customers.
const toCustomerMessage = (error: any) => {
  const message = error?.message ?? ""

  if (/[а-яөү]/i.test(message)) {
    return message
  }

  console.error("Бүртгэлийн алдаа", error)
  return GENERIC_ERROR
}

const isUnauthorized = (error: any) => error?.status === 401

const revalidateAccount = async () => {
  const tags = await Promise.all(
    ["customers", "products", "carts"].map(getCacheTag)
  )

  tags.forEach((tag) => revalidateTag(tag, { expire: 0 }))
}

/**
 * Gives a cart that was filled before logging in to the customer's company.
 * Returns false when the cart was too old to keep, see `transferCart`.
 */
const claimCart = async (companyId?: string) => {
  const isKept = await transferCart()

  if (isKept && companyId && (await getCartId())) {
    await updateCart({ metadata: { company_id: companyId } })
  }

  return isKept
}

export type LoginGoal = {
  countryCode: string
  /** Where they were, or were on their way to. */
  next?: string
}

/** Goes back to where the customer was, or on with the order. */
const redirectAfterLogin = (
  { countryCode, next }: LoginGoal,
  isCartKept: boolean
) => {
  if (!/^[a-z]{2}$/.test(countryCode)) {
    return
  }

  if (!isCartKept) {
    redirect(`/${countryCode}/cart?cart_reset=1`)
  }

  redirect(`/${countryCode}${safeNext(next) ?? ""}`)
}

type Credentials = { email: string; password: string }

/** Emails are kept in lower case, so it doesn't matter how they are typed. */
const cleanCredentials = ({ email, password }: Credentials): Credentials => ({
  email: String(email).trim().toLowerCase(),
  password: String(password),
})

/** The token, or null when the email and password don't match. */
const getToken = async (credentials: Credentials) => {
  const token = await sdk.auth
    .login("customer", "emailpass", credentials)
    .catch((error) => {
      if (isUnauthorized(error)) {
        return null
      }
      throw error
    })

  if (token !== null && typeof token !== "string") {
    throw new Error(GENERIC_ERROR)
  }

  return token
}

/** Returns false when the cart they had couldn't be kept. */
const startSession = async (token: string) => {
  track("customer_logged_in")
  await setAuthToken(token)
  await revalidateAccount()

  const customer = await retrieveCustomer()

  // They are logged in, so a cart problem shouldn't look like a failed login
  return await claimCart(customer?.employee?.company_id).catch((error) => {
    console.error("Сагсыг таны бүртгэлтэй холбож чадсангүй.", error)
    return true
  })
}

export type LoginProblem = {
  message?: string
  isWrong?: boolean
  /** The password is right, but signing up stopped halfway. */
  isUnfinished?: boolean
}

export async function logIn(
  input: Credentials & LoginGoal
): Promise<LoginProblem> {
  let isCartKept = true

  try {
    const token = await getToken(cleanCredentials(input))

    if (!token) {
      return { isWrong: true }
    }

    const exists = await sdk.store.customer
      .retrieve({}, { authorization: `Bearer ${token}` })
      .then(() => true)
      .catch((error) => {
        if (isUnauthorized(error)) {
          return false
        }
        throw error
      })

    if (!exists) {
      return { isUnfinished: true }
    }

    isCartKept = await startSession(token)
  } catch (error: any) {
    return { message: toCustomerMessage(error) }
  }

  redirectAfterLogin(input, isCartKept)
  return {}
}

export type SignUpErrors = BuyerErrors & { email?: string; password?: string }
export type SignUpProblem = {
  message?: string
  errors?: SignUpErrors
  isEmailTaken?: boolean
}

/** Registers the customer and their company, and logs them in. */
export async function signUp(
  input: Credentials & LoginGoal & { buyer: BuyerValues }
): Promise<SignUpProblem> {
  const credentials = cleanCredentials(input)
  const buyer = {} as BuyerValues
  for (const field of BUYER_FIELDS) {
    buyer[field] = cleanValue(field, String(input.buyer?.[field] ?? ""))
  }

  const errors: SignUpErrors = {
    ...buyerErrors(buyer, BUYER_FIELDS),
    ...pickErrors({
      email: emailError(credentials.email),
      password: newPasswordError(credentials.password),
    }),
  }
  if (Object.keys(errors).length) {
    return { errors }
  }

  let isCartKept = true

  try {
    await sdk.client.fetch("/store/sign-up", {
      method: "POST",
      body: {
        ...credentials,
        contact_name: buyer.contact_name,
        name: buyer.company_name,
        registration_number: buyer.registration_number,
        city: buyer.city,
        address: buyer.address,
        phone: buyer.phone,
      },
    })
    track("customer_signed_up")
  } catch (error: any) {
    const message = error?.message ?? ""

    if (/имэйл бүртгэлтэй|already has an account/.test(message)) {
      return { isEmailTaken: true }
    }
    if (/регистртэй байгууллага бүртгэлтэй/.test(message)) {
      return {
        errors: {
          registration_number:
            "Энэ байгууллага бүртгэлтэй байна. Байгууллагынхаа админд хандана уу",
        },
      }
    }
    if (/нууц үг/i.test(message)) {
      return { errors: { password: message } }
    }
    return { message: toCustomerMessage(error) }
  }

  try {
    const token = await getToken(credentials)

    if (!token) {
      throw new Error("The new customer can't log in")
    }
    isCartKept = await startSession(token)
  } catch (error) {
    console.error("Couldn't log in after signing up", error)
    return { message: "Бүртгэл үүслээ. Нэвтрэх хэсгээр орно уу." }
  }

  redirectAfterLogin(input, isCartKept)
  return {}
}

const pickErrors = <T extends Record<string, string | undefined>>(errors: T) =>
  Object.fromEntries(
    Object.entries(errors).filter(([, error]) => error)
  ) as Partial<T>

/**
 * Asks for a link to choose a new password. It never tells whether the email
 * is registered. Returns a message when asking itself failed.
 */
export async function requestPasswordReset(
  email: string
): Promise<string | null> {
  const identifier = String(email).trim().toLowerCase()
  const error = emailError(identifier)

  if (error) {
    return error
  }

  return await sdk.auth
    .resetPassword("customer", "emailpass", { identifier })
    .then(() => null)
    .catch(toCustomerMessage)
}

export type NewPasswordProblem = {
  error?: string
  message?: string
  /** The link was used before, is too old, or was replaced by a newer one. */
  isExpired?: boolean
} | null

/** Sets a new password with the token of an emailed link. */
export async function resetPassword(
  token: string,
  password: string
): Promise<NewPasswordProblem> {
  const error = newPasswordError(String(password))

  if (error) {
    return { error }
  }

  try {
    await sdk.auth.updateProvider(
      "customer",
      "emailpass",
      { password },
      String(token)
    )
  } catch (error: any) {
    if (isUnauthorized(error)) {
      return { isExpired: true }
    }
    const message = toCustomerMessage(error)
    return message === GENERIC_ERROR ? { message } : { error: message }
  }

  // Whoever was logged in here does it again, with the new password
  await removeAuthToken()
  await revalidateAccount()
  return null
}

export type ChangePasswordProblem = {
  errors?: { current?: string; next?: string }
  message?: string
} | null

/** Every other device is logged out, this one stays logged in. */
export async function changePassword(
  current: string,
  next: string
): Promise<ChangePasswordProblem> {
  const errors = pickErrors({
    current: current ? undefined : "Одоогийн нууц үгээ бичнэ үү",
    next: newPasswordError(String(next)),
  })

  if (Object.keys(errors).length) {
    return { errors }
  }

  const customer = await retrieveCustomer()

  if (!customer) {
    return { message: "Нэвтрэх хугацаа дууссан байна. Дахин нэвтэрнэ үү." }
  }

  try {
    await sdk.client.fetch("/store/customers/me/password", {
      method: "POST",
      body: { current_password: current, new_password: next },
      headers: { ...(await getAuthHeaders()) },
    })

    const token = await getToken({
      email: customer.email.toLowerCase(),
      password: next,
    })
    if (token) {
      await setAuthToken(token)
    }
  } catch (error: any) {
    const message = toCustomerMessage(error)

    if (error?.status === 429 || message === GENERIC_ERROR) {
      return { message }
    }
    return /одоогийн нууц үг/i.test(message)
      ? { errors: { current: message } }
      : { errors: { next: message } }
  }

  await revalidateAccount()
  return null
}

export async function signout(countryCode: string, customerId: string) {
  await sdk.auth.logout()
  removeAuthToken()
  track("customer_logged_out")

  // remove next line if want the cart to persist after logout
  await removeCartId()

  const [authCacheTag, customerCacheTag, productsCacheTag, cartsCacheTag] =
    await Promise.all([
      getCacheTag("auth"),
      getCacheTag("customers"),
      getCacheTag("products"),
      getCacheTag("carts"),
    ])

  revalidateTag(authCacheTag, { expire: 0 })
  revalidateTag(customerCacheTag, { expire: 0 })
  revalidateTag(productsCacheTag, { expire: 0 })
  revalidateTag(cartsCacheTag, { expire: 0 })

  redirect(`/${countryCode}`)
}

/**
 * Moves the cart to the logged in customer. A cart from before the store's
 * region changed, or with products that aren't sold anymore, can't be moved or
 * ordered. The customer starts with a new one then, and this returns false.
 */
export async function transferCart(): Promise<boolean> {
  const cartId = await getCartId()

  if (!cartId) {
    return true
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  const [cart, region] = await Promise.all([
    retrieveCart(),
    getRegion(process.env.NEXT_PUBLIC_DEFAULT_REGION || "mn"),
  ])
  const isOutdated =
    !!cart && !!region && cart.currency_code !== region.currency_code

  const isMoved =
    !isOutdated &&
    (await sdk.store.cart
      .transferCart(cartId, {}, headers)
      .then(() => true)
      .catch((error) => {
        // Anything else, like a lost connection, may work the next time
        if ([400, 404, 422].includes(error?.status)) {
          console.error("The cart can't be moved to the customer", error)
          return false
        }
        throw error
      }))

  if (!isMoved) {
    await removeCartId()
  }

  const cartCacheTag = await getCacheTag("carts")

  revalidateTag(cartCacheTag, { expire: 0 })

  return isMoved
}

export const addCustomerAddress = async (
  _currentState: unknown,
  formData: FormData
): Promise<any> => {
  const address = {
    first_name: formData.get("first_name") as string,
    last_name: formData.get("last_name") as string,
    company: formData.get("company") as string,
    address_1: formData.get("address_1") as string,
    address_2: formData.get("address_2") as string,
    city: formData.get("city") as string,
    postal_code: formData.get("postal_code") as string,
    province: formData.get("province") as string,
    country_code: formData.get("country_code") as string,
    phone: formData.get("phone") as string,
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.customer
    .createAddress(address, {}, headers)
    .then(async () => {
      const cacheTag = await getCacheTag("customers")
      revalidateTag(cacheTag, { expire: 0 })
      return { success: true, error: null }
    })
    .catch((err) => {
      return { success: false, error: err.toString() }
    })
}

export const deleteCustomerAddress = async (
  addressId: string
): Promise<void> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.customer
    .deleteAddress(addressId, headers)
    .then(async () => {
      const cacheTag = await getCacheTag("customers")
      revalidateTag(cacheTag, { expire: 0 })
      return { success: true, error: null }
    })
    .catch((err) => {
      return { success: false, error: err.toString() }
    })
}

export const updateCustomerAddress = async (
  currentState: Record<string, unknown>,
  formData: FormData
): Promise<any> => {
  const addressId = currentState.addressId as string

  const address = {
    first_name: formData.get("first_name") as string,
    last_name: formData.get("last_name") as string,
    company: formData.get("company") as string,
    address_1: formData.get("address_1") as string,
    address_2: formData.get("address_2") as string,
    city: formData.get("city") as string,
    postal_code: formData.get("postal_code") as string,
    province: formData.get("province") as string,
    country_code: formData.get("country_code") as string,
    phone: formData.get("phone") as string,
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.customer
    .updateAddress(addressId, address, {}, headers)
    .then(async () => {
      const cacheTag = await getCacheTag("customers")
      revalidateTag(cacheTag, { expire: 0 })
      return { success: true, error: null }
    })
    .catch((err) => {
      return { success: false, error: err.toString() }
    })
}
