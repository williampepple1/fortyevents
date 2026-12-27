'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { Download, Plus, Printer, X } from 'lucide-react';
import { blankInvoice, formatNaira, invoiceFromEnquiry, invoiceStatuses, invoiceTotals, type Invoice, type InvoiceItem } from '@/lib/invoice';
import type { Enquiry } from '@/lib/validation';

type Props = {
  invoices: Invoice[];
  loading: boolean;
  busy: boolean;
  draft: Invoice | null;
  onDraftConsumed: () => void;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
  onBusy: (busy: boolean) => void;
  onReload: () => Promise<void>;
  onUnauthorized: () => void;
};

export function InvoiceDesk({ invoices, loading, busy, draft, onDraftConsumed, onError, onNotice, onBusy, onReload, onUnauthorized }: Props) {
  const [editor, setEditor] = useState<Invoice | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!draft) return;
    setEditor(draft);
    setConfirm(false);
    onDraftConsumed();
  }, [draft]);

  const filtered = invoices.filter(invoice => [invoice.number, invoice.clientName, invoice.clientEmail, invoice.eventType, invoice.status].join(' ').toLowerCase().includes(query.toLowerCase()));

  async function saveInvoice(invoice: Invoice) {
    onBusy(true); onError(''); onNotice('');
    try {
      const payload = {
        ...(invoice.id ? { id: invoice.id } : {}),
        enquiryId: invoice.enquiryId,
        clientName: invoice.clientName,
        clientEmail: invoice.clientEmail,
        clientPhone: invoice.clientPhone,
        eventType: invoice.eventType,
        eventDate: invoice.eventDate,
        location: invoice.location,
        issueDate: invoice.issueDate,
        dueDate: invoice.dueDate,
        items: invoice.items,
        discount: invoice.discount,
        notes: invoice.notes,
        status: invoice.status,
      };
      const res = await fetch('/api/admin/invoices', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.status === 401) { onUnauthorized(); return null; }
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      await onReload();
      setEditor(result.invoice);
      onNotice(invoice.id ? 'Invoice updated.' : 'Invoice created.');
      return result.invoice as Invoice;
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Unable to save the invoice.');
      return null;
    } finally { onBusy(false); }
  }

  async function openPdf(invoice: Invoice, print: boolean) {
    const popup = print ? window.open('', '_blank') : null;
    const saved = await saveInvoice(invoice);
    if (!saved?.id) { popup?.close(); return; }
    const url = '/api/admin/invoices/' + saved.id + '/pdf' + (print ? '?print=1' : '');
    if (print) {
      if (popup) popup.location.href = url;
      else window.open(url, '_blank');
      onNotice('Invoice PDF opened. Use your browser print dialog to print or save it.');
      return;
    }
    const res = await fetch(url, { cache: 'no-store' });
    if (res.status === 401) { onUnauthorized(); return; }
    if (!res.ok) { onError('The invoice PDF could not be downloaded.'); return; }
    const blob = await res.blob();
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = (saved.number || 'invoice') + '.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    onNotice('Invoice PDF downloaded.');
  }

  async function removeInvoice(id: string) {
    onBusy(true); onError('');
    try {
      const res = await fetch('/api/admin/invoices', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      if (res.status === 401) { onUnauthorized(); return; }
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      setEditor(null); setConfirm(false);
      await onReload();
      onNotice('Invoice deleted.');
    } catch (e) { onError(e instanceof Error ? e.message : 'Unable to delete the invoice.'); }
    finally { onBusy(false); }
  }

  function updateItem(index: number, patch: Partial<InvoiceItem>) {
    if (!editor) return;
    setEditor({ ...editor, items: editor.items.map((item, i) => i === index ? { ...item, ...patch } : item) });
  }

  const totals = editor ? invoiceTotals(editor) : null;

  return <>
    <div className="panel-heading" style={{ marginTop: 30 }}>
      <div><h2>Client invoices</h2><p>Create an invoice, then download or print a PDF to send.</p></div>
      <button className="button button-small" onClick={() => { setEditor(blankInvoice()); setConfirm(false); }}><Plus size={15} /> New invoice</button>
    </div>
    <div className="admin-tools"><input aria-label="Search invoices" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search number, client or occasion…" /></div>
    <div className="admin-panel">
      <div className="table-wrap"><table><thead><tr><th>Invoice</th><th>Client</th><th>Event</th><th>Total</th><th>Status</th><th><span className="sr-only">Action</span></th></tr></thead><tbody>{filtered.map(invoice => <tr key={invoice.id}><td><strong>{invoice.number}</strong><small>Issued {invoice.issueDate}</small></td><td>{invoice.clientName}<small>{invoice.clientEmail}</small></td><td>{invoice.eventType}<small>{invoice.eventDate || 'Date to be confirmed'}</small></td><td>{formatNaira(invoiceTotals(invoice).total)}</td><td><span className="status">{invoice.status}</span></td><td><button className="table-button" onClick={() => { setEditor(invoice); setConfirm(false); }}>Open</button></td></tr>)}</tbody></table>{!filtered.length && <p className="empty-state">{loading ? 'Loading invoices…' : 'No invoices yet. Create one to send a PDF.'}</p>}</div>
    </div>

    {editor && <><div className="drawer-backdrop" onClick={() => setEditor(null)} /><aside className="detail-drawer invoice-drawer" role="dialog" aria-modal="true" aria-label="Invoice editor"><button className="modal-close" aria-label="Close invoice" onClick={() => setEditor(null)}><X /></button>
      <form className="editor" onSubmit={async (e: FormEvent) => { e.preventDefault(); await saveInvoice(editor); }}>
        <span className="eyebrow">{editor.number || 'NEW INVOICE'}</span>
        <h2>{editor.id ? 'Edit invoice' : 'Create an invoice'}</h2>
        <label>Client name<input required minLength={2} maxLength={100} value={editor.clientName} onChange={e => setEditor({ ...editor, clientName: e.target.value })} /></label>
        <label>Client email<input required type="email" maxLength={254} value={editor.clientEmail} onChange={e => setEditor({ ...editor, clientEmail: e.target.value })} /></label>
        <label>Client phone<input maxLength={30} value={editor.clientPhone} onChange={e => setEditor({ ...editor, clientPhone: e.target.value })} /></label>
        <label>Occasion<input required minLength={2} maxLength={80} value={editor.eventType} onChange={e => setEditor({ ...editor, eventType: e.target.value })} /></label>
        <label>Event date<input type="date" value={editor.eventDate} onChange={e => setEditor({ ...editor, eventDate: e.target.value })} /></label>
        <label>Location<input maxLength={200} value={editor.location} onChange={e => setEditor({ ...editor, location: e.target.value })} /></label>
        <label>Issue date<input required type="date" value={editor.issueDate} onChange={e => setEditor({ ...editor, issueDate: e.target.value })} /></label>
        <label>Due date<input required type="date" value={editor.dueDate} onChange={e => setEditor({ ...editor, dueDate: e.target.value })} /></label>
        <label>Status<select value={editor.status} onChange={e => setEditor({ ...editor, status: e.target.value as Invoice['status'] })}>{invoiceStatuses.map(status => <option key={status}>{status}</option>)}</select></label>
        <div className="invoice-items"><strong>Line items</strong>{editor.items.map((item, index) => <div className="invoice-item" key={item.id}><label>Description<input required minLength={2} maxLength={200} value={item.description} onChange={e => updateItem(index, { description: e.target.value })} /></label><label>Qty<input required type="number" min="0.01" step="0.01" value={item.quantity} onChange={e => updateItem(index, { quantity: Number(e.target.value) })} /></label><label>Rate (NGN)<input required type="number" min="0" step="0.01" value={item.unitPrice} onChange={e => updateItem(index, { unitPrice: Number(e.target.value) })} /></label><button className="text-link danger" type="button" disabled={editor.items.length === 1} onClick={() => setEditor({ ...editor, items: editor.items.filter((_, i) => i !== index) })}>Remove</button></div>)}<button className="text-link" type="button" onClick={() => setEditor({ ...editor, items: [...editor.items, { id: 'item-' + Date.now(), description: '', quantity: 1, unitPrice: 0 }] })}>Add line item</button></div>
        <label>Discount (NGN)<input type="number" min="0" step="0.01" value={editor.discount} onChange={e => setEditor({ ...editor, discount: Number(e.target.value) })} /></label>
        <label>Notes<textarea maxLength={2000} value={editor.notes} onChange={e => setEditor({ ...editor, notes: e.target.value })} /></label>
        {totals && <div className="invoice-totals"><p>Subtotal {formatNaira(totals.subtotal)}</p><p>Discount {formatNaira(totals.discount)}</p><p><strong>Total {formatNaira(totals.total)}</strong></p></div>}
        <div className="drawer-actions"><button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save invoice'}</button><button className="button button-small" type="button" disabled={busy} onClick={() => void openPdf(editor, false)}><Download size={15} /> Download PDF</button><button className="button button-small" type="button" disabled={busy} onClick={() => void openPdf(editor, true)}><Printer size={15} /> Print PDF</button>{editor.id && <button className="text-link danger" type="button" onClick={() => setConfirm(true)}>Delete invoice</button>}</div>
        {confirm && editor.id && <div className="confirm-box">Permanently delete this invoice?<div className="drawer-actions"><button className="text-link danger" type="button" disabled={busy} onClick={() => void removeInvoice(editor.id)}>Delete permanently</button><button className="text-link" type="button" onClick={() => setConfirm(false)}>Keep invoice</button></div></div>}
      </form>
    </aside></>}
  </>;
}

export function invoiceDraftFromEnquiry(enquiry: Enquiry) {
  return invoiceFromEnquiry(enquiry);
}
