import { Header, Footer } from '@/components/site-shell';
import Portfolio from '@/components/portfolio';
import { getProjects, getSiteContent } from '@/lib/db';
import Link from 'next/link';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Our work' };
export default async function PortfolioPage() {
  const [projects, site] = await Promise.all([getProjects(), getSiteContent()]);
  return <><Header/><main id="main" className="container portfolio-page"><span className="eyebrow">THE FORTY EVENTS PORTFOLIO</span><h1>Stories worth<br/><em>celebrating.</em></h1><p>A selection of moments we’ve had the pleasure of bringing to life.<br/>Weddings, milestones, gatherings and memories that stay.</p><Portfolio projects={projects}/><div className="portfolio-cta"><h2>Your story could be next.</h2><Link className="button" href="/#enquire">Plan your celebration ↗</Link></div></main><Footer instagramUrl={site.instagram} whatsappUrl={site.whatsapp} footerLine={site.footerLine}/></>;
}
