/** Drum families. The jungle scene uses these to decide who reacts to a hit. */
export type SampleFamily = 'kick' | 'snare' | 'hat' | 'crash' | 'fx';

export interface Sample {
  label: string;
  /** File name inside public/sounds */
  file: string;
  family: SampleFamily;
  /** Note used for MIDI export (General MIDI drum map) */
  midiNote: number;
}

export const SAMPLES: Record<string, Sample> = {
  kick1: { label: 'Kick 1', file: 'kick_1.wav', family: 'kick', midiNote: 36 },
  kick2: { label: 'Kick 2', file: 'kick_2.wav', family: 'kick', midiNote: 35 },
  kick3: { label: 'Kick 3', file: 'kick_3.wav', family: 'kick', midiNote: 36 },
  kick4: { label: 'Kick 4', file: 'kick_4.wav', family: 'kick', midiNote: 35 },
  semiKick1: { label: 'Soft kick 1', file: 'semi_kick_1.wav', family: 'kick', midiNote: 41 },
  semiKick2: { label: 'Soft kick 2', file: 'semi_kick_2.wav', family: 'kick', midiNote: 43 },
  snare1: { label: 'Snare 1', file: 'snare_1.wav', family: 'snare', midiNote: 38 },
  snare2: { label: 'Snare 2', file: 'snare_2.wav', family: 'snare', midiNote: 40 },
  snare3: { label: 'Snare 3', file: 'snare_3.wav', family: 'snare', midiNote: 38 },
  snare4: { label: 'Snare 4', file: 'snare_4.wav', family: 'snare', midiNote: 40 },
  semiSnare1: { label: 'Soft snare 1', file: 'semi_snare_1.wav', family: 'snare', midiNote: 37 },
  semiSnare2: { label: 'Soft snare 2', file: 'semi_snare_2.wav', family: 'snare', midiNote: 37 },
  semiSnare3: { label: 'Soft snare 3', file: 'semi_snare_3.wav', family: 'snare', midiNote: 37 },
  semiSnare4: { label: 'Soft snare 4', file: 'semi_snare_4.wav', family: 'snare', midiNote: 37 },
  closedHat1: { label: 'Closed hat 1', file: 'closed_hi_hat_1.wav', family: 'hat', midiNote: 42 },
  closedHat2: { label: 'Closed hat 2', file: 'closed_hi_hat_2.wav', family: 'hat', midiNote: 44 },
  closedHat3: { label: 'Closed hat 3', file: 'closed_hi_hat_3.wav', family: 'hat', midiNote: 42 },
  closedHat4: { label: 'Closed hat 4', file: 'closed_hi_hat_4.wav', family: 'hat', midiNote: 44 },
  closedHat5: { label: 'Closed hat 5', file: 'closed_hi_hat_5.wav', family: 'hat', midiNote: 42 },
  openHat: { label: 'Open hat', file: 'open_hi_hat.wav', family: 'hat', midiNote: 46 },
  crash: { label: 'Crash', file: 'crash.wav', family: 'crash', midiNote: 49 },
  crashSnare: { label: 'Crash snare', file: 'crash_snare.wav', family: 'crash', midiNote: 57 },
  bassStab: { label: 'Bass stab', file: 'bass_stab.wav', family: 'fx', midiNote: 64 },
  click: { label: 'Click', file: 'click_2.wav', family: 'fx', midiNote: 76 },
  reverseKick: { label: 'Reverse kick', file: 'reverse_kick.wav', family: 'fx', midiNote: 65 },
  reverseSnare: { label: 'Reverse snare', file: 'reverse_snare.wav', family: 'fx', midiNote: 66 },
  reverseHat: { label: 'Reverse hat', file: 'reverse_closed_hi_hat.wav', family: 'fx', midiNote: 67 },
  reverseRoll: { label: 'Reverse roll', file: 'reverse_roll.wav', family: 'fx', midiNote: 68 },
};

/** Order and headings for the sound picker. */
export const FAMILY_LABELS: Record<SampleFamily, string> = {
  kick: 'Kicks',
  snare: 'Snares',
  hat: 'Hats',
  crash: 'Crashes',
  fx: 'Effects',
};

export const METRONOME_FILE = 'click.wav';

/** Fruit, feathers and flowers: bright enough to read against the canopy green. */
export const TRACK_COLORS = [
  '#ffb02e', // mango
  '#ff5c6c', // hibiscus
  '#ff8a4c', // papaya
  '#f7a6c4', // orchid
  '#5cc8f2', // macaw blue
  '#8fe0d0', // glasswing
  '#c9e265', // lime
  '#fff0b8', // moonflower
];
