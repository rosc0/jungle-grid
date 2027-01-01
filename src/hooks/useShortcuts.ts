'use client';

import { useEffect } from 'react';

interface Shortcuts {
  onPlayStop: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

/** Space plays and stops, Ctrl/Cmd+Z undoes, and Shift+Ctrl/Cmd+Z or Ctrl+Y redoes. */
export const useShortcuts = ({ onPlayStop, onUndo, onRedo }: Shortcuts) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Leave typing and menus alone.
      if ((event.target as HTMLElement).closest('input, select, textarea')) return;

      const key = event.key.toLowerCase();
      const hasModifier = event.metaKey || event.ctrlKey;
      if (event.code === 'Space' && !hasModifier) {
        event.preventDefault();
        if (!event.repeat) onPlayStop();
      } else if (hasModifier && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) onRedo();
        else onUndo();
      } else if (hasModifier && key === 'y') {
        event.preventDefault();
        onRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onPlayStop, onUndo, onRedo]);
};
