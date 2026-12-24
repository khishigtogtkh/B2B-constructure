import PDFDocument from "pdfkit";
import type { Invoice } from "./get-invoice";

// DejaVu covers Ө, Ү and ₮, which the fonts built into PDF don't
const FONTS = {
  regular: require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans.ttf"),
  bold: require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf"),
};

const MARGIN = 40;
const PADDING = 5;
const GRAY = "#666666";
const LINE = "#cccccc";

const COLUMNS = [
  { key: "index", label: "№", width: 28, align: "left" },
  { key: "sku", label: "Код", width: 80, align: "left" },
  { key: "title", label: "Бараа", width: 187, align: "left" },
  { key: "quantity", label: "Тоо", width: 45, align: "right" },
  { key: "unit_price", label: "Нэгж үнэ", width: 82, align: "right" },
  { key: "total", label: "Дүн", width: 93, align: "right" },
] as const;

type Row = Record<(typeof COLUMNS)[number]["key"], string>;

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);

const formatMoney = (value: number, currencyCode: string) =>
  `${formatNumber(value)} ${
    currencyCode.toLowerCase() === "mnt" ? "₮" : currencyCode.toUpperCase()
  }`;

const formatDate = (value: string | Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ulaanbaatar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date(value))
    .replace(/-/g, ".");

