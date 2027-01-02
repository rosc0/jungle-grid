import { DEFAULT_NOTE } from '../../constants/bass';
import { SAMPLES } from '../../constants/samples';
import type { SampleFamily } from '../../constants/samples';
import type { BassNote, Pattern, Track } from '../../types/sequencer';
import { BUTTERFLY, CROC, FIREFLY, FROG, JAGUAR, MACAW, MONKEY, SUN_FACE } from '../scene/sprites';
import type { Sprite } from '../scene/sprites';

export interface Pad {
  name: string;
  sprite: Sprite;
  color: string;
  /** What it plays: a bass note, or the first, second... track of a family */
  plays: BassNote | { family: SampleFamily; index: number; fallback: string };
}

export const PADS: Pad[] = [
  { name: 'Frog', sprite: FROG, color: '#2f7d4f', plays: { family: 'kick', index: 0, fallback: 'kick1' } },
  { name: 'Macaw', sprite: MACAW, color: '#7d2f45', plays: { family: 'snare', index: 0, fallback: 'snare1' } },
  { name: 'Monkey', sprite: MONKEY, color: '#8a4f2a', plays: { family: 'snare', index: 1, fallback: 'grumpyClap' } },
  { name: 'Firefly', sprite: FIREFLY, color: '#2b5f8a', plays: { family: 'hat', index: 0, fallback: 'closedHat1' } },
  { name: 'Butterfly', sprite: BUTTERFLY, color: '#2b7f86', plays: { family: 'hat', index: 2, fallback: 'openHat' } },
  { name: 'Sun', sprite: SUN_FACE, color: '#b36a1f', plays: { family: 'crash', index: 0, fallback: 'crash' } },
  { name: 'Croc', sprite: CROC, color: '#5b4596', plays: { note: DEFAULT_NOTE, slide: false } },
  { name: 'Jaguar', sprite: JAGUAR, color: '#39436f', plays: { family: 'fx', index: 0, fallback: 'grumpyZap' } },
];

/** The track a pad plays, so that jamming sounds like the beat it's over. */
export const findTrack = (pattern: Pattern, { family, index }: { family: SampleFamily; index: number }) =>
  pattern.tracks.filter((track) => SAMPLES[track.sampleId].family === family)[index];

/** Something to play when the beat has no track for a pad. */
export const spareTrack = (sampleId: string): Track => ({
  id: `pad-${sampleId}`,
  name: SAMPLES[sampleId].label,
  sampleId,
  steps: [],
  pitch: 0,
  level: 0,
  muted: false,
  soloed: false,
  color: '#ffffff',
});
