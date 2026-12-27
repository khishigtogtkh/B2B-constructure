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

/** A registration number can only be filled in while there is none. */
export type StoreUpdateCompany = Partial<StoreCreateCompany> & {
  id: string
}

export type StoreUpdateEmployee = {
  id: string
  company_id: string
  spending_limit?: number
  is_admin?: boolean
}
