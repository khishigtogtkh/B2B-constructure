"use server"

import { sdk } from "@/lib/config"
import medusaError from "@/lib/util/medusa-error"
import { B2BCustomer } from "@/types/global"
import { HttpTypes } from "@medusajs/types"
import { track } from "@vercel/analytics/server"
import { revalidateTag } from "next/cache"
import { redirect } from "next/navigation"
import { retrieveCart, updateCart } from "./cart"
import { createCompany } from "./companies"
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

// The company routes answer in Mongolian. Anything else isn't meant for customers.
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

/** Goes back to the cart when the customer came from it, or if it was reset. */
const redirectAfterLogin = (formData: FormData, isCartKept: boolean) => {
  const countryCode = formData.get("country_code")?.toString() ?? ""

  if (!/^[a-z]{2}$/.test(countryCode)) {
    return
  }

  if (!isCartKept) {
    redirect(`/${countryCode}/cart?cart_reset=1`)
  }

  if (formData.get("return_to") === "cart") {
    redirect(`/${countryCode}/cart`)
  }
}

/**
 * Returns a token for a customer that exists. Continues an earlier sign up that
 * stopped halfway, provided that the password matches.
 */
const getSignupToken = async (
  customerForm: HttpTypes.StoreCreateCustomer & { email: string },
  password: string
) => {
  const credentials = { email: customerForm.email, password }

  let token = await sdk.auth
    .register("customer", "emailpass", credentials)
    .catch((error) => {
      if (isUnauthorized(error)) {
        return null
      }
      throw error
    })

  if (!token) {
    const loginToken = await sdk.auth
      .login("customer", "emailpass", credentials)
      .catch((error) => {
        if (isUnauthorized(error)) {
          throw new Error(
            "Энэ имэйл бүртгэлтэй байна. Нэвтрэх эсвэл өөр имэйл ашиглана уу."
          )
        }
        throw error
      })

    if (typeof loginToken !== "string") {
      throw new Error(GENERIC_ERROR)
    }

    const exists = await sdk.store.customer
      .retrieve({}, { authorization: `Bearer ${loginToken}` })
      .then(() => true)
      .catch((error) => {
        if (isUnauthorized(error)) {
          return false
        }
        throw error
      })

    if (exists) {
      return loginToken
    }

    token = loginToken
  }

  await sdk.store.customer.create(
    customerForm,
    {},
    { authorization: `Bearer ${token}` }
  )

  // The first token was issued before the customer existed
  const customerToken = await sdk.auth.login(
    "customer",
    "emailpass",
    credentials
  )

  if (typeof customerToken !== "string") {
    throw new Error(GENERIC_ERROR)
  }

  return customerToken
}

export async function signup(
  _currentState: string | null,
  formData: FormData
): Promise<string | null> {
  const field = (name: string) => formData.get(name)?.toString().trim() ?? ""

  const password = formData.get("password")?.toString() ?? ""
  const registrationNumber = field("registration_number").replace(/\s/g, "")
  const email = field("email")
  const phone = field("phone")
  const companyName = field("company_name")

  if (!/^\d{7}$/.test(registrationNumber)) {
    return "Регистрийн дугаар 7 оронтой тоо байх ёстой."
  }

  let isCartKept = true

  try {
    const token = await getSignupToken(
      {
        email,
        phone,
        first_name: field("first_name"),
        last_name: field("last_name"),
        company_name: companyName,
      },
      password
    )

    const company = await createCompany(
      {
        name: companyName,
        registration_number: registrationNumber,
        email,
        phone,
        address: field("company_address"),
        city: field("company_city"),
      },
      token
    )

    await setAuthToken(token)
    await revalidateAccount()

    // The account is ready, so a cart problem shouldn't look like a failed sign up
    isCartKept = await claimCart(company.id).catch((error) => {
      console.error("Сагсыг таны бүртгэлтэй холбож чадсангүй.", error)
      return true
    })
  } catch (error: any) {
    return toCustomerMessage(error)
  }

  redirectAfterLogin(formData, isCartKept)
  return null
}

export async function login(
  _currentState: string | null,
  formData: FormData
): Promise<string | null> {
  const email = formData.get("email")?.toString().trim() ?? ""
  const password = formData.get("password")?.toString() ?? ""

  let isCartKept = true

  try {
    const token = await sdk.auth.login("customer", "emailpass", {
      email,
      password,
    })

    if (typeof token !== "string") {
      return GENERIC_ERROR
    }

    track("customer_logged_in")
    await setAuthToken(token)
    await revalidateAccount()

    const customer = await retrieveCustomer()

    isCartKept = await claimCart(customer?.employee?.company_id).catch((error) => {
      console.error("Сагсыг таны бүртгэлтэй холбож чадсангүй.", error)
      return true
    })
  } catch (error: any) {
    return isUnauthorized(error)
      ? "Имэйл эсвэл нууц үг буруу байна."
      : toCustomerMessage(error)
  }

  redirectAfterLogin(formData, isCartKept)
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

  redirect(`/${countryCode}/account`)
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
