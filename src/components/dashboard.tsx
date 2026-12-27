'use client';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Eye, MessageSquare, CalendarCheck, Images, RefreshCw, Download, X, Plus } from 'lucide-react';
import { Wordmark } from './site-shell';
import { categories, defaultSite, type Project, type SiteContent } from '@/lib/content';
import { whatsappLink } from '@/lib/desk';
import { InvoiceDesk, invoiceDraftFromEnquiry } from './invoice-desk';
import { MoodBoardDesk } from './moodboard-desk';
import type { Invoice } from '@/lib/invoice';
import { moodBoardFromEnquiry, type MoodBoard } from '@/lib/moodboard';
import { calendarDate, calendarMonth } from '@/lib/dates';
import { visitPages, visitRangeCopy, visitRanges, visitSeries, visitTotals, type VisitRange } from '@/lib/visits';
import type { Enquiry } from '@/lib/validation';

type Visit = { sk: string; count: number };
type Overview = { enquiries: Enquiry[]; projects: Project[]; visits: Visit[]; content: SiteContent; invoices: Invoice[]; moodBoards: MoodBoard[]; expiresAt: number | null };
const blank: Project = { id: '', title: '', category: 'Weddings', image: '', images: [], description: '', credit: '', source: '', featured: true, hidden: false, sortOrder: 0 };
const tabs = ['Overview', 'Enquiries', 'Invoices', 'Mood boards', 'Calendar', 'Portfolio', 'Website', 'Settings'] as const;

