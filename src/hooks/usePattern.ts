'use client';

import { useCallback, useEffect, useReducer, useState } from 'react';
import { createPattern } from '../constants/presets';
import { createHistory, historyReducer } from '../lib/history';
import type { PatternAction } from '../lib/pattern';
import { loadPattern, savePattern } from '../lib/storage';

const SAVE_DELAY_MS = 300;

/** Pass a gesture ID to make a run of edits (like one drag) undo together. */
export type EditPattern = (action: PatternAction, gesture?: string) => void;

/** The pattern being edited, with undo, redo and autosave. */
export const usePattern = () => {
  const [history, dispatch] = useReducer(historyReducer, undefined, () =>
    createHistory(createPattern())
  );
  const [isRestored, setIsRestored] = useState(false);

  // Restore after mounting, so the first render matches the prebuilt HTML.
  useEffect(() => {
    const saved = loadPattern();
    if (saved) dispatch({ type: 'restore', pattern: saved });
    setIsRestored(true);
  }, []);

  const pattern = history.present;
  useEffect(() => {
    if (!isRestored) return;
    const save = () => savePattern(pattern);
    const timer = setTimeout(save, SAVE_DELAY_MS);
    // Don't lose the last edit if the page closes before the timer fires.
    window.addEventListener('pagehide', save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', save);
    };
  }, [pattern, isRestored]);

  const edit: EditPattern = useCallback((action, gesture) => {
    dispatch({ type: 'edit', action, gesture });
  }, []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);

  return {
    pattern,
    edit,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
};
