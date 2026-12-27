'use client';
import Link from 'next/link';
import { ArrowUpRight, Menu, X, Instagram } from 'lucide-react';
import { useState } from 'react';
import { defaultSite, instagram, whatsapp } from '@/lib/content';
export function Wordmark() {
  return <Link className="wordmark" href="/" aria-label="Forty Events home"><img className="brand-logo" src="/brand/forty-events-logo.png" alt="Forty Events" width={2172} height={724}/></Link>;
}
export function Header() {
  const [open, setOpen] = useState(false);
  return <header className="site-header"><div className="container header-inner"><Wordmark/><nav className={open ? 'nav open' : 'nav'} aria-label="Main navigation"><Link href="/#about" onClick={() => setOpen(false)}>Our story</Link><Link href="/#services" onClick={() => setOpen(false)}>What we do</Link><Link href="/portfolio" onClick={() => setOpen(false)}>Our work</Link><Link className="button button-small" href="/#enquire" onClick={() => setOpen(false)}>Let’s plan your event <ArrowUpRight size={16}/></Link></nav><button className="menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button></div></header>;
}
export function Footer({ instagramUrl = instagram, whatsappUrl = whatsapp, footerLine = defaultSite.footerLine }: { instagramUrl?: string; whatsappUrl?: string; footerLine?: string }) {
  return <footer className="site-footer"><div className="container"><div className="footer-top"><Wordmark/><p>{footerLine === defaultSite.footerLine ? <>Thoughtfully planned.<br/>Beautifully remembered.</> : footerLine}</p><a className="text-link" href={whatsappUrl} target="_blank" rel="noreferrer">Let’s make a memory <ArrowUpRight size={17}/></a></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Forty Events</span><div><Link href="/privacy">Privacy</Link><a href={instagramUrl} target="_blank" rel="noreferrer"><Instagram size={16}/> Instagram</a><Link href="/admin">Client desk ↗</Link></div></div></div></footer>;
}
