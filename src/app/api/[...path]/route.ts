import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { COOKIE, createSession, hashPassword, sessionExpiry, trustedOrigin, validSession, validUsername, verifyPassword } from '@/lib/auth';
import { addActivity, normalizeEnquiry } from '@/lib/desk';
import { getAuthHash, getProjects, getSiteContent, getStoredProject, increment, incrementKept, keepVisitCounts, list, nextSequence, put, remove } from '@/lib/db';
import { calendarDate } from '@/lib/dates';
import { visitPeriodKeys } from '@/lib/visits';
import { notifyEnquiry } from '@/lib/email';
import { enquirySchema, enquiryUpdateSchema, invoiceSchema, moodBoardSchema, passwordChangeSchema, projectSchema, siteContentSchema, type Enquiry } from '@/lib/validation';
import { invoiceNumber, normalizeInvoice } from '@/lib/invoice';
import { normalizeMoodBoard, presentMoodBoard } from '@/lib/moodboard';
import type { Project } from '@/lib/content';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
async function limit(key: string, max: number, seconds: number) {
  const bucket = Math.floor(Date.now() / (seconds * 1000));
  return await increment('RATE', key + '#' + bucket, (bucket + 2) * seconds) <= max;
}
async function readBody(req: Request) {
  const maximum = 65536;
  if (Number(req.headers.get('content-length') || 0) > maximum) throw new BodyTooLarge();
  const raw = await req.text();
  if (Buffer.byteLength(raw, 'utf8') > maximum) throw new BodyTooLarge();
  return JSON.parse(raw);
}
class BodyTooLarge extends Error {}
async function currentHash() {
  return await getAuthHash() || process.env.ADMIN_PASSWORD_HASH || '';
}
async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const route = (await ctx.params).path.join('/');
  try {
    if (req.method !== 'GET' && !trustedOrigin(req)) return json({ error: 'This request could not be verified. Reload the page and try again.' }, 403);
    if (route.startsWith('admin/') && !validSession(req.cookies.get(COOKIE)?.value)) return json({ error: 'Please sign in again.' }, 401);
    if (req.method === 'GET' && route === 'admin/session') {
      return json({ expiresAt: sessionExpiry(req.cookies.get(COOKIE)?.value) });
    }
    if (req.method === 'GET' && route === 'admin/overview') {
      await keepVisitCounts();
      const [enquiries, visits, projects, content, invoices, moodBoards] = await Promise.all([list('ENQUIRY'), list('VISITS'), getProjects({ admin: true }), getSiteContent(), list('INVOICE'), list('MOODBOARD')]);
      return json({
        enquiries: enquiries.map(normalizeEnquiry).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
        visits, projects, content,
        invoices: invoices.map(normalizeInvoice).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
        moodBoards: moodBoards.map(row => presentMoodBoard(normalizeMoodBoard(row))).sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt))),
        expiresAt: sessionExpiry(req.cookies.get(COOKIE)?.value),
      });
    }
    if (req.method === 'POST' && route === 'login') {
      if (!await limit('login', 15, 900)) return json({ error: 'Too many sign-in attempts. Please try again in 15 minutes.' }, 429);
      const { username, password } = z.object({ username: z.string().trim().min(1).max(80), password: z.string().min(1).max(256) }).parse(await readBody(req));
      const hash = await currentHash();
      if (!hash || !process.env.SESSION_SECRET) return json({ error: 'Admin access has not been configured. See README.' }, 503);
      if (!validUsername(username) || !verifyPassword(password, hash)) return json({ error: 'Incorrect username or password.' }, 401);
      const res = json({ ok: true });
      res.cookies.set(COOKIE, createSession(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 8 * 3600 });
      return res;
    }
    if (req.method === 'POST' && route === 'logout') {
      const res = json({ ok: true }); res.cookies.set(COOKIE, '', { path: '/', maxAge: 0 }); return res;
    }
    if (req.method === 'POST' && route === 'admin/password') {
      const { current, next } = passwordChangeSchema.parse(await readBody(req));
      const hash = await currentHash();
      if (!verifyPassword(current, hash)) return json({ error: 'Current password is incorrect.' }, 401);
      await put('AUTH', 'admin', { passwordHash: hashPassword(next), updatedAt: new Date().toISOString() });
      const res = json({ ok: true });
      res.cookies.set(COOKIE, createSession(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 8 * 3600 });
      return res;
    }
    if (req.method === 'POST' && route === 'enquiries') {
      if (!await limit('enquiries', 100, 3600)) return json({ error: 'We are receiving many requests. Please contact us on WhatsApp.' }, 429);
      const input = enquirySchema.parse(await readBody(req));
      const { website: _website, ...data } = input;
      const id = randomUUID();
      const createdAt = new Date().toISOString();
      const enquiry = normalizeEnquiry({ ...data, id, createdAt, status: 'New', needsReply: true, updatedAt: createdAt, activity: [{ at: createdAt, action: 'Received' }] });
      await put('ENQUIRY', id, enquiry);
      try { await notifyEnquiry(enquiry); } catch { console.error('Enquiry notification failed', 'UnknownError'); }
      return json({ ok: true, id }, 201);
    }
    if (req.method === 'POST' && route === 'visits') {
      const data = z.object({ consent: z.literal(true), path: z.enum(['/', '/portfolio', '/privacy']) }).parse(await readBody(req));
      if (!await limit('visits', 3000, 3600)) return json({ ok: true });
      const keys = visitPeriodKeys(data.path, calendarDate());
      await Promise.all([
        incrementKept('VISITS', keys.day),
        incrementKept('VISITS', keys.week),
        incrementKept('VISITS', keys.month),
        incrementKept('VISITS', keys.year),
      ]);
      return json({ ok: true });
    }
    if (req.method === 'PATCH' && route === 'admin/enquiries') {
      const data = enquiryUpdateSchema.parse(await readBody(req));
      const existing = (await list('ENQUIRY')).map(normalizeEnquiry).find(enquiry => enquiry.id === data.id);
      if (!existing) return json({ error: 'Enquiry not found.' }, 404);
      let next: Enquiry = { ...existing };
      if (data.status && data.status !== existing.status) {
        next = addActivity({ ...next, status: data.status, needsReply: data.needsReply ?? (data.status === 'New') }, `Status changed to ${data.status}`);
      }
      if (data.notes !== undefined && data.notes !== existing.notes) next = addActivity({ ...next, notes: data.notes }, 'Notes updated');
      if (data.followUp !== undefined && data.followUp !== existing.followUp) next = addActivity({ ...next, followUp: data.followUp }, data.followUp ? `Follow-up set for ${data.followUp}` : 'Follow-up cleared');
      if (data.needsReply !== undefined) next = { ...next, needsReply: data.needsReply };
      if (data.seen) next = { ...next, seenAt: next.seenAt || new Date().toISOString() };
      if (data.quote !== undefined) next = { ...next, quote: data.quote };
      if (data.deposit !== undefined) next = { ...next, deposit: data.deposit };
      if (data.payment !== undefined) next = { ...next, payment: data.payment };
      if (data.tasks !== undefined) next = { ...next, tasks: data.tasks };
      if (data.archived !== undefined) next = addActivity({ ...next, archived: data.archived }, data.archived ? 'Archived' : 'Restored');
      next.updatedAt = new Date().toISOString();
      await put('ENQUIRY', data.id, next);
      return json({ ok: true, enquiry: next });
    }
    if (req.method === 'POST' && route === 'admin/retention') {
      const { action, days } = z.object({ action: z.enum(['archive-closed', 'delete-archived']), days: z.number().int().min(30).max(730).optional() }).parse(await readBody(req));
      const enquiries = (await list('ENQUIRY')).map(normalizeEnquiry);
      const cutoff = Date.now() - (days || 90) * 86400000;
      let count = 0;
      for (const enquiry of enquiries) {
        if (action === 'archive-closed' && enquiry.status === 'Closed' && !enquiry.archived && Date.parse(enquiry.updatedAt) < cutoff) {
          await put('ENQUIRY', enquiry.id, addActivity({ ...enquiry, archived: true }, 'Archived by retention'));
          count++;
        }
        if (action === 'delete-archived' && enquiry.archived) {
          await remove('ENQUIRY', enquiry.id);
          count++;
        }
      }
      return json({ ok: true, count });
    }
    if (req.method === 'DELETE' && route === 'admin/enquiries') {
      const { id } = z.object({ id: z.uuid() }).parse(await readBody(req));
      await remove('ENQUIRY', id); return json({ ok: true });
    }
    if (req.method === 'PUT' && route === 'admin/projects') {
      const data = projectSchema.parse(await readBody(req));
      const images = data.images?.length ? data.images : [data.image];
      await put('PROJECT', data.id, { ...data, images, image: data.image || images[0], hidden: Boolean(data.hidden), sortOrder: data.sortOrder ?? 0 });
      return json({ ok: true });
    }
    if (req.method === 'PATCH' && route === 'admin/projects') {
      const data = z.object({
        id: z.string().regex(/^[a-z0-9-]{1,80}$/),
        hidden: z.boolean().optional(),
        featured: z.boolean().optional(),
        sortOrder: z.number().int().min(0).max(999).optional(),
      }).parse(await readBody(req));
      const existing = await getStoredProject(data.id);
      if (!existing) return json({ error: 'Story not found.' }, 404);
      const { pk: _pk, sk: _sk, ...fields } = existing as Project & { pk?: string; sk?: string };
      await put('PROJECT', data.id, { ...fields, ...data, id: data.id });
      return json({ ok: true });
    }
    if (req.method === 'DELETE' && route === 'admin/projects') {
      const { id } = z.object({ id: z.string().regex(/^[a-z0-9-]{1,80}$/) }).parse(await readBody(req));
      await put('PROJECT', id, { id, deleted: true }); return json({ ok: true });
    }
    if (req.method === 'PUT' && route === 'admin/content') {
      const data = siteContentSchema.parse(await readBody(req));
      await put('CONTENT', 'site', data);
      return json({ ok: true });
    }
    if (req.method === 'PUT' && route === 'admin/invoices') {
      const data = invoiceSchema.parse(await readBody(req));
      const existing = data.id ? (await list('INVOICE')).map(normalizeInvoice).find(invoice => invoice.id === data.id) : undefined;
      if (data.id && !existing) return json({ error: 'Invoice not found.' }, 404);
      const id = existing?.id || randomUUID();
      const createdAt = existing?.createdAt || new Date().toISOString();
      const number = existing?.number || invoiceNumber(await nextSequence('COUNTER', 'invoice'));
      const invoice = normalizeInvoice({
        ...data,
        id,
        number,
        enquiryId: data.enquiryId || '',
        createdAt,
        updatedAt: new Date().toISOString(),
      });
      await put('INVOICE', id, invoice);
      return json({ ok: true, invoice });
    }
    if (req.method === 'DELETE' && route === 'admin/invoices') {
      const { id } = z.object({ id: z.uuid() }).parse(await readBody(req));
      await remove('INVOICE', id);
      return json({ ok: true });
    }
    if (req.method === 'PUT' && route === 'admin/moodboards') {
      const data = moodBoardSchema.parse(await readBody(req));
      const existing = data.id ? (await list('MOODBOARD')).map(normalizeMoodBoard).find(board => board.id === data.id) : undefined;
      if (data.id && !existing) return json({ error: 'Mood board not found.' }, 404);
      const id = existing?.id || randomUUID();
      const createdAt = existing?.createdAt || new Date().toISOString();
      const board = normalizeMoodBoard({
        ...data,
        id,
        enquiryId: data.enquiryId || '',
        createdAt,
        updatedAt: new Date().toISOString(),
      });
      await put('MOODBOARD', id, board);
      return json({ ok: true, moodBoard: presentMoodBoard(board) });
    }
    if (req.method === 'DELETE' && route === 'admin/moodboards') {
      const { id } = z.object({ id: z.uuid() }).parse(await readBody(req));
      await remove('MOODBOARD', id);
      return json({ ok: true });
    }
    return json({ error: 'Not found.' }, 404);
  } catch (e) {
    if (e instanceof BodyTooLarge) return json({ error: 'This request is too large.' }, 413);
    if (e instanceof z.ZodError) return json({ error: e.issues[0]?.message || 'Check your details and try again.' }, 400);
    if (e instanceof SyntaxError) return json({ error: 'Invalid request.' }, 400);
    console.error('Request failed', route, e instanceof Error ? e.name : 'UnknownError');
    return json({ error: 'We could not complete this request. Please try again shortly.' }, 500);
  }
}
export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
