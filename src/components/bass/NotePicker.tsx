import { NOTE_NAMES, OCTAVES } from '../../constants/bass';
import type { BassNote } from '../../types/sequencer';
import Button from '../ui/Button';
import styles from './NotePicker.module.css';

interface NotePickerProps {
  value: BassNote;
  onChange: (value: BassNote) => void;
}

/** Choose the note that gets painted into the bass row. */
const NotePicker = ({ value, onChange }: NotePickerProps) => {
  const key = value.note % NOTE_NAMES.length;
  const octave = Math.floor(value.note / NOTE_NAMES.length);

  return (
    <div className={styles.picker}>
      <div className={styles.keys} role='group' aria-label='Bass note'>
        {NOTE_NAMES.map((name, i) => (
          <Button
            key={name}
            className={name.endsWith('#') ? styles.sharp : ''}
            pressed={i === key}
            onClick={() => onChange({ ...value, note: octave * NOTE_NAMES.length + i })}
          >
            {name}
          </Button>
        ))}
      </div>
      <div className={styles.group} role='group' aria-label='Octave'>
        {OCTAVES.map((name, i) => (
          <Button
            key={name}
            pressed={i === octave}
            aria-label={`Octave ${name}`}
            onClick={() => onChange({ ...value, note: i * NOTE_NAMES.length + key })}
          >
            {name}
          </Button>
        ))}
      </div>
      <Button
        pressed={value.slide}
        title='Glide into the note from the one before'
        onClick={() => onChange({ ...value, slide: !value.slide })}
      >
        Slide
      </Button>
    </div>
  );
};

export default NotePicker;
