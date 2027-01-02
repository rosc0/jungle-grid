import { useRef } from 'react';
import type { PointerEvent } from 'react';

/** How far a finger moves before we decide whether it's painting or scrolling. */
const TOUCH_SLOP_PX = 8;

interface Stroke {
  pointerId: number;
  startX: number;
  startY: number;
  startStep: number;
  lastStep: number;
  gesture: string;
  isPainting: boolean;
}

interface Options {
  /** Makes each stroke's undo step unique to this row */
  name: string;
  onStart: (step: number, gesture: string) => void;
  /** A fast drag can skip steps, so this gets both ends of the move */
  onMove: (from: number, to: number, gesture: string) => void;
}

const stepAt = (row: HTMLElement, x: number, y: number): number | null => {
  const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-step]');
  return cell && row.contains(cell) ? Number(cell.dataset.step) : null;
};

/**
 * Follows a tap or drag along a row of steps.
 *
 * Mouse and pen start straight away. Touch waits for a tap or a sideways drag, so
 * scrolling the page with a finger on the grid never changes the pattern.
 */
export const useStroke = ({ name, onStart, onMove }: Options) => {
  const stroke = useRef<Stroke | null>(null);

  const begin = (current: Stroke) => {
    current.isPainting = true;
    onStart(current.startStep, current.gesture);
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || stroke.current) return;
    const step = stepAt(event.currentTarget, event.clientX, event.clientY);
    if (step === null) return;
    stroke.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startStep: step,
      lastStep: step,
      gesture: `paint-${name}-${event.timeStamp}`,
      isPainting: false,
    };
    // Keep getting moves when the pointer leaves the row.
    event.currentTarget.setPointerCapture(event.pointerId);
    if (event.pointerType !== 'touch') begin(stroke.current);
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const current = stroke.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (!current.isPainting) {
      const movedX = Math.abs(event.clientX - current.startX);
      const movedY = Math.abs(event.clientY - current.startY);
      if (Math.max(movedX, movedY) < TOUCH_SLOP_PX) return;
      if (movedY > movedX) {
        stroke.current = null;
        return;
      }
      begin(current);
    }
    const step = stepAt(event.currentTarget, event.clientX, event.clientY);
    if (step === null || step === current.lastStep) return;
    onMove(current.lastStep, step, current.gesture);
    current.lastStep = step;
  };

  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    const current = stroke.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (!current.isPainting) begin(current);
    stroke.current = null;
  };

  /** The browser took over the gesture, usually to scroll. */
  const onPointerCancel = () => {
    stroke.current = null;
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
};
