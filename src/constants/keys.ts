import type { Chord, KeysKnob, KeysSound } from '../types/sequencer.ts';
import type { KnobSpec } from './bass.ts';

/** Notes are counted in semitones up from C3. */
export const LOWEST_KEYS_MIDI_NOTE = 48;
export const KEYS_OCTAVES = [3, 4, 5];
export const DEFAULT_KEYS_NOTE = 5;
export const KEYS_COLOR = '#ff9fb2';

/**
 * Semitones above the chosen note. The chords are spread out the way a player would voice
 * them, which keeps them clear of the bass. Share links store a chord's position in this
 * list, so add new ones at the end.
 */
export const CHORDS: Record<Chord, { label: string; short: string; notes: number[] }> = {
  single: { label: 'Single note', short: '', notes: [0] },
  octave: { label: 'Octave', short: '8', notes: [0, 12] },
  min7: { label: 'Minor 7', short: 'm7', notes: [0, 7, 10, 15] },
  min9: { label: 'Minor 9', short: 'm9', notes: [0, 7, 10, 14, 15] },
  maj7: { label: 'Major 7', short: 'M7', notes: [0, 7, 11, 16] },
  maj9: { label: 'Major 9', short: 'M9', notes: [0, 7, 11, 14, 16] },
  sus: { label: 'Suspended', short: 'sus', notes: [0, 7, 10, 14, 17] },
};

export const CHORD_IDS = Object.keys(CHORDS) as Chord[];

const percent = { min: 0, max: 100 };

/** Share links store the values in this order, so add new ones at the end. */
export const KEYS_KNOBS: Record<KeysKnob, KnobSpec> = {
  tone: { label: 'Tone', hint: 'Lower is mellower', ...percent },
  bell: { label: 'Bell', hint: 'The metallic ping at the start of each note', ...percent },
  drive: { label: 'Drive', hint: 'Warmth, then growl', ...percent },
  tremolo: { label: 'Tremolo', hint: 'Drifts from side to side', ...percent },
  ring: { label: 'Ring', hint: 'How long notes carry on after you let go', ...percent },
  echo: { label: 'Echo', hint: 'Repeats in time with the beat', ...percent },
  space: { label: 'Space', hint: 'Reverb', ...percent },
  level: { label: 'Level', hint: 'Volume in decibels', min: -24, max: 6 },
};

export const KEYS_KNOB_IDS = Object.keys(KEYS_KNOBS) as KeysKnob[];

export const KEYS_SOUNDS: Record<string, { name: string; sound: KeysSound }> = {
  suitcase: {
    name: 'Suitcase',
    sound: { tone: 55, bell: 40, drive: 20, tremolo: 45, ring: 35, echo: 20, space: 30, level: 0 },
  },
  deep: {
    name: 'Deep and misty',
    sound: { tone: 35, bell: 25, drive: 10, tremolo: 30, ring: 65, echo: 40, space: 70, level: 0 },
  },
  glass: {
    name: 'Glass',
    sound: { tone: 85, bell: 85, drive: 5, tremolo: 20, ring: 50, echo: 35, space: 45, level: 0 },
  },
  stab: {
    name: 'Rave stab',
    sound: { tone: 75, bell: 45, drive: 70, tremolo: 0, ring: 8, echo: 45, space: 20, level: 0 },
  },
};

export const DEFAULT_KEYS_SOUND = KEYS_SOUNDS.suitcase.sound;
