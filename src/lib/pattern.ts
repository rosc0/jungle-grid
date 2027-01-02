import { BASS_SOUNDS } from '../constants/bass.ts';
import { FILLS, FILL_STEPS } from '../constants/fills.ts';
import { KEYS_SOUNDS } from '../constants/keys.ts';
import { LEVEL_RANGE, MAX_BPM, MAX_STEPS, MAX_TRACKS, MIN_BPM, MIN_STEPS, PITCH_RANGE, STEPS_PER_BAR } from '../constants/limits.ts';
import { parseSteps } from '../constants/presets.ts';
import { SAMPLES, TRACK_COLORS } from '../constants/samples.ts';
import type { SampleFamily } from '../constants/samples.ts';
import type { BassNote, BassSound, KeysNote, KeysSound, Pattern, StepKind, SynthId, Track } from '../types/sequencer.ts';
import { cutNotes, paintNote, withoutNotes } from './synth.ts';

/** Every edit that can be made to a pattern. All of them can be undone. */
export type PatternAction =
  | { type: 'paint'; trackId: string; from: number; to: number; kind: StepKind }
  /** One note from start to end. Null rubs out. */
  | { type: 'paintNote'; synth: 'bass'; start: number; end: number; note: BassNote | null }
  | { type: 'paintNote'; synth: 'keys'; start: number; end: number; note: KeysNote | null }
  /** Changes a note and keeps its length */
  | { type: 'retune'; synth: 'bass'; step: number; note: BassNote }
  | { type: 'retune'; synth: 'keys'; step: number; note: KeysNote }
  | { type: 'updateSound'; synth: 'bass'; patch: Partial<BassSound> }
  | { type: 'updateSound'; synth: 'keys'; patch: Partial<KeysSound> }
  /** Turns every knob at once */
  | { type: 'chooseSound'; synth: SynthId; soundId: string }
  | { type: 'toggleSynthMute'; synth: SynthId }
  | { type: 'toggleSynthSolo'; synth: SynthId }
  | { type: 'updateTrack'; trackId: string; patch: Partial<Omit<Track, 'id' | 'steps'>> }
  | { type: 'toggleMute'; trackId: string }
  | { type: 'toggleSolo'; trackId: string }
  | { type: 'addTrack'; newId: string; sampleId: string }
  | { type: 'duplicateTrack'; trackId: string; newId: string }
  | { type: 'removeTrack'; trackId: string }
  | { type: 'updateSettings'; patch: Partial<Pick<Pattern, 'bpm' | 'swing' | 'humanise' | 'length'>> }
  | { type: 'repeat' }
  /** Takes out one bar, and moves the ones after it along */
  | { type: 'removeBar'; bar: number }
  /** Variants wrap around, so a counter that only goes up will do */
  | { type: 'fill'; bar: number; variant: number }
  | { type: 'clearSteps' }
  | { type: 'load'; pattern: Pattern };

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const emptySteps = (): StepKind[] => Array<StepKind>(MAX_STEPS).fill('off');

/** Mute always wins. If anything is soloed, only soloed tracks play. */
const audibility = ({ tracks, bass, keys }: Pattern) => {
  const anySolo = bass.soloed || keys.soloed || tracks.some((track) => track.soloed);
  return (row: { muted: boolean; soloed: boolean }) => !row.muted && (!anySolo || row.soloed);
};

export const audibleTracks = (pattern: Pattern): Track[] =>
  pattern.tracks.filter(audibility(pattern));

export const isSynthAudible = (pattern: Pattern, synth: SynthId) =>
  audibility(pattern)(pattern[synth]);

const tracksInFamily = (pattern: Pattern, family: SampleFamily) =>
  pattern.tracks.filter((track) => SAMPLES[track.sampleId].family === family);

/** Fills are built around the snare. */
export const canFill = (pattern: Pattern) => tracksInFamily(pattern, 'snare').length > 0;

