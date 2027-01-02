import { STEPS_PER_BEAT } from '../constants/limits.ts';
import type { Brush } from '../types/sequencer.ts';
import { noise } from './random.ts';

/** At 100% swing, off-beat steps land a third of a step late (triplet feel). */
const MAX_SWING_DELAY = 1 / 3;

export const secondsPerStep = (bpm: number) => 60 / bpm / STEPS_PER_BEAT;

/** How late a step plays, as a fraction of one step. */
export const swingOffset = (step: number, swing: number) =>
  step % 2 === 1 ? (swing / 100) * MAX_SWING_DELAY : 0;

const MAX_HUMAN_DELAY_SECONDS = 0.012;
const MAX_HUMAN_SOFTENING = 0.3;

/**
 * How a person might play this step: a touch late and not quite as loud. It's never early,
 * so the first step can't land before the loop starts. Each pass of the loop is different.
 */
export const humanFeel = (trackId: string, step: number, pass: number) => ({
  delay: noise('delay', trackId, step, pass) * MAX_HUMAN_DELAY_SECONDS,
  velocity: 1 - noise('velocity', trackId, step, pass) * MAX_HUMAN_SOFTENING,
});

export const NO_FEEL = { delay: 0, velocity: 1 };

export interface SubHit {
  /** Position inside the step, from 0 to 1 */
  offset: number;
  /** Loudness, from 0 to 1 */
  velocity: number;
}

/** Each kind of step as the hits it plays. Audio and MIDI export both read this. */
export const STEP_HITS: Record<Brush, SubHit[]> = {
  hit: [{ offset: 0, velocity: 1 }],
  ghost: [{ offset: 0, velocity: 0.35 }],
  roll: [
    { offset: 0, velocity: 0.9 },
    { offset: 0.5, velocity: 0.6 },
  ],
};
