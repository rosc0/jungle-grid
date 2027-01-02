import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPattern } from '../src/constants/presets.ts';
import { patternReducer } from '../src/lib/pattern.ts';
import { fromShareHash, isShareHash, toShareHash } from '../src/lib/shareLink.ts';

test('a beat survives the trip through a link', () => {
  let pattern = createPattern('snareRush');
  pattern = patternReducer(pattern, { type: 'updateSettings', patch: { humanise: true, swing: 35 } });
  pattern = patternReducer(pattern, { type: 'toggleSolo', trackId: 'hat' });
  pattern = patternReducer(pattern, {
    type: 'updateTrack',
    trackId: 'kick',
    patch: { name: 'Café 🥁 kick', pitch: -5, level: 3 },
  });
  const hash = toShareHash(pattern);
  assert.ok(isShareHash(hash));
  assert.match(hash, /^#beat=[\w-]+$/);
  assert.ok(hash.length < 2000, `${hash.length} characters`);
  assert.deepEqual(fromShareHash(hash), pattern);
});

test('links that are already out there keep working', () => {
  // A real link from the first version. If this fails, the format has broken old links.
  const hash = '#beat=eyJiIjoxNzQsInMiOjAsImgiOjAsInQiOltbImtpY2siLCJLaWNrIiwia2ljazEiLDAsMCwwLCIjZmZiMDJlIl0sWyJzbmFyZSIsIlNuYXJlIiwic25hcmUxIiwwLDAsMCwiI2ZmNWM2YyJdLFsic25hcmUtYWx0IiwiU25hcmUgYWx0Iiwic25hcmUyIiwwLDAsMCwiI2ZmOGE0YyJdLFsiZ2hvc3QiLCJHaG9zdCIsInNlbWlTbmFyZTIiLDAsMCwwLCIjZjdhNmM0Il0sWyJoYXQiLCJIYXQiLCJjbG9zZWRIYXQxIiwwLDAsMCwiIzVjYzhmMiJdLFsiaGF0LWFsdCIsIkhhdCBhbHQiLCJjbG9zZWRIYXQyIiwwLDAsMCwiIzhmZTBkMCJdLFsib3Blbi1oYXQiLCJPcGVuIGhhdCIsIm9wZW5IYXQiLDAsMCwwLCIjYzllMjY1Il0sWyJjcmFzaCIsIkNyYXNoIiwiY3Jhc2giLDAsMCwxLCIjZmZmMGI4Il1dLCJwIjpbWyJBIiwxNixbIjQwMDAwNCIsIjAwNDAwMDQiLCIiLCIwMjA4MDAwOCIsIjQ0NDQ0NDQ0IiwiMjIyMjIyMjMiLCIiLCIiXV1dfQ';
  const pattern = patternReducer(createPattern('twoStep'), { type: 'toggleMute', trackId: 'crash' });
  assert.deepEqual(fromShareHash(hash), pattern);
});

test('damaged links are refused, and bad values are repaired', () => {
  for (const hash of ['#beat=', '#beat=%%%', '#beat=bm9wZQ', `#beat=${btoa('{"t":[],"p":[["A",16,[]]]}')}`]) {
    assert.equal(fromShareHash(hash), null);
  }
  const track = ['a', 'x'.repeat(500), 'kick1', 999, -999, 0, 'red;}'];
  const beat = { b: 9999, s: -5, h: 0, t: [track, track], p: [['A', 9999, ['zz']]] };
  const pattern = fromShareHash(`#beat=${btoa(JSON.stringify(beat))}`);
  assert.equal(pattern?.bpm, 300);
  assert.equal(pattern?.length, 64);
  assert.equal(pattern?.tracks.length, 1);
  assert.equal(pattern?.tracks[0].name.length, 24);
  assert.equal(pattern?.tracks[0].color, '#ffb02e');
});
