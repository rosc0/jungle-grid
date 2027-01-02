import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { PRESETS } from '../src/constants/presets.ts';
import { METRONOME_FILE, SAMPLES } from '../src/constants/samples.ts';

test('every sound has a file, and every file is used', () => {
  const files = readdirSync(new URL('../public/sounds', import.meta.url)).sort();
  const used = [METRONOME_FILE, ...Object.values(SAMPLES).map(({ file }) => file)].sort();
  assert.deepEqual(files, used);
});

test('presets only use sounds that exist', () => {
  for (const { name, sounds } of Object.values(PRESETS)) {
    for (const id of Object.values(sounds ?? {})) assert.ok(Object.hasOwn(SAMPLES, id), `${name}: ${id}`);
  }
});
