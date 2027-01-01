import type { Brush } from '../../types/sequencer';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import styles from './Dock.module.css';

const BRUSHES: { brush: Brush; label: string; hint: string }[] = [
  { brush: 'hit', label: 'Hit', hint: 'Full volume' },
  { brush: 'ghost', label: 'Ghost', hint: 'A quiet hit' },
  { brush: 'roll', label: 'Roll', hint: 'Two fast hits in one step' },
];

interface DockProps {
  isPlaying: boolean;
  onPlayStop: () => void;
  brush: Brush;
  onBrushChange: (brush: Brush) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

/** The controls you reach for constantly. Stays on screen: top on desktop, bottom on phones. */
const Dock = ({
  isPlaying,
  onPlayStop,
  brush,
  onBrushChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: DockProps) => (
  <div className={styles.dock}>
    <Button tone='mango' className={styles.play} onClick={onPlayStop}>
      <Icon name={isPlaying ? 'stop' : 'play'} />
      {isPlaying ? 'Stop' : 'Play'}
    </Button>

    <div className={styles.brushes} role='group' aria-label='What to paint'>
      {BRUSHES.map(({ brush: option, label, hint }) => (
        <Button
          key={option}
          pressed={brush === option}
          title={hint}
          onClick={() => onBrushChange(option)}
        >
          <span className={styles.swatch} data-kind={option} />
          {label}
        </Button>
      ))}
    </div>

    <div className={styles.history}>
      <Button aria-label='Undo' title='Undo' disabled={!canUndo} onClick={onUndo}>
        <Icon name='undo' />
      </Button>
      <Button aria-label='Redo' title='Redo' disabled={!canRedo} onClick={onRedo}>
        <Icon name='redo' />
      </Button>
    </div>
  </div>
);

export default Dock;
