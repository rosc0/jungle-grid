import type { DrumEngine } from '../../audio/DrumEngine';
import { MAX_STEPS, STEPS_PER_BAR } from '../../constants/limits';
import { useSectionMarker } from '../../hooks/useSectionMarker';
import Button from '../ui/Button';
import styles from './BarTabs.module.css';

interface BarTabsProps {
  engine: DrumEngine;
  isPlaying: boolean;
  /** The part on screen */
  partId: string;
  length: number;
  bar: number;
  onBarChange: (bar: number) => void;
  onRepeat: () => void;
  onRemoveBar: () => void;
  canFill: boolean;
  onFill: () => void;
}

/** Choose which bar the grid shows. The bar that's playing gets a marker. */
const BarTabs = ({
  engine,
  isPlaying,
  partId,
  length,
  bar,
  onBarChange,
  onRepeat,
  onRemoveBar,
  canFill,
  onFill,
}: BarTabsProps) => {
  const barCount = Math.ceil(length / STEPS_PER_BAR);
  const tabs = useSectionMarker(engine, isPlaying, (event) =>
    event.partId === partId ? Math.floor(event.step / STEPS_PER_BAR) : null
  );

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
      <Button
        disabled={barCount <= 1}
        title='Take this bar out and close the gap'
        onClick={onRemoveBar}
      >
        Remove bar
      </Button>
    </div>
  );
};

export default BarTabs;
