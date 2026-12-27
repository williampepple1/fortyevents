import { NextRequest, NextResponse } from 'next/server';
import { COOKIE, trustedOrigin, validSession } from '@/lib/auth';
import { savePortfolioImage } from '@/lib/upload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!trustedOrigin(req)) return NextResponse.json({ error: 'This request could not be verified. Reload the page and try again.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  if (!validSession(req.cookies.get(COOKIE)?.value)) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'Choose a photo to upload.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
    const path = await savePortfolioImage(file);
    return NextResponse.json({ ok: true, path }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The photo could not be uploaded.';
    console.error('Upload failed', error instanceof Error ? error.name : 'UnknownError');
    return NextResponse.json({ error: message.startsWith('Use ') || message.includes('MEDIA_BUCKET') ? message : 'The photo could not be uploaded.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  }
}
