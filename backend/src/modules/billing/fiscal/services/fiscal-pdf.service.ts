import { createRequire } from "node:module";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import type { FiscalPreview } from "@/modules/billing/fiscal/services/fiscal-preview.service";

const resolve = createRequire(import.meta.url).resolve;
const latin = resolve("@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff");
const devanagari = resolve("@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff");
const mm = 72 / 25.4;
const money = (value: number) => "NPR " + (value / 100).toFixed(2);
const paymentName = (code: string) => ({ esewa: "eSewa", khalti: "Khalti" }[code] ?? code.replaceAll("_", " "));

export async function renderFiscalPdf(data: FiscalPreview, format: "thermal" | "a4") {
  const pdf = new PDFDocument({
    size: format === "thermal" ? [80 * mm, 210 * mm] : "A4",
    margin: format === "thermal" ? 5 * mm : 16 * mm,
    info: { Title: (data.kind === "credit_note" ? "Credit note copy " : "Tax invoice copy ") + data.number },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    pdf.on("data", (chunk: Buffer) => chunks.push(chunk));
    pdf.once("end", () => resolve(Buffer.concat(chunks)));
    pdf.once("error", reject);
  });

  const write = (value: string, size = 9) => {
    const segments = value.match(/[\p{Script=Devanagari}\u200c\u200d]+|[^\p{Script=Devanagari}\u200c\u200d]+/gu) ?? [value];
    pdf.fontSize(size);
    for (const [index, text] of segments.entries()) {
      pdf.font(/\p{Script=Devanagari}/u.test(text) ? devanagari : latin)
        .text(text, { continued: index < segments.length - 1 });
    }
  };
  const field = (label: string, value: string) => write(label + ": " + value);
  const gap = () => pdf.moveDown(0.65);
  const receipt = data.receipt;

  write(data.issuer.name, 14);
  write(data.issuer.outlet);
  if (data.issuer.header) write(data.issuer.header);
  field("Seller PAN", data.issuer.pan);
  gap();
  write(data.kind === "credit_note" ? "CREDIT NOTE COPY" : "TAX INVOICE COPY", 13);
  field("Document number", data.number);
  field("Nepali date / FY", data.date + " / " + data.fiscalYear);
  field("Buyer", data.buyer.name);
  if (data.buyer.pan) field("Buyer PAN", data.buyer.pan);
  field("Source receipt", receipt.number);
  field("Order", receipt.orderNumber);
  if (data.original) field("Original fiscal invoice", data.original.number);
  if (data.refund) {
    field("Refund reason", data.refund.reason);
    field("Refund method", paymentName(data.refund.method));
    field("Recorded refund", money(data.refund.amountPaisa));
  } else {
    gap();
    for (const item of receipt.items) {
      write(`${item.quantity} x ${item.name} - ${money(item.quantity * item.unitPaisa)}`);
      const options = [item.variant, ...item.modifierNames].filter(Boolean);
      if (options.length) write(options.join(", "), 8);
    }
    field("Subtotal", money(receipt.subtotalPaisa ?? receipt.totalPaisa));
    if (receipt.discountPaisa) field("Discount", money(-receipt.discountPaisa));
    if (receipt.chargePaisa) field("Service charge", money(receipt.chargePaisa));
  }
  gap();
  field("Taxable sales", money(data.totals.taxablePaisa));
  field("VAT", money(data.totals.vatPaisa));
  field("Exempt sales", money(data.totals.exemptPaisa));
  write("TOTAL  " + money(data.totals.totalPaisa), 13);
  if (!data.refund) {
    gap();
    for (const tender of receipt.tenders) field(paymentName(tender.method), money(tender.amountPaisa));
    if (!receipt.billSlug) field("Cash received", money(receipt.tenderedPaisa));
    if (receipt.changePaisa) field("Change", money(receipt.changePaisa));
  }
  gap();
  field("CBMS status", data.cbms.status + (data.cbms.code === null ? "" : " (" + data.cbms.code + ")"));
  if (data.issuer.footer) write(data.issuer.footer);

  const { modules } = QRCode.create(data.referenceCode, { errorCorrectionLevel: "M" });
  const moduleWidth = 2;
  const quiet = 4;
  const width = (modules.size + quiet * 2) * moduleWidth;
  if (pdf.y + width + 32 > pdf.page.height - pdf.page.margins.bottom) pdf.addPage();
  const x = pdf.page.margins.left;
  const y = pdf.y + 8;
  pdf.rect(x, y, width, width).fill("white");
  for (let row = 0; row < modules.size; row++) {
    for (let column = 0; column < modules.size; column++) {
      if (modules.get(row, column)) pdf.rect(x + (column + quiet) * moduleWidth, y + (row + quiet) * moduleWidth, moduleWidth, moduleWidth);
    }
  }
  pdf.fill("black");
  pdf.y = y + width + 4;
  write("Cafe Pos document reference", 8);
  pdf.end();
  return result;
}
