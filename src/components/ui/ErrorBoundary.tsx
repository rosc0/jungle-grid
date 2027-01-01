'use client';

import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import Button from './Button';
import styles from './ErrorBoundary.module.css';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Shows a way back if the sequencer crashes. */
class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('The sequencer crashed:', error, info);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <main className={styles.message}>
        <h1>The sequencer stopped working</h1>
        <p>Your pattern is saved in this browser. Reload the page to pick up where you left off.</p>
        <Button tone='mango' onClick={() => window.location.reload()}>
          Reload page
        </Button>
        <details>
          <summary>Error details</summary>
          <pre>{String(error)}</pre>
        </details>
      </main>
    );
  }
}

export default ErrorBoundary;
