'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Printer, X } from 'lucide-react';
import { blankMoodBoard, type MoodBoard } from '@/lib/moodboard';
import type { Project } from '@/lib/content';

type Props = {
  moodBoards: MoodBoard[];
  projects: Project[];
  loading: boolean;
  busy: boolean;
  draft: MoodBoard | null;
  onDraftConsumed: () => void;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
  onBusy: (busy: boolean) => void;
  onReload: () => Promise<void>;
  onUnauthorized: () => void;
};

export function MoodBoardDesk({ moodBoards, projects, loading, busy, draft, onDraftConsumed, onError, onNotice, onBusy, onReload, onUnauthorized }: Props) {
  const [editor, setEditor] = useState<MoodBoard | null>(null);
  const [present, setPresent] = useState<MoodBoard | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [query, setQuery] = useState('');
  const [keyword, setKeyword] = useState('');
  const [portfolioPick, setPortfolioPick] = useState('');

  useEffect(() => {
    if (!draft) return;
    setEditor(draft);
    setPresent(null);
    setConfirm(false);
    onDraftConsumed();
  }, [draft]);

  const filtered = moodBoards.filter(board => [board.title, board.clientName, board.eventType, board.location, board.keywords.join(' ')].join(' ').toLowerCase().includes(query.toLowerCase()));
  const portfolioImages = [...new Map(projects.flatMap(project => (project.images?.length ? project.images : [project.image]).filter(Boolean).map(path => [path, { path, label: project.title }] as const))).values()];

  async function saveBoard(board: MoodBoard) {
    onBusy(true); onError(''); onNotice('');
    try {
      const payload = {
        ...(board.id ? { id: board.id } : {}),
        enquiryId: board.enquiryId,
        title: board.title,
        clientName: board.clientName,
        eventType: board.eventType,
        eventDate: board.eventDate,
        location: board.location,
        direction: board.direction,
        keywords: board.keywords,
        colors: board.colors,
        images: board.images,
      };
      const res = await fetch('/api/admin/moodboards', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.status === 401) { onUnauthorized(); return null; }
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      await onReload();
      setEditor(result.moodBoard);
      onNotice(board.id ? 'Mood board updated.' : 'Mood board created.');
      return result.moodBoard as MoodBoard;
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Unable to save the mood board.');
      return null;
    } finally { onBusy(false); }
  }

  async function removeBoard(id: string) {
    onBusy(true); onError('');
    try {
      const res = await fetch('/api/admin/moodboards', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      if (res.status === 401) { onUnauthorized(); return; }
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      setEditor(null); setPresent(null); setConfirm(false);
      await onReload();
      onNotice('Mood board deleted.');
    } catch (e) { onError(e instanceof Error ? e.message : 'Unable to delete the mood board.'); }
    finally { onBusy(false); }
  }

  async function uploadPhoto(file: File) {
    if (!editor || editor.images.length >= 12) return;
    onBusy(true); onError('');
    try {
      const body = new FormData(); body.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body });
      if (res.status === 401) { onUnauthorized(); return; }
      const result = await res.json(); if (!res.ok) throw Error(result.error);
      setEditor(current => current ? { ...current, images: [...current.images, { id: 'image-' + Date.now(), path: result.path, caption: '' }] } : current);
      onNotice('Photo added to the mood board.');
    } catch (e) { onError(e instanceof Error ? e.message : 'The photo could not be uploaded.'); }
    finally { onBusy(false); }
  }

  function addKeyword() {
    if (!editor) return;
    const value = keyword.trim();
    if (!value || editor.keywords.includes(value) || editor.keywords.length >= 12) return;
    setEditor({ ...editor, keywords: [...editor.keywords, value] });
    setKeyword('');
  }

  function addPortfolioImage() {
    if (!editor || !portfolioPick || editor.images.length >= 12) return;
    if (editor.images.some(image => image.path === portfolioPick)) return;
    setEditor({ ...editor, images: [...editor.images, { id: 'image-' + Date.now(), path: portfolioPick, caption: '' }] });
    setPortfolioPick('');
  }

  return <>
    <div className="panel-heading" style={{ marginTop: 30 }}>
      <div><h2>Event mood boards</h2><p>Collect colours, photos and notes while you plan a celebration.</p></div>
      <button className="button button-small" onClick={() => { setEditor(blankMoodBoard()); setConfirm(false); }}><Plus size={15} /> New mood board</button>
    </div>
    <div className="admin-tools"><input aria-label="Search mood boards" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search title, client, occasion or keyword…" /></div>
    <div className="moodboard-grid">{filtered.map(board => <article className="moodboard-card" key={board.id}>
      {board.images[0] ? <img src={board.images[0].path} alt="" /> : <div className="moodboard-card-empty">No photos yet</div>}
      <div>
        <small>{board.eventType}{board.eventDate ? ' · ' + board.eventDate : ''}</small>
        <h3>{board.title}</h3>
        <p>{board.clientName || 'Client to be confirmed'}</p>
        <div className="moodboard-swatches">{board.colors.map(color => <span key={color.id} style={{ background: color.hex }} title={color.label || color.hex} />)}</div>
        <div className="admin-project-actions"><button className="text-link" onClick={() => { setEditor(board); setConfirm(false); }}>Edit</button><button className="text-link" onClick={() => setPresent(board)}>Present</button></div>
      </div>
    </article>)}</div>
    {!filtered.length && <p className="empty-state">{loading ? 'Loading mood boards…' : query ? 'No mood boards match that search.' : 'No mood boards yet. Create one while you plan an event.'}</p>}

    {editor && <><div className="drawer-backdrop" onClick={() => setEditor(null)} /><aside className="detail-drawer invoice-drawer" role="dialog" aria-modal="true" aria-label="Mood board editor"><button className="modal-close" aria-label="Close mood board" onClick={() => setEditor(null)}><X /></button>
      <form className="editor" onSubmit={async (e: FormEvent) => { e.preventDefault(); await saveBoard(editor); }}>
        <span className="eyebrow">{editor.id ? 'MOOD BOARD' : 'NEW MOOD BOARD'}</span>
        <h2>{editor.id ? 'Edit mood board' : 'Create a mood board'}</h2>
        <label>Title<input required minLength={2} maxLength={100} value={editor.title} onChange={e => setEditor({ ...editor, title: e.target.value })} /></label>
        <label>Client name<input maxLength={100} value={editor.clientName} onChange={e => setEditor({ ...editor, clientName: e.target.value })} /></label>
        <label>Occasion<input required minLength={2} maxLength={80} value={editor.eventType} onChange={e => setEditor({ ...editor, eventType: e.target.value })} /></label>
        <label>Event date<input type="date" value={editor.eventDate} onChange={e => setEditor({ ...editor, eventDate: e.target.value })} /></label>
        <label>Location<input maxLength={200} value={editor.location} onChange={e => setEditor({ ...editor, location: e.target.value })} /></label>
        <label>Creative direction<textarea maxLength={4000} value={editor.direction} onChange={e => setEditor({ ...editor, direction: e.target.value })} placeholder="Atmosphere, styling notes and the feeling this event should have." /></label>
        <div className="moodboard-edit-block"><strong>Keywords</strong><div className="moodboard-keywords">{editor.keywords.map(item => <button type="button" key={item} onClick={() => setEditor({ ...editor, keywords: editor.keywords.filter(keywordItem => keywordItem !== item) })}>{item} ×</button>)}</div><div className="admin-tools"><input value={keyword} maxLength={40} onChange={e => setKeyword(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addKeyword(); } }} placeholder="Add a keyword" /><button className="text-link" type="button" onClick={addKeyword}>Add keyword</button></div></div>
        <div className="moodboard-edit-block"><strong>Colour palette</strong>{editor.colors.map((color, index) => <div className="moodboard-color" key={color.id}><input type="color" aria-label={'Colour ' + (index + 1)} value={color.hex} onChange={e => setEditor({ ...editor, colors: editor.colors.map((item, i) => i === index ? { ...item, hex: e.target.value.toUpperCase() } : item) })} /><input aria-label={'Colour label ' + (index + 1)} maxLength={40} value={color.label} onChange={e => setEditor({ ...editor, colors: editor.colors.map((item, i) => i === index ? { ...item, label: e.target.value } : item) })} placeholder="Label" /><button className="text-link danger" type="button" onClick={() => setEditor({ ...editor, colors: editor.colors.filter((_, i) => i !== index) })}>Remove</button></div>)}{editor.colors.length < 8 && <button className="text-link" type="button" onClick={() => setEditor({ ...editor, colors: [...editor.colors, { id: 'color-' + Date.now(), hex: '#1B382F', label: '' }] })}>Add colour</button>}</div>
        <div className="moodboard-edit-block"><strong>Inspiration photos</strong><label>Upload a photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { const file = e.target.files?.[0]; if (file) void uploadPhoto(file); e.target.value = ''; }} /></label><label>Add a portfolio photo<select value={portfolioPick} onChange={e => setPortfolioPick(e.target.value)}><option value="">Choose a portfolio photo</option>{portfolioImages.map(image => <option key={image.path} value={image.path}>{image.label}</option>)}</select></label><button className="text-link" type="button" onClick={addPortfolioImage}>Add selected photo</button>
          <div className="moodboard-image-edit">{editor.images.map((image, index) => <article key={image.id}><img src={image.path} alt="" /><input aria-label={'Caption for photo ' + (index + 1)} maxLength={120} value={image.caption} onChange={e => setEditor({ ...editor, images: editor.images.map((item, i) => i === index ? { ...item, caption: e.target.value } : item) })} placeholder="Caption" /><button className="text-link danger" type="button" onClick={() => setEditor({ ...editor, images: editor.images.filter((_, i) => i !== index) })}>Remove</button></article>)}</div>
        </div>
        <div className="drawer-actions"><button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save mood board'}</button><button className="button button-small" type="button" disabled={busy} onClick={async () => { const saved = await saveBoard(editor); if (saved) setPresent(saved); }}>Present</button>{editor.id && <button className="text-link danger" type="button" onClick={() => setConfirm(true)}>Delete mood board</button>}</div>
        {confirm && editor.id && <div className="confirm-box">Permanently delete this mood board?<div className="drawer-actions"><button className="text-link danger" type="button" disabled={busy} onClick={() => void removeBoard(editor.id)}>Delete permanently</button><button className="text-link" type="button" onClick={() => setConfirm(false)}>Keep mood board</button></div></div>}
      </form>
    </aside></>}

    {present && <div className="moodboard-present" role="dialog" aria-modal="true" aria-label={present.title}>
      <div className="moodboard-present-bar"><button className="text-link" type="button" onClick={() => setPresent(null)}>Close</button><button className="button button-small" type="button" onClick={() => window.print()}><Printer size={15} /> Print</button></div>
      <article className="moodboard-sheet">
        <span className="eyebrow">FORTY EVENTS · MOOD BOARD</span>
        <h2>{present.title}</h2>
        <p>{[present.clientName, present.eventType, present.eventDate, present.location].filter(Boolean).join(' · ')}</p>
        {present.direction && <p className="moodboard-direction">{present.direction}</p>}
        {!!present.keywords.length && <div className="moodboard-keywords">{present.keywords.map(item => <span key={item}>{item}</span>)}</div>}
        {!!present.colors.length && <div className="moodboard-palette">{present.colors.map(color => <figure key={color.id}><span style={{ background: color.hex }} /><figcaption>{color.label || color.hex}</figcaption></figure>)}</div>}
        {!!present.images.length && <div className="moodboard-photos">{present.images.map(image => <figure key={image.id}><img src={image.path} alt={image.caption || present.title} />{image.caption && <figcaption>{image.caption}</figcaption>}</figure>)}</div>}
      </article>
    </div>}
  </>;
}
