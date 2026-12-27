import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { COOKIE, createSession, trustedOrigin, validSession, verifyPassword } from '@/lib/auth';
import { getProjects, increment, list, put, remove } from '@/lib/db';
import { enquirySchema, projectSchema } from '@/lib/validation';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
async function limit(key: string, max: number, seconds: number) {
  const bucket = Math.floor(Date.now() / (seconds * 1000));
  return await increment('RATE', key + '#' + bucket, (bucket + 2) * seconds) <= max;
}
async function readBody(req: Request) {
  const maximum = 24576;
  if (Number(req.headers.get('content-length') || 0) > maximum) throw new BodyTooLarge();
  const raw = await req.text();
  if (Buffer.byteLength(raw, 'utf8') > maximum) throw new BodyTooLarge();
  return JSON.parse(raw);
}
class BodyTooLarge extends Error {}
async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const route = (await ctx.params).path.join('/');
  try {
    if (req.method !== 'GET' && !trustedOrigin(req)) return json({ error: 'This request could not be verified. Reload the page and try again.' }, 403);
    if (route.startsWith('admin/') && !validSession(req.cookies.get(COOKIE)?.value)) return json({ error: 'Please sign in again.' }, 401);
    if (req.method === 'GET' && route === 'admin/overview') {
      const [enquiries, visits, projects] = await Promise.all([list('ENQUIRY'), list('VISITS'), getProjects()]);
      return json({ enquiries: enquiries.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))), visits, projects });
    }
    if (req.method === 'POST' && route === 'login') {
      if (!await limit('login', 15, 900)) return json({ error: 'Too many sign-in attempts. Please try again in 15 minutes.' }, 429);
      const { password } = z.object({ password: z.string().min(1).max(256) }).parse(await readBody(req));
      const hash = process.env.ADMIN_PASSWORD_HASH;
      if (!hash || !process.env.SESSION_SECRET) return json({ error: 'Admin access has not been configured. See README.' }, 503);
      if (!verifyPassword(password, hash)) return json({ error: 'Incorrect password.' }, 401);
      const res = json({ ok: true });
      res.cookies.set(COOKIE, createSession(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 8 * 3600 });
      return res;
    }
    if (req.method === 'POST' && route === 'logout') {
      const res = json({ ok: true }); res.cookies.set(COOKIE, '', { path: '/', maxAge: 0 }); return res;
    }
    if (req.method === 'POST' && route === 'enquiries') {
      if (!await limit('enquiries', 100, 3600)) return json({ error: 'We are receiving many requests. Please contact us on WhatsApp.' }, 429);
      const input = enquirySchema.parse(await readBody(req));
      const { website: _website, ...data } = input;
      const id = randomUUID();
      await put('ENQUIRY', id, { ...data, id, createdAt: new Date().toISOString(), status: 'New' });
      return json({ ok: true, id }, 201);
    }
    if (req.method === 'POST' && route === 'visits') {
      const data = z.object({ consent: z.literal(true), path: z.enum(['/', '/portfolio', '/privacy']) }).parse(await readBody(req));
      if (!await limit('visits', 3000, 3600)) return json({ ok: true });
      const today = new Date().toISOString().slice(0, 10);
      await increment('VISITS', today + '#' + data.path);
      return json({ ok: true });
    }
    if (req.method === 'PATCH' && route === 'admin/enquiries') {
      const data = z.object({ id: z.uuid(), status: z.enum(['New', 'Contacted', 'Booked', 'Closed']) }).parse(await readBody(req));
      const all = await list('ENQUIRY'); const existing = all.find(e => e.id === data.id);
      if (!existing) return json({ error: 'Enquiry not found.' }, 404);
      await put('ENQUIRY', data.id, { ...existing, status: data.status });
      return json({ ok: true });
    }
    if (req.method === 'DELETE' && route === 'admin/enquiries') {
      const { id } = z.object({ id: z.uuid() }).parse(await readBody(req));
      await remove('ENQUIRY', id); return json({ ok: true });
    }
    if (req.method === 'PUT' && route === 'admin/projects') {
      const data = projectSchema.parse(await readBody(req)); await put('PROJECT', data.id, data); return json({ ok: true });
    }
    if (req.method === 'DELETE' && route === 'admin/projects') {
      const { id } = z.object({ id: z.string().regex(/^[a-z0-9-]{1,80}$/) }).parse(await readBody(req));
      await put('PROJECT', id, { id, deleted: true }); return json({ ok: true });
    }
    return json({ error: 'Not found.' }, 404);
  } catch (e) {
    if (e instanceof BodyTooLarge) return json({ error: 'This request is too large.' }, 413);
    if (e instanceof z.ZodError) return json({ error: e.issues[0]?.message || 'Check your details and try again.' }, 400);
    if (e instanceof SyntaxError) return json({ error: 'Invalid request.' }, 400);
    // Do not log enquiry PII, credentials, tokens or request bodies.
    console.error('Request failed', route, e instanceof Error ? e.name : 'UnknownError');
    return json({ error: 'We could not complete this request. Please try again shortly.' }, 500);
  }
}
export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