/** Draws the invoice on as many A4 pages as its items need. */
export const renderInvoice = (invoice: Invoice): Promise<Buffer> => {
  const doc = new PDFDocument({
    size: "A4",
    margin: MARGIN,
    bufferPages: true,
    font: FONTS.regular,
    info: { Title: `Нэхэмжлэх ${invoice.number}` },
  });
  const chunks: Buffer[] = [];
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const width = doc.page.width - MARGIN * 2;
  const right = MARGIN + width;
  // Leaves room for the page number
  const bottom = doc.page.height - MARGIN - 20;
  const money = (value: number) => formatMoney(value, invoice.currency_code);

  const ensureSpace = (height: number) => {
    if (doc.y + height > bottom) {
      doc.addPage();
      return true;
    }
    return false;
  };

  const rule = (y: number, color = LINE) =>
    doc
      .moveTo(MARGIN, y)
      .lineTo(right, y)
      .lineWidth(0.7)
      .strokeColor(color)
      .stroke();

  // Title
  doc.font(FONTS.bold).fontSize(20).fillColor("black");
  doc.text("НЭХЭМЖЛЭХ", MARGIN, MARGIN);
  if (invoice.is_canceled) {
    doc
      .fontSize(14)
      .fillColor("#cc0000")
      .text("ЦУЦЛАГДСАН", MARGIN, MARGIN + 5, { width, align: "right" });
  }
  doc.fontSize(9).fillColor("black").font(FONTS.regular);
  doc.text(
    `Дугаар: ${invoice.number}     Огноо: ${formatDate(
      invoice.ordered_at
    )}     Төлөх хугацаа: ${formatDate(invoice.due_at)}`,
    MARGIN,
    MARGIN + 30
  );
  doc.y += 8;
  rule(doc.y, "black");
  doc.y += 12;

  // Seller and buyer, side by side
  const partyWidth = (width - 20) / 2;
  const drawParty = (x: number, y: number, title: string, rows: string[][]) => {
    doc.font(FONTS.bold).fontSize(10).fillColor("black");
    doc.text(title, x, y, { width: partyWidth });
    doc.fontSize(9);
    for (const [label, value] of rows) {
      doc.y += 3;
      doc
        .font(FONTS.regular)
        .fillColor(GRAY)
        .text(`${label}: `, x, doc.y, { width: partyWidth, continued: true })
        .fillColor("black")
        .text(value || "-");
    }
    return doc.y;
  };
  const partyTop = doc.y;
  const { seller, buyer } = invoice;
  const partyBottom = Math.max(
    drawParty(MARGIN, partyTop, "Нэхэмжлэгч", [
      ["Нэр", seller.seller_name],
      ["Регистр", seller.seller_registration_number],
      ["Хаяг", seller.seller_address],
      ["Утас", seller.seller_phone],
    ]),
    drawParty(MARGIN + partyWidth + 20, partyTop, "Төлөгч", [
      ["Нэр", buyer.name],
      ["Регистр", buyer.registration_number],
      ["Хаяг", buyer.address],
      ["Утас", buyer.phone],
      ["Имэйл", buyer.email],
      ["Хариуцсан хүн", buyer.contact_name],
    ])
  );
  doc.y = partyBottom + 16;

  // Items
  const drawRow = (row: Row, bold = false) => {
    doc.font(bold ? FONTS.bold : FONTS.regular).fontSize(8.5);
    const height =
      Math.max(
        ...COLUMNS.map(({ key, width }) =>
          doc.heightOfString(row[key], { width: width - PADDING * 2 })
        )
      ) +
      PADDING * 2;

    if (ensureSpace(height) && !bold) {
      drawHeader();
      doc.font(FONTS.regular).fontSize(8.5);
    }

    const top = doc.y;
    let x = MARGIN;
    if (bold) {
      doc.rect(MARGIN, top, width, height).fill("#f2f2f2");
    }
    doc.fillColor("black");
    for (const { key, width: columnWidth, align } of COLUMNS) {
      doc.text(row[key], x + PADDING, top + PADDING, {
        width: columnWidth - PADDING * 2,
        align,
      });
      x += columnWidth;
    }
    doc.y = top + height;
    rule(doc.y);
  };
  const drawHeader = () =>
    drawRow(
      Object.fromEntries(
        COLUMNS.map(({ key, label }) => [key, label])
      ) as Row,
      true
    );

  drawHeader();
  invoice.items.forEach((item, index) =>
    drawRow({
      index: String(index + 1),
      sku: item.sku || "-",
      title: item.title,
      quantity: formatNumber(item.quantity),
      unit_price: money(item.unit_price),
      total: money(item.total),
    })
  );

  // Totals
  const drawTotal = (label: string, value: string, bold = false) => {
    ensureSpace(20);
    doc.font(bold ? FONTS.bold : FONTS.regular).fontSize(bold ? 11 : 9);
    const top = doc.y + 6;
    doc.text(label, MARGIN, top, { width: width - 150, align: "right" });
    doc.text(value, right - 145, top, {
      width: 145 - PADDING,
      align: "right",
    });
  };
  if (invoice.discount_total > 0) {
    drawTotal("Хөнгөлөлт", `-${money(invoice.discount_total)}`);
  }
  if (invoice.shipping_total > 0) {
    drawTotal("Хүргэлт", money(invoice.shipping_total));
  }
  drawTotal("Нийт төлөх дүн", money(invoice.total), true);

  // How to pay, kept together on one page
  ensureSpace(150);
  doc.y += 22;
  doc.font(FONTS.bold).fontSize(10).text("Төлбөр төлөх данс", MARGIN, doc.y);
  doc.fontSize(9);
  for (const [label, value] of [
    ["Банк", seller.bank_name],
    ["Дансны дугаар", seller.bank_account_number],
    ["Хүлээн авагч", seller.bank_account_name],
    ["Гүйлгээний утга", invoice.number],
  ]) {
    doc.y += 3;
    doc
      .font(FONTS.regular)
      .fillColor(GRAY)
      .text(`${label}: `, MARGIN, doc.y, { width, continued: true })
      .font(FONTS.bold)
      .fillColor("black")
      .text(value);
  }

  doc.font(FONTS.regular).y += 30;
  doc.text(
    "Нэхэмжлэх гаргасан: ______________________ /тамга, гарын үсэг/",
    MARGIN,
    doc.y,
    { width }
  );

  // Page numbers
  const { count } = doc.bufferedPageRange();
  for (let page = 0; page < count; page++) {
    doc.switchToPage(page);
    // Writing below the margin would otherwise add a page
    doc.page.margins.bottom = 0;
    doc
      .fontSize(8)
      .fillColor(GRAY)
      .text(
        `${invoice.number}  ·  Хуудас ${page + 1}/${count}`,
        MARGIN,
        doc.page.height - MARGIN,
        { width, align: "center", lineBreak: false }
      );
  }

  doc.end();
  return finished;
};
