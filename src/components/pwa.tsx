'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

export default function Pwa() {
  const path = usePathname();
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (path.startsWith('/admin')) return;
    const standalone = window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    if (standalone || localStorage.getItem('forty-install') === 'dismissed') return;

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) && !('MSStream' in window);
    if (ios) {
      setIosHint(true);
      setVisible(true);
    }
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, [path]);

  function dismiss() {
    localStorage.setItem('forty-install', 'dismissed');
    setVisible(false);
  }

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
    setVisible(false);
  }

  if (path.startsWith('/admin') || !visible) return null;
  return <aside className="install-banner" aria-label="Install Forty Events">
    <div>
      <strong>Keep Forty Events on your phone.</strong>
      {iosHint
        ? <p>Tap Share, then Add to Home Screen to install this app.</p>
        : <p>Install the app for a full-screen home screen experience.</p>}
    </div>
    <div className="cookie-actions">
      {installEvent && <button className="button button-small" onClick={() => void install()}>Install app</button>}
      <button className="text-link" onClick={dismiss}>Not now</button>
    </div>
  </aside>;
}
