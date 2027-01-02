import type { BassKnob, BassSound } from '../types/sequencer.ts';

/** Notes are counted in semitones up from C1. */
export const LOWEST_MIDI_NOTE = 24;
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const OCTAVES = [1, 2, 3];
export const NOTE_COUNT = NOTE_NAMES.length * OCTAVES.length;
/** F1: low enough to shake a room, high enough for a phone to hint at */
export const DEFAULT_NOTE = 5;
export const BASS_COLOR = '#b99bff';

/** How long one wobble takes, in beats. */
export const WOBBLE_RATES = [
  { label: '1 bar', beats: 4 },
  { label: '1/2', beats: 2 },
  { label: '1/4', beats: 1 },
  { label: '1/4T', beats: 2 / 3 },
  { label: '1/8', beats: 1 / 2 },
  { label: '1/8T', beats: 1 / 3 },
  { label: '1/16', beats: 1 / 4 },
];

export interface KnobSpec {
  label: string;
  hint: string;
  min: number;
  max: number;
}

const percent = { min: 0, max: 100 };

/**
 * In the order they appear, which is roughly the order the sound passes through them.
 * Share links store the values in this order, so add new ones at the end.
 */
export const BASS_KNOBS: Record<BassKnob, KnobSpec> = {
  detune: { label: 'Detune', hint: 'How far apart the three saws are tuned', ...percent },
  motion: { label: 'Motion', hint: 'Slow notches that make the sound churn', ...percent },
  dirt: { label: 'Dirt', hint: 'Distortion', ...percent },
  filter: { label: 'Filter', hint: 'Lower is darker', ...percent },
  reso: { label: 'Reso', hint: 'Emphasis where the filter cuts', ...percent },
  wobble: { label: 'Wobble', hint: 'How much the filter moves in time with the beat', ...percent },
  rate: { label: 'Rate', hint: 'Wobble speed', min: 0, max: WOBBLE_RATES.length - 1 },
  vary: { label: 'Vary', hint: 'Makes each note sound different from the last', ...percent },
  glide: { label: 'Glide', hint: 'How long slides take', ...percent },
  sub: { label: 'Sub', hint: 'Clean low end under the dirt', ...percent },
  duck: { label: 'Duck', hint: 'Dips out of the way of the kick', ...percent },
  level: { label: 'Level', hint: 'Volume in decibels', min: -24, max: 6 },
};

export const BASS_KNOB_IDS = Object.keys(BASS_KNOBS) as BassKnob[];

export const BASS_SOUNDS: Record<string, { name: string; sound: BassSound }> = {
  reese: {
    name: 'Dirty Reese',
    sound: { detune: 45, motion: 45, dirt: 52, filter: 57, reso: 15, wobble: 12, rate: 0, vary: 15, glide: 35, sub: 70, duck: 50, level: 0 },
  },
  neuro: {
    name: 'Neuro',
    sound: { detune: 30, motion: 85, dirt: 78, filter: 55, reso: 45, wobble: 40, rate: 2, vary: 65, glide: 25, sub: 75, duck: 65, level: 0 },
  },
  growl: {
    name: 'Growl',
    sound: { detune: 20, motion: 60, dirt: 90, filter: 36, reso: 65, wobble: 75, rate: 4, vary: 30, glide: 30, sub: 65, duck: 60, level: 0 },
  },
  foghorn: {
    name: 'Foghorn',
    sound: { detune: 70, motion: 25, dirt: 60, filter: 32, reso: 30, wobble: 20, rate: 1, vary: 10, glide: 70, sub: 80, duck: 40, level: -4 },
  },
  deep: {
    name: 'Deep sub',
    sound: { detune: 10, motion: 0, dirt: 8, filter: 12, reso: 0, wobble: 0, rate: 0, vary: 0, glide: 40, sub: 100, duck: 50, level: 0 },
  },
};

export const DEFAULT_BASS_SOUND = BASS_SOUNDS.reese.sound;
