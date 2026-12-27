/** Days a company has to pay an invoice. */
export const INVOICE_DUE_DAYS = 3;

/**
 * Kept in the order's `metadata.invoice`: who the order is invoiced to, as it
 * was when they ordered.
 */
export type InvoiceDetails = {
  due_at: string;
  buyer: {
    name: string;
    registration_number: string;
    address: string;
    phone: string;
    email: string;
    contact_name: string;
  };
};

type CreateInvoiceDetailsInput = {
  ordered_at: string | Date;
  customer: {
    first_name?: string | null;
    last_name?: string | null;
    phone?: string | null;
  };
  company: {
    name: string;
    registration_number?: string | null;
    address?: string | null;
    city?: string | null;
    phone?: string | null;
    email: string;
  };
};

export const createInvoiceDetails = ({
  ordered_at,
  customer,
  company,
}: CreateInvoiceDetailsInput): InvoiceDetails => {
  const dueAt = new Date(ordered_at);
  dueAt.setDate(dueAt.getDate() + INVOICE_DUE_DAYS);

  return {
    due_at: dueAt.toISOString(),
    buyer: {
      name: company.name,
      registration_number: company.registration_number ?? "",
      address: [company.city, company.address].filter(Boolean).join(", "),
      phone: company.phone || customer.phone || "",
      email: company.email,
      contact_name: [customer.last_name, customer.first_name]
        .filter(Boolean)
        .join(" "),
    },
  };
};

export const getInvoiceNumber = (displayId: number | string) =>
  `INV-${displayId}`;
