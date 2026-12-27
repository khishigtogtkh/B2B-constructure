/** Days a company has to pay. The same as INVOICE_DUE_DAYS in the backend. */
export const INVOICE_DUE_DAYS = 3

/** The store API leaves out an order's metadata, where the invoice keeps it. */
export const getInvoiceDueDate = (orderedAt: string | Date) => {
  const dueAt = new Date(orderedAt)
  dueAt.setDate(dueAt.getDate() + INVOICE_DUE_DAYS)
  return dueAt.toISOString()
}
