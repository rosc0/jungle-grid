import { BASS_KNOB_IDS } from '../constants/bass.ts';
import { MAX_ENTRIES, MAX_NAME_LENGTH, MAX_PARTS, MAX_STEPS, MAX_TRACKS } from '../constants/limits.ts';
import type { BassStep, Song, StepKind, Track } from '../types/sequencer.ts';
import { toSong } from './storage.ts';

/**
 * A whole beat packed into the part of a web address after the #. Browsers never send
 * that part to a server, so a beat is only seen by people who have the link.
 *
 * Links live forever in chats and posts. Add to this format, but never change what's here.
 */
const PREFIX = '#beat=';
const KINDS: StepKind[] = ['off', 'hit', 'ghost', 'roll'];

/** [id, name, sampleId, pitch, level, muted + soloed flags, colour] */
type PackedTrack = [string, string, string, number, number, number, string];
/** [name, length, steps for each track, bass steps] */
type PackedPart = [string, number, string[], string?];
/** [part number, times] */
type PackedEntry = [number, number];

/** Fields marked optional came later, so older links don't have them. */
interface PackedSong {
  b: number;
  s: number;
  h: number;
  t: PackedTrack[];
  p: PackedPart[];
  /** Bass: muted + soloed flags, then each knob in BASS_KNOB_IDS order */
  n?: number[];
  o?: PackedEntry[];
}

/** Two steps per character, without the empty ones at the end. */
const packSteps = (steps: StepKind[]) => {
  let packed = '';
  for (let i = 0; i < MAX_STEPS; i += 2) {
    packed += (KINDS.indexOf(steps[i]) * 4 + KINDS.indexOf(steps[i + 1])).toString(16);
  }
  return packed.replace(/0+$/, '');
};

const unpackSteps = (packed: unknown): StepKind[] =>
  [...String(packed ?? '')].flatMap((char) => {
    const pair = parseInt(char, 16) || 0;
    return [KINDS[pair >> 2], KINDS[pair & 3]];
  });

/** One character per step, or two for a slide: the note in base 36, "-" to hold, "." for off. */
const packBass = (steps: BassStep[]) =>
  steps
    .map((step) => {
      if (step === 'off') return '.';
      if (step === 'hold') return '-';
      return (step.slide ? '~' : '') + step.note.toString(36);
    })
    .join('')
    .replace(/\.+$/, '');

const unpackBass = (packed: unknown) =>
  (String(packed ?? '').match(/~?[0-9a-z]|[-.]/g) ?? []).map((step): BassStep => {
    if (step === '.') return 'off';
    if (step === '-') return 'hold';
    return { note: parseInt(step.replace('~', ''), 36), slide: step.startsWith('~') };
  });

const toFlags = ({ muted, soloed }: { muted: boolean; soloed: boolean }) =>
  (muted ? 1 : 0) + (soloed ? 2 : 0);

const fromFlags = (flags: number) => ({ muted: (flags & 1) > 0, soloed: (flags & 2) > 0 });

const toBase64Url = (text: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (encoded: string) => {
  const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
};

const packTrack = (track: Track): PackedTrack => [
  track.id,
  track.name,
  track.sampleId,
  track.pitch,
  track.level,
  toFlags(track),
  track.color,
];

/** The part of the address that holds this song, starting with #. */
export const toShareHash = ({ parts, order }: Song): string => {
  const { bpm, swing, humanise, tracks, bass } = parts[0].pattern;
  const song: PackedSong = {
    b: bpm,
    s: swing,
    h: humanise ? 1 : 0,
    t: tracks.map(packTrack),
    p: parts.map(({ name, pattern }) => [
      name,
      pattern.length,
      pattern.tracks.map((track) => packSteps(track.steps)),
      packBass(pattern.bass.steps),
    ]),
    n: [toFlags(bass), ...BASS_KNOB_IDS.map((id) => bass.sound[id])],
    o: order.map(({ partId, times }) => [parts.findIndex(({ id }) => id === partId), times]),
  };
  return PREFIX + toBase64Url(JSON.stringify(song));
};

export const isShareHash = (hash: string) => hash.startsWith(PREFIX);

/** Read a song from an address. Returns null if the link is damaged. */
export const fromShareHash = (hash: string): Song | null => {
  try {
    const packed: PackedSong = JSON.parse(fromBase64Url(hash.slice(PREFIX.length)));
    const { b, s, h, t, p, n: [bassFlags = 0, ...knobs] = [], o = [[0, 1]] } = packed;
    const sound = Object.fromEntries(BASS_KNOB_IDS.map((id, i) => [id, knobs[i]]));
    // Anyone can write a link, so it gets the same checks as a saved song.
    return toSong({
      parts: p.slice(0, MAX_PARTS).map(([name, length, steps, bassSteps], part) => ({
        id: `part-${part}`,
        name,
        pattern: {
          bpm: b,
          swing: s,
          humanise: h === 1,
          length,
          tracks: t
            .slice(0, MAX_TRACKS)
            .map(([id, trackName, sampleId, pitch, level, flags, color], i) => ({
              id,
              name: String(trackName).slice(0, MAX_NAME_LENGTH),
              sampleId,
              steps: unpackSteps(steps[i]),
              pitch,
              level,
              ...fromFlags(flags),
              color,
            })),
          bass: { steps: unpackBass(bassSteps), sound, ...fromFlags(bassFlags) },
        },
      })),
      order: o
        .slice(0, MAX_ENTRIES)
        .map(([part, times], i) => ({ id: `entry-${i}`, partId: `part-${part}`, times })),
    });
  } catch {
    return null;
  }
};
