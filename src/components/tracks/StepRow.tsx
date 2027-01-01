'use client';

import { memo } from 'react';
import type { CSSProperties } from 'react';
import { STEPS_PER_BAR, STEPS_PER_BEAT } from '../../constants/limits';
import type { EditPattern } from '../../hooks/usePattern';
import { useStepPainter } from '../../hooks/useStepPainter';
import type { Brush, Track } from '../../types/sequencer';
import styles from './StepRow.module.css';

interface StepRowProps {
  track: Track;
  bar: number;
  length: number;
  brush: Brush;
  edit: EditPattern;
  onPreview: (track: Track) => void;
}

/** One track's pads for the bar on screen. */
const StepRow = ({ track, bar, length, brush, edit, onPreview }: StepRowProps) => {
  const { rowHandlers, toggleStep } = useStepPainter({
    track,
    brush,
    edit,
    onAdd: () => onPreview(track),
  });
  const firstStep = bar * STEPS_PER_BAR;

  return (
    <div
      className={styles.row}
      role='group'
      aria-label={`${track.name} steps`}
      style={{ '--color': track.color } as CSSProperties}
      {...rowHandlers}
    >
      {Array.from({ length: STEPS_PER_BAR }, (_, i) => {
        const step = firstStep + i;
        // Keep the columns lined up when the pattern ends partway through a bar.
        if (step >= length) return <span key={step} className={styles.unused} />;
        const kind = track.steps[step];
        return (
          <button
            key={step}
            type='button'
            className={styles.pad}
            data-step={step}
            data-kind={kind}
            data-beat={Math.floor(i / STEPS_PER_BEAT) % 2 === 0 ? 'odd' : 'even'}
            aria-label={`Step ${step + 1}: ${kind}`}
            onClick={(event) => {
              // Pointer taps are handled by the row. Only keyboard clicks have no detail.
              if (event.detail === 0) toggleStep(step);
            }}
          />
        );
      })}
    </div>
  );
};

export default memo(StepRow);
