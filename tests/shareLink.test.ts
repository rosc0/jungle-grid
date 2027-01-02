import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPattern } from '../src/constants/presets.ts';
import { patternReducer } from '../src/lib/pattern.ts';
import { fromShareHash, isShareHash, toShareHash } from '../src/lib/shareLink.ts';
import { activePart, createSong, songReducer } from '../src/lib/song.ts';

const firstPattern = (hash: string) => {
  const song = fromShareHash(hash);
  return song && activePart(song).pattern;
};

test('a beat survives the trip through a link', () => {
  let pattern = createPattern('snareRush');
  pattern = patternReducer(pattern, { type: 'updateSettings', patch: { humanise: true, swing: 35 } });
  pattern = patternReducer(pattern, { type: 'toggleSolo', trackId: 'hat' });
  pattern = patternReducer(pattern, {
    type: 'updateTrack',
    trackId: 'kick',
    patch: { name: 'Café 🥁 kick', pitch: -5, level: 3 },
  });
  const hash = toShareHash(createSong(pattern));
  assert.ok(isShareHash(hash));
  assert.match(hash, /^#beat=[\w-]+$/);
  assert.ok(hash.length < 2000, `${hash.length} characters`);
  assert.deepEqual(firstPattern(hash), pattern);
});

test('links that are already out there keep working', () => {
  // A real link from the first version. If this fails, the format has broken old links.
  const hash = '#beat=eyJiIjoxNzQsInMiOjAsImgiOjAsInQiOltbImtpY2siLCJLaWNrIiwia2ljazEiLDAsMCwwLCIjZmZiMDJlIl0sWyJzbmFyZSIsIlNuYXJlIiwic25hcmUxIiwwLDAsMCwiI2ZmNWM2YyJdLFsic25hcmUtYWx0IiwiU25hcmUgYWx0Iiwic25hcmUyIiwwLDAsMCwiI2ZmOGE0YyJdLFsiZ2hvc3QiLCJHaG9zdCIsInNlbWlTbmFyZTIiLDAsMCwwLCIjZjdhNmM0Il0sWyJoYXQiLCJIYXQiLCJjbG9zZWRIYXQxIiwwLDAsMCwiIzVjYzhmMiJdLFsiaGF0LWFsdCIsIkhhdCBhbHQiLCJjbG9zZWRIYXQyIiwwLDAsMCwiIzhmZTBkMCJdLFsib3Blbi1oYXQiLCJPcGVuIGhhdCIsIm9wZW5IYXQiLDAsMCwwLCIjYzllMjY1Il0sWyJjcmFzaCIsIkNyYXNoIiwiY3Jhc2giLDAsMCwxLCIjZmZmMGI4Il1dLCJwIjpbWyJBIiwxNixbIjQwMDAwNCIsIjAwNDAwMDQiLCIiLCIwMjA4MDAwOCIsIjQ0NDQ0NDQ0IiwiMjIyMjIyMjMiLCIiLCIiXV1dfQ';
  const beat = patternReducer(createPattern('twoStep'), { type: 'toggleMute', trackId: 'crash' });
  // It was made before links remembered the starter beat.
  const pattern = { ...beat, beatId: null };
  assert.deepEqual(firstPattern(hash), pattern);
});

test('damaged links are refused, and bad values are repaired', () => {
  for (const hash of ['#beat=', '#beat=%%%', '#beat=bm9wZQ', `#beat=${btoa('{"t":[],"p":[["A",16,[]]]}')}`]) {
    assert.equal(fromShareHash(hash), null);
  }
  const track = ['a', 'x'.repeat(500), 'kick1', 999, -999, 0, 'red;}'];
  const beat = { b: 9999, s: -5, h: 0, t: [track, track], p: [['A', 9999, ['zz']]] };
  const pattern = firstPattern(`#beat=${btoa(JSON.stringify(beat))}`);
  assert.equal(pattern?.bpm, 300);
  assert.equal(pattern?.length, 64);
  assert.equal(pattern?.tracks.length, 1);
  assert.equal(pattern?.tracks[0].name.length, 24);
  assert.equal(pattern?.tracks[0].color, '#ffb02e');
});

test('a whole song survives the trip, bass and keys included', () => {
  let song = createSong(createPattern('neuroStepper'));
  song = songReducer(song, { type: 'updateSound', synth: 'bass', patch: { dirt: 99, rate: 6, level: -3 } });
  song = songReducer(song, { type: 'updateSound', synth: 'keys', patch: { echo: 77 } });
  song = songReducer(song, { type: 'addPart', partId: 'x', entryId: 'y' });
  song = songReducer(song, { type: 'renamePart', name: 'Drop' });
  song = songReducer(song, { type: 'clearSteps' });
  song = songReducer(song, { type: 'addPart', partId: 'z', entryId: 'w' });
  song = songReducer(song, { type: 'paintNote', synth: 'keys', start: 2, end: 6, note: { note: 9, chord: 'maj9' } });
  song = songReducer(song, { type: 'setTimes', entryId: 'y', times: 4 });
  const copy = fromShareHash(toShareHash(song));
  assert.deepEqual(copy?.parts.map(({ name, pattern }) => ({ name, pattern })), song.parts.map(({ name, pattern }) => ({ name, pattern })));
  assert.deepEqual(copy?.order.map(({ partId, times }) => [partId, times]), [['part-0', 1], ['part-1', 4], ['part-2', 1]]);
  assert.equal(toShareHash(copy!), toShareHash(song));
});
