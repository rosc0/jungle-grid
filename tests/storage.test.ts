import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createPattern } from '../src/constants/presets.ts';
import { loadPattern, savePattern } from '../src/lib/storage.ts';

/** Patterns people have already saved live under this key. Changing it would lose them. */
const KEY = 'jungle-grid:pattern:v1';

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

test('a pattern saved by an earlier visit still loads', () => {
  const pattern = { ...createPattern('halfTime'), bpm: 141 };
  stored.set(KEY, JSON.stringify(pattern));
  assert.deepEqual(loadPattern(), pattern);
});

test('saving keeps using the same key', () => {
  const pattern = createPattern('twoStep');
  savePattern(pattern);
  assert.deepEqual([...stored.keys()], [KEY]);
  assert.deepEqual(loadPattern(), pattern);
});

test('the app carries on when nothing is saved or storage is blocked', () => {
  assert.equal(loadPattern(), null);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get: () => {
      throw new Error('blocked');
    },
  });
  assert.equal(loadPattern(), null);
  assert.doesNotThrow(() => savePattern(createPattern()));
});
