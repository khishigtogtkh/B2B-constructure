import { MedusaResponse } from "@medusajs/framework";
import { Invoice } from "./get-invoice";
import { renderInvoice } from "./render-invoice";

export const sendInvoice = async (invoice: Invoice, res: MedusaResponse) => {
  const pdf = await renderInvoice(invoice);

  res
    .status(200)
    .set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoice.number}.pdf"`,
      "Content-Length": String(pdf.length),
      "Cache-Control": "private, no-store",
    })
    .end(pdf);
};
