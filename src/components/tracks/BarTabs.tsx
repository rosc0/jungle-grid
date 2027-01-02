import { useEffect, useRef } from 'react';
import type { DrumEngine } from '../../audio/DrumEngine';
import { MAX_STEPS, STEPS_PER_BAR } from '../../constants/limits';
import Button from '../ui/Button';
import styles from './BarTabs.module.css';

interface BarTabsProps {
  engine: DrumEngine;
  isPlaying: boolean;
  length: number;
  bar: number;
  onBarChange: (bar: number) => void;
  onRepeat: () => void;
  canFill: boolean;
  onFill: () => void;
}

/** Choose which bar the grid shows. The bar that's playing gets a marker. */
const BarTabs = ({
  engine,
  isPlaying,
  length,
  bar,
  onBarChange,
  onRepeat,
  canFill,
  onFill,
}: BarTabsProps) => {
  const tabs = useRef<HTMLDivElement>(null);
  const barCount = Math.ceil(length / STEPS_PER_BAR);

  // Set directly on the page, so a step passing by doesn't re-render anything.
  useEffect(() => {
    const mark = (playingBar: number | null) => {
      for (const [i, tab] of [...(tabs.current?.children ?? [])].entries()) {
        tab.toggleAttribute('data-playing', i === playingBar);
      }
    };
    if (!isPlaying) return;
    const unsubscribe = engine.onStep(({ step }) => mark(Math.floor(step / STEPS_PER_BAR)));
    return () => {
      unsubscribe();
      mark(null);
    };
  }, [engine, isPlaying]);

  return (
    <div className={styles.bars}>
      <div ref={tabs} className={styles.tabs} role='group' aria-label='Bar to edit'>
        {Array.from({ length: barCount }, (_, i) => (
          <Button key={i} pressed={i === bar} className={styles.tab} onClick={() => onBarChange(i)}>
            Bar {i + 1}
          </Button>
        ))}
      </div>
      <Button
        className={styles.fill}
        disabled={!canFill}
        title='End this bar with a drum fill. Press again for a different one.'
        onClick={onFill}
      >
        Fill
      </Button>
      <Button
        disabled={length * 2 > MAX_STEPS}
        title='Double the length and copy these steps into the new half'
        onClick={onRepeat}
      >
        Repeat ×2
      </Button>
    </div>
  );
};

export default BarTabs;
