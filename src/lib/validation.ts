import { z } from 'zod';
import { categories } from './content';
export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(100), email: z.email().max(254), phone: z.string().trim().min(7).max(30),
  type: z.enum([...categories, 'Other']), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => { const d = new Date(v); return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && v >= new Date().toISOString().slice(0, 10); }, 'Choose today or a future date'),
  guests: z.coerce.number().int().min(1).max(100000), budget: z.string().trim().max(100), location: z.string().trim().min(2).max(200),
  message: z.string().trim().min(10).max(4000), consent: z.literal(true), website: z.string().max(0).optional(),
});
export const projectSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,80}$/), title: z.string().trim().min(2).max(100), category: z.enum(categories),
  image: z.string().refine(v => /^\/media\/[a-zA-Z0-9._-]+$/.test(v) || /^https:\/\//.test(v), 'Use a /media/ path or HTTPS image URL').pipe(z.string().max(2000)),
  description: z.string().trim().min(10).max(2000), credit: z.string().trim().max(500),
  source: z.string().refine(v => !v || /^https:\/\/(www\.)?instagram.com\//.test(v), 'Use an Instagram link').pipe(z.string().max(2000)), featured: z.boolean(),
});
export type Enquiry = z.infer<typeof enquirySchema> & { id: string; createdAt: string; status: 'New' | 'Contacted' | 'Booked' | 'Closed' };
