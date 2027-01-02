import { toShareHash } from './shareLink.ts';
import { createSong } from './song.ts';
import type { Pattern, Song } from '../types/sequencer.ts';

/** Pad Habits is a finger-drumming game that reads the same links that Share link makes. */
const PAD_HABITS_URL = 'https://rosc0.github.io/pad-habits/';

/** The address that opens this beat as a level: the whole song, or just the part on screen. */
export const toPadHabitsUrl = (song: Song, pattern: Pattern, isSongMode: boolean) =>
  PAD_HABITS_URL + toShareHash(isSongMode ? song : createSong(pattern));
