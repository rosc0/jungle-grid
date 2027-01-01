import { patternReducer } from './pattern.ts';
import type { PatternAction } from './pattern.ts';
import type { Pattern } from '../types/sequencer.ts';

const MAX_UNDO = 100;

export interface History {
  past: Pattern[];
  present: Pattern;
  future: Pattern[];
  /** Gesture that made the latest edit, if it was part of one */
  gesture?: string;
}

export type HistoryAction =
  | { type: 'undo' }
  | { type: 'redo' }
  /** Swap in a pattern without an undo step, e.g. when restoring a saved one */
  | { type: 'restore'; pattern: Pattern }
  /** Edits that share a gesture (one drag, one knob turn) undo together */
  | { type: 'edit'; action: PatternAction; gesture?: string };

export const createHistory = (pattern: Pattern): History => ({
  past: [],
  present: pattern,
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

    case 'restore':
      return createHistory(action.pattern);

    case 'edit': {
      const next = patternReducer(present, action.action);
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
