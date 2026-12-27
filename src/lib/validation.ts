import { z } from 'zod';
import { categories } from './content';
import { calendarDate } from './dates';

export const enquiryStatuses = ['New', 'Contacted', 'Booked', 'Closed'] as const;
export const depositStatuses = ['None', 'Requested', 'Received'] as const;
export const paymentStatuses = ['Unpaid', 'Partial', 'Paid'] as const;

export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(100), email: z.email().max(254), phone: z.string().trim().min(7).max(30),
  type: z.enum([...categories, 'Other']), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => { const d = new Date(v + 'T12:00:00Z'); return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && v >= calendarDate(); }, 'Choose today or a future date'),
  guests: z.coerce.number().int().min(1).max(100000), budget: z.string().trim().max(100), location: z.string().trim().min(2).max(200),
  message: z.string().trim().min(10).max(4000), consent: z.literal(true), website: z.string().max(0).optional(),
});
const imageField = z.string().refine(v => /^\/media\/[a-zA-Z0-9._-]+$/.test(v) || /^https:\/\//.test(v), 'Use a /media/ path or HTTPS image URL').pipe(z.string().max(2000));
export const projectSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,80}$/), title: z.string().trim().min(2).max(100), category: z.enum(categories),
  image: imageField,
  images: z.array(imageField).max(12).optional(),
  description: z.string().trim().min(10).max(2000), credit: z.string().trim().max(500),
  source: z.string().refine(v => !v || /^https:\/\/(www\.)?instagram.com\//.test(v), 'Use an Instagram link').pipe(z.string().max(2000)),
  featured: z.boolean(), hidden: z.boolean().optional(), sortOrder: z.number().int().min(0).max(999).optional(),
});
export const enquiryUpdateSchema = z.object({
  id: z.uuid(),
  status: z.enum(enquiryStatuses).optional(),
  notes: z.string().trim().max(4000).optional(),
  followUp: z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/).optional(),
  needsReply: z.boolean().optional(),
  seen: z.boolean().optional(),
  quote: z.string().trim().max(4000).optional(),
  deposit: z.enum(depositStatuses).optional(),
  payment: z.enum(paymentStatuses).optional(),
  tasks: z.array(z.object({ id: z.string().min(1).max(40), text: z.string().trim().min(1).max(200), done: z.boolean() })).max(30).optional(),
  archived: z.boolean().optional(),
});
export const siteContentSchema = z.object({
  heroEyebrow: z.string().trim().min(2).max(80),
  heroTitle: z.string().trim().min(2).max(120),
  heroText: z.string().trim().min(10).max(400),
  aboutEyebrow: z.string().trim().min(2).max(80),
  aboutTitle: z.string().trim().min(2).max(120),
  aboutText1: z.string().trim().min(10).max(600),
  aboutText2: z.string().trim().min(10).max(600),
  servicesIntro: z.string().trim().min(10).max(300),
  promiseTitle: z.string().trim().min(2).max(160),
  promiseText: z.string().trim().min(10).max(300),
  enquireTitle: z.string().trim().min(2).max(120),
  enquireText: z.string().trim().min(10).max(300),
  instagram: z.string().refine(v => /^https:\/\/(www\.)?instagram.com\//.test(v), 'Use an Instagram link'),
  whatsapp: z.string().refine(v => /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(v), 'Use a WhatsApp link'),
  footerLine: z.string().trim().min(2).max(120),
  services: z.array(z.object({
    number: z.string().trim().min(1).max(4),
    title: z.string().trim().min(2).max(80),
    text: z.string().trim().min(10).max(400),
    detail: z.string().trim().min(2).max(160),
  })).length(4),
});
export const passwordChangeSchema = z.object({
  current: z.string().min(1).max(256),
  next: z.string().min(12).max(256),
});
export const moodBoardSchema = z.object({
  id: z.uuid().optional(),
  enquiryId: z.union([z.uuid(), z.literal('')]).optional(),
  title: z.string().trim().min(2).max(100),
  clientName: z.string().trim().max(100),
  eventType: z.string().trim().min(2).max(80),
  eventDate: z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/),
  location: z.string().trim().max(200),
  direction: z.string().trim().max(4000),
  keywords: z.array(z.string().trim().min(1).max(40)).max(12),
  colors: z.array(z.object({
    id: z.string().min(1).max(40),
    hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use a six-digit colour such as #1B382F'),
    label: z.string().trim().max(40),
  })).max(8),
  images: z.array(z.object({
    id: z.string().min(1).max(40),
    path: imageField,
    caption: z.string().trim().max(120),
  })).max(12),
});
export const invoiceStatuses = ['Draft', 'Issued', 'Paid'] as const;
const isoDate = z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/);
export const invoiceSchema = z.object({
  id: z.uuid().optional(),
  enquiryId: z.union([z.uuid(), z.literal('')]).optional(),
  clientName: z.string().trim().min(2).max(100),
  clientEmail: z.email().max(254),
  clientPhone: z.string().trim().max(30),
  eventType: z.string().trim().min(2).max(80),
  eventDate: isoDate,
  location: z.string().trim().max(200),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  items: z.array(z.object({
    id: z.string().min(1).max(40),
    description: z.string().trim().min(2).max(200),
    quantity: z.coerce.number().positive().max(100000),
    unitPrice: z.coerce.number().min(0).max(1000000000),
  })).min(1).max(30),
  discount: z.coerce.number().min(0).max(1000000000),
  notes: z.string().trim().max(2000),
  status: z.enum(invoiceStatuses),
}).refine(data => data.dueDate >= data.issueDate, { message: 'The due date cannot be before the issue date.', path: ['dueDate'] });
export type Enquiry = z.infer<typeof enquirySchema> & {
  id: string; createdAt: string; status: typeof enquiryStatuses[number];
  notes: string; followUp: string; needsReply: boolean; seenAt: string; updatedAt: string;
  activity: { at: string; action: string }[]; quote: string;
  deposit: typeof depositStatuses[number]; payment: typeof paymentStatuses[number];
  tasks: { id: string; text: string; done: boolean }[]; archived: boolean;
};
