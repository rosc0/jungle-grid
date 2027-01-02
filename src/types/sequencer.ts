/** What a single cell in the grid plays. */
export type StepKind = 'off' | 'hit' | 'ghost' | 'roll';

/** The kinds you can paint with (everything except "off"). */
export type Brush = Exclude<StepKind, 'off'>;

export interface Track {
  id: string;
  name: string;
  /** Key into SAMPLES in constants/samples.ts */
  sampleId: string;
  /** Always MAX_STEPS long. Shortening a pattern hides steps, it never deletes them. */
  steps: StepKind[];
  /** Semitones */
  pitch: number;
  /** Decibels */
  level: number;
  muted: boolean;
  soloed: boolean;
  /** Hex colour */
  color: string;
}

export type BassKnob =
  | 'detune'
  | 'motion'
  | 'dirt'
  | 'filter'
  | 'reso'
  | 'wobble'
  | 'rate'
  | 'vary'
  | 'glide'
  | 'sub'
  | 'duck'
  | 'level';

export type BassSound = Record<BassKnob, number>;

export interface BassNote {
  /** Semitones above C1 */
  note: number;
  /** Glide from the note before instead of starting again */
  slide: boolean;
}

export type Chord = 'single' | 'octave' | 'min7' | 'min9' | 'maj7' | 'maj9' | 'sus';

export type KeysKnob =
  | 'tone'
  | 'bell'
  | 'drive'
  | 'tremolo'
  | 'ring'
  | 'echo'
  | 'space'
  | 'level';

export type KeysSound = Record<KeysKnob, number>;

export interface KeysNote {
  /** Semitones above C3 */
  note: number;
  /** Built up from the note */
  chord: Chord;
}

/** A hold carries on the note before it. */
export type NoteStep<Note> = 'off' | 'hold' | Note;

/** An instrument that plays one note or chord at a time, so it needs one row of steps. */
export interface Synth<Note, Sound> {
  /** Always MAX_STEPS long, like a track's */
  steps: NoteStep<Note>[];
  sound: Sound;
  /** The ready-made sound it started from */
  soundId: string | null;
  muted: boolean;
  soloed: boolean;
}

export type BassStep = NoteStep<BassNote>;
export type Bass = Synth<BassNote, BassSound>;
export type KeysStep = NoteStep<KeysNote>;
export type Keys = Synth<KeysNote, KeysSound>;

/** The instruments with their own row of notes */
export type SynthId = 'bass' | 'keys';

export interface Pattern {
  bpm: number;
  /** 0-100, where 100 is a full triplet feel */
  swing: number;
  /** Play slightly late and uneven, like a person would */
  humanise: boolean;
  /** How many steps play before looping */
  length: number;
  tracks: Track[];
  bass: Bass;
  /** The Rhodes */
  keys: Keys;
  /** The starter beat it came from */
  beatId: string | null;
}

/** A pattern with a name. Every part of a song shares one kit, tempo and bass sound. */
export interface Part {
  id: string;
  name: string;
  pattern: Pattern;
}

/** One block in the running order. The same part can appear many times. */
export interface SongEntry {
  id: string;
  partId: string;
  times: number;
}

export interface Song {
  parts: Part[];
  /** The part on screen */
  activeId: string;
  order: SongEntry[];
}