const mapTrack = (pattern: Pattern, id: string, update: (track: Track) => Track): Pattern => ({
  ...pattern,
  tracks: pattern.tracks.map((track) => (track.id === id ? update(track) : track)),
});

// Mute and solo cancel each other, so nothing is ever both.
const toggleMute = <T extends { muted: boolean; soloed: boolean }>(row: T): T => ({
  ...row,
  muted: !row.muted,
  soloed: row.muted && row.soloed,
});

const toggleSolo = <T extends { muted: boolean; soloed: boolean }>(row: T): T => ({
  ...row,
  soloed: !row.soloed,
  muted: row.soloed && row.muted,
});

/** Edit one instrument. The action says which, and carries notes or knobs to match it. */
const editSynth = <Action extends { synth: SynthId }>(
  pattern: Pattern,
  action: Action,
  update: <Id extends SynthId>(
    synth: Pattern[Id],
    action: Extract<Action, { synth: Id }>
  ) => Pattern[Id]
): Pattern => ({
  ...pattern,
  [action.synth]: update(pattern[action.synth], action as never),
});

export const patternReducer = (pattern: Pattern, action: PatternAction): Pattern => {
  switch (action.type) {
    case 'paint': {
      const from = Math.min(action.from, action.to);
      const to = Math.max(action.from, action.to);
      return mapTrack(pattern, action.trackId, (track) => ({
        ...track,
        steps: track.steps.map((kind, i) => (i >= from && i <= to ? action.kind : kind)),
      }));
    }

    case 'paintNote':
      return editSynth(pattern, action, (synth, { start, end, note }) => ({
        ...synth,
        steps: paintNote(synth.steps, start, end, note),
      }));

    case 'retune':
      return editSynth(pattern, action, (synth, { step, note }) => ({
        ...synth,
        steps: synth.steps.map((current, i) => (i === step ? note : current)),
      }));

    case 'updateSound':
      return editSynth(pattern, action, (synth, { patch }) => ({
        ...synth,
        sound: { ...synth.sound, ...patch },
      }));

    case 'chooseSound': {
      const { soundId } = action;
      if (action.synth === 'bass') {
        const sound = { ...BASS_SOUNDS[soundId].sound };
        return { ...pattern, bass: { ...pattern.bass, sound, soundId } };
      }
      const sound = { ...KEYS_SOUNDS[soundId].sound };
      return { ...pattern, keys: { ...pattern.keys, sound, soundId } };
    }

    case 'toggleSynthMute':
      return { ...pattern, [action.synth]: toggleMute(pattern[action.synth]) };

    case 'toggleSynthSolo':
      return { ...pattern, [action.synth]: toggleSolo(pattern[action.synth]) };

    case 'updateTrack':
      return mapTrack(pattern, action.trackId, (track) => {
        const next = { ...track, ...action.patch };
        return {
          ...next,
          pitch: clamp(next.pitch, PITCH_RANGE.min, PITCH_RANGE.max),
          level: clamp(next.level, LEVEL_RANGE.min, LEVEL_RANGE.max),
        };
      });

    case 'toggleMute':
      return mapTrack(pattern, action.trackId, toggleMute);

    case 'toggleSolo':
      return mapTrack(pattern, action.trackId, toggleSolo);

    case 'addTrack': {
      if (pattern.tracks.length >= MAX_TRACKS) return pattern;
      const track: Track = {
        id: action.newId,
        name: SAMPLES[action.sampleId].label,
        sampleId: action.sampleId,
        steps: emptySteps(),
        pitch: 0,
        level: 0,
        muted: false,
        soloed: false,
        color: TRACK_COLORS[pattern.tracks.length % TRACK_COLORS.length],
      };
      return { ...pattern, tracks: [...pattern.tracks, track] };
    }

    case 'duplicateTrack': {
      const index = pattern.tracks.findIndex((track) => track.id === action.trackId);
      if (index === -1 || pattern.tracks.length >= MAX_TRACKS) return pattern;
      const source = pattern.tracks[index];
      const copy: Track = {
        ...source,
        id: action.newId,
        name: `${source.name.replace(/ copy$/, '')} copy`,
        steps: [...source.steps],
      };
      const tracks = [...pattern.tracks];
      tracks.splice(index + 1, 0, copy);
      return { ...pattern, tracks };
    }

    case 'removeTrack':
      if (pattern.tracks.length <= 1) return pattern;
      return { ...pattern, tracks: pattern.tracks.filter((track) => track.id !== action.trackId) };

    case 'updateSettings': {
      const next = { ...pattern, ...action.patch };
      return {
        ...next,
        bpm: clamp(next.bpm, MIN_BPM, MAX_BPM),
        swing: clamp(next.swing, 0, 100),
        length: clamp(next.length, MIN_STEPS, MAX_STEPS),
      };
    }

    // Double the length and copy the first half into the second, ready for a variation.
    case 'repeat': {
      const { length } = pattern;
      if (length * 2 > MAX_STEPS) return pattern;
      const copyOver = <T>(steps: T[]) =>
        steps.map((step, i) => (i >= length && i < length * 2 ? steps[i - length] : step));
      return {
        ...pattern,
        length: length * 2,
        tracks: pattern.tracks.map((track) => ({ ...track, steps: copyOver(track.steps) })),
        bass: { ...pattern.bass, steps: copyOver(pattern.bass.steps) },
        keys: { ...pattern.keys, steps: copyOver(pattern.keys.steps) },
      };
    }

    case 'removeBar': {
      const start = action.bar * STEPS_PER_BAR;
      const count = Math.min(STEPS_PER_BAR, pattern.length - start);
      if (start < 0 || count <= 0 || pattern.length <= STEPS_PER_BAR) return pattern;
      return {
        ...pattern,
        length: pattern.length - count,
        tracks: pattern.tracks.map((track) => ({
          ...track,
          steps: [
            ...track.steps.slice(0, start),
            ...track.steps.slice(start + count),
            ...emptySteps().slice(0, count),
          ],
        })),
        bass: { ...pattern.bass, steps: cutNotes(pattern.bass.steps, start, count) },
        keys: { ...pattern.keys, steps: cutNotes(pattern.keys.steps, start, count) },
      };
    }

    case 'fill': {
      if (!canFill(pattern)) return pattern;
      const fill = FILLS[action.variant % FILLS.length];
      const barStart = action.bar * STEPS_PER_BAR;
      const end = Math.min(barStart + STEPS_PER_BAR, pattern.length);
      const start = Math.max(barStart, end - FILL_STEPS);
      // In a short bar, play the end of the fill.
      const skipped = FILL_STEPS - (end - start);

      const [kick] = tracksInFamily(pattern, 'kick');
      const [snare, alt] = tracksInFamily(pattern, 'snare');
      const parts = new Map<string | undefined, StepKind[]>([
        [kick?.id, parseSteps(fill.kick)],
        [snare.id, parseSteps(fill.snare)],
        [alt?.id, parseSteps(fill.alt)],
      ]);
      return {
        ...pattern,
        tracks: pattern.tracks.map((track) => {
          const { family } = SAMPLES[track.sampleId];
          if (family !== 'kick' && family !== 'snare') return track;
          const part = parts.get(track.id) ?? emptySteps();
          return {
            ...track,
            steps: track.steps.map((kind, i) =>
              i >= start && i < end ? part[i - start + skipped] : kind
            ),
          };
        }),
      };
    }

    case 'clearSteps':
      return {
        ...pattern,
        tracks: pattern.tracks.map((track) => ({ ...track, steps: emptySteps() })),
        bass: withoutNotes(pattern.bass),
        keys: withoutNotes(pattern.keys),
        beatId: null,
      };

    case 'load':
      return action.pattern;
  }
};
