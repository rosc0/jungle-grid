import { memo } from 'react';
import { STEPS_PER_BAR, STEPS_PER_BEAT } from '../../constants/limits';
import { useBassPainter } from '../../hooks/useBassPainter';
import type { EditSong } from '../../hooks/useSong';
import { isNote, noteName } from '../../lib/bass';
import type { BassNote, BassStep } from '../../types/sequencer';
import styles from './BassRow.module.css';

interface BassRowProps {
  steps: BassStep[];
  bar: number;
  length: number;
  brush: BassNote;
  edit: EditSong;
  onNoteAdded: () => void;
}

const describe = (step: BassStep) => {
  if (!isNote(step)) return step;
  return `${step.slide ? 'slide to ' : ''}${noteName(step.note)}`;
};

/** The bass notes for the bar on screen. */
const BassRow = ({ steps, bar, length, brush, edit, onNoteAdded }: BassRowProps) => {
  const { rowHandlers, toggleStep } = useBassPainter({ steps, brush, edit, onAdd: onNoteAdded });
  const firstStep = bar * STEPS_PER_BAR;

  return (
    <div className={styles.row} role='group' aria-label='Bass steps' {...rowHandlers}>
      {Array.from({ length: STEPS_PER_BAR }, (_, i) => {
        const index = firstStep + i;
        if (index >= length) return <span key={index} className={styles.unused} />;
        const step = steps[index];
        return (
          <button
            key={index}
            type='button'
            className={styles.pad}
            data-step={index}
            data-kind={isNote(step) ? 'note' : step}
            data-slide={isNote(step) && step.slide}
            data-held={steps[index + 1] === 'hold' && index + 1 < length}
            data-beat={Math.floor(i / STEPS_PER_BEAT) % 2 === 0 ? 'odd' : 'even'}
            aria-label={`Step ${index + 1}: ${describe(step)}`}
            onClick={(event) => {
              // Pointer taps are handled by the row. Only keyboard clicks have no detail.
              if (event.detail === 0) toggleStep(index);
            }}
          >
            {isNote(step) && noteName(step.note)}
          </button>
        );
      })}
    </div>
  );
};

export default memo(BassRow);
