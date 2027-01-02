import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/dm-sans/wght.css';
// Before the components, so their styles win over the base styles.
import './globals.css';
import Sequencer from './components/Sequencer';
import ErrorBoundary from './components/ui/ErrorBoundary';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <Sequencer />
    </ErrorBoundary>
  </StrictMode>
);

// Not in development, where it would serve old files while you edit.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('./sw.js')
    .catch((error) => console.warn('Offline use is unavailable:', error));
}
