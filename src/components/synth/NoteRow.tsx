import { STEPS_PER_BAR, STEPS_PER_BEAT } from '../../constants/limits';
import { useNotePainter } from '../../hooks/useNotePainter';
import type { EditSong } from '../../hooks/useSong';
import { isNote } from '../../lib/synth';
import type { NoteStep, SynthId } from '../../types/sequencer';
import styles from './NoteRow.module.css';

interface NoteRowProps<Note> {
  synth: SynthId;
  /** "Bass" */
  name: string;
  steps: NoteStep<Note>[];
  bar: number;
  length: number;
  brush: Note;
  /** What to write on a note */
  labelFor: (note: Note) => string;
  hasSlide?: (note: Note) => boolean;
  edit: EditSong;
  onNoteAdded: () => void;
}

/** An instrument's notes for the bar on screen. */
const NoteRow = <Note extends object>({
  synth,
  name,
  steps,
  bar,
  length,
  brush,
  labelFor,
  hasSlide,
  edit,
  onNoteAdded,
}: NoteRowProps<Note>) => {
  const { rowHandlers, toggleStep } = useNotePainter({ synth, steps, brush, edit, onAdd: onNoteAdded });
  const firstStep = bar * STEPS_PER_BAR;

  return (
    <div className={styles.row} role='group' aria-label={`${name} steps`} {...rowHandlers}>
      {Array.from({ length: STEPS_PER_BAR }, (_, i) => {
        const index = firstStep + i;
        if (index >= length) return <span key={index} className={styles.unused} />;
        const step = steps[index];
        const label = isNote(step) ? labelFor(step) : '';
        const slides = isNote(step) && (hasSlide?.(step) ?? false);
        return (
          <button
            key={index}
            type='button'
            className={styles.pad}
            data-step={index}
            data-kind={isNote(step) ? 'note' : step}
            data-slide={slides}
            data-long-label={label.length > 3}
            data-held={steps[index + 1] === 'hold' && index + 1 < length}
            data-beat={Math.floor(i / STEPS_PER_BEAT) % 2 === 0 ? 'odd' : 'even'}
            aria-label={`Step ${index + 1}: ${isNote(step) ? `${slides ? 'slide to ' : ''}${label}` : step}`}
            onClick={(event) => {
              // Pointer taps are handled by the row. Only keyboard clicks have no detail.
              if (event.detail === 0) toggleStep(index);
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
};

export default NoteRow;
