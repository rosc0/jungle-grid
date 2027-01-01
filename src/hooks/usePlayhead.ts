'use client';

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
  isPlaying: boolean
) => {
  useEffect(() => {
    if (!isPlaying) return;
    const element = grid.current;
    const clear = () =>
      element?.querySelectorAll('[data-now]').forEach((pad) => pad.removeAttribute('data-now'));

    const unsubscribe = engine.onStep(({ step }) => {
      clear();
      element
        ?.querySelectorAll(`[data-step="${step}"]`)
        .forEach((pad) => pad.setAttribute('data-now', ''));
    });
    return () => {
      unsubscribe();
      clear();
    };
  }, [grid, engine, isPlaying]);
};
