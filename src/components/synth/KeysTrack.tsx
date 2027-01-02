import { useState } from 'react';
import {
  CHORDS,
  CHORD_IDS,
  DEFAULT_KEYS_NOTE,
  DEFAULT_KEYS_SOUND,
  KEYS_COLOR,
  KEYS_KNOBS,
  KEYS_OCTAVES,
  KEYS_SOUNDS,
} from '../../constants/keys';
import type { EditSong } from '../../hooks/useSong';
import { noteName } from '../../lib/synth';
import type { Chord, Keys, KeysKnob, KeysNote } from '../../types/sequencer';
import NotePicker from './NotePicker';
import NoteRow from './NoteRow';
import SynthTrack from './SynthTrack';
import styles from './SynthTrack.module.css';

const ROW_KNOBS: KeysKnob[] = ['tone', 'level'];

/** "F3", or "Fm9" for a chord, where the octave matters less than the name */
const labelFor = ({ note, chord }: KeysNote) => {
  const name = noteName(note, KEYS_OCTAVES[0]);
  return chord === 'single' ? name : name.replace(/\d$/, '') + CHORDS[chord].short;
};

interface KeysTrackProps {
  keys: Keys;
  isAudible: boolean;
  isPlaying: boolean;
  bar: number;
  length: number;
  edit: EditSong;
  onPreview: (note: KeysNote) => void;
}

/** The Rhodes, for chords and melodies. */
const KeysTrack = ({ keys, isAudible, isPlaying, bar, length, edit, onPreview }: KeysTrackProps) => {
  const [brush, setBrush] = useState<KeysNote>({ note: DEFAULT_KEYS_NOTE, chord: 'min9' });
  const previewIfStopped = (note: KeysNote) => {
    if (!isPlaying) onPreview(note);
  };
  const change = (next: KeysNote) => {
    setBrush(next);
    previewIfStopped(next);
  };

  return (
    <SynthTrack
      synth='keys'
      name='Rhodes'
      color={KEYS_COLOR}
      muted={keys.muted}
      soloed={keys.soloed}
      isAudible={isAudible}
      sound={keys.sound}
      soundId={keys.soundId}
      knobs={KEYS_KNOBS}
      rowKnobs={ROW_KNOBS}
      defaults={DEFAULT_KEYS_SOUND}
      presets={KEYS_SOUNDS}
      edit={edit}
      onHear={() => onPreview(brush)}
      row={
        <NoteRow
          synth='keys'
          name='Rhodes'
          steps={keys.steps}
          bar={bar}
          length={length}
          brush={brush}
          labelFor={labelFor}
          edit={edit}
          onNoteAdded={() => previewIfStopped(brush)}
        />
      }
      picker={
        <NotePicker
          name='Rhodes'
          note={brush.note}
          octaves={KEYS_OCTAVES}
          onChange={(note) => change({ ...brush, note })}
        >
          <select
            className={styles.chord}
            aria-label='Chord'
            value={brush.chord}
            onChange={(event) => change({ ...brush, chord: event.target.value as Chord })}
          >
            {CHORD_IDS.map((id) => (
              <option key={id} value={id}>
                {CHORDS[id].label}
              </option>
            ))}
          </select>
        </NotePicker>
      }
    />
  );
};

export default KeysTrack;
