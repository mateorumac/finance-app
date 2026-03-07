import { useState, useEffect, useCallback } from 'react';

type DeferredPrompt = Event & { prompt: () => void; userChoice: Promise<{ outcome: string }> };

// ─── Module-level singleton ───────────────────────────────────────────────────
// The beforeinstallprompt event fires at most once per page lifecycle.
// All hook instances share the same captured prompt via these module-level vars.

let storedPrompt: DeferredPrompt | null = null;
const subscribers = new Set<() => void>();

function notify() {
  subscribers.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    storedPrompt = e as DeferredPrompt;
    notify();
  });
}

export function isInstalledPWA(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useInstallPrompt() {
  const [prompt, setPrompt] = useState<DeferredPrompt | null>(storedPrompt);

  useEffect(() => {
    const update = () => setPrompt(storedPrompt);
    subscribers.add(update);
    return () => { subscribers.delete(update); };
  }, []);

  const install = useCallback(async () => {
    if (!storedPrompt) return;
    storedPrompt.prompt();
    await storedPrompt.userChoice;
    storedPrompt = null;
    setPrompt(null);
    notify();
  }, []);

  return {
    isInstallable: prompt !== null,
    isInstalled: isInstalledPWA(),
    install,
  };
}
