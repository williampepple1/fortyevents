import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { COOKIE, validSession } from '@/lib/auth';
import { list } from '@/lib/db';
import { normalizeInvoice } from '@/lib/invoice';
import { buildInvoicePdf } from '@/lib/invoice-pdf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!validSession(req.cookies.get(COOKIE)?.value)) {
    return NextResponse.json({ error: 'Please sign in again.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const parsed = z.uuid().safeParse((await ctx.params).id);
  if (!parsed.success) return NextResponse.json({ error: 'Invoice not found.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const invoice = (await list('INVOICE')).map(normalizeInvoice).find(item => item.id === parsed.data);
  if (!invoice) return NextResponse.json({ error: 'Invoice not found.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  try {
    const pdf = await buildInvoicePdf(invoice);
    const print = req.nextUrl.searchParams.get('print') === '1';
    return new NextResponse(pdf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${print ? 'inline' : 'attachment'}; filename="${invoice.number || 'invoice'}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    console.error('Invoice PDF failed', 'UnknownError');
    return NextResponse.json({ error: 'The invoice PDF could not be created.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}
