import { STEPS_PER_BAR } from '../constants/limits.ts';
import { SAMPLES } from '../constants/samples.ts';
import type { Pattern, SynthId } from '../types/sequencer.ts';
import { audibleTracks, isSynthAudible } from './pattern.ts';
import { STEP_HITS } from './timing.ts';

/** What the jungle looks like for a beat. */
export interface Mood {
  /** Dirty bass brings the night */
  isNight: boolean;
  /** Busy hats bring rain, from 0 (dry) to 3 (pouring) */
  rain: number;
  /** Lives on bass notes */
  croc: boolean;
  /** Dances to the keys */
  butterfly: boolean;
  /** Comes to see a busy beat */
  monkey: boolean;
  /** Comes to see a very busy one */
  jaguar: boolean;
}

/** Hits in each bar */
const MONKEY_HITS = 15;
const JAGUAR_HITS = 24;
const RAIN_HATS = [15, 18, 22];
const NIGHT_DIRT = 60;

/** Listen to a beat, ignoring anything muted. */
export const moodOf = (pattern: Pattern): Mood => {
  const bars = pattern.length / STEPS_PER_BAR;
  let hits = 0;
  let hats = 0;
  for (const track of audibleTracks(pattern)) {
    const count = track.steps
      .slice(0, pattern.length)
      .reduce((sum, kind) => sum + (kind === 'off' ? 0 : STEP_HITS[kind].length), 0);
    hits += count;
    if (SAMPLES[track.sampleId].family === 'hat') hats += count;
  }
  const plays = (synth: SynthId) =>
    isSynthAudible(pattern, synth) &&
    pattern[synth].steps.slice(0, pattern.length).some((step) => step !== 'off');
  const hasBass = plays('bass');

  return {
    isNight: hasBass && pattern.bass.sound.dirt >= NIGHT_DIRT,
    rain: RAIN_HATS.filter((amount) => hats / bars >= amount).length,
    croc: hasBass,
    butterfly: plays('keys'),
    monkey: hits / bars >= MONKEY_HITS,
    jaguar: hits / bars >= JAGUAR_HITS,
  };
};
