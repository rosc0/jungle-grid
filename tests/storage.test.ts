import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createPattern } from '../src/constants/presets.ts';
import { createSong } from '../src/lib/song.ts';
import { loadSong, saveSong, toSong } from '../src/lib/storage.ts';

/** Beats people have already saved live under these keys. Changing one would lose them. */
const SONG_KEY = 'jungle-grid:song:v1';
const OLD_KEY = 'jungle-grid:pattern:v1';

const stored = new Map<string, string>();

beforeEach(() => {
  stored.clear();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
    },
  });
});

test('a beat saved before songs and bass existed becomes the first part', () => {
  const { bpm, swing, length, tracks } = createPattern('halfTime');
  const saved = JSON.stringify({ bpm, swing, length, tracks });
  stored.set(OLD_KEY, saved);
  assert.deepEqual(loadSong(), createSong({ ...createPattern('halfTime'), beatId: null }));
  saveSong(createSong(createPattern('empty')));
  assert.equal(stored.get(OLD_KEY), saved);
  assert.deepEqual(loadSong(), createSong(createPattern('empty')));
});

test('songs save under the same key and load back unchanged', () => {
  const song = createSong(createPattern('neuroStepper'));
  saveSong(song);
  assert.deepEqual([...stored.keys()], [SONG_KEY]);
  assert.deepEqual(loadSong(), song);
});

test('damaged songs are repaired or refused', () => {
  assert.equal(toSong({ parts: [] }), null);
  const pattern = createPattern();
  const song = toSong({
    parts: [
      { id: 'a', name: 'A', pattern },
      { id: 'a', name: 'Same id', pattern },
      { id: 'b', name: 'B', pattern: { ...pattern, bpm: 90, bass: { steps: ['hold', { note: 999 }, { note: 5 }, 'hold'] } } },
    ],
    activeId: 'gone',
    order: [{ id: 'x', partId: 'gone', times: 1 }, { id: 'y', partId: 'b', times: 999 }],
  });
  assert.deepEqual(song?.parts.map(({ id, pattern: { bpm } }) => [id, bpm]), [['a', 168], ['b', 168]]);
  assert.deepEqual(song?.parts[1].pattern.bass.steps.slice(0, 5), ['off', 'off', { note: 5, slide: false }, 'hold', 'off']);
  assert.equal(song?.activeId, 'a');
  assert.deepEqual(song?.order, [{ id: 'y', partId: 'b', times: 16 }]);
});

test('the app carries on when nothing is saved or storage is blocked', () => {
  assert.equal(loadSong(), null);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get: () => {
      throw new Error('blocked');
    },
  });
  assert.equal(loadSong(), null);
  assert.doesNotThrow(() => saveSong(createSong(createPattern())));
});
