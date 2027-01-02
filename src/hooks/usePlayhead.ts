import { useEffect } from 'react';
import type { RefObject } from 'react';
import type { DrumEngine } from '../audio/DrumEngine';

/**
 * Lights up the column being heard by setting data-now on its pads. This skips React on
 * purpose: it happens up to 20 times a second and would otherwise re-render every track.
 */
export const usePlayhead = (
  grid: RefObject<HTMLElement | null>,
  engine: DrumEngine,
  isPlaying: boolean,
  /** Nothing is marked while the song plays a different part from the one on screen */
  partId: string
) => {
  useEffect(() => {
    if (!isPlaying) return;
    const element = grid.current;
    const clear = () =>
      element?.querySelectorAll('[data-now]').forEach((pad) => pad.removeAttribute('data-now'));

    const unsubscribe = engine.onStep((event) => {
      clear();
      if (event.partId !== partId) return;
      element
        ?.querySelectorAll(`[data-step="${event.step}"]`)
        .forEach((pad) => pad.setAttribute('data-now', ''));
    });
    return () => {
      unsubscribe();
      clear();
    };
  }, [grid, engine, isPlaying, partId]);
};
