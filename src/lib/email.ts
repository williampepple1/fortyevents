import type { Enquiry } from './validation';

export const DEFAULT_NOTIFY_EMAIL = 'edeyokun.oluwaseun@yahoo.com';
export const DEFAULT_FROM_EMAIL = 'Forty Events <enquiries@fortyevents.com>';

export function resendApiKey() {
  return (process.env.RESEND_API_KEY || process.env.ResendKey || '').trim();
}

export function enquiryNotifyEnabled() {
  return process.env.ENQUIRY_NOTIFY === '1';
}

export function escapeHtml(value: unknown) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character] as string));
}

function enquiryFields(enquiry: Enquiry) {
  return [
    ['Name', enquiry.name],
    ['Email', enquiry.email],
    ['Phone', enquiry.phone],
    ['Occasion', enquiry.type],
    ['Event date', enquiry.date],
    ['Guests', String(enquiry.guests)],
    ['Location', enquiry.location],
    ['Budget', enquiry.budget || 'To discuss'],
    ['Received', enquiry.createdAt],
    ['Message', enquiry.message],
  ] as const;
}

export function enquiryEmail(enquiry: Enquiry) {
  const fields = enquiryFields(enquiry);
  const text = [
    'A new Forty Events enquiry has arrived.',
    '',
    ...fields.map(([label, value]) => `${label}: ${value}`),
    '',
    'Open the admin desk to update this enquiry: https://fortyevents.com/admin',
  ].join('\n');
  const html = `<!doctype html><html><body style="font-family:Georgia,serif;color:#1d2a24;background:#f7f3ea;padding:24px"><div style="max-width:640px;margin:0 auto;background:#fff;padding:28px;border:1px solid #d9d1c3"><p style="letter-spacing:.16em;text-transform:uppercase;font-size:12px;color:#3f5c4d">Forty Events</p><h1 style="font-weight:500">New enquiry</h1><p>A visitor sent this through the website. Reply to this email to write back to them.</p><table style="width:100%;border-collapse:collapse">${fields.map(([label, value]) => `<tr><th align="left" style="padding:8px 0;border-bottom:1px solid #eee;width:140px;color:#3f5c4d">${escapeHtml(label)}</th><td style="padding:8px 0;border-bottom:1px solid #eee">${escapeHtml(value).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table><p style="margin-top:24px"><a href="https://fortyevents.com/admin">Open the admin desk</a></p></div></body></html>`;
  return {
    from: process.env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL,
    to: [process.env.ENQUIRY_NOTIFY_EMAIL || DEFAULT_NOTIFY_EMAIL],
    reply_to: enquiry.email,
    subject: `New ${enquiry.type} enquiry from ${enquiry.name}`,
    text,
    html,
  };
}

export async function notifyEnquiry(enquiry: Enquiry) {
  if (!enquiryNotifyEnabled()) return false;
  const key = resendApiKey();
  if (!key) {
    console.error('Enquiry notification skipped', 'MissingResendKey');
    return false;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': enquiry.id,
    },
    body: JSON.stringify(enquiryEmail(enquiry)),
  });
  if (!response.ok) {
    console.error('Enquiry notification failed', response.status);
    return false;
  }
  return true;
}
