import { createBass, createKeys, parseBassLine, parseKeysLine } from '../lib/synth.ts';
import { BASS_SOUNDS } from './bass.ts';
import { KEYS_SOUNDS } from './keys.ts';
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
  /** Swap any of the starting sounds for others in SAMPLES */
  sounds?: Partial<Record<KitId, string>>;
  /** Note names, "-" holds, "." is silent, and "~" slides into the note */
  bass?: { line: string; sound: keyof typeof BASS_SOUNDS };
  /** The same, but a chord goes after the note: "F3:min9" */
  keys?: { line: string; sound: keyof typeof KEYS_SOUNDS };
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
  reeseRoller: {
    name: 'Reese roller',
    bpm: 174,
    swing: 0,
    length: 32,
    steps: {
      kick: 'x... .... ..x. ....  x... .... ..x. ..o.',
      snare: '.... x... .... x...  .... x... .... x...',
      ghost: '...o ..o. .... ..o.  ...o ..o. .o.. ....',
      hat: 'x.x. x.x. x.x. x.x.  x.x. x.x. x.x. x.x.',
      'hat-alt': '.o.o .o.o .o.o .o.r  .o.o .o.o .o.o ....',
    },
    bass: {
      sound: 'reese',
      line: `F1 - - - - - . . F1 - ~G#1 - - - ~G1 -
             F1 - - - - - . . C1 - - - ~D#1 - - .`,
    },
  },
  neuroStepper: {
    name: 'Neuro stepper',
    bpm: 172,
    swing: 0,
    length: 32,
    steps: {
      kick: 'x... .... .... ..x.  ..x. .... ..x. ....',
      snare: '.... x... .... x...  .... x... .... x..o',
      hat: 'x.o. x.o. x.o. x.o.  x.o. x.o. x.r. x.o.',
      crash: 'x... .... .... ....  .... .... .... ....',
    },
    bass: {
      sound: 'neuro',
      line: `F1 - . F1 . . F2 . F1 - - ~G#1 . F1 . .
             F1 - . D#1 - . F1 . C1 - ~C2 - . F1 ~F2 .`,
    },
  },
  grumpyStepper: {
    name: 'Grumpy stepper',
    bpm: 174,
    swing: 0,
    length: 32,
    steps: {
      kick: 'x... .... ..x. ....  x..x .... ..x. ....',
      snare: '.... x... .... x...  .... x... .... x...',
      'snare-alt': '.... .... .... ...o  .... .... .... ..xr',
      ghost: '.... ...o .o.. ....  .... ...o .o.. ....',
      hat: 'x.x. x.x. x.x. x.x.  x.x. x.x. x.x. x...',
      'hat-alt': '.o.o .o.o .o.o .o.o  .o.o .o.o .o.r ....',
      'open-hat': '.... .... .... ..x.  .... .... .... ....',
      crash: 'x... .... .... ....  .... .... .... ....',
    },
    sounds: {
      kick: 'grumpyStomp',
      snare: 'grumpyCrack',
      'snare-alt': 'grumpyTrashcan',
      ghost: 'grumpySlap',
      hat: 'grumpyRust',
      'hat-alt': 'grumpyTick',
      'open-hat': 'grumpyOpenRust',
      crash: 'grumpyTrashCrash',
    },
    bass: {
      sound: 'growl',
      line: `F1 - - . . . F1 . ~G#1 - . F1 - . . .
             F1 - . C2 . . D#1 - - . ~F1 - - . . .`,
    },
  },
  deepJungle: {
    name: 'Deep jungle',
    bpm: 166,
    swing: 10,
    length: 64,
    steps: {
      kick: `x.x. .... ..x. ....  x.x. .... ..x. ....
             x.x. .... ..xx ....  x... ..x. ..x. ....`,
      snare: `.... x... .... x...  .... x... .... ..x.
              .... x... .... x...  .... x... .... x..r`,
      ghost: `.... ...o .o.. ...o  .... ...o .o.. ....
              .... ...o .o.. ...o  .... ...o .o.. ....`,
      hat: `x.x. x.x. x.x. x.x.  x.x. x.x. x.x. x.x.
            x.x. x.x. x.x. x.x.  x.x. x.x. x.x. x...`,
      crash: `x... .... .... ....  .... .... .... ....
              .... .... .... ....  .... .... .... ....`,
    },
    bass: {
      sound: 'deep',
      line: `F1 - - - - - . . . . F1 - - - . .
             C#1 - - - - - . . . . C#1 - - - . .
             D#1 - - - - - . . . . D#1 - - - . .
             C1 - - - - - . . ~D#1 - - - ~E1 - - -`,
    },
    keys: {
      sound: 'deep',
      line: `F3:min9 - - - - - - - . . C5 - G#4 - - -
             C#3:maj9 - - - - - - - . . G#4 - F4 - - -
             D#3:maj9 - - - - - - - . . A#4 - G4 - - -
             C3:min9 - - - - - - - D#5 - D5 - A#4 - G4 -`,
    },
  },
  slowRoller: {
    name: 'Slow roller',
    bpm: 172,
    swing: 0,
    length: 64,
    steps: {
      kick: `x... .... ..x. ....  x... .... ..x. ....
             x... .... ..x. ....  x... .... ..x. .x..`,
      snare: `.... x... .... x...  .... x... .... x...
              .... x... .... x...  .... x... .... x..x`,
      ghost: `.... ...o .o.. ....  .... ...o .o.. ..o.
              .... ...o .o.. ....  .... ...o .o.. ....`,
      hat: `x.o. x.o. x.o. x.o.  x.o. x.o. x.o. x.o.
            x.o. x.o. x.o. x.o.  x.o. x.o. x.o. x...`,
      crash: `x... .... .... ....  .... .... .... ....
              .... .... .... ....  .... .... .... ....`,
    },
    // One note lasts nearly two bars, so the Reese has time to churn.
    bass: {
      sound: 'reese',
      line: `E1 - - - - - - - - - - - - - - -
             - - - - - - - - - - - - . . . .
             G1 - - - - - - - - - - - - - - -
             ~D1 - - - - - - - - - - - ~D#1 - - -`,
    },
    keys: {
      sound: 'glass',
      line: `. . . . . . . . . . . . . . . .
             . . . . . . . . B4 - . G4 - - . .
             . . . . . . . . . . . . . . . .
             . . . . . . . . A4 - . F#4 - - . .`,
    },
  },
  midnightRain: {
    name: 'Midnight rain',
    bpm: 165,
    swing: 15,
    length: 64,
    steps: {
      kick: `x.x. .... ..x. ....  x.x. .... ..xx ....
             x.x. .... ..x. ....  x... ..x. ..x. ....`,
      snare: `.... x... .... x...  .... x... .... ..x.
              .... x... .... x...  .... x... .... x...`,
      ghost: `...o ...o .o.. ...o  ...o ...o .o.. ....
              ...o ...o .o.. ...o  ...o ...o .o.. ..oo`,
      hat: `x.x. x.x. x.x. x.x.  x.x. x.x. x.x. x.x.
            x.x. x.x. x.x. x.x.  x.x. x.x. x.x. x.x.`,
      'hat-alt': `.o.o .o.o .o.o .o.r  .o.o .o.o .o.o .o.r
                  .o.o .o.o .o.o .o.r  .o.o .o.o .o.o .r.r`,
    },
    bass: {
      sound: 'foghorn',
      line: `A1 - - - - - - - - - - - - - - -
             - - - - - - - - - - . . . . . .
             F1 - - - - - - - - - - - - - . .
             ~G1 - - - - - - - - - - - ~G#1 - - -`,
    },
    keys: {
      sound: 'deep',
      line: `A3:min9 - - - - - - - - - - - . . . .
             . . . . E5 - - C5 - - B4 - - - - -
             F3:maj9 - - - - - - - - - - - . . . .
             G3:sus - - - - - - - D5 - - B4 - - - -`,
    },
  },
  liquidSunrise: {
    name: 'Liquid sunrise',
    bpm: 174,
    swing: 0,
    length: 64,
    steps: {
      kick: `x... .... ..x. ....  x... .... ..x. ....
             x... .... ..x. ....  x... .... ..x. ....`,
      snare: `.... x... .... x...  .... x... .... x...
              .... x... .... x...  .... x... .... x...`,
      ghost: `.... .... .o.. ...o  .... .... .o.. ....
              .... .... .o.. ...o  .... .... .o.. ..oo`,
      hat: `..x. ..x. ..x. ..x.  ..x. ..x. ..x. ..x.
            ..x. ..x. ..x. ..x.  ..x. ..x. ..x. ..x.`,
      'hat-alt': `o... o..o o... o..o  o... o..o o... o..o
                  o... o..o o... o..o  o... o..o o... o...`,
      crash: `x... .... .... ....  .... .... .... ....
              .... .... .... ....  .... .... .... ....`,
    },
    bass: {
      sound: 'deep',
      line: `G1 - - - - - - - - - . . G1 - - .
             F#1 - - - - - - - - - . . F#1 - ~A1 -
             B1 - - - - - - - - - . . B1 - - .
             A1 - - - - - - - - - . . ~E1 - ~F#1 -`,
    },
    keys: {
      sound: 'suitcase',
      line: `G3:maj9 - - - - - . . D5 - B4 - A4 - - -
             F#3:min7 - - - - - . . C#5 - A4 - E4 - - -
             B3:min9 - - - - - . . F#5 - D5 - C#5 - - -
             A3:sus - - - - - . . E5 - - D5 - B4 - -`,
    },
  },
  halftimeMonster: {
    name: 'Halftime monster',
    bpm: 172,
    swing: 0,
    length: 64,
    steps: {
      kick: `x... .... .... ..x.  ..x. .... .... ....
             x... .... .... ..x.  ..x. ..x. .... ....`,
      snare: `.... .... x... ....  .... .... x... ....
              .... .... x... ....  .... .... x... ....`,
      'snare-alt': `.... .... .... ....  .... .... .... ..o.
                    .... .... .... ....  .... .... .... x.rr`,
      hat: `x.o. x.o. x.o. x.r.  x.o. x.o. x.o. x.o.
            x.o. x.o. x.o. x.r.  x.o. x.o. x.o. ....`,
      'open-hat': `.... .... .... ....  .... ..x. .... ....
                   .... .... .... ....  .... ..x. .... ....`,
      crash: `x... .... .... ....  .... .... .... ....
              .... .... .... ....  .... .... .... ....`,
    },
    sounds: {
      kick: 'grumpyBoulder',
      snare: 'grumpyGatedSnare',
      'snare-alt': 'grumpyCrunchSnare',
      hat: 'grumpyGritHat',
      'open-hat': 'grumpyOpenRust',
      crash: 'grumpyTrashCrash',
    },
    bass: {
      sound: 'neuro',
      line: `F1 - - - - - - - - - - - ~F#1 - - -
             ~F1 - - - - - - - . . . . C2 - ~B1 -
             F1 - - - - - - - - - - - ~G#1 - - -
             ~E1 - - - - - - - - - - - . . . .`,
    },
  },
  tearOut: {
    name: 'Amen tear-out',
    bpm: 170,
    swing: 5,
    length: 32,
    steps: {
      kick: 'x.x. .... ..xx ..x.  ..x. .... x... ....',
      snare: '.... x..x .x.. x..x  .x.. x... .x.. xxrr',
      'snare-alt': '.... .... .... .x..  .... ..x. ...x ....',
      ghost: '.... ..o. o... ....  o..o ...o o.o. ....',
      hat: 'x.x. x.x. x.x. x.x.  x.x. x.x. x.x. ....',
      crash: 'x... .... .... ....  .... .... x... ....',
    },
    bass: {
      sound: 'growl',
      line: `F1 - - . . . F1 . . . ~G#1 - - . F1 .
             D#1 - - . . . D#1 . C1 - - - . . . .`,
    },
    keys: {
      sound: 'stab',
      line: `F4:min7 . . F4:min7 . . . . . . F4:min7 . . . . .
             D#4:min7 . . D#4:min7 . . . . . . . . . . . .`,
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
  const { bpm, swing, length, steps, sounds, bass, keys } = PRESETS[presetId] ?? PRESETS[DEFAULT_PRESET];
  const tracks: Track[] = KIT.map((track, i) => ({
    ...track,
    sampleId: sounds?.[track.id] ?? track.sampleId,
    steps: parseSteps(steps[track.id]),
    pitch: 0,
    level: 0,
    muted: false,
    soloed: false,
    color: TRACK_COLORS[i],
  }));
  return {
    bpm,
    swing,
    humanise: false,
    length,
    tracks,
    bass: createBass(parseBassLine(bass?.line), bass && BASS_SOUNDS[bass.sound].sound),
    keys: createKeys(parseKeysLine(keys?.line), keys && KEYS_SOUNDS[keys.sound].sound),
  };
};
