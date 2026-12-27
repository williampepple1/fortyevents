import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { defaultSite } from './content';
import { formatNaira, invoiceTotals, money, type Invoice } from './invoice';

const green = rgb(0.106, 0.220, 0.184);
const muted = rgb(0.431, 0.455, 0.416);
const line = rgb(0.867, 0.871, 0.827);

function pdfText(value: string) {
  return value.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

function wrap(text: string, width: number, size: number, font: PDFFont) {
  const words = pdfText(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= width) current = next;
    else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

export async function buildInvoicePdf(invoice: Invoice) {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const totals = invoiceTotals(invoice);
  let page = pdf.addPage([595.28, 841.89]);
  let y = 790;

  const ensure = (needed: number) => {
    if (y - needed >= 72) return;
    page = pdf.addPage([595.28, 841.89]);
    y = 790;
  };

  const draw = (target: PDFPage, text: string, x: number, size: number, font: PDFFont, color = green) => {
    target.drawText(pdfText(text), { x, y, size, font, color });
  };

  try {
    const logoBytes = await readFile(path.join(process.cwd(), 'public', 'brand', 'forty-events-logo.png'));
    const logo = await pdf.embedPng(logoBytes);
    const logoWidth = 150;
    const logoHeight = logo.height * (logoWidth / logo.width);
    page.drawImage(logo, { x: 48, y: y - logoHeight + 8, width: logoWidth, height: logoHeight });
  } catch {
    page.drawText('Forty Events', { x: 48, y, size: 18, font: bold, color: green });
  }

  page.drawText('INVOICE', { x: 430, y: 792, size: 20, font: bold, color: green });
  page.drawText(pdfText(invoice.number), { x: 430, y: 772, size: 11, font: regular, color: muted });
  page.drawText(pdfText(invoice.status), { x: 430, y: 756, size: 10, font: regular, color: green });

  y = 720;
  page.drawLine({ start: { x: 48, y }, end: { x: 547, y }, thickness: 1, color: line });
  y -= 28;
  page.drawText('Bill to', { x: 48, y, size: 9, font: bold, color: muted });
  page.drawText('Event', { x: 320, y, size: 9, font: bold, color: muted });
  y -= 16;
  draw(page, invoice.clientName, 48, 12, bold);
  draw(page, invoice.eventType || 'Celebration', 320, 12, bold);
  y -= 16;
  draw(page, invoice.clientEmail, 48, 10, regular, muted);
  draw(page, invoice.eventDate || 'Date to be confirmed', 320, 10, regular, muted);
  y -= 14;
  if (invoice.clientPhone) draw(page, invoice.clientPhone, 48, 10, regular, muted);
  if (invoice.location) draw(page, invoice.location, 320, 10, regular, muted);

  y -= 28;
  draw(page, `Issued ${invoice.issueDate || '-'}`, 48, 10, regular, muted);
  draw(page, `Due ${invoice.dueDate || '-'}`, 200, 10, regular, muted);

  y -= 30;
  page.drawRectangle({ x: 48, y: y - 6, width: 499, height: 22, color: rgb(0.941, 0.945, 0.925) });
  page.drawText('Description', { x: 56, y, size: 9, font: bold, color: green });
  page.drawText('Qty', { x: 340, y, size: 9, font: bold, color: green });
  page.drawText('Rate', { x: 385, y, size: 9, font: bold, color: green });
  page.drawText('Amount', { x: 470, y, size: 9, font: bold, color: green });
  y -= 24;

  for (const item of invoice.items) {
    const lines = wrap(item.description, 270, 10, regular);
    const amount = money(item.quantity) * money(item.unitPrice);
    ensure(Math.max(28, lines.length * 13 + 12));
    page.drawText(String(item.quantity), { x: 340, y, size: 10, font: regular, color: green });
    page.drawText(formatNaira(item.unitPrice), { x: 385, y, size: 9, font: regular, color: green });
    page.drawText(formatNaira(amount), { x: 470, y, size: 9, font: regular, color: green });
    for (const [index, text] of lines.entries()) {
      page.drawText(text, { x: 56, y: y - index * 13, size: 10, font: regular, color: green });
    }
    y -= Math.max(22, lines.length * 13 + 8);
    page.drawLine({ start: { x: 48, y: y + 10 }, end: { x: 547, y: y + 10 }, thickness: 0.5, color: line });
  }

  ensure(90);
  y -= 10;
  const rows = [
    ['Subtotal', formatNaira(totals.subtotal)],
    ['Discount', formatNaira(totals.discount)],
    ['Total', formatNaira(totals.total)],
  ];
  for (const [label, value] of rows) {
    page.drawText(label, { x: 360, y, size: label === 'Total' ? 12 : 10, font: label === 'Total' ? bold : regular, color: green });
    page.drawText(value, { x: 450, y, size: label === 'Total' ? 12 : 10, font: label === 'Total' ? bold : regular, color: green });
    y -= 18;
  }

  if (invoice.notes) {
    ensure(40);
    y -= 16;
    page.drawText('Notes', { x: 48, y, size: 9, font: bold, color: muted });
    y -= 16;
    for (const text of wrap(invoice.notes, 490, 10, regular)) {
      ensure(16);
      page.drawText(text, { x: 48, y, size: 10, font: regular, color: green });
      y -= 13;
    }
  }

  page.drawText('Forty Events  ·  fortyevents.com  ·  ' + defaultSite.instagram.replace('https://www.', ''), {
    x: 48, y: 42, size: 8, font: regular, color: muted,
  });

  return Buffer.from(await pdf.save());
}
