'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
export default function Analytics() {
  const path = usePathname();
  const [choice, setChoice] = useState<string | null>('loading');
  useEffect(() => { setChoice(localStorage.getItem('forty-analytics')); }, []);
  useEffect(() => {
    if (choice !== 'yes' || path.startsWith('/admin')) return;
    const key = 'forty-view:' + path;
    const last = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - last < 30 * 60 * 1000) return;
    fetch('/api/visits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path, consent: true }) }).then(r => { if (r.ok) sessionStorage.setItem(key, String(Date.now())); }).catch(() => {});
  }, [choice, path]);
  function choose(value: string) { localStorage.setItem('forty-analytics', value); setChoice(value); }
  if (path.startsWith('/admin')) return null;
  if (choice !== null) return <button className="privacy-choice" onClick={() => setChoice(null)}>Cookie preferences</button>;
  return <aside className="cookie-banner" aria-label="Analytics preferences"><div><strong>A little insight, with your permission.</strong><p>Allow anonymous page-view counts to help us improve? No advertising cookies or personal identifiers.</p></div><div className="cookie-actions"><button className="button button-small" onClick={() => choose('yes')}>Allow analytics</button><button className="text-link" onClick={() => choose('no')}>Decline</button></div></aside>;
}
