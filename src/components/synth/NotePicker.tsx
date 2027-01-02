import type { ReactNode } from 'react';
import { NOTE_NAMES } from '../../constants/bass';
import Button from '../ui/Button';
import styles from './NotePicker.module.css';

interface NotePickerProps {
  /** "Bass" */
  name: string;
  note: number;
  octaves: number[];
  onChange: (note: number) => void;
  /** Anything else this instrument can do with a note */
  children: ReactNode;
}

/** Choose the note that gets painted into an instrument's row. */
const NotePicker = ({ name, note, octaves, onChange, children }: NotePickerProps) => {
  const key = note % NOTE_NAMES.length;
  const octave = Math.floor(note / NOTE_NAMES.length);

  return (
    <div className={styles.picker}>
      <div className={styles.keys} role='group' aria-label={`${name} note`}>
        {NOTE_NAMES.map((keyName, i) => (
          <Button
            key={keyName}
            className={keyName.endsWith('#') ? styles.sharp : ''}
            pressed={i === key}
            onClick={() => onChange(octave * NOTE_NAMES.length + i)}
          >
            {keyName}
          </Button>
        ))}
      </div>
      <div className={styles.group} role='group' aria-label={`${name} octave`}>
        {octaves.map((octaveName, i) => (
          <Button
            key={octaveName}
            pressed={i === octave}
            aria-label={`Octave ${octaveName}`}
            onClick={() => onChange(i * NOTE_NAMES.length + key)}
          >
            {octaveName}
          </Button>
        ))}
      </div>
      {children}
    </div>
  );
};

export default NotePicker;
