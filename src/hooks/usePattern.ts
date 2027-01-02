import { useCallback, useEffect, useReducer, useState } from 'react';
import { createPattern } from '../constants/presets';
import { createHistory, historyReducer } from '../lib/history';
import type { PatternAction } from '../lib/pattern';
import { fromShareHash, isShareHash, toShareHash } from '../lib/shareLink';
import { loadPattern, savePattern } from '../lib/storage';

const SAVE_DELAY_MS = 300;

/** Pass a gesture ID to make a run of edits (like one drag) undo together. */
export type EditPattern = (action: PatternAction, gesture?: string) => void;

/** What to open: a shared beat if the address has one, otherwise the saved one. */
const chooseStart = () => {
  const { hash } = window.location;
  const own = loadPattern();
  const shared = isShareHash(hash) ? fromShareHash(hash) : null;
  return {
    pattern: shared ?? own ?? createPattern(),
    /** Opening a link must never replace a beat you've already made */
    isVisiting: shared !== null && own !== null && toShareHash(own) !== toShareHash(shared),
    isLinkDamaged: isShareHash(hash) && shared === null,
  };
};

/** Take the beat out of the address, so reloading opens the saved one. */
const clearHash = () =>
  window.history.replaceState(null, '', window.location.pathname + window.location.search);

/** The pattern being edited, with undo, redo and autosave. */
export const usePattern = () => {
  const [start] = useState(chooseStart);
  const [history, dispatch] = useReducer(historyReducer, start.pattern, createHistory);
  const [isVisiting, setIsVisiting] = useState(start.isVisiting);

  const pattern = history.present;
  useEffect(() => {
    if (isVisiting) return;
    const save = () => savePattern(pattern);
    const timer = setTimeout(save, SAVE_DELAY_MS);
    // Don't lose the last edit if the page closes before the timer fires.
    window.addEventListener('pagehide', save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', save);
    };
  }, [pattern, isVisiting]);

  useEffect(() => {
    if (!isVisiting && isShareHash(window.location.hash)) clearHash();
  }, [isVisiting]);

  // Opening a link in a tab that already has the app only changes the address.
  useEffect(() => {
    const openLink = () => {
      if (isShareHash(window.location.hash)) window.location.reload();
    };
    window.addEventListener('hashchange', openLink);
    return () => window.removeEventListener('hashchange', openLink);
  }, []);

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
    /** True while looking at someone else's beat. Nothing is saved until you keep it. */
    isVisiting,
    keepShared: useCallback(() => setIsVisiting(false), []),
    leaveShared: useCallback(() => {
      clearHash();
      window.location.reload();
    }, []),
    isLinkDamaged: start.isLinkDamaged,
  };
};
