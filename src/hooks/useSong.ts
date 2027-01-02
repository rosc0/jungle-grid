import { useCallback, useEffect, useReducer, useState } from 'react';
import { createPattern } from '../constants/presets';
import { createHistory, historyReducer } from '../lib/history';
import { fromShareHash, isShareHash, toShareHash } from '../lib/shareLink';
import { createSong } from '../lib/song';
import type { SongAction } from '../lib/song';
import { loadSong, saveSong } from '../lib/storage';

const SAVE_DELAY_MS = 300;

/** Pass a gesture ID to make a run of edits (like one drag) undo together. */
export type EditSong = (action: SongAction, gesture?: string) => void;

/** What to open: a shared beat if the address has one, otherwise the saved one. */
const chooseStart = () => {
  const { hash } = window.location;
  const own = loadSong();
  const shared = isShareHash(hash) ? fromShareHash(hash) : null;
  return {
    song: shared ?? own ?? createSong(createPattern()),
    /** Opening a link must never replace a beat you've already made */
    isVisiting: shared !== null && own !== null && toShareHash(own) !== toShareHash(shared),
    isLinkDamaged: isShareHash(hash) && shared === null,
  };
};

/** Take the beat out of the address, so reloading opens the saved one. */
const clearHash = () =>
  window.history.replaceState(null, '', window.location.pathname + window.location.search);

/** The song being edited, with undo, redo and autosave. */
export const useSong = () => {
  const [start] = useState(chooseStart);
  const [history, dispatch] = useReducer(historyReducer, start.song, createHistory);
  const [isVisiting, setIsVisiting] = useState(start.isVisiting);

  const song = history.present;
  useEffect(() => {
    if (isVisiting) return;
    const save = () => saveSong(song);
    const timer = setTimeout(save, SAVE_DELAY_MS);
    // Don't lose the last edit if the page closes before the timer fires.
    window.addEventListener('pagehide', save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', save);
    };
  }, [song, isVisiting]);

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

  const edit: EditSong = useCallback((action, gesture) => {
    dispatch({ type: 'edit', action, gesture });
  }, []);
  const selectPart = useCallback((partId: string) => dispatch({ type: 'select', partId }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);

  return {
    song,
    edit,
    selectPart,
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
