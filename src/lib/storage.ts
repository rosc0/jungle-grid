import { LEVEL_RANGE, MAX_BPM, MAX_STEPS, MAX_TRACKS, MIN_BPM, MIN_STEPS, PITCH_RANGE } from '../constants/limits.ts';
import { SAMPLES } from '../constants/samples.ts';
import { clamp } from './pattern.ts';
import type { Pattern, StepKind, Track } from '../types/sequencer.ts';

const STORAGE_KEY = 'jungle-grid:pattern:v1';
const KINDS: StepKind[] = ['off', 'hit', 'ghost', 'roll'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

// Not Object.hasOwn: older browsers lack it, and the error would discard the saved pattern.
const hasSample = (id: string) => Object.prototype.hasOwnProperty.call(SAMPLES, id);

const toNumber = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback;

const isFirstWithId = (track: Track, i: number, tracks: Track[]) =>
  tracks.findIndex(({ id }) => id === track.id) === i;

const parseTrack = (data: unknown): Track | null => {
  if (!isRecord(data) || typeof data.id !== 'string') return null;
  if (typeof data.sampleId !== 'string' || !hasSample(data.sampleId)) return null;
  const steps = Array.isArray(data.steps) ? data.steps : [];
  return {
    id: data.id,
    name: typeof data.name === 'string' ? data.name : SAMPLES[data.sampleId].label,
    sampleId: data.sampleId,
    steps: Array.from({ length: MAX_STEPS }, (_, i) => (KINDS.includes(steps[i]) ? steps[i] : 'off')),
    pitch: toNumber(data.pitch, PITCH_RANGE.min, PITCH_RANGE.max, 0),
    level: toNumber(data.level, LEVEL_RANGE.min, LEVEL_RANGE.max, 0),
    muted: data.muted === true,
    soloed: data.soloed === true,
    color:
      typeof data.color === 'string' && /^#[0-9a-f]{6}$/i.test(data.color) ? data.color : '#ffb02e',
  };
};

/** Check and repair untrusted data. Returns null if there is nothing usable in it. */
export const toPattern = (data: unknown): Pattern | null => {
  if (!isRecord(data) || !Array.isArray(data.tracks)) return null;
  const tracks = data.tracks
    .map(parseTrack)
    .filter((track): track is Track => track !== null)
    .filter(isFirstWithId)
    .slice(0, MAX_TRACKS);
  if (tracks.length === 0) return null;
  return {
    bpm: toNumber(data.bpm, MIN_BPM, MAX_BPM, 170),
    swing: toNumber(data.swing, 0, 100, 0),
    humanise: data.humanise === true,
    length: Math.round(toNumber(data.length, MIN_STEPS, MAX_STEPS, 16)),
    tracks,
  };
};

/** Rebuild a pattern from saved JSON. Returns null if there is nothing usable in it. */
export const parsePattern = (json: string): Pattern | null => {
  try {
    return toPattern(JSON.parse(json));
  } catch {
    return null;
  }
};

export const savePattern = (pattern: Pattern) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pattern));
  } catch {
    // Storage can be full or blocked (private browsing). The app works without it.
  }
};

export const loadPattern = (): Pattern | null => {
  try {
    const json = localStorage.getItem(STORAGE_KEY);
    return json ? parsePattern(json) : null;
  } catch {
    return null;
  }
};
