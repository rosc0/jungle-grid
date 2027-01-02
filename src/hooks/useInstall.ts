import { useEffect, useState } from 'react';

/** Chrome, Edge and Android send this when the app can be installed. Safari never does. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

/** Returns a function that offers to install the app, or null when the browser can't. */
export const useInstall = () => {
  const [offer, setOffer] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const keepOffer = (event: Event) => {
      event.preventDefault();
      setOffer(event as InstallPromptEvent);
    };
    const clearOffer = () => setOffer(null);
    window.addEventListener('beforeinstallprompt', keepOffer);
    window.addEventListener('appinstalled', clearOffer);
    return () => {
      window.removeEventListener('beforeinstallprompt', keepOffer);
      window.removeEventListener('appinstalled', clearOffer);
    };
  }, []);

  if (!offer) return null;
  return () => {
    // Each offer can only be used once.
    setOffer(null);
    offer.prompt().catch(() => {});
  };
};
