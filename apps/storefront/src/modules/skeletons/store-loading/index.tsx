import styles from "./loading.module.css"

const labels = {
  cart: "Сагсыг",
  profile: "Бүртгэлийн мэдээллийг",
  orders: "Захиалгын жагсаалтыг",
  detail: "Захиалгын мэдээллийг",
  confirmation: "Захиалгын баталгааг",
  checkout: "Захиалгын мэдээллийг",
  product: "Барааны мэдээллийг",
  info: "Мэдээллийг",
}

function Lines({ count = 3 }: { count?: number }) {
  return (
    <div className={styles.lines}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="store-skeleton" />
      ))}
    </div>
  )
}

function Rows({ profile }: { profile: boolean }) {
  return (
    <div className="store-panel">
      {Array.from({ length: profile ? 6 : 3 }, (_, i) => (
        <div key={i} className={styles.row}>
          <div className={profile ? "store-skeleton h-6 w-6" : "store-skeleton h-16 w-16"} />
          <Lines count={2} />
          <div className="store-skeleton h-5 w-14" />
        </div>
      ))}
    </div>
  )
}

export default function StoreLoading({ kind }: { kind: keyof typeof labels }) {
  const nested = ["profile", "orders", "detail"].includes(kind)
  return (
    <div role="status" className={nested ? styles.nested : styles.page}>
      <span className="sr-only">{labels[kind]} ачаалж байна…</span>
      <div aria-hidden="true" className={styles.wrap} data-kind={kind}>
        <div className="store-skeleton h-8 w-1/2 max-w-xs" />
        {kind === "orders" ? (
          [0, 1, 2].map((key) => (
            <div key={key} className="store-panel p-4">
              <Lines count={2} />
              <div className={styles.row}>
                <div className="store-skeleton h-16 w-16" />
                <Lines count={2} />
              </div>
              <div className="store-skeleton h-10 w-36 ml-auto" />
            </div>
          ))
        ) : kind === "profile" ? (
          <Rows profile />
        ) : (
          <>
            {kind === "detail" && <div className="store-skeleton h-24" />}
            <div className={styles.columns}>
              {kind === "product" ? (
                <div className={"store-skeleton " + styles.photo} />
              ) : kind === "checkout" ? (
                <div className="store-panel p-5">
                  <Lines count={2} />
                  {[0, 1, 2, 3].map((i) => <div key={i} className="store-skeleton h-12 mt-6" />)}
                </div>
              ) : kind === "info" ? (
                <div className="store-panel p-5"><Lines count={5} /></div>
              ) : <Rows profile={false} />}
              <div className="store-panel p-5">
                <Lines count={kind === "info" ? 8 : 4} />
                <div className="store-skeleton mt-6 h-11" />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
