import { useRef } from 'react';
import { isNote } from '../lib/bass';
import type { BassNote, BassStep } from '../types/sequencer';
import type { EditSong } from './useSong';
import { useStroke } from './useStroke';

interface Options {
  steps: BassStep[];
  /** What to paint */
  brush: BassNote;
  edit: EditSong;
  onAdd: () => void;
}

/**
 * Paints bass notes. A tap adds a short note and a drag makes it longer. Tapping a note
 * changes its pitch to the chosen one, or removes it if it already matches.
 */
export const useBassPainter = ({ steps, brush, edit, onAdd }: Options) => {
  const stroke = useRef<{ start: number; note: BassNote | null }>({ start: 0, note: null });

  const toggleStep = (step: number, gesture?: string) => {
    const current = steps[step];
    const matches =
      isNote(current) && current.note === brush.note && current.slide === brush.slide;
    stroke.current = { start: step, note: matches ? null : brush };
    edit(
      isNote(current) && !matches
        ? { type: 'retuneBass', step, note: brush }
        : { type: 'paintBass', start: step, end: step, note: stroke.current.note },
      gesture
    );
    if (!matches) onAdd();
  };

  const stretch = (_: number, to: number, gesture: string) => {
    const { start, note } = stroke.current;
    // Notes only grow to the right. Rubbing out works both ways.
    const [from, end] = note ? [start, Math.max(start, to)] : [Math.min(start, to), Math.max(start, to)];
    edit({ type: 'paintBass', start: from, end, note }, gesture);
  };

  const rowHandlers = useStroke({ name: 'bass', onStart: toggleStep, onMove: stretch });
  return { rowHandlers, toggleStep };
};
