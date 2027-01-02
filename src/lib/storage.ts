import { LEVEL_RANGE, MAX_BPM, MAX_ENTRIES, MAX_NAME_LENGTH, MAX_PARTS, MAX_STEPS, MAX_TIMES, MAX_TRACKS, MIN_BPM, MIN_STEPS, PITCH_RANGE } from '../constants/limits.ts';
import { SAMPLES } from '../constants/samples.ts';
import { createBass, toBassSound, toBassSteps } from './bass.ts';
import { clamp } from './pattern.ts';
import { createSong, matchKit } from './song.ts';
import type { Bass, Part, Pattern, Song, StepKind, Track } from '../types/sequencer.ts';

const SONG_KEY = 'jungle-grid:song:v1';
/** Where beats were saved before there were songs. Only read, and never changed. */
const OLD_PATTERN_KEY = 'jungle-grid:pattern:v1';
const KINDS: StepKind[] = ['off', 'hit', 'ghost', 'roll'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

// Not Object.hasOwn: older browsers lack it, and the error would discard the saved pattern.
const hasSample = (id: string) => Object.prototype.hasOwnProperty.call(SAMPLES, id);

const toNumber = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback;

const isFirstWithId = <T extends { id: string }>(item: T, i: number, items: T[]) =>
  items.findIndex(({ id }) => id === item.id) === i;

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

const parseBass = (data: unknown): Bass => {
  if (!isRecord(data)) return createBass();
  return {
    steps: toBassSteps(data.steps),
    sound: toBassSound(isRecord(data.sound) ? data.sound : {}),
    muted: data.muted === true,
    soloed: data.soloed === true,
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
    bass: parseBass(data.bass),
  };
};

const parsePart = (data: unknown): Part | null => {
  if (!isRecord(data) || typeof data.id !== 'string') return null;
  const pattern = toPattern(data.pattern);
  if (!pattern) return null;
  const name = typeof data.name === 'string' ? data.name.slice(0, MAX_NAME_LENGTH) : 'Part';
  return { id: data.id, name, pattern };
};

/** Check and repair a whole song. Returns null if there is nothing usable in it. */
export const toSong = (data: unknown): Song | null => {
  if (!isRecord(data) || !Array.isArray(data.parts)) return null;
  const parts = data.parts
    .map(parsePart)
    .filter((part): part is Part => part !== null)
    .filter(isFirstWithId)
    .slice(0, MAX_PARTS);
  if (parts.length === 0) return null;

  const order = (Array.isArray(data.order) ? data.order : [])
    .filter(isRecord)
    .filter(({ id, partId }) => typeof id === 'string' && parts.some((part) => part.id === partId))
    .map(({ id, partId, times }) => ({
      id: String(id),
      partId: String(partId),
      times: Math.round(toNumber(times, 1, MAX_TIMES, 1)),
    }))
    .filter(isFirstWithId)
    .slice(0, MAX_ENTRIES);

  const [first] = parts;
  return {
    // Parts are meant to share a kit, so make sure that they do.
    parts: parts.map((part) =>
      part === first ? part : { ...part, pattern: matchKit(part.pattern, first.pattern) }
    ),
    activeId: parts.find(({ id }) => id === data.activeId)?.id ?? first.id,
    order: order.length > 0 ? order : [{ id: 'entry-a', partId: first.id, times: 1 }],
  };
};

const parseJson = (json: string | null): unknown => {
  try {
    return JSON.parse(json ?? 'null');
  } catch {
    return null;
  }
};

export const saveSong = (song: Song) => {
  try {
    localStorage.setItem(SONG_KEY, JSON.stringify(song));
  } catch {
    // Storage can be full or blocked (private browsing). The app works without it.
  }
};

/** The saved song, or a beat saved by an earlier version as the first part of a new one. */
export const loadSong = (): Song | null => {
  try {
    const song = toSong(parseJson(localStorage.getItem(SONG_KEY)));
    if (song) return song;
    const pattern = toPattern(parseJson(localStorage.getItem(OLD_PATTERN_KEY)));
    return pattern && createSong(pattern);
  } catch {
    return null;
  }
};
