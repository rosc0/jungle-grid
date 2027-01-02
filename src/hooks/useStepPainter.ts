import { useRef } from 'react';
import type { Brush, StepKind, Track } from '../types/sequencer';
import type { EditSong } from './useSong';
import { useStroke } from './useStroke';

interface Options {
  track: Track;
  brush: Brush;
  edit: EditSong;
  /** Called when a stroke begins by adding a step */
  onAdd: () => void;
}

/**
 * Paints drum steps by tapping or dragging along a track. Painting over a step that already
 * matches the brush erases it, and the rest of the drag keeps doing whatever it started.
 */
export const useStepPainter = ({ track, brush, edit, onAdd }: Options) => {
  const painting = useRef<StepKind>('off');

  const paint = (from: number, to: number, gesture?: string) =>
    edit({ type: 'paint', trackId: track.id, from, to, kind: painting.current }, gesture);

  /** Also used directly by keyboards and screen readers, which click without a pointer. */
  const toggleStep = (step: number, gesture?: string) => {
    painting.current = track.steps[step] === brush ? 'off' : brush;
    paint(step, step, gesture);
    if (painting.current !== 'off') onAdd();
  };

  const rowHandlers = useStroke({ name: track.id, onStart: toggleStep, onMove: paint });
  return { rowHandlers, toggleStep };
};
