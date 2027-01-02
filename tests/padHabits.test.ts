import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPattern } from '../src/constants/presets.ts';
import { toPadHabitsUrl } from '../src/lib/padHabits.ts';
import { fromShareHash } from '../src/lib/shareLink.ts';
import { activePart, createSong, songReducer } from '../src/lib/song.ts';

const open = (url: string) => {
  assert.ok(url.startsWith('https://rosc0.github.io/pad-habits/#beat='));
  return fromShareHash(new URL(url).hash);
};

test('Pad Habits gets what you would hear: the whole song, or the part on screen', () => {
  let song = createSong(createPattern('deepJungle'));
  song = songReducer(song, { type: 'addPart', partId: 'x', entryId: 'y' });
  song = songReducer(song, { type: 'updateSettings', patch: { length: 32 } });
  const { pattern } = activePart(song);

  assert.equal(open(toPadHabitsUrl(song, pattern, true))?.parts.length, 2);
  const single = open(toPadHabitsUrl(song, pattern, false));
  assert.equal(single?.parts.length, 1);
  assert.equal(single?.parts[0].pattern.length, 32);
});
