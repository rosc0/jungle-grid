import { useEffect, useRef } from 'react';
import type { DrumEngine, StepEvent } from '../audio/DrumEngine';

/**
 * Marks one child of an element with data-playing as the music moves along. It changes the
 * page directly, so a step passing by doesn't re-render anything.
 */
export const useSectionMarker = (
  engine: DrumEngine,
  isPlaying: boolean,
  findIndex: (event: StepEvent) => number | null
) => {
  const container = useRef<HTMLDivElement>(null);
  const find = useRef(findIndex);
  useEffect(() => {
    find.current = findIndex;
  });

  useEffect(() => {
    if (!isPlaying) return;
    const mark = (playing: number | null) => {
      for (const [i, child] of [...(container.current?.children ?? [])].entries()) {
        child.toggleAttribute('data-playing', i === playing);
      }
    };
    const unsubscribe = engine.onStep((event) => mark(find.current(event)));
    return () => {
      unsubscribe();
      mark(null);
    };
  }, [engine, isPlaying]);

  return container;
};
