import { MAX_STEPS } from './limits.ts';
import { TRACK_COLORS } from './samples.ts';
import type { Pattern, StepKind, Track } from '../types/sequencer.ts';

/** The starting kit, in the order the tracks appear. */
const KIT = [
  { id: 'kick', name: 'Kick', sampleId: 'kick1' },
  { id: 'snare', name: 'Snare', sampleId: 'snare1' },
  { id: 'snare-alt', name: 'Snare alt', sampleId: 'snare2' },
  { id: 'ghost', name: 'Ghost', sampleId: 'semiSnare2' },
  { id: 'hat', name: 'Hat', sampleId: 'closedHat1' },
  { id: 'hat-alt', name: 'Hat alt', sampleId: 'closedHat2' },
  { id: 'open-hat', name: 'Open hat', sampleId: 'openHat' },
  { id: 'crash', name: 'Crash', sampleId: 'crash' },
] as const;

type KitId = (typeof KIT)[number]['id'];

interface Preset {
  name: string;
  bpm: number;
  swing: number;
  length: number;
  /**
   * One character per step: x = hit, o = ghost, r = roll, . = off.
   * Spaces are ignored, so steps can be grouped into beats.
   */
  steps: Partial<Record<KitId, string>>;
}

const SYMBOLS: Record<string, StepKind> = { x: 'hit', o: 'ghost', r: 'roll' };

/** Turn "x..o" notation into a full-length step array. */
export const parseSteps = (notation = ''): StepKind[] => {
  const symbols = notation.replace(/\s/g, '');
  return Array.from({ length: MAX_STEPS }, (_, i) => SYMBOLS[symbols[i]] ?? 'off');
};

export const PRESETS: Record<string, Preset> = {
  breakbeat: {
    name: 'Chopped break',
    bpm: 168,
    swing: 10,
    length: 32,
    steps: {
      kick: 'x.x. .... ..xx ....  x.x. .... ..x. ....',
      snare: '.... x... .... x...  .... x... .... ..x.',
      'snare-alt': '.... .... .... ....  .... .... .... r...',
      ghost: '.... ...o .o.. ...o  .... ...o .o.. ....',
      hat: 'x.x. x.x. x.x. x.x.  x.x. x.x. x... x.x.',
      'open-hat': '.... .... .... ....  .... .... ..x. ....',
      crash: 'x... .... .... ....  .... .... .... ....',
    },
  },
  twoStep: {
    name: 'Two-step roller',
    bpm: 174,
    swing: 0,
    length: 16,
    steps: {
      kick: 'x... .... ..x. ....',
      snare: '.... x... .... x...',
      ghost: '...o ..o. .... ..o.',
      hat: 'x.x. x.x. x.x. x.x.',
      'hat-alt': '.o.o .o.o .o.o .o.r',
    },
  },
  halfTime: {
    name: 'Half-time',
    bpm: 170,
    swing: 20,
    length: 32,
    steps: {
      kick: 'x..x .... .... ..x.  x... ..x. .... ....',
      snare: '.... .... x... ....  .... .... x... ....',
      ghost: '.... ..o. .... .o..  .... .... ...o ..o.',
      hat: 'x.o. x.o. x.r. x.o.  x.o. x.r. x.o. x.r.',
      'open-hat': '.... .... .... ....  .... .... .... ..x.',
      crash: 'x... .... .... ....  .... .... .... ....',
    },
  },
  snareRush: {
    name: 'Snare rush',
    bpm: 172,
    swing: 0,
    length: 32,
    steps: {
      kick: 'x... ..x. ..x. ....  x... ..x. .... ....',
      snare: '.... x..x .... x...  .... x... x.x. rrrr',
      'snare-alt': '.... .... .x.. ..x.  .... ...x .x.x ....',
      hat: 'x.x. x.x. x.x. x.x.  x.x. x.x. .... ....',
      'hat-alt': '.... .... .... ..r.  .... .... .... ....',
      crash: 'x... .... .... ....  .... .... .... ....',
    },
  },
  empty: { name: 'Empty grid', bpm: 170, swing: 0, length: 16, steps: {} },
};

export const DEFAULT_PRESET = 'breakbeat';

/** Build a fresh pattern from a preset. */
export const createPattern = (presetId: string = DEFAULT_PRESET): Pattern => {
  const { bpm, swing, length, steps } = PRESETS[presetId] ?? PRESETS[DEFAULT_PRESET];
  const tracks: Track[] = KIT.map((track, i) => ({
    ...track,
    steps: parseSteps(steps[track.id]),
    pitch: 0,
    level: 0,
    muted: false,
    soloed: false,
    color: TRACK_COLORS[i],
  }));
  return { bpm, swing, humanise: false, length, tracks };
};
