import type { QueryCompany } from "@/types"
import styles from "./company-people.module.css"

const COLORS = ["#123575", "#b4540a", "#147648", "#6b3fa0", "#a3234b"]

/** Everyone who can order for the company. */
export default function CompanyPeople({ company }: { company: QueryCompany }) {
  const people = (company.employees ?? []).flatMap(
    ({ id, is_admin, customer }) => {
      if (!customer) return []
      const name = [customer.last_name, customer.first_name]
        .map((part) => part?.trim())
        .filter(Boolean)
        .join(" ")
      return [{ id, is_admin, name: name || customer.email }]
    }
  )

  if (!people.length) return null

  return (
    <section className={styles.people}>
      <h2>Захиалга хийх эрхтэй хүмүүс</h2>
      <ul>
        {people.map(({ id, name, is_admin }, index) => (
          <li key={id}>
            <span
              aria-hidden
              style={{ background: COLORS[index % COLORS.length] }}
            >
              {name
                .split(/[\s.]+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0].toUpperCase())
                .join("")}
            </span>
            {name}
            {is_admin && <small>Админ</small>}
          </li>
        ))}
      </ul>
    </section>
  )
}
