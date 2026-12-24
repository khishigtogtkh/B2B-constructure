import { QueryCompany, QueryEmployee } from "./query"

export type StoreCompanyResponse = {
  company: QueryCompany
}

export type StoreEmployeeResponse = {
  employee: QueryEmployee
}

export type StoreCreateCompany = {
  name: string
  registration_number: string
  email: string
  phone: string
  address: string
  city: string
}

export type StoreUpdateCompany = Partial<
  Omit<StoreCreateCompany, "registration_number">
> & {
  id: string
}

export type StoreUpdateEmployee = {
  id: string
  company_id: string
  spending_limit?: number
  is_admin?: boolean
}
