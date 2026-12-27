export const helpLinks = [
  { href: "/shipping", label: "Хүргэлтийн мэдээлэл" },
  { href: "/returns", label: "Бараа буцаах нөхцөл" },
  { href: "/terms", label: "Үйлчилгээний нөхцөл" },
  { href: "/privacy", label: "Нууцлалын бодлого" },
  { href: "/contact", label: "Холбоо барих" },
]

/**
 * Set in the environment, see `.env.template`. What is left empty isn't shown,
 * so the examples of a developer's `.env.local` never reach the live store.
 */
export const storeContact = {
  phone: process.env.NEXT_PUBLIC_STORE_PHONE?.trim(),
  email: process.env.NEXT_PUBLIC_STORE_EMAIL?.trim(),
  address: process.env.NEXT_PUBLIC_STORE_ADDRESS?.trim(),
  hours: process.env.NEXT_PUBLIC_STORE_HOURS?.trim(),
  facebook: process.env.NEXT_PUBLIC_STORE_FACEBOOK?.trim(),
  instagram: process.env.NEXT_PUBLIC_STORE_INSTAGRAM?.trim(),
}
