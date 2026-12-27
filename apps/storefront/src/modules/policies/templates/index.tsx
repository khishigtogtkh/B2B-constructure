import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import StoreIcon from "@/modules/common/icons/store-icon"
import { helpLinks } from "../links"
import styles from "./policies.module.css"
import { convertToLocale } from "@/lib/util/money"
import { formatDayRange, StorePolicies } from "@/lib/util/store-policies"

export const formatShippingRate = (rate: number, currencyCode: string) =>
  rate === 0
    ? "Үнэгүй"
    : convertToLocale({ amount: rate, currency_code: currencyCode })

export const PolicyPage = ({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) => (
  <div className={"store-ui " + styles.page} data-testid="policy-page">
    <div className={styles.wrap}>
      <LocalizedClientLink className={styles.back} href="/">
        <StoreIcon name="left" size={16} /> Нүүр хуудас
      </LocalizedClientLink>
      <div className={styles.layout}>
        <nav aria-label="Тусламж" className="store-panel">
          <h2>Тусламж</h2>
          {helpLinks.map(({ href, label }) => (
            <LocalizedClientLink key={href} href={href} aria-current={title === label ? "page" : undefined}>
              {label}
            </LocalizedClientLink>
          ))}
        </nav>
        <article className="store-panel">
          <h1 className="store-heading">{title}</h1>
          {children}
          <div className={styles.actions}>
            <LocalizedClientLink href="/account/orders" className="store-button">Захиалгаа харах</LocalizedClientLink>
            <LocalizedClientLink href="/categories" className="store-button" data-tone="secondary">Бараа үзэх</LocalizedClientLink>
          </div>
        </article>
      </div>
    </div>
  </div>
)

export const PoliciesUnavailable = () => (
  <p role="status" className={styles.notice}>
    Энэ бүсийн нөхцөлийг хараахан нийтлээгүй байна.
  </p>
)

export const ShippingSummary = ({
  policies,
  currencyCode,
}: {
  policies: StorePolicies
  currencyCode: string
}) => (
  <dl>
    <dt>Хүргэлтийн үнэ</dt>
    <dd>{formatShippingRate(policies.shippingRate, currencyCode)}</dd>
    <dt>Захиалга бэлтгэх хугацаа</dt>
    <dd>{formatDayRange(policies.handlingDays)} ажлын өдөр</dd>
    <dt>Хүргэх хугацаа</dt>
    <dd>{formatDayRange(policies.transitDays)} ажлын өдөр (илгээснээс хойш)</dd>
  </dl>
)

export const PlaceholderNotice = () => (
  <p className={styles.notice} data-testid="policy-placeholder">
    Энэ нь жишээ мэдээлэл. Албан ёсны нөхцөл хараахан нийтлэгдээгүй байна.
  </p>
)
