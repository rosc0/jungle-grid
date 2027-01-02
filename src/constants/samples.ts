/** Drum families. The jungle scene uses these to decide who reacts to a hit. */
export type SampleFamily = 'kick' | 'snare' | 'hat' | 'crash' | 'fx';

/** Where a sound comes from. Each kit gets its own headings in the sound picker. */
export type Kit = 'amen' | 'grumpy';

export interface Sample {
  kit: Kit;
  label: string;
  /** File name inside public/sounds */
  file: string;
  family: SampleFamily;
  /** Note used for MIDI export (General MIDI drum map) */
  midiNote: number;
}

export const SAMPLES: Record<string, Sample> = {
  kick1: { kit: 'amen', label: 'Kick 1', file: 'kick_1.wav', family: 'kick', midiNote: 36 },
  kick2: { kit: 'amen', label: 'Kick 2', file: 'kick_2.wav', family: 'kick', midiNote: 35 },
  kick3: { kit: 'amen', label: 'Kick 3', file: 'kick_3.wav', family: 'kick', midiNote: 36 },
  kick4: { kit: 'amen', label: 'Kick 4', file: 'kick_4.wav', family: 'kick', midiNote: 35 },
  semiKick1: { kit: 'amen', label: 'Soft kick 1', file: 'semi_kick_1.wav', family: 'kick', midiNote: 41 },
  semiKick2: { kit: 'amen', label: 'Soft kick 2', file: 'semi_kick_2.wav', family: 'kick', midiNote: 43 },
  snare1: { kit: 'amen', label: 'Snare 1', file: 'snare_1.wav', family: 'snare', midiNote: 38 },
  snare2: { kit: 'amen', label: 'Snare 2', file: 'snare_2.wav', family: 'snare', midiNote: 40 },
  snare3: { kit: 'amen', label: 'Snare 3', file: 'snare_3.wav', family: 'snare', midiNote: 38 },
  snare4: { kit: 'amen', label: 'Snare 4', file: 'snare_4.wav', family: 'snare', midiNote: 40 },
  semiSnare1: { kit: 'amen', label: 'Soft snare 1', file: 'semi_snare_1.wav', family: 'snare', midiNote: 37 },
  semiSnare2: { kit: 'amen', label: 'Soft snare 2', file: 'semi_snare_2.wav', family: 'snare', midiNote: 37 },
  semiSnare3: { kit: 'amen', label: 'Soft snare 3', file: 'semi_snare_3.wav', family: 'snare', midiNote: 37 },
  semiSnare4: { kit: 'amen', label: 'Soft snare 4', file: 'semi_snare_4.wav', family: 'snare', midiNote: 37 },
  closedHat1: { kit: 'amen', label: 'Closed hat 1', file: 'closed_hi_hat_1.wav', family: 'hat', midiNote: 42 },
  closedHat2: { kit: 'amen', label: 'Closed hat 2', file: 'closed_hi_hat_2.wav', family: 'hat', midiNote: 44 },
  closedHat3: { kit: 'amen', label: 'Closed hat 3', file: 'closed_hi_hat_3.wav', family: 'hat', midiNote: 42 },
  closedHat4: { kit: 'amen', label: 'Closed hat 4', file: 'closed_hi_hat_4.wav', family: 'hat', midiNote: 44 },
  closedHat5: { kit: 'amen', label: 'Closed hat 5', file: 'closed_hi_hat_5.wav', family: 'hat', midiNote: 42 },
  openHat: { kit: 'amen', label: 'Open hat', file: 'open_hi_hat.wav', family: 'hat', midiNote: 46 },
  crash: { kit: 'amen', label: 'Crash', file: 'crash.wav', family: 'crash', midiNote: 49 },
  crashSnare: { kit: 'amen', label: 'Crash snare', file: 'crash_snare.wav', family: 'crash', midiNote: 57 },
  bassStab: { kit: 'amen', label: 'Bass stab', file: 'bass_stab.wav', family: 'fx', midiNote: 64 },
  click: { kit: 'amen', label: 'Click', file: 'click_2.wav', family: 'fx', midiNote: 76 },
  reverseKick: { kit: 'amen', label: 'Reverse kick', file: 'reverse_kick.wav', family: 'fx', midiNote: 65 },
  reverseSnare: { kit: 'amen', label: 'Reverse snare', file: 'reverse_snare.wav', family: 'fx', midiNote: 66 },
  reverseHat: { kit: 'amen', label: 'Reverse hat', file: 'reverse_closed_hi_hat.wav', family: 'fx', midiNote: 67 },
  reverseRoll: { kit: 'amen', label: 'Reverse roll', file: 'reverse_roll.wav', family: 'fx', midiNote: 68 },

  // Made by tools/make-drums.ts
  grumpyStomp: { kit: 'grumpy', label: 'Stomp', file: 'grumpy_stomp.wav', family: 'kick', midiNote: 36 },
  grumpyPunch: { kit: 'grumpy', label: 'Punch', file: 'grumpy_punch.wav', family: 'kick', midiNote: 35 },
  grumpyBoulder: { kit: 'grumpy', label: 'Boulder', file: 'grumpy_boulder.wav', family: 'kick', midiNote: 41 },
  grumpyCrunchKick: { kit: 'grumpy', label: 'Crunch kick', file: 'grumpy_crunch_kick.wav', family: 'kick', midiNote: 43 },
  grumpyCrack: { kit: 'grumpy', label: 'Crack', file: 'grumpy_crack.wav', family: 'snare', midiNote: 38 },
  grumpySlap: { kit: 'grumpy', label: 'Slap', file: 'grumpy_slap.wav', family: 'snare', midiNote: 40 },
  grumpyTrashcan: { kit: 'grumpy', label: 'Trashcan', file: 'grumpy_trashcan.wav', family: 'snare', midiNote: 37 },
  grumpyCrunchSnare: { kit: 'grumpy', label: 'Crunch snare', file: 'grumpy_crunch_snare.wav', family: 'snare', midiNote: 40 },
  grumpyGatedSnare: { kit: 'grumpy', label: 'Gated snare', file: 'grumpy_gated_snare.wav', family: 'snare', midiNote: 38 },
  grumpyClap: { kit: 'grumpy', label: 'Clap', file: 'grumpy_clap.wav', family: 'snare', midiNote: 39 },
  grumpyRust: { kit: 'grumpy', label: 'Rust', file: 'grumpy_rust.wav', family: 'hat', midiNote: 42 },
  grumpyTick: { kit: 'grumpy', label: 'Tick', file: 'grumpy_tick.wav', family: 'hat', midiNote: 44 },
  grumpyGritHat: { kit: 'grumpy', label: 'Grit', file: 'grumpy_grit_hat.wav', family: 'hat', midiNote: 42 },
  grumpyOpenRust: { kit: 'grumpy', label: 'Open rust', file: 'grumpy_open_rust.wav', family: 'hat', midiNote: 46 },
  grumpyTrashCrash: { kit: 'grumpy', label: 'Trash crash', file: 'grumpy_trash_crash.wav', family: 'crash', midiNote: 49 },
  grumpyImpact: { kit: 'grumpy', label: 'Impact', file: 'grumpy_impact.wav', family: 'fx', midiNote: 69 },
  grumpyZap: { kit: 'grumpy', label: 'Zap', file: 'grumpy_zap.wav', family: 'fx', midiNote: 70 },
};

export const KIT_LABELS: Record<Kit, string> = {
  amen: 'Amen break',
  grumpy: 'Grumpy',
};

/** Order and headings for the sound picker. */
export const FAMILY_LABELS: Record<SampleFamily, string> = {
  kick: 'kicks',
  snare: 'snares',
  hat: 'hats',
  crash: 'crashes',
  fx: 'effects',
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
