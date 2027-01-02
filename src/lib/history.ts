import { songReducer } from './song.ts';
import type { SongAction } from './song.ts';
import type { Song } from '../types/sequencer.ts';

const MAX_UNDO = 100;

export interface History {
  past: Song[];
  present: Song;
  future: Song[];
  /** Gesture that made the latest edit, if it was part of one */
  gesture?: string;
}

export type HistoryAction =
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'select'; partId: string }
  /** Edits that share a gesture (one drag, one knob turn) undo together */
  | { type: 'edit'; action: SongAction; gesture?: string };

export const createHistory = (song: Song): History => ({
  past: [],
  present: song,
  future: [],
});

export const historyReducer = (history: History, action: HistoryAction): History => {
  const { past, present, future } = history;

  switch (action.type) {
    case 'undo':
      if (past.length === 0) return history;
      return { past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future] };

    case 'redo':
      if (future.length === 0) return history;
      return { past: [...past, present], present: future[0], future: future.slice(1) };

    // Looking at another part isn't an edit, so there's nothing to undo.
    case 'select':
      return { ...history, present: songReducer(present, { type: 'selectPart', partId: action.partId }) };

    case 'edit': {
      const next = songReducer(present, action.action);
      if (next === present) return history;
      const sameGesture = action.gesture !== undefined && action.gesture === history.gesture;
      return {
        past: sameGesture ? past : [...past, present].slice(-MAX_UNDO),
        present: next,
        future: [],
        gesture: action.gesture,
      };
    }
  }
};
