import { LEVEL_RANGE, MAX_BPM, MAX_STEPS, MAX_TRACKS, MIN_BPM, MIN_STEPS, PITCH_RANGE } from '../constants/limits.ts';
import { TRACK_COLORS } from '../constants/samples.ts';
import type { Pattern, StepKind, Track } from '../types/sequencer.ts';

/** Every edit that can be made to a pattern. All of them can be undone. */
export type PatternAction =
  | { type: 'paint'; trackId: string; from: number; to: number; kind: StepKind }
  | { type: 'updateTrack'; trackId: string; patch: Partial<Omit<Track, 'id' | 'steps'>> }
  | { type: 'toggleMute'; trackId: string }
  | { type: 'toggleSolo'; trackId: string }
  | { type: 'addTrack'; newId: string }
  | { type: 'duplicateTrack'; trackId: string; newId: string }
  | { type: 'removeTrack'; trackId: string }
  | { type: 'updateSettings'; patch: Partial<Pick<Pattern, 'bpm' | 'swing' | 'length'>> }
  | { type: 'repeat' }
  | { type: 'clearSteps' }
  | { type: 'load'; pattern: Pattern };

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const emptySteps = (): StepKind[] => Array<StepKind>(MAX_STEPS).fill('off');

/** Mute always wins. If anything is soloed, only soloed tracks play. */
export const audibleTracks = (tracks: Track[]): Track[] => {
  const anySolo = tracks.some((track) => track.soloed);
  return tracks.filter((track) => !track.muted && (!anySolo || track.soloed));
};

const mapTrack = (pattern: Pattern, id: string, update: (track: Track) => Track): Pattern => ({
  ...pattern,
  tracks: pattern.tracks.map((track) => (track.id === id ? update(track) : track)),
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

    case 'updateTrack':
      return mapTrack(pattern, action.trackId, (track) => {
        const next = { ...track, ...action.patch };
        return {
          ...next,
          pitch: clamp(next.pitch, PITCH_RANGE.min, PITCH_RANGE.max),
          level: clamp(next.level, LEVEL_RANGE.min, LEVEL_RANGE.max),
        };
      });

    // Mute and solo cancel each other, so a track is never both.
    case 'toggleMute':
      return mapTrack(pattern, action.trackId, (track) => ({
        ...track,
        muted: !track.muted,
        soloed: track.muted ? track.soloed : false,
      }));

    case 'toggleSolo':
      return mapTrack(pattern, action.trackId, (track) => ({
        ...track,
        soloed: !track.soloed,
        muted: track.soloed ? track.muted : false,
      }));

    case 'addTrack': {
      if (pattern.tracks.length >= MAX_TRACKS) return pattern;
      const track: Track = {
        id: action.newId,
        name: 'New track',
        sampleId: 'kick2',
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
      return {
        ...pattern,
        length: length * 2,
        tracks: pattern.tracks.map((track) => ({
          ...track,
          steps: track.steps.map((kind, i) =>
            i >= length && i < length * 2 ? track.steps[i - length] : kind
          ),
        })),
      };
    }

    case 'clearSteps':
      return {
        ...pattern,
        tracks: pattern.tracks.map((track) => ({ ...track, steps: emptySteps() })),
      };

    case 'load':
      return action.pattern;
  }
};
