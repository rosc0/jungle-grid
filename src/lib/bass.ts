import { BASS_KNOBS, BASS_KNOB_IDS, DEFAULT_BASS_SOUND, NOTE_COUNT, NOTE_NAMES } from '../constants/bass.ts';
import { MAX_STEPS } from '../constants/limits.ts';
import type { Bass, BassNote, BassSound, BassStep } from '../types/sequencer.ts';

export const isNote = (step: BassStep): step is BassNote => typeof step === 'object';

export const emptyBassSteps = (): BassStep[] => Array<BassStep>(MAX_STEPS).fill('off');

export const createBass = (steps = emptyBassSteps(), sound = DEFAULT_BASS_SOUND): Bass => ({
  steps,
  sound: { ...sound },
  muted: false,
  soloed: false,
});

/** "F#1" and so on */
export const noteName = (note: number) =>
  `${NOTE_NAMES[note % NOTE_NAMES.length]}${Math.floor(note / NOTE_NAMES.length) + 1}`;

/** Turn holds with no note to carry on into silence. */
const dropLooseHolds = (steps: BassStep[]): BassStep[] => {
  let previous: BassStep = 'off';
  return steps.map((step) => {
    previous = step === 'hold' && previous === 'off' ? 'off' : step;
    return previous;
  });
};

/** Write one note from start to end, replacing whatever was there. Null rubs out instead. */
export const paintBass = (steps: BassStep[], start: number, end: number, note: BassNote | null) => {
  const next = [...steps];
  for (let i = start; i <= end; i++) next[i] = note ? 'hold' : 'off';
  if (note) next[start] = note;
  // What's left of a note that was cut short shouldn't make this one longer.
  for (let i = end + 1; next[i] === 'hold'; i++) next[i] = 'off';
  return dropLooseHolds(next);
};

/**
 * Read a bass line: note names, "-" to hold, "." for silence, and "~" before a note to
 * slide into it. Spaces separate the steps.
 */
export const parseBassLine = (line = ''): BassStep[] => {
  const steps = line
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word): BassStep => {
      if (word === '-') return 'hold';
      const match = word.match(/^(~?)([A-G]#?)([1-3])$/);
      if (!match) return 'off';
      const [, slide, name, octave] = match;
      const note = NOTE_NAMES.indexOf(name) + (Number(octave) - 1) * NOTE_NAMES.length;
      return { note, slide: slide !== '' };
    });
  return emptyBassSteps().map((off, i) => steps[i] ?? off);
};

const clampKnob = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.round(Math.min(max, Math.max(min, value)))
    : fallback;

/** Check and repair untrusted knob values. */
export const toBassSound = (data: Partial<Record<string, unknown>>): BassSound => {
  const sound = { ...DEFAULT_BASS_SOUND };
  for (const id of BASS_KNOB_IDS) {
    const { min, max } = BASS_KNOBS[id];
    sound[id] = clampKnob(data[id], min, max, sound[id]);
  }
  return sound;
};

/** Check and repair untrusted steps. */
export const toBassSteps = (data: unknown): BassStep[] => {
  const list: unknown[] = Array.isArray(data) ? data : [];
  return dropLooseHolds(
    emptyBassSteps().map((off, i) => {
      const step = list[i];
      if (step === 'hold') return step;
      if (typeof step !== 'object' || step === null || !('note' in step)) return off;
      const { note } = step;
      if (!Number.isInteger(note) || Number(note) < 0 || Number(note) >= NOTE_COUNT) return off;
      return { note: Number(note), slide: 'slide' in step && step.slide === true };
    })
  );
};
