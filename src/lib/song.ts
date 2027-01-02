import { MAX_ENTRIES, MAX_PARTS, MAX_TIMES, MAX_TRACKS } from '../constants/limits.ts';
import { createPattern } from '../constants/presets.ts';
import type { Part, Pattern, Song, SongEntry } from '../types/sequencer.ts';
import { isEqual } from './isEqual.ts';
import { clamp, emptySteps, patternReducer } from './pattern.ts';
import type { PatternAction } from './pattern.ts';

/** Every edit that can be made to a song. Pattern edits apply to the part on screen. */
export type SongAction =
  | PatternAction
  | { type: 'selectPart'; partId: string }
  /** Copies the part on screen, ready for a variation */
  | { type: 'addPart'; partId: string; entryId: string }
  | { type: 'renamePart'; name: string }
  | { type: 'removePart' }
  | { type: 'addEntry'; entryId: string }
  | { type: 'setTimes'; entryId: string; times: number }
  | { type: 'moveEntry'; entryId: string; by: -1 | 1 }
  | { type: 'removeEntry'; entryId: string };

/** What the engine and MIDI export play: patterns in order, each repeated. */
export interface Section {
  partId: string;
  pattern: Pattern;
  times: number;
}

export const createSong = (pattern: Pattern): Song => ({
  parts: [{ id: 'part-a', name: 'A', pattern }],
  activeId: 'part-a',
  order: [{ id: 'entry-a', partId: 'part-a', times: 1 }],
});

export const activePart = ({ parts, activeId }: Song): Part =>
  parts.find((part) => part.id === activeId) ?? parts[0];

/** The whole song in order. */
export const songSections = ({ parts, order }: Song): Section[] =>
  order.flatMap(({ partId, times }) => {
    const part = parts.find(({ id }) => id === partId);
    return part ? [{ partId, pattern: part.pattern, times }] : [];
  });

/** Give a part the same kit, tempo and instrument sounds as another, keeping its own notes. */
export const matchKit = (pattern: Pattern, source: Pattern, copiedFrom?: string): Pattern => {
  const stepsOf = (trackId?: string) => pattern.tracks.find(({ id }) => id === trackId)?.steps;
  return {
    ...source,
    length: pattern.length,
    tracks: source.tracks.map((track) => ({
      ...track,
      // A duplicated track brings its notes along in every part.
      steps: stepsOf(track.id) ?? stepsOf(copiedFrom) ?? emptySteps(),
    })),
    bass: { ...source.bass, steps: pattern.bass.steps },
    keys: { ...source.keys, steps: pattern.keys.steps },
    beatId: pattern.beatId,
  };
};

/** Load a beat's notes into a song without changing the kit the other parts use. */
const borrowNotes = (pattern: Pattern, beat: Pattern): Pattern => {
  const own = new Set(pattern.tracks.map(({ id }) => id));
  const missing = beat.tracks.filter(
    (track) => !own.has(track.id) && track.steps.some((kind) => kind !== 'off')
  );
  return {
    ...pattern,
    length: beat.length,
    tracks: [
      ...pattern.tracks.map((track) => ({
        ...track,
        steps: beat.tracks.find(({ id }) => id === track.id)?.steps ?? emptySteps(),
      })),
      ...missing,
    ].slice(0, MAX_TRACKS),
    bass: { ...pattern.bass, steps: beat.bass.steps },
    keys: { ...pattern.keys, steps: beat.keys.steps },
    beatId: beat.beatId,
  };
};

const editPattern = (song: Song, action: PatternAction): Song => {
  const { pattern, id: activeId } = activePart(song);
  const isShared = song.parts.length > 1;
  const next =
    action.type === 'load' && isShared
      ? borrowNotes(pattern, action.pattern)
      : patternReducer(pattern, action);
  if (next === pattern) return song;
  const copiedFrom = action.type === 'duplicateTrack' ? action.trackId : undefined;
  return {
    ...song,
    parts: song.parts.map((part) => ({
      ...part,
      pattern: part.id === activeId ? next : matchKit(part.pattern, next, copiedFrom),
    })),
  };
};

/** Whether the part on screen has moved on from its starter beat, so loading it again would matter. */
export const isBeatEdited = (song: Song): boolean => {
  const { pattern } = activePart(song);
  if (pattern.beatId === null) return false;
  const fresh = editPattern(song, { type: 'load', pattern: createPattern(pattern.beatId) });
  return !isEqual(activePart(fresh).pattern, pattern);
};

const nextName = (parts: Part[]) => {
  const names = new Set(parts.map(({ name }) => name));
  const letters = [...'ABCDEFGHIJKLMNOP'];
  return letters.find((letter) => !names.has(letter)) ?? 'New part';
};

const mapOrder = (song: Song, entryId: string, update: (entry: SongEntry) => SongEntry): Song => ({
  ...song,
  order: song.order.map((entry) => (entry.id === entryId ? update(entry) : entry)),
});

export const songReducer = (song: Song, action: SongAction): Song => {
  const active = activePart(song);

  switch (action.type) {
    case 'selectPart':
      return { ...song, activeId: action.partId };

    case 'addPart': {
      if (song.parts.length >= MAX_PARTS) return song;
      const part = { id: action.partId, name: nextName(song.parts), pattern: active.pattern };
      const entry = { id: action.entryId, partId: part.id, times: 1 };
      return {
        parts: [...song.parts, part],
        activeId: part.id,
        order: song.order.length < MAX_ENTRIES ? [...song.order, entry] : song.order,
      };
    }

    case 'renamePart':
      return {
        ...song,
        parts: song.parts.map((part) =>
          part.id === active.id ? { ...part, name: action.name } : part
        ),
      };

    case 'removePart': {
      if (song.parts.length <= 1) return song;
      const index = song.parts.indexOf(active);
      const parts = song.parts.filter((part) => part !== active);
      const activeId = parts[Math.min(index, parts.length - 1)].id;
      const order = song.order.filter(({ partId }) => partId !== active.id);
      return {
        parts,
        activeId,
        // There's always something to play.
        order: order.length > 0 ? order : [{ ...song.order[0], partId: activeId }],
      };
    }

    case 'addEntry': {
      if (song.order.length >= MAX_ENTRIES) return song;
      const entry = { id: action.entryId, partId: active.id, times: 1 };
      return { ...song, order: [...song.order, entry] };
    }

    case 'setTimes':
      return mapOrder(song, action.entryId, (entry) => ({
        ...entry,
        times: clamp(action.times, 1, MAX_TIMES),
      }));

    case 'moveEntry': {
      const from = song.order.findIndex(({ id }) => id === action.entryId);
      const to = from + action.by;
      if (from === -1 || to < 0 || to >= song.order.length) return song;
      const order = [...song.order];
      [order[from], order[to]] = [order[to], order[from]];
      return { ...song, order };
    }

    case 'removeEntry':
      if (song.order.length <= 1) return song;
      return { ...song, order: song.order.filter(({ id }) => id !== action.entryId) };

    default:
      return editPattern(song, action);
  }
};
