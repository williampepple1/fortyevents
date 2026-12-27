import { depositStatuses, enquiryStatuses, paymentStatuses, type Enquiry } from './validation';

export { depositStatuses, enquiryStatuses, paymentStatuses };

export function whatsappLink(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return '';
  const international = digits.startsWith('0') && digits.length === 11 ? `234${digits.slice(1)}` : digits;
  return `https://wa.me/${international}`;
}

export function normalizeEnquiry(row: Record<string, unknown>): Enquiry {
  const createdAt = String(row.createdAt || new Date().toISOString());
  const status = enquiryStatuses.includes(row.status as Enquiry['status']) ? row.status as Enquiry['status'] : 'New';
  return {
    id: String(row.id),
    name: String(row.name || ''),
    email: String(row.email || ''),
    phone: String(row.phone || ''),
    type: (row.type as Enquiry['type']) || 'Other',
    date: String(row.date || ''),
    guests: Number(row.guests || 0),
    budget: String(row.budget || ''),
    location: String(row.location || ''),
    message: String(row.message || ''),
    consent: true,
    createdAt,
    status,
    notes: String(row.notes || ''),
    followUp: String(row.followUp || ''),
    needsReply: row.needsReply === undefined ? status === 'New' : Boolean(row.needsReply),
    seenAt: String(row.seenAt || ''),
    updatedAt: String(row.updatedAt || createdAt),
    activity: Array.isArray(row.activity) ? row.activity as Enquiry['activity'] : [{ at: createdAt, action: 'Received' }],
    quote: String(row.quote || ''),
    deposit: depositStatuses.includes(row.deposit as Enquiry['deposit']) ? row.deposit as Enquiry['deposit'] : 'None',
    payment: paymentStatuses.includes(row.payment as Enquiry['payment']) ? row.payment as Enquiry['payment'] : 'Unpaid',
    tasks: Array.isArray(row.tasks) ? row.tasks as Enquiry['tasks'] : [],
    archived: Boolean(row.archived),
  };
}

export function addActivity(enquiry: Enquiry, action: string): Enquiry {
  return { ...enquiry, updatedAt: new Date().toISOString(), activity: [...enquiry.activity, { at: new Date().toISOString(), action }].slice(-40) };
}
