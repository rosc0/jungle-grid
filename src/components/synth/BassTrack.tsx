import { useState } from 'react';
import {
  BASS_COLOR,
  BASS_KNOBS,
  BASS_SOUNDS,
  DEFAULT_BASS_SOUND,
  DEFAULT_NOTE,
  OCTAVES,
  WOBBLE_RATES,
} from '../../constants/bass';
import type { EditSong } from '../../hooks/useSong';
import { noteName } from '../../lib/synth';
import type { Bass, BassKnob, BassNote } from '../../types/sequencer';
import Button from '../ui/Button';
import NotePicker from './NotePicker';
import NoteRow from './NoteRow';
import SynthTrack from './SynthTrack';

const ROW_KNOBS: BassKnob[] = ['filter', 'level'];

interface BassTrackProps {
  bass: Bass;
  isAudible: boolean;
  isPlaying: boolean;
  bar: number;
  length: number;
  edit: EditSong;
  onPreview: (note: BassNote) => void;
}

/** The dirty Reese. */
const BassTrack = ({ bass, isAudible, isPlaying, bar, length, edit, onPreview }: BassTrackProps) => {
  const [brush, setBrush] = useState<BassNote>({ note: DEFAULT_NOTE, slide: false });
  const previewIfStopped = (note: BassNote) => {
    if (!isPlaying) onPreview(note);
  };

  return (
    <SynthTrack
      synth='bass'
      name='Bass'
      color={BASS_COLOR}
      muted={bass.muted}
      soloed={bass.soloed}
      isAudible={isAudible}
      sound={bass.sound}
      soundId={bass.soundId}
      knobs={BASS_KNOBS}
      rowKnobs={ROW_KNOBS}
      defaults={DEFAULT_BASS_SOUND}
      presets={BASS_SOUNDS}
      formats={{ rate: (rate) => WOBBLE_RATES[rate].label }}
      edit={edit}
      onHear={() => onPreview(brush)}
      row={
        <NoteRow
          synth='bass'
          name='Bass'
          steps={bass.steps}
          bar={bar}
          length={length}
          brush={brush}
          labelFor={({ note }) => noteName(note, OCTAVES[0])}
          hasSlide={({ slide }) => slide}
          edit={edit}
          onNoteAdded={() => previewIfStopped(brush)}
        />
      }
      picker={
        <NotePicker
          name='Bass'
          note={brush.note}
          octaves={OCTAVES}
          onChange={(note) => {
            setBrush({ ...brush, note });
            previewIfStopped({ ...brush, note });
          }}
        >
          <Button
            pressed={brush.slide}
            title='Glide into the note from the one before'
            onClick={() => setBrush({ ...brush, slide: !brush.slide })}
          >
            Slide
          </Button>
        </NotePicker>
      }
    />
  );
};

export default BassTrack;
