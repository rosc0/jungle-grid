import { useRef } from 'react';
import type { PatternAction } from '../lib/pattern';
import { isNote } from '../lib/synth';
import type { NoteStep, SynthId } from '../types/sequencer';
import type { EditSong } from './useSong';
import { useStroke } from './useStroke';

interface Options<Note> {
  synth: SynthId;
  steps: NoteStep<Note>[];
  /** What to paint */
  brush: Note;
  edit: EditSong;
  onAdd: () => void;
}

const isSame = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Paints notes. A tap adds a short one and a drag makes it longer. Tapping a note changes
 * it to the chosen one, or removes it if it already matches.
 */
export const useNotePainter = <Note extends object>({ synth, steps, brush, edit, onAdd }: Options<Note>) => {
  const stroke = useRef<{ start: number; note: Note | null }>({ start: 0, note: null });

  // Each row only ever paints its own kind of note, which the types can't see from here.
  const send = (action: object, gesture?: string) =>
    edit({ synth, ...action } as PatternAction, gesture);

  const toggleStep = (step: number, gesture?: string) => {
    const current = steps[step];
    const matches = isNote(current) && isSame(current, brush);
    stroke.current = { start: step, note: matches ? null : brush };
    send(
      isNote(current) && !matches
        ? { type: 'retune', step, note: brush }
        : { type: 'paintNote', start: step, end: step, note: stroke.current.note },
      gesture
    );
    if (!matches) onAdd();
  };

  const stretch = (_: number, to: number, gesture: string) => {
    const { start, note } = stroke.current;
    // Notes only grow to the right. Rubbing out works both ways.
    const from = note ? start : Math.min(start, to);
    send({ type: 'paintNote', start: from, end: Math.max(start, to), note }, gesture);
  };

  const rowHandlers = useStroke({ name: synth, onStart: toggleStep, onMove: stretch });
  return { rowHandlers, toggleStep };
};
