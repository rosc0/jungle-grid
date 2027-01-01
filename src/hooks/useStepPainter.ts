'use client';

import { useRef } from 'react';
import type { PointerEvent } from 'react';
import type { Brush, StepKind, Track } from '../types/sequencer';
import type { EditPattern } from './usePattern';

/** How far a finger moves before we decide whether it's painting or scrolling. */
const TOUCH_SLOP_PX = 8;

interface Stroke {
  pointerId: number;
  startX: number;
  startY: number;
  startStep: number;
  lastStep: number;
  kind: StepKind;
  gesture: string;
  isPainting: boolean;
}

interface Options {
  track: Track;
  brush: Brush;
  edit: EditPattern;
  /** Called when a stroke begins by adding a step */
  onAdd: () => void;
}

const stepAt = (row: HTMLElement, x: number, y: number): number | null => {
  const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-step]');
  return cell && row.contains(cell) ? Number(cell.dataset.step) : null;
};

/**
 * Paints steps by tapping or dragging along a track. Painting over a step that already
 * matches the brush erases it, and the rest of the drag keeps doing whatever it started.
 *
 * Mouse and pen paint straight away. Touch waits for a tap or a sideways drag, so
 * scrolling the page with a finger on the grid never changes the pattern.
 */
export const useStepPainter = ({ track, brush, edit, onAdd }: Options) => {
  const stroke = useRef<Stroke | null>(null);

  const kindFor = (step: number): StepKind => (track.steps[step] === brush ? 'off' : brush);

  const paint = (from: number, to: number, kind: StepKind, gesture: string) =>
    edit({ type: 'paint', trackId: track.id, from, to, kind }, gesture);

  const begin = (current: Stroke) => {
    current.isPainting = true;
    paint(current.startStep, current.startStep, current.kind, current.gesture);
    if (current.kind !== 'off') onAdd();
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
      kind: kindFor(step),
      gesture: `paint-${track.id}-${event.timeStamp}`,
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
    // Fill in any steps skipped by a fast drag.
    paint(current.lastStep, step, current.kind, current.gesture);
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

  /** Keyboards and screen readers click without a pointer. */
  const toggleStep = (step: number) => {
    const kind = kindFor(step);
    edit({ type: 'paint', trackId: track.id, from: step, to: step, kind });
    if (kind !== 'off') onAdd();
  };

  return { rowHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel }, toggleStep };
};
