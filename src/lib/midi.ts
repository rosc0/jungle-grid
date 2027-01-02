import { LOWEST_MIDI_NOTE } from '../constants/bass.ts';
import { CHORDS, LOWEST_KEYS_MIDI_NOTE } from '../constants/keys.ts';
import { STEPS_PER_BEAT } from '../constants/limits.ts';
import { SAMPLES } from '../constants/samples.ts';
import { audibleTracks, isSynthAudible } from './pattern.ts';
import { NO_FEEL, STEP_HITS, humanFeel, secondsPerStep, swingOffset } from './timing.ts';
import type { Pattern, Track } from '../types/sequencer.ts';

/** Ticks per quarter note */
export const PPQ = 480;
const TICKS_PER_STEP = PPQ / STEPS_PER_BEAT;
/** Short enough that the two halves of a roll never overlap */
const NOTE_TICKS = TICKS_PER_STEP / 4;
/** MIDI channel 10 is drums (numbered from 0 in the file) */
const DRUM_CHANNEL = 9;
const BASS_CHANNEL = 0;
const KEYS_CHANNEL = 1;
const SLIDE_OVERLAP_TICKS = 10;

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

const nameEvent = (name: string): MidiEvent => ({
  tick: 0,
  bytes: meta(0x03, [...new TextEncoder().encode(name)]),
});

const drumEvents = (track: Track, { bpm, swing, humanise, length }: Pattern, startTick: number) => {
  const note = SAMPLES[track.sampleId].midiNote;
  const lastTick = length * TICKS_PER_STEP - NOTE_TICKS;

  return track.steps.slice(0, length).flatMap((kind, step): MidiEvent[] => {
    if (kind === 'off') return [];
    const feel = humanise ? humanFeel(track.id, step, startTick) : NO_FEEL;
    const start = step + swingOffset(step, swing) + feel.delay / secondsPerStep(bpm);
    return STEP_HITS[kind].flatMap(({ offset, velocity }) => {
      // A late hit on the last step mustn't make the clip longer than the loop.
      const tick = startTick + Math.min(lastTick, Math.round((start + offset) * TICKS_PER_STEP));
      return [
        { tick, bytes: [0x90 | DRUM_CHANNEL, note, toVelocity(velocity * feel.velocity, track.level)] },
        { tick: tick + NOTE_TICKS, bytes: [0x80 | DRUM_CHANNEL, note, 0] },
      ];
    });
  });
};

const bassEvents = (placed: Placed[], endTick: number): MidiEvent[] => {
  const events: MidiEvent[] = [];
  let playing: number | null = null;
  const stop = (tick: number) => {
    if (playing !== null) events.push({ tick, bytes: [0x80 | BASS_CHANNEL, playing, 0] });
    playing = null;
  };

  for (const { pattern, startTick } of placed) {
    const { bass, length, swing } = pattern;
    if (!isSynthAudible(pattern, 'bass')) continue;
    bass.steps.slice(0, length).forEach((step, i) => {
      if (step === 'hold') return;
      const tick = startTick + Math.round((i + swingOffset(i, swing)) * TICKS_PER_STEP);
      if (step === 'off') return stop(tick);
      const note = LOWEST_MIDI_NOTE + step.note;
      const start = { tick, bytes: [0x90 | BASS_CHANNEL, note, toVelocity(1, bass.sound.level)] };
      // Notes that overlap slightly make most synths glide, so a slide outlasts the next start.
      if (step.slide && playing !== null && playing !== note) {
        events.push(start);
        stop(tick + SLIDE_OVERLAP_TICKS);
      } else {
        stop(tick);
        events.push(start);
      }
      playing = note;
    });
  }
  stop(endTick);
  return events;
};

const keysEvents = (placed: Placed[], endTick: number): MidiEvent[] => {
  const events: MidiEvent[] = [];
  let playing: number[] = [];
  const stop = (tick: number) => {
    for (const note of playing) events.push({ tick, bytes: [0x80 | KEYS_CHANNEL, note, 0] });
    playing = [];
  };

  for (const { pattern, startTick } of placed) {
    const { keys, length, swing } = pattern;
    if (!isSynthAudible(pattern, 'keys')) continue;
    keys.steps.slice(0, length).forEach((step, i) => {
      if (step === 'hold') return;
      const tick = startTick + Math.round((i + swingOffset(i, swing)) * TICKS_PER_STEP);
      stop(tick);
      if (step === 'off') return;
      playing = CHORDS[step.chord].notes.map((above) => LOWEST_KEYS_MIDI_NOTE + step.note + above);
      for (const note of playing) {
        events.push({ tick, bytes: [0x90 | KEYS_CHANNEL, note, toVelocity(0.85, keys.sound.level)] });
      }
    });
  }
  stop(endTick);
  return events;
};

/** A pattern and where it starts in the file */
interface Placed {
  pattern: Pattern;
  startTick: number;
}

/**
 * Write patterns one after another as a Standard MIDI File, with one track per audible
 * drum and one each for the bass and keys. All parts of a song share a kit, so the first one names them.
 */
export const patternsToMidi = (patterns: Pattern[]): number[] => {
  const placed: Placed[] = [];
  let endTick = 0;
  for (const pattern of patterns) {
    placed.push({ pattern, startTick: endTick });
    endTick += pattern.length * TICKS_PER_STEP;
  }
  const [first] = patterns;

  const tempo = [
    { tick: 0, bytes: meta(0x51, int(Math.round(60_000_000 / first.bpm), 3)) },
    { tick: 0, bytes: meta(0x58, [4, 2, 24, 8]) },
  ];
  const drums = audibleTracks(first).map(({ id, name }) => [
    nameEvent(name),
    ...placed.flatMap(({ pattern, startTick }) => {
      const track = pattern.tracks.find((other) => other.id === id);
      return track ? drumEvents(track, pattern, startTick) : [];
    }),
  ]);
  const synths = Object.entries({
    Bass: bassEvents(placed, endTick),
    Rhodes: keysEvents(placed, endTick),
  })
    .filter(([, events]) => events.length > 0)
    .map(([name, events]) => [nameEvent(name), ...events]);
  const tracks = [tempo, ...drums, ...synths];
  const header = chunk('MThd', [...int(1, 2), ...int(tracks.length, 2), ...int(PPQ, 2)]);
  return [...header, ...tracks.flatMap((events) => trackChunk(events, endTick))];
};
