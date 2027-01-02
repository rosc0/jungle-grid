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

export interface Pattern {
  bpm: number;
  /** 0-100, where 100 is a full triplet feel */
  swing: number;
  /** Play slightly late and uneven, like a person would */
  humanise: boolean;
  /** How many steps play before looping */
  length: number;
  tracks: Track[];
}
