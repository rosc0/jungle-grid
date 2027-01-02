import { STEPS_PER_BEAT } from '../constants/limits.ts';
import { SAMPLES } from '../constants/samples.ts';
import { audibleTracks } from './pattern.ts';
import { NO_FEEL, STEP_HITS, humanFeel, secondsPerStep, swingOffset } from './timing.ts';
import type { Pattern, Track } from '../types/sequencer.ts';

/** Ticks per quarter note */
export const PPQ = 480;
const TICKS_PER_STEP = PPQ / STEPS_PER_BEAT;
/** Short enough that the two halves of a roll never overlap */
const NOTE_TICKS = TICKS_PER_STEP / 4;
/** MIDI channel 10 is drums (numbered from 0 in the file) */
const DRUM_CHANNEL = 9;

interface MidiEvent {
  tick: number;
  bytes: number[];
}

/** Fixed-size big-endian integer */
const int = (value: number, size: number) =>
  Array.from({ length: size }, (_, i) => (value >> (8 * (size - 1 - i))) & 0xff);

/** MIDI's variable-length integer: 7 bits per byte, with the high bit meaning "more to come" */
const varInt = (value: number): number[] => {
  const bytes = [value & 0x7f];
  for (let rest = value >> 7; rest > 0; rest >>= 7) bytes.unshift((rest & 0x7f) | 0x80);
  return bytes;
};

const chunk = (id: string, data: number[]) => [
  ...[...id].map((char) => char.charCodeAt(0)),
  ...int(data.length, 4),
  ...data,
];

const meta = (type: number, data: number[]) => [0xff, type, ...varInt(data.length), ...data];

const trackChunk = (events: MidiEvent[], endTick: number) => {
  const data: number[] = [];
  let lastTick = 0;
  for (const { tick, bytes } of [...events].sort((a, b) => a.tick - b.tick)) {
    data.push(...varInt(tick - lastTick), ...bytes);
    lastTick = tick;
  }
  // End on the loop boundary, so the clip is exactly the right length in a DAW.
  data.push(...varInt(Math.max(0, endTick - lastTick)), ...meta(0x2f, []));
  return chunk('MTrk', data);
};

const toVelocity = (velocity: number, level: number) =>
  Math.min(127, Math.max(1, Math.round(100 * velocity * 10 ** (level / 20))));

const trackEvents = (track: Track, { bpm, swing, humanise, length }: Pattern): MidiEvent[] => {
  const note = SAMPLES[track.sampleId].midiNote;
  const name = [...new TextEncoder().encode(track.name)];
  const lastTick = length * TICKS_PER_STEP - NOTE_TICKS;
  const events: MidiEvent[] = [{ tick: 0, bytes: meta(0x03, name) }];

  track.steps.slice(0, length).forEach((kind, step) => {
    if (kind === 'off') return;
    const feel = humanise ? humanFeel(track.id, step, 0) : NO_FEEL;
    const start = step + swingOffset(step, swing) + feel.delay / secondsPerStep(bpm);
    for (const { offset, velocity } of STEP_HITS[kind]) {
      // A late hit on the last step mustn't make the clip longer than the loop.
      const tick = Math.min(lastTick, Math.round((start + offset) * TICKS_PER_STEP));
      events.push(
        { tick, bytes: [0x90 | DRUM_CHANNEL, note, toVelocity(velocity * feel.velocity, track.level)] },
        { tick: tick + NOTE_TICKS, bytes: [0x80 | DRUM_CHANNEL, note, 0] }
      );
    }
  });
  return events;
};

/** Write the pattern as a Standard MIDI File, with one track per audible drum. */
export const patternToMidi = (pattern: Pattern): number[] => {
  const { bpm, length, tracks } = pattern;
  const endTick = length * TICKS_PER_STEP;
  const tempoTrack = trackChunk(
    [
      { tick: 0, bytes: meta(0x51, int(Math.round(60_000_000 / bpm), 3)) },
      { tick: 0, bytes: meta(0x58, [4, 2, 24, 8]) },
    ],
    endTick
  );
  const drumTracks = audibleTracks(tracks).map((track) =>
    trackChunk(trackEvents(track, pattern), endTick)
  );
  const header = chunk('MThd', [...int(1, 2), ...int(drumTracks.length + 1, 2), ...int(PPQ, 2)]);
  return [...header, ...tempoTrack, ...drumTracks.flat()];
};
