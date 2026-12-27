import { calendarDate } from './dates';

export const invoiceStatuses = ['Draft', 'Issued', 'Paid'] as const;
export type InvoiceStatus = typeof invoiceStatuses[number];
export type InvoiceItem = { id: string; description: string; quantity: number; unitPrice: number };
export type Invoice = {
  id: string;
  number: string;
  enquiryId: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  eventType: string;
  eventDate: string;
  location: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  discount: number;
  notes: string;
  status: InvoiceStatus;
  createdAt: string;
  updatedAt: string;
};

export function money(value: number) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function invoiceTotals(invoice: Pick<Invoice, 'items' | 'discount'>) {
  const subtotal = money(invoice.items.reduce((sum, item) => sum + money(item.quantity) * money(item.unitPrice), 0));
  const discount = money(Math.min(Math.max(invoice.discount || 0, 0), subtotal));
  return { subtotal, discount, total: money(subtotal - discount) };
}

export function formatNaira(value: number) {
  return 'NGN ' + money(value).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function invoiceNumber(sequence: number, year = new Date().getFullYear()) {
  return `FE-${year}-${String(sequence).padStart(4, '0')}`;
}

export function invoiceFromEnquiry(enquiry: { id: string; name: string; email: string; phone: string; type: string; date: string; location: string }): Invoice {
  return blankInvoice({
    enquiryId: enquiry.id,
    clientName: enquiry.name,
    clientEmail: enquiry.email,
    clientPhone: enquiry.phone,
    eventType: enquiry.type,
    eventDate: enquiry.date,
    location: enquiry.location,
    items: [{ id: 'item-1', description: enquiry.type + ' planning', quantity: 1, unitPrice: 0 }],
  });
}

export function blankInvoice(overrides: Partial<Invoice> = {}): Invoice {
  const today = calendarDate();
  return {
    id: '',
    number: '',
    enquiryId: '',
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    eventType: 'Weddings',
    eventDate: '',
    location: '',
    issueDate: today,
    dueDate: today,
    items: [{ id: 'item-1', description: '', quantity: 1, unitPrice: 0 }],
    discount: 0,
    notes: '',
    status: 'Draft',
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

export function normalizeInvoice(row: Record<string, unknown>): Invoice {
  const items = Array.isArray(row.items) ? row.items as InvoiceItem[] : [];
  return {
    id: String(row.id || ''),
    number: String(row.number || ''),
    enquiryId: String(row.enquiryId || ''),
    clientName: String(row.clientName || ''),
    clientEmail: String(row.clientEmail || ''),
    clientPhone: String(row.clientPhone || ''),
    eventType: String(row.eventType || ''),
    eventDate: String(row.eventDate || ''),
    location: String(row.location || ''),
    issueDate: String(row.issueDate || ''),
    dueDate: String(row.dueDate || ''),
    items: items.map((item, index) => ({
      id: String(item.id || `item-${index + 1}`),
      description: String(item.description || ''),
      quantity: money(item.quantity),
      unitPrice: money(item.unitPrice),
    })),
    discount: money(Number(row.discount || 0)),
    notes: String(row.notes || ''),
    status: invoiceStatuses.includes(row.status as InvoiceStatus) ? row.status as InvoiceStatus : 'Draft',
    createdAt: String(row.createdAt || ''),
    updatedAt: String(row.updatedAt || ''),
  };
}
