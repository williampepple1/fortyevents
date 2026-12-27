import type { Metadata, Viewport } from 'next';
import './globals.css';
import Analytics from '@/components/analytics';
import Pwa from '@/components/pwa';
import { mediaUrl } from '@/lib/media';
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  title: { default: 'Forty Events — Beautifully planned. Forever remembered.', template: '%s | Forty Events' },
  description: 'Thoughtful event planning, coordination and décor for weddings, corporate gatherings and social celebrations. Make your next occasion a Forty Events memory.',
  applicationName: 'Forty Events',
  appleWebApp: { capable: true, title: 'Forty Events', statusBarStyle: 'default' },
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
  openGraph: { title: 'Forty Events', description: 'Beautifully planned. Forever remembered.', type: 'website', images: [mediaUrl('/media/event-8.jpg')] },
};
export const viewport: Viewport = {
  themeColor: '#1b382f',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><a className="skip-link" href="#main">Skip to content</a>{children}<Analytics/><Pwa/></body></html>;
}
