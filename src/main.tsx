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
