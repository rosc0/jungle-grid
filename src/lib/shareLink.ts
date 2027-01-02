import { MAX_STEPS, MAX_TRACKS } from '../constants/limits.ts';
import type { Pattern, StepKind, Track } from '../types/sequencer.ts';
import { toPattern } from './storage.ts';

/**
 * A whole beat packed into the part of a web address after the #. Browsers never send
 * that part to a server, so a beat is only seen by people who have the link.
 *
 * Links live forever in chats and posts. Add to this format, but never change what's here.
 */
const PREFIX = '#beat=';
const KINDS: StepKind[] = ['off', 'hit', 'ghost', 'roll'];
const MAX_NAME = 24;

/** [id, name, sampleId, pitch, level, muted + soloed flags, colour] */
type PackedTrack = [string, string, string, number, number, number, string];
/** [name, length, steps for each track] */
type PackedPart = [string, number, string[]];

interface PackedBeat {
  b: number;
  s: number;
  h: number;
  t: PackedTrack[];
  p: PackedPart[];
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
  (track.muted ? 1 : 0) + (track.soloed ? 2 : 0),
  track.color,
];

/** The part of the address that holds this beat, starting with #. */
export const toShareHash = ({ bpm, swing, humanise, length, tracks }: Pattern): string => {
  const beat: PackedBeat = {
    b: bpm,
    s: swing,
    h: humanise ? 1 : 0,
    t: tracks.map(packTrack),
    p: [['A', length, tracks.map((track) => packSteps(track.steps))]],
  };
  return PREFIX + toBase64Url(JSON.stringify(beat));
};

export const isShareHash = (hash: string) => hash.startsWith(PREFIX);

/** Read a beat from an address. Returns null if the link is damaged. */
export const fromShareHash = (hash: string): Pattern | null => {
  try {
    const { b, s, h, t, p }: PackedBeat = JSON.parse(fromBase64Url(hash.slice(PREFIX.length)));
    const [, length, steps] = p[0];
    // Anyone can write a link, so it gets the same checks as a saved pattern.
    return toPattern({
      bpm: b,
      swing: s,
      humanise: h === 1,
      length,
      tracks: t.slice(0, MAX_TRACKS).map(([id, name, sampleId, pitch, level, flags, color], i) => ({
        id,
        name: String(name).slice(0, MAX_NAME),
        sampleId,
        steps: unpackSteps(steps[i]),
        pitch,
        level,
        muted: (flags & 1) > 0,
        soloed: (flags & 2) > 0,
        color,
      })),
    });
  } catch {
    return null;
  }
};
