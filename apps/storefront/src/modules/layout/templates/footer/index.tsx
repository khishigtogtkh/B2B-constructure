import { listCategories } from "@/lib/data/categories"
import { listCollections } from "@/lib/data/collections"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import BrandMark from "@/modules/common/icons/brand-mark"
import StoreIcon from "@/modules/common/icons/store-icon"
import { helpLinks, storeContact } from "@/modules/policies/links"
import styles from "./footer.module.css"

type LinkItem = { href: string; label: string }

function Links({ title, links, categories }: {
  title: string
  links: LinkItem[]
  categories?: boolean
}) {
  return (
    <nav aria-label={title}>
      <h2>{title}</h2>
      <ul data-testid={categories ? "footer-categories" : undefined}>
        {links.map(({ href, label }) => (
          <li key={href}>
            <LocalizedClientLink href={href} data-testid={href.startsWith("/categories/") ? "category-link" : undefined}>
              {label}
            </LocalizedClientLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Contact() {
  const { phone, email, address, hours, facebook, instagram } = storeContact
  const social = [
    { name: "facebook", label: "Facebook", href: facebook },
    { name: "instagram", label: "Instagram", href: instagram },
  ] as const

  return (
    <address className={styles.contact}>
      {phone && (
        <a href={"tel:" + phone.replace(/[^+0-9]/g, "")}>
          <StoreIcon name="phone" size={18} /> {phone}
        </a>
      )}
      {email && (
        <a href={"mailto:" + email}>
          <StoreIcon name="mail" size={18} /> {email}
        </a>
      )}
      {address && (
        <a
          href={
            "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(address)
          }
          target="_blank"
          rel="noreferrer"
          title="Газрын зураг дээр харах"
        >
          <StoreIcon name="pin" size={18} /> {address}
        </a>
      )}
      {hours && (
        <span>
          <StoreIcon name="clock" size={18} /> {hours}
        </span>
      )}
      {(facebook || instagram) && (
        <div className={styles.social}>
          {social.map(
            ({ name, label, href }) =>
              href && (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  title={label}
                >
                  <StoreIcon name={name} />
                </a>
              )
          )}
        </div>
      )}
    </address>
  )
}

export default async function Footer() {
  const [categories, collections] = await Promise.all([
    listCategories({ offset: 0, limit: 12, fields: "id,name,handle,parent_category_id" })
      .catch(() => []),
    listCollections({ offset: "0", limit: "6", fields: "id,handle,title" })
      .then(({ collections }) => collections).catch(() => []),
  ])

  return (
    <footer className={"store-ui " + styles.footer}>
      <div className={styles.wrap}>
        <div className={styles.columns}>
          <div className={styles.about}>
            <LocalizedClientLink href="/" className={styles.brand}>
              <BrandMark /> Барилга
            </LocalizedClientLink>
            <p>Байгууллагын барилгын материалын захиалга</p>
            <Contact />
          </div>
          <Links title="Барааны ангилал" categories links={[
            ...(categories ?? []).filter((item) => !item.parent_category_id).slice(0, 5)
              .map((item) => ({ href: "/categories/" + item.handle, label: item.name })),
            { href: "/categories", label: "Бүх ангилал" },
          ]} />
          {!!collections?.length && (
            <Links title="Цуглуулга" links={collections.map((item) => ({
              href: "/collections/" + item.handle, label: item.title,
            }))} />
          )}
          <Links title="Миний бүртгэл" links={[
            { href: "/account", label: "Бүртгэлийн мэдээлэл" },
            { href: "/account/orders", label: "Захиалгын түүх" },
            { href: "/cart", label: "Миний сагс" },
            { href: "/search", label: "Бараа хайх" },
          ]} />
          <Links title="Тусламж" links={helpLinks} />
        </div>
        <div className={styles.bottom}>
          <span>© {new Date().getFullYear()} Барилга. Бүх эрх хуулиар хамгаалагдсан.</span>
          <a href="#store-top">Дээш буцах ↑</a>
        </div>
      </div>
    </footer>
  )
}
