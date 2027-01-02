import { BASS_KNOBS, BASS_SOUNDS, DEFAULT_BASS_SOUND, NOTE_COUNT, NOTE_NAMES } from '../constants/bass.ts';
import type { KnobSpec } from '../constants/bass.ts';
import { CHORDS, DEFAULT_KEYS_SOUND, KEYS_KNOBS, KEYS_SOUNDS } from '../constants/keys.ts';
import { MAX_STEPS } from '../constants/limits.ts';
import { isEqual } from './isEqual.ts';
import type { Bass, BassNote, BassStep, Chord, Keys, KeysNote, KeysStep, NoteStep } from '../types/sequencer.ts';

export const isNote = <Note extends object>(step: NoteStep<Note>): step is Note =>
  typeof step === 'object';

const emptySteps = <Note>(): NoteStep<Note>[] => Array<NoteStep<Note>>(MAX_STEPS).fill('off');

/** The same instrument with nothing to play */
export const withoutNotes = <T extends Bass | Keys>(synth: T): T => ({
  ...synth,
  steps: emptySteps(),
});

export const createBass = (steps: BassStep[] = emptySteps(), soundId = 'reese'): Bass => ({
  steps,
  sound: { ...BASS_SOUNDS[soundId].sound },
  soundId,
  muted: false,
  soloed: false,
});

export const createKeys = (steps: KeysStep[] = emptySteps(), soundId = 'suitcase'): Keys => ({
  steps,
  sound: { ...KEYS_SOUNDS[soundId].sound },
  soundId,
  muted: false,
  soloed: false,
});

/** "F#1" and so on. The first octave is 1 for the bass and 3 for the keys. */
export const noteName = (note: number, firstOctave: number) =>
  `${NOTE_NAMES[note % NOTE_NAMES.length]}${Math.floor(note / NOTE_NAMES.length) + firstOctave}`;

/** Turn holds with no note to carry on into silence. */
const dropLooseHolds = <Note>(steps: NoteStep<Note>[]): NoteStep<Note>[] => {
  let previous: NoteStep<Note> = 'off';
  return steps.map((step) => {
    previous = step === 'hold' && previous === 'off' ? 'off' : step;
    return previous;
  });
};

/** Write one note from start to end, replacing whatever was there. Null rubs out instead. */
export const paintNote = <Note>(
  steps: NoteStep<Note>[],
  start: number,
  end: number,
  note: Note | null
) => {
  const next = [...steps];
  for (let i = start; i <= end; i++) next[i] = note ? 'hold' : 'off';
  if (note) next[start] = note;
  // What's left of a note that was cut short shouldn't make this one longer.
  for (let i = end + 1; next[i] === 'hold'; i++) next[i] = 'off';
  return dropLooseHolds(next);
};

/** Take out some steps and close the gap. */
export const cutNotes = <Note>(steps: NoteStep<Note>[], start: number, count: number) =>
  dropLooseHolds([...steps.slice(0, start), ...steps.slice(start + count), ...emptySteps<Note>().slice(0, count)]);

// --- Reading the notation used by presets ------------------------------------

/** Spaces separate the steps, "-" holds and "." is silent. */
const parseLine = <Note>(line: string, parseNote: (word: string) => Note | null): NoteStep<Note>[] => {
  const words = line.trim().split(/\s+/);
  return emptySteps<Note>().map((off, i) => {
    const word = words[i];
    if (word === '-') return 'hold';
    return (word && parseNote(word)) || off;
  });
};

const parseNoteName = (name: string, firstOctave: number) => {
  const match = name.match(/^([A-G]#?)(\d)$/);
  if (!match) return null;
  return NOTE_NAMES.indexOf(match[1]) + (Number(match[2]) - firstOctave) * NOTE_NAMES.length;
};

/** "F1", or "~F1" to slide into it */
export const parseBassLine = (line = '') =>
  parseLine<BassNote>(line, (word) => {
    const note = parseNoteName(word.replace('~', ''), 1);
    return note === null ? null : { note, slide: word.startsWith('~') };
  });

/** "F3" for a single note, or "F3:min9" for a chord */
export const parseKeysLine = (line = '') =>
  parseLine<KeysNote>(line, (word) => {
    const [name, chord = 'single'] = word.split(':');
    const note = parseNoteName(name, 3);
    return note === null || !isChord(chord) ? null : { note, chord };
  });

// --- Checking untrusted data -------------------------------------------------

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isChord = (value: unknown): value is Chord =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(CHORDS, value);

const toSound = <Knob extends string>(
  data: unknown,
  knobs: Record<Knob, KnobSpec>,
  defaults: Record<Knob, number>
): Record<Knob, number> => {
  const sound = { ...defaults };
  if (!isRecord(data)) return sound;
  for (const id of Object.keys(knobs) as Knob[]) {
    const value = data[id];
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    sound[id] = Math.round(Math.min(knobs[id].max, Math.max(knobs[id].min, value)));
  }
  return sound;
};

const toSteps = <Note>(data: unknown, toNote: (note: number, step: Record<string, unknown>) => Note) => {
  const list: unknown[] = Array.isArray(data) ? data : [];
  return dropLooseHolds(
    emptySteps<Note>().map((off, i) => {
      const step = list[i];
      if (step === 'hold') return step;
      if (!isRecord(step)) return off;
      const note = Number(step.note);
      if (!Number.isInteger(note) || note < 0 || note >= NOTE_COUNT) return off;
      return toNote(note, step);
    })
  );
};

const toSwitches = (data: Record<string, unknown>) => ({
  muted: data.muted === true,
  soloed: data.soloed === true,
});

/** Beats saved before this was remembered are recognised by their knobs. */
const toSoundId = (id: unknown, sound: object, sounds: Record<string, { sound: object }>) =>
  Object.keys(sounds).find((known) => known === id) ??
  Object.keys(sounds).find((known) => isEqual(sounds[known].sound, sound)) ??
  null;

export const toBass = (data: unknown): Bass => {
  if (!isRecord(data)) return createBass();
  const sound = toSound(data.sound, BASS_KNOBS, DEFAULT_BASS_SOUND);
  return {
    steps: toSteps(data.steps, (note, { slide }) => ({ note, slide: slide === true })),
    sound,
    soundId: toSoundId(data.soundId, sound, BASS_SOUNDS),
    ...toSwitches(data),
  };
};

export const toKeys = (data: unknown): Keys => {
  if (!isRecord(data)) return createKeys();
  const sound = toSound(data.sound, KEYS_KNOBS, DEFAULT_KEYS_SOUND);
  return {
    steps: toSteps(data.steps, (note, { chord }) => ({ note, chord: isChord(chord) ? chord : 'single' })),
    sound,
    soundId: toSoundId(data.soundId, sound, KEYS_SOUNDS),
    ...toSwitches(data),
  };
};
