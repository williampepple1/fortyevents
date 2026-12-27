'use client';
import { useState } from 'react';
import { ArrowUpRight, X, ArrowLeft, ArrowRight } from 'lucide-react';
import { categories, type Project } from '@/lib/content';
export default function Portfolio({ projects, compact = false }: { projects: Project[]; compact?: boolean }) {
  const [filter, setFilter] = useState('All');
  const [active, setActive] = useState<Project | null>(null);
  const filtered = projects.filter(p => (filter === 'All' || p.category === filter) && (!compact || p.featured));
  function move(dir: number) { if (!active) return; const i = filtered.findIndex(p => p.id === active.id); setActive(filtered[(i + dir + filtered.length) % filtered.length]); }
  return <><div className="portfolio-filters" aria-label="Filter portfolio">{['All', ...categories].map(c => <button key={c} aria-pressed={filter === c} className={filter === c ? 'filter active' : 'filter'} onClick={() => setFilter(c)}>{c === 'All' ? 'All celebrations' : c}</button>)}</div>
  <div className={compact ? 'portfolio-grid compact' : 'portfolio-grid'}>{filtered.map((p, i) => <button className="project-card" key={p.id} onClick={() => setActive(p)}><div className="project-image"><img src={p.image} alt={p.title + ' — ' + p.category + ' planned by Forty Events'} loading="lazy"/><span className="project-open"><ArrowUpRight size={24}/></span><span className="project-number">0{i + 1}</span></div><div className="project-caption"><div><small>{p.category}</small><h3>{p.title}</h3></div><ArrowUpRight size={22}/></div></button>)}</div>
  {!filtered.length && <p className="empty-state">More stories are on their way. Tell us about the celebration you’re imagining.</p>}
  {active && <div className="modal-backdrop" onClick={() => setActive(null)}><dialog className="project-modal" aria-label={active.title} onCancel={() => setActive(null)} onKeyDown={e => { if (e.key === 'Escape') setActive(null); }} onClick={e => e.stopPropagation()} ref={el => { if (el && !el.open) el.showModal(); }}><button className="modal-close" autoFocus onClick={() => setActive(null)} aria-label="Close project"><X/></button><img src={active.image} alt={active.title}/><div className="project-detail"><small className="eyebrow">{active.category}</small><h2>{active.title}</h2><p>{active.description}</p><p className="credit">{active.credit}</p>{active.source && <a className="text-link" href={active.source} target="_blank" rel="noreferrer">See the original story <ArrowUpRight size={17}/></a>}<div className="modal-navigation"><button onClick={() => move(-1)} aria-label="Previous project"><ArrowLeft/></button><button onClick={() => move(1)} aria-label="Next project"><ArrowRight/></button></div></div></dialog></div>}
  </>;
}
