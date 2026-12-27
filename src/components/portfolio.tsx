'use client';
import { useState } from 'react';
import { ArrowUpRight, X, ArrowLeft, ArrowRight } from 'lucide-react';
import { categories, type Project } from '@/lib/content';
export default function Portfolio({ projects, compact = false }: { projects: Project[]; compact?: boolean }) {
  const [filter, setFilter] = useState('All');
  const [active, setActive] = useState<Project | null>(null);
  const [photo, setPhoto] = useState(0);
  const filtered = projects.filter(p => (filter === 'All' || p.category === filter) && (!compact || p.featured));
  const gallery = active ? (active.images?.length ? active.images : [active.image]) : [];
  function open(project: Project) { setActive(project); setPhoto(0); }
  function move(dir: number) { if (!active) return; const i = filtered.findIndex(p => p.id === active.id); open(filtered[(i + dir + filtered.length) % filtered.length]); }
  function movePhoto(dir: number) { if (!gallery.length) return; setPhoto((photo + dir + gallery.length) % gallery.length); }
  return <><div className="portfolio-filters" aria-label="Filter portfolio">{['All', ...categories].map(c => <button key={c} aria-pressed={filter === c} className={filter === c ? 'filter active' : 'filter'} onClick={() => setFilter(c)}>{c === 'All' ? 'All celebrations' : c}</button>)}</div>
  <div className={compact ? 'portfolio-grid compact' : 'portfolio-grid'}>{filtered.map((p, i) => <button className="project-card" key={p.id} onClick={() => open(p)}><div className="project-image"><img src={p.image} alt={p.title + ', ' + p.category + ' planned by Forty Events'} loading="lazy"/><span className="project-open"><ArrowUpRight size={24}/></span><span className="project-number">0{i + 1}</span></div><div className="project-caption"><div><small>{p.category}</small><h3>{p.title}</h3></div><ArrowUpRight size={22}/></div></button>)}</div>
  {!filtered.length && <p className="empty-state">More stories are on their way. Tell us about the celebration you’re imagining.</p>}
  {active && <div className="modal-backdrop" onClick={() => setActive(null)}><dialog className="project-modal" aria-label={active.title} onCancel={() => setActive(null)} onKeyDown={e => { if (e.key === 'Escape') setActive(null); if (e.key === 'ArrowRight') movePhoto(1); if (e.key === 'ArrowLeft') movePhoto(-1); }} onClick={e => e.stopPropagation()} ref={el => { if (el && !el.open) el.showModal(); }}><button className="modal-close" autoFocus onClick={() => setActive(null)} aria-label="Close project"><X/></button><div className="project-gallery"><img src={gallery[photo] || active.image} alt={active.title}/>{gallery.length > 1 && <div className="gallery-nav"><button type="button" onClick={() => movePhoto(-1)} aria-label="Previous photo"><ArrowLeft/></button><span>{photo + 1} / {gallery.length}</span><button type="button" onClick={() => movePhoto(1)} aria-label="Next photo"><ArrowRight/></button></div>}</div><div className="project-detail"><small className="eyebrow">{active.category}</small><h2>{active.title}</h2><p>{active.description}</p><p className="credit">{active.credit}</p>{active.source && <a className="text-link" href={active.source} target="_blank" rel="noreferrer">See the original story <ArrowUpRight size={17}/></a>}<div className="modal-navigation"><button onClick={() => move(-1)} aria-label="Previous project"><ArrowLeft/></button><button onClick={() => move(1)} aria-label="Next project"><ArrowRight/></button></div></div></dialog></div>}
  </>;
}