export function csvCell(value: unknown) { let s = String(value ?? ''); if (/^\s*[=+@\-\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }

export default function Dashboard() {
  const router = useRouter();
  const [data, setData] = useState<Overview>({ enquiries: [], projects: [], visits: [], content: defaultSite, invoices: [], moodBoards: [], expiresAt: null });
  const [invoiceDraft, setInvoiceDraft] = useState<Invoice | null>(null);
  const [moodBoardDraft, setMoodBoardDraft] = useState<MoodBoard | null>(null);
  const [tab, setTab] = useState<(typeof tabs)[number]>('Overview');
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [query, setQuery] = useState(''); const [status, setStatus] = useState('All'); const [occasion, setOccasion] = useState('All');
  const [budget, setBudget] = useState('All'); const [sort, setSort] = useState('newest'); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [selected, setSelected] = useState<Enquiry | null>(null); const [editor, setEditor] = useState<Project | null>(null);
  const [preview, setPreview] = useState<Project | null>(null);
  const [editing, setEditing] = useState(false); const [busy, setBusy] = useState(false); const [confirm, setConfirm] = useState(false);
  const [removeProject, setRemoveProject] = useState<string | null>(null);
  const [purgeArchived, setPurgeArchived] = useState(false);
  const [month, setMonth] = useState(() => calendarMonth());
  const [site, setSite] = useState<SiteContent>(defaultSite);
  const [taskText, setTaskText] = useState('');
  const [sessionWarning, setSessionWarning] = useState(false);
  const [visitRange, setVisitRange] = useState<VisitRange>('daily');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      if (res.status === 401) { router.replace('/admin/login'); return; }
      const next = await res.json();
      if (!res.ok) throw Error(next.error);
      setData({ ...next, invoices: Array.isArray(next.invoices) ? next.invoices : [], moodBoards: Array.isArray(next.moodBoards) ? next.moodBoards : [] }); setSite(next.content?.services ? next.content : defaultSite); setError('');
      setSelected(current => current ? next.enquiries.find((enquiry: Enquiry) => enquiry.id === current.id) || null : null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load dashboard.'); }
    finally { setLoading(false); }
  }, [router]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!data.expiresAt) return;
    const tick = () => setSessionWarning(data.expiresAt! - Date.now() < 10 * 60 * 1000);
    tick(); const id = setInterval(tick, 30000); return () => clearInterval(id);
  }, [data.expiresAt]);

  async function mutate(url: string, method: string, body: unknown) {
    setBusy(true); setError(''); setNotice('');
    try {
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.status === 401) { router.replace('/admin/login'); return false; }
      const result = await res.json(); if (!res.ok) throw Error(result.error); await load(); return true;
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save.'); return false; }
    finally { setBusy(false); }
  }

  async function openEnquiry(enquiry: Enquiry) {
    setSelected(enquiry); setConfirm(false);
    if (!enquiry.seenAt) await mutate('/api/admin/enquiries', 'PATCH', { id: enquiry.id, seen: true });
  }

  const visible = data.enquiries.filter(enquiry => showArchived ? enquiry.archived : !enquiry.archived);
  const filtered = useMemo(() => visible.filter(enquiry => {
    const haystack = [enquiry.name, enquiry.email, enquiry.type, enquiry.location, enquiry.message, enquiry.notes].join(' ').toLowerCase();
    return (status === 'All' || enquiry.status === status)
      && (occasion === 'All' || enquiry.type === occasion)
      && (budget === 'All' || (enquiry.budget || 'To discuss') === budget)
      && (!from || enquiry.date >= from) && (!to || enquiry.date <= to)
      && haystack.includes(query.toLowerCase());
  }).sort((a, b) => sort === 'event' ? a.date.localeCompare(b.date) : sort === 'updated' ? b.updatedAt.localeCompare(a.updatedAt) : b.createdAt.localeCompare(a.createdAt)), [visible, status, occasion, budget, from, to, query, sort]);

  const localDate = (value = new Date()) => `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  const today = calendarDate();
  const series = visitSeries(data.visits, visitRange, today);
  const total = series.reduce((sum, point) => sum + point.count, 0); const max = Math.max(...series.map(point => point.count), 1);
  const periods = visitTotals(data.visits, today);
  const pages = visitPages(data.visits, visitRange, today);
  const rangeCopy = visitRangeCopy(visitRange);
  const weekEnd = new Date(); weekEnd.setDate(weekEnd.getDate() + 7); const week = calendarDate(weekEnd);
  const newToday = visible.filter(e => calendarDate(e.createdAt) === today).length;
  const needsReply = visible.filter(e => e.needsReply).length;
  const upcoming = visible.filter(e => e.date >= today && e.date <= week && e.status !== 'Closed');
  const followUps = visible.filter(e => e.followUp && e.followUp <= today && e.status !== 'Closed');

  function exportCsv() {
    const headers = ['Name', 'Email', 'Phone', 'Event', 'Date', 'Location', 'Guests', 'Budget', 'Status', 'Message', 'Notes', 'Received'];
    const rows = filtered.map(e => [e.name, e.email, e.phone, e.type, e.date, e.location, e.guests, e.budget, e.status, e.message, e.notes, e.createdAt]);
    const blob = new Blob(['\uFEFF' + [headers, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'fortyevents-enquiries-' + today + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function saveProject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!editor) return;
    const images = editor.images?.length ? editor.images : [editor.image];
    if (await mutate('/api/admin/projects', 'PUT', { ...editor, images, image: editor.image || images[0] })) { setEditor(null); setNotice('Portfolio saved. Your changes are now visible on the website.'); }
  }
  async function uploadPhoto(file: File) {
    setBusy(true); setError('');
    try {
      const body = new FormData(); body.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body });
      const result = await res.json(); if (!res.ok) throw Error(result.error);
      setEditor(current => current ? { ...current, image: current.image || result.path, images: [...(current.images || []), result.path] } : current);
      setNotice('Photo uploaded.');
    } catch (e) { setError(e instanceof Error ? e.message : 'The photo could not be uploaded.'); }
    finally { setBusy(false); }
  }
  async function moveProject(project: Project, direction: number) {
    const ordered = [...data.projects].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    const index = ordered.findIndex(item => item.id === project.id); const swap = ordered[index + direction];
    if (!swap) return;
    await mutate('/api/admin/projects', 'PATCH', { id: project.id, sortOrder: swap.sortOrder ?? index + direction });
    await mutate('/api/admin/projects', 'PATCH', { id: swap.id, sortOrder: project.sortOrder ?? index });
  }

  function enquiryTable(rows: Enquiry[]) {
    return <div className="table-wrap"><table><thead><tr><th>Client</th><th>Occasion</th><th>Event date</th><th>Status</th><th><span className="sr-only">Action</span></th></tr></thead><tbody>{rows.map(enquiry => <tr key={enquiry.id} className={!enquiry.seenAt ? 'unread-row' : ''}><td><strong>{enquiry.name}</strong><small>{enquiry.email}{enquiry.needsReply ? ' · Needs reply' : ''}</small></td><td>{enquiry.type}<small>{enquiry.location}</small></td><td>{new Date(enquiry.date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td><td><select aria-label={'Status for ' + enquiry.name} value={enquiry.status} disabled={busy} onChange={async e => { await mutate('/api/admin/enquiries', 'PATCH', { id: enquiry.id, status: e.target.value }); }}>{['New', 'Contacted', 'Booked', 'Closed'].map(s => <option key={s}>{s}</option>)}</select></td><td><button className="table-button" onClick={() => void openEnquiry(enquiry)}>Open <ArrowUpRight size={15} /></button></td></tr>)}</tbody></table>{!rows.length && <p className="empty-state">{loading ? 'Loading your desk…' : 'No enquiries here yet.'}</p>}</div>;
  }

  const monthDays = Array.from({ length: 42 }, (_, i) => { const start = new Date(month + '-01T12:00:00'); const first = start.getDay(); const day = new Date(start); day.setDate(i - first + 1); return localDate(day); });

  return <div className="admin-body"><header className="admin-topbar"><Wordmark /><div><a href="/" target="_blank" rel="noreferrer">View website ↗</a><button className="text-link" onClick={async () => { if (await mutate('/api/logout', 'POST', {})) { router.replace('/admin/login'); router.refresh(); } }} disabled={busy}>Sign out</button></div></header><main id="main" className="admin-container"><div className="admin-heading"><div><span className="eyebrow">FORTY EVENTS · CLIENT DESK</span><h1>A little overview.</h1><p>Your celebrations, conversations and next chapters.</p></div><button className="button button-small" onClick={() => void load()} disabled={loading}><RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh</button></div>
    {sessionWarning && <p role="status" className="admin-notice">Your sign-in will expire soon. Save any open work, then sign in again.</p>}
    {error && <p role="alert" className="form-error">{error}</p>}{notice && <p role="status" className="admin-notice">{notice}</p>}
    <nav className="admin-tabs" aria-label="Dashboard sections">{tabs.map(item => <button className={tab === item ? 'active' : ''} key={item} aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}>{item}</button>)}</nav>

    {tab === 'Overview' && <><div className="week-strip">{[['New today', newToday], ['Needs reply', needsReply], ['This week', upcoming.length], ['Follow-ups due', followUps.length]].map(([label, value]) => <article key={String(label)}><span>{label}</span><strong>{loading ? '...' : value}</strong></article>)}</div>
      <div className="stats-grid">{[
        { label: 'Page views', value: total, note: rangeCopy.note, icon: <Eye /> },
        { label: 'Total enquiries', value: visible.length, note: 'All conversations', icon: <MessageSquare /> },
        { label: 'New enquiries', value: visible.filter(e => e.status === 'New').length, note: 'Waiting for your thoughtful touch', icon: <CalendarCheck /> },
        { label: 'Portfolio stories', value: data.projects.filter(p => !p.hidden).length, note: 'Live on your website', icon: <Images /> },
      ].map(s => <article key={s.label} className="stat-card"><div>{s.label}{s.icon}</div><strong className="stat-value">{loading ? '...' : s.value}</strong><p>{s.note}</p></article>)}</div>
      <div className="dashboard-split"><section className="admin-panel"><div className="panel-heading"><h2>Audience at a glance</h2><p>{rangeCopy.title} · Lagos</p></div><div className="visit-ranges" role="tablist" aria-label="Visit record range">{visitRanges.map(range => <button key={range} className={visitRange === range ? 'filter active' : 'filter'} aria-pressed={visitRange === range} onClick={() => setVisitRange(range)}>{range === 'daily' ? 'Daily' : range === 'weekly' ? 'Weekly' : range === 'monthly' ? 'Monthly' : 'Yearly'}</button>)}</div><div className="chart" role="img" aria-label={total + ' consented page views. ' + rangeCopy.title + '. Values: ' + series.map(point => point.label + ': ' + point.count).join(', ')}>{series.map(point => <div className="bar-group" key={point.label} title={point.label + ': ' + point.count + ' views'}><div className="chart-bar" style={{ height: Math.max(point.count / max * 100, 1) + '%' }} /></div>)}</div><div className="chart-labels"><span>{series[0]?.label}</span><span>{series[series.length - 1]?.label}</span></div><div className="visit-totals">{[['This week', periods.week], ['This month', periods.month], ['This year', periods.year]].map(([label, value]) => <article key={String(label)}><span>{label}</span><strong>{loading ? '...' : value}</strong></article>)}</div><div className="visit-pages">{pages.map(page => <p key={page.path}>{page.path === '/' ? 'Home' : page.path === '/portfolio' ? 'Portfolio' : 'Privacy'}: {loading ? '...' : page.count}</p>)}</div><p style={{ fontSize: 10, marginTop: 18 }}>Approximate page views from visitors who allow analytics. These are not unique visitors. Daily counts are kept so weekly, monthly, and yearly records can be reviewed.</p></section><section className="admin-panel"><div className="panel-heading"><h2>Your pipeline</h2></div>{['New', 'Contacted', 'Booked', 'Closed'].map(s => <div className="activity-row" key={s}><span className={'status status-' + s.toLowerCase()}>{s}</span><strong>{visible.filter(e => e.status === s).length}</strong></div>)}</section></div>
      <section className="admin-panel"><div className="panel-heading"><h2>The latest conversations</h2><button className="text-link" onClick={() => setTab('Enquiries')}>View all <ArrowUpRight size={16} /></button></div>{enquiryTable(visible.slice(0, 5))}</section></>}

    {tab === 'Enquiries' && <section><div className="admin-tools"><input aria-label="Search enquiries" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, email, occasion or location…" /><select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)}>{['All', 'New', 'Contacted', 'Booked', 'Closed'].map(s => <option key={s}>{s}</option>)}</select><select aria-label="Filter by occasion" value={occasion} onChange={e => setOccasion(e.target.value)}>{['All', 'Weddings', 'Corporate', 'Social', 'Proposals', 'Other'].map(s => <option key={s}>{s}</option>)}</select><select aria-label="Filter by budget" value={budget} onChange={e => setBudget(e.target.value)}>{['All', 'To discuss', 'Under ₦5 million', '₦5–10 million', '₦10–20 million', '₦20 million+'].map(s => <option key={s}>{s}</option>)}</select><input aria-label="From date" type="date" value={from} onChange={e => setFrom(e.target.value)} /><input aria-label="To date" type="date" value={to} onChange={e => setTo(e.target.value)} /><select aria-label="Sort enquiries" value={sort} onChange={e => setSort(e.target.value)}><option value="newest">Newest</option><option value="event">Event date</option><option value="updated">Last updated</option></select><label className="checkbox-label"><input type="checkbox" checked={showArchived} onChange={e => setShowArchived(e.target.checked)} /> Archived</label><button className="button button-small" onClick={exportCsv}><Download size={15} /> Export CSV</button></div><div className="admin-panel">{enquiryTable(filtered)}</div></section>}

    {tab === 'Invoices' && <InvoiceDesk invoices={data.invoices} loading={loading} busy={busy} draft={invoiceDraft} onDraftConsumed={() => setInvoiceDraft(null)} onError={setError} onNotice={setNotice} onBusy={setBusy} onReload={load} onUnauthorized={() => router.replace('/admin/login')} />}

    {tab === 'Mood boards' && <MoodBoardDesk moodBoards={data.moodBoards} projects={data.projects} loading={loading} busy={busy} draft={moodBoardDraft} onDraftConsumed={() => setMoodBoardDraft(null)} onError={setError} onNotice={setNotice} onBusy={setBusy} onReload={load} onUnauthorized={() => router.replace('/admin/login')} />}

    {tab === 'Calendar' && <section className="admin-panel"><div className="panel-heading"><h2>Upcoming celebrations</h2><div className="drawer-actions"><button className="text-link" onClick={() => { const d = new Date(month + '-01T12:00:00'); d.setMonth(d.getMonth() - 1); setMonth(localDate(d).slice(0, 7)); }}>Previous</button><strong>{month}</strong><button className="text-link" onClick={() => { const d = new Date(month + '-01T12:00:00'); d.setMonth(d.getMonth() + 1); setMonth(localDate(d).slice(0, 7)); }}>Next</button></div></div><div className="calendar-grid">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <span key={day} className="calendar-label">{day}</span>)}{monthDays.map(day => <div key={day} className={'calendar-cell' + (day.startsWith(month) ? '' : ' muted') + (day === today ? ' today' : '')}><span>{Number(day.slice(8))}</span>{visible.filter(e => e.date === day).map(enquiry => <button key={enquiry.id} className="calendar-event" onClick={() => void openEnquiry(enquiry)}>{enquiry.name}</button>)}</div>)}</div></section>}

    {tab === 'Portfolio' && <><div className="panel-heading" style={{ marginTop: 30 }}><div><h2>Your stories, beautifully told.</h2><p>Curate the celebrations your next client will see.</p></div><button className="button button-small" onClick={() => { setEditor({ ...blank, sortOrder: data.projects.length }); setEditing(false); }}><Plus size={15} /> Add story</button></div><div className="admin-project-grid">{data.projects.map(project => <article className="admin-project-card" key={project.id}><img src={project.image} alt={project.title} /><div><small>{project.category}{project.featured ? ' · Featured' : ''}{project.hidden ? ' · Hidden' : ''}</small><h3>{project.title}</h3><div className="admin-project-actions"><button className="text-link" onClick={() => { setEditor({ ...project, images: project.images || [project.image] }); setEditing(true); }}>Edit story ↗</button><button className="text-link" onClick={() => setPreview(project)}>Preview</button><button className="text-link" onClick={() => void moveProject(project, -1)}>Up</button><button className="text-link" onClick={() => void moveProject(project, 1)}>Down</button><button className="text-link" onClick={() => void mutate('/api/admin/projects', 'PATCH', { id: project.id, hidden: !project.hidden })}>{project.hidden ? 'Show' : 'Hide'}</button><button className="text-link danger" onClick={() => setRemoveProject(project.id)}>Remove</button></div>{removeProject === project.id && <div className="confirm-box">Remove this story from the website?<div className="drawer-actions"><button className="text-link danger" disabled={busy} onClick={async () => { if (await mutate('/api/admin/projects', 'DELETE', { id: project.id })) { setRemoveProject(null); setNotice('Story removed from the website.'); } }}>Yes, remove</button><button className="text-link" onClick={() => setRemoveProject(null)}>Keep story</button></div></div>}</div></article>)}</div></>}

    {tab === 'Website' && <form className="admin-panel editor" onSubmit={async e => { e.preventDefault(); if (await mutate('/api/admin/content', 'PUT', site)) setNotice('Website copy saved.'); }}><h2>Website copy and contact links</h2>{[['heroEyebrow', 'Hero eyebrow'], ['heroTitle', 'Hero title'], ['heroText', 'Hero text'], ['aboutEyebrow', 'About eyebrow'], ['aboutTitle', 'About title'], ['aboutText1', 'About paragraph one'], ['aboutText2', 'About paragraph two'], ['servicesIntro', 'Services intro'], ['promiseTitle', 'Promise title'], ['promiseText', 'Promise text'], ['enquireTitle', 'Enquiry title'], ['enquireText', 'Enquiry text'], ['instagram', 'Instagram link'], ['whatsapp', 'WhatsApp link'], ['footerLine', 'Footer line']].map(([key, label]) => <label key={key}>{label}<textarea value={String(site[key as keyof SiteContent] ?? '')} onChange={e => setSite({ ...site, [key]: e.target.value })} /></label>)}{(site.services || defaultSite.services).map((service, index) => <fieldset key={service.number} className="service-edit"><legend>Service {service.number}</legend><label>Title<input value={service.title} onChange={e => setSite({ ...site, services: site.services.map((item, i) => i === index ? { ...item, title: e.target.value } : item) })} /></label><label>Text<textarea value={service.text} onChange={e => setSite({ ...site, services: site.services.map((item, i) => i === index ? { ...item, text: e.target.value } : item) })} /></label><label>Detail<input value={service.detail} onChange={e => setSite({ ...site, services: site.services.map((item, i) => i === index ? { ...item, detail: e.target.value } : item) })} /></label></fieldset>)}<button className="button" disabled={busy}>Save website copy</button></form>}

    {tab === 'Settings' && <section className="admin-panel editor"><h2>Desk settings</h2><form onSubmit={async e => { e.preventDefault(); const form = new FormData(e.currentTarget); if (await mutate('/api/admin/password', 'POST', { current: form.get('current'), next: form.get('next') })) { e.currentTarget.reset(); setNotice('Password updated.'); } }}><label>Current password<input name="current" type="password" required /></label><label>New password, 12 or more characters<input name="next" type="password" minLength={12} required /></label><button className="button" disabled={busy}>Change password</button></form><div className="confirm-box">Archive closed enquiries that have been untouched for 90 days, or permanently delete archived enquiries.<div className="drawer-actions"><button className="text-link" disabled={busy} onClick={() => void mutate('/api/admin/retention', 'POST', { action: 'archive-closed', days: 90 })}>Archive old closed enquiries</button><button className="text-link danger" disabled={busy} onClick={() => setPurgeArchived(true)}>Delete archived enquiries</button>{purgeArchived && <div className="drawer-actions"><button className="text-link danger" disabled={busy} onClick={async () => { if (await mutate('/api/admin/retention', 'POST', { action: 'delete-archived' })) { setPurgeArchived(false); setNotice('Archived enquiries deleted.'); } }}>Delete permanently</button><button className="text-link" onClick={() => setPurgeArchived(false)}>Keep archived enquiries</button></div>}</div></div><p>New enquiries are emailed to the owner and also appear on this desk.</p></section>}
  </main>

  {selected && <><div className="drawer-backdrop" onClick={() => setSelected(null)} /><aside className="detail-drawer" role="dialog" aria-modal="true" aria-label="Enquiry details"><button className="modal-close" aria-label="Close enquiry" onClick={() => setSelected(null)}><X /></button><span className="eyebrow">A NEW CHAPTER</span><h2>{selected.name}</h2><span className="status">{selected.type}</span><dl>{[['Email', selected.email], ['Phone', selected.phone], ['Event date', selected.date], ['Location', selected.location], ['Guests', selected.guests], ['Budget', selected.budget || 'To discuss'], ['Received', new Date(selected.createdAt).toLocaleString('en-GB')]].map(([k, v]) => <div key={String(k)}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><p>{selected.message}</p>
    <label>Enquiry status<select aria-label="Enquiry status" value={selected.status} disabled={busy} onChange={async e => { const value = e.target.value as Enquiry['status']; if (await mutate('/api/admin/enquiries', 'PATCH', { id: selected.id, status: value })) setSelected({ ...selected, status: value }); }}>{['New', 'Contacted', 'Booked', 'Closed'].map(s => <option key={s}>{s}</option>)}</select></label>
    <label>Follow-up date<input type="date" value={selected.followUp} onChange={e => setSelected({ ...selected, followUp: e.target.value })} /></label>
    <label className="checkbox-label"><input type="checkbox" checked={selected.needsReply} onChange={e => setSelected({ ...selected, needsReply: e.target.checked })} /> Needs reply</label>
    <label>Private notes<textarea value={selected.notes} onChange={e => setSelected({ ...selected, notes: e.target.value })} /></label>
    <label>Quote or proposal notes<textarea value={selected.quote} onChange={e => setSelected({ ...selected, quote: e.target.value })} /></label>
    <label>Deposit<select value={selected.deposit} onChange={e => setSelected({ ...selected, deposit: e.target.value as Enquiry['deposit'] })}>{['None', 'Requested', 'Received'].map(s => <option key={s}>{s}</option>)}</select></label>
    <label>Payment<select value={selected.payment} onChange={e => setSelected({ ...selected, payment: e.target.value as Enquiry['payment'] })}>{['Unpaid', 'Partial', 'Paid'].map(s => <option key={s}>{s}</option>)}</select></label>
    <div className="task-list"><strong>Event checklist</strong>{selected.tasks.map(task => <label key={task.id} className="checkbox-label"><input type="checkbox" checked={task.done} onChange={e => setSelected({ ...selected, tasks: selected.tasks.map(item => item.id === task.id ? { ...item, done: e.target.checked } : item) })} />{task.text}</label>)}<div className="admin-tools"><input value={taskText} onChange={e => setTaskText(e.target.value)} placeholder="Add a task" /><button className="text-link" type="button" onClick={() => { if (!taskText.trim()) return; setSelected({ ...selected, tasks: [...selected.tasks, { id: String(Date.now()), text: taskText.trim(), done: false }] }); setTaskText(''); }}>Add task</button></div></div>
    <button className="button button-small" disabled={busy} onClick={async () => { if (await mutate('/api/admin/enquiries', 'PATCH', { id: selected.id, notes: selected.notes, followUp: selected.followUp, needsReply: selected.needsReply, quote: selected.quote, deposit: selected.deposit, payment: selected.payment, tasks: selected.tasks })) setNotice('Enquiry details saved.'); }}>Save enquiry details</button>
    <div className="activity-list"><strong>Activity</strong>{selected.activity.map((item, index) => <p key={index}>{new Date(item.at).toLocaleString('en-GB')} · {item.action}</p>)}</div>
    <div className="drawer-actions"><a className="button button-small" href={'mailto:' + encodeURIComponent(selected.email)}>Reply by email <ArrowUpRight size={16} /></a>{whatsappLink(selected.phone) && <a className="button button-small" href={whatsappLink(selected.phone)} target="_blank" rel="noreferrer">Reply on WhatsApp <ArrowUpRight size={16} /></a>}<button className="text-link" onClick={() => { setInvoiceDraft(invoiceDraftFromEnquiry(selected)); setSelected(null); setTab('Invoices'); }}>Create invoice</button><button className="text-link" onClick={() => { setMoodBoardDraft(moodBoardFromEnquiry(selected)); setSelected(null); setTab('Mood boards'); }}>Create mood board</button><button className="text-link" onClick={() => void mutate('/api/admin/enquiries', 'PATCH', { id: selected.id, archived: !selected.archived })}>{selected.archived ? 'Restore' : 'Archive'}</button><button className="text-link danger" onClick={() => setConfirm(true)}>Delete enquiry</button></div>{confirm && <div className="confirm-box">Permanently delete this enquiry and its contact details?<div className="drawer-actions"><button className="text-link danger" disabled={busy} onClick={async () => { if (await mutate('/api/admin/enquiries', 'DELETE', { id: selected.id })) { setSelected(null); setConfirm(false); setNotice('Enquiry permanently deleted.'); } }}>Delete permanently</button><button className="text-link" onClick={() => setConfirm(false)}>Cancel</button></div></div>}</aside></>}

  {editor && <><div className="drawer-backdrop" onClick={() => setEditor(null)} /><aside className="detail-drawer" role="dialog" aria-modal="true" aria-label="Portfolio editor"><button className="modal-close" aria-label="Close editor" onClick={() => setEditor(null)}><X /></button><form className="editor" onSubmit={saveProject}><h2>{editing ? 'Refine your story.' : 'A new story.'}</h2><label>Story ID (lowercase, numbers and hyphens)<input required pattern="[a-z0-9-]{1,80}" maxLength={80} readOnly={editing} value={editor.id} onChange={e => setEditor({ ...editor, id: e.target.value })} /></label><label>Title<input required minLength={2} maxLength={100} value={editor.title} onChange={e => setEditor({ ...editor, title: e.target.value })} /></label><label>Occasion<select value={editor.category} onChange={e => setEditor({ ...editor, category: e.target.value as Project['category'] })}>{categories.map(c => <option key={c}>{c}</option>)}</select></label><label>Cover photo path or HTTPS URL<input required maxLength={2000} placeholder="/media/event-10.jpg or https://…" value={editor.image} onChange={e => setEditor({ ...editor, image: e.target.value })} /></label><label>Upload a photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { const file = e.target.files?.[0]; if (file) void uploadPhoto(file); }} /></label><div className="gallery-edit">{(editor.images || []).map(image => <button type="button" key={image} onClick={() => setEditor({ ...editor, images: (editor.images || []).filter(item => item !== image) })}><img src={image} alt="" /><span>Remove</span></button>)}</div><label>Description<textarea required minLength={10} maxLength={2000} value={editor.description} onChange={e => setEditor({ ...editor, description: e.target.value })} /></label><label>Creative credits<input maxLength={500} value={editor.credit} onChange={e => setEditor({ ...editor, credit: e.target.value })} /></label><label>Original Instagram post (optional)<input type="url" maxLength={2000} value={editor.source} onChange={e => setEditor({ ...editor, source: e.target.value })} /></label><label className="checkbox-label"><input type="checkbox" checked={editor.featured} onChange={e => setEditor({ ...editor, featured: e.target.checked })} /> Feature on homepage</label><label className="checkbox-label"><input type="checkbox" checked={Boolean(editor.hidden)} onChange={e => setEditor({ ...editor, hidden: e.target.checked })} /> Hide from the website</label>{error && <p className="form-error" role="alert">{error}</p>}<div className="drawer-actions"><button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save story ↗'}</button><button className="text-link" type="button" onClick={() => setPreview(editor)}>Preview</button></div></form></aside></>}

  {preview && <><div className="drawer-backdrop" onClick={() => setPreview(null)} /><aside className="detail-drawer" role="dialog" aria-label="Story preview"><button className="modal-close" aria-label="Close preview" onClick={() => setPreview(null)}><X /></button><img src={preview.image} alt={preview.title} /><h2>{preview.title}</h2><p>{preview.description}</p><p>{preview.credit}</p></aside></>}
  </div>;
}
