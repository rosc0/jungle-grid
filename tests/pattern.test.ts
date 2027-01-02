import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRESETS, createPattern, parseSteps } from '../src/constants/presets.ts';
import { createHistory, historyReducer } from '../src/lib/history.ts';
import { audibleTracks, patternReducer } from '../src/lib/pattern.ts';
import { createSong } from '../src/lib/song.ts';
import { toPattern } from '../src/lib/storage.ts';
import { humanFeel, secondsPerStep, swingOffset } from '../src/lib/timing.ts';

const ids = (tracks: { id: string }[]) => tracks.map((track) => track.id);

test('every preset row is exactly as long as its pattern', () => {
  for (const [id, preset] of Object.entries(PRESETS)) {
    for (const [track, steps] of Object.entries(preset.steps)) {
      assert.equal(steps.replace(/\s/g, '').length, preset.length, `${id} / ${track}`);
    }
  }
});

test('painting fills the range in either direction and leaves other tracks alone', () => {
  const before = createPattern('empty');
  const after = patternReducer(before, { type: 'paint', trackId: 'kick', from: 5, to: 2, kind: 'roll' });
  assert.deepEqual(after.tracks[0].steps.slice(0, 8), parseSteps('..rrrr..').slice(0, 8));
  assert.equal(after.tracks[1], before.tracks[1]);
});

test('shortening and lengthening a pattern keeps the hidden steps', () => {
  let pattern = createPattern('breakbeat');
  const { tracks } = pattern;
  pattern = patternReducer(pattern, { type: 'updateSettings', patch: { length: 4 } });
  pattern = patternReducer(pattern, { type: 'updateSettings', patch: { length: 32 } });
  assert.deepEqual(pattern.tracks, tracks);
});

test('solo survives adding, duplicating and removing tracks', () => {
  let pattern = patternReducer(createPattern(), { type: 'toggleSolo', trackId: 'hat' });
  pattern = patternReducer(pattern, { type: 'duplicateTrack', trackId: 'kick', newId: 'copy' });
  assert.deepEqual(ids(audibleTracks(pattern)), ['hat']);
  pattern = patternReducer(pattern, { type: 'removeTrack', trackId: 'hat' });
  assert.equal(audibleTracks(pattern).length, 8);
});

test('muting a soloed track brings the others back instead of leaving silence', () => {
  let pattern = patternReducer(createPattern(), { type: 'toggleSolo', trackId: 'kick' });
  pattern = patternReducer(pattern, { type: 'toggleMute', trackId: 'kick' });
  assert.equal(audibleTracks(pattern).length, 7);
});

test('the last track cannot be removed', () => {
  let pattern = createPattern();
  for (const id of ids(pattern.tracks)) pattern = patternReducer(pattern, { type: 'removeTrack', trackId: id });
  assert.equal(pattern.tracks.length, 1);
});

test('repeat copies the pattern into a second half, up to 64 steps', () => {
  let pattern = patternReducer(createPattern('twoStep'), { type: 'repeat' });
  assert.equal(pattern.length, 32);
  assert.deepEqual(pattern.tracks[0].steps.slice(16, 32), pattern.tracks[0].steps.slice(0, 16));
  pattern = patternReducer(pattern, { type: 'repeat' });
  assert.equal(patternReducer(pattern, { type: 'repeat' }), pattern);
});

test('a drag undoes in one go, and redo brings it back', () => {
  let history = createHistory(createSong(createPattern('empty')));
  for (const step of [0, 1, 2]) {
    history = historyReducer(history, {
      type: 'edit',
      gesture: 'drag-1',
      action: { type: 'paint', trackId: 'kick', from: step, to: step, kind: 'hit' },
    });
  }
  const painted = history.present;
  history = historyReducer(history, { type: 'undo' });
  assert.deepEqual(history.present, createSong(createPattern('empty')));
  assert.equal(historyReducer(history, { type: 'redo' }).present, painted);
});

test('saved patterns load back, and damaged ones are repaired or refused', () => {
  const pattern = createPattern();
  assert.deepEqual(toPattern(JSON.parse(JSON.stringify(pattern))), pattern);
  assert.equal(toPattern('nonsense'), null);
  assert.equal(toPattern({ tracks: [] }), null);
  assert.equal(toPattern({ tracks: [{ id: 'a', sampleId: 'constructor' }] }), null);
  const repaired = toPattern({
    bpm: 9999,
    tracks: [{ id: 'a', sampleId: 'kick1', steps: ['hit', '??'] }],
  });
  assert.equal(repaired?.bpm, 300);
  assert.deepEqual(repaired?.tracks[0].steps, parseSteps('x'));
});

test('timing: 150 bpm gives 0.1s steps, and swing only delays off-beat steps', () => {
  assert.equal(secondsPerStep(150), 0.1);
  assert.equal(swingOffset(0, 100), 0);
  assert.equal(swingOffset(1, 100), 1 / 3);
});

test('a fill only changes the kick and snares in the last half of its bar', () => {
  const before = createPattern('breakbeat');
  const seen = new Set<string>();
  for (let variant = 0; variant < 6; variant++) {
    const after = patternReducer(before, { type: 'fill', bar: 0, variant });
    seen.add(JSON.stringify(after.tracks));
    after.tracks.forEach((track, i) => {
      const old = before.tracks[i];
      if (['hat', 'open-hat', 'crash'].includes(track.id)) assert.equal(track, old);
      assert.deepEqual(track.steps.slice(0, 8), old.steps.slice(0, 8));
      assert.deepEqual(track.steps.slice(16), old.steps.slice(16));
    });
  }
  assert.equal(seen.size, 6);
});

test('fills stay inside a pattern that ends partway through a bar', () => {
  const pattern = patternReducer(createPattern('empty'), { type: 'updateSettings', patch: { length: 20 } });
  const filled = patternReducer(pattern, { type: 'fill', bar: 1, variant: 4 });
  const snare = filled.tracks.find((track) => track.id === 'snare');
  assert.deepEqual(snare?.steps, parseSteps('.... .... .... .... rrrr'));
});

test('humanised hits are a little late and quiet, and change each time round', () => {
  for (let step = 0; step < 64; step++) {
    const { delay, velocity } = humanFeel('kick', step, 0);
    assert.ok(delay >= 0 && delay <= 0.012);
    assert.ok(velocity >= 0.7 && velocity <= 1);
  }
  assert.notDeepEqual(humanFeel('kick', 0, 0), humanFeel('kick', 0, 1));
  assert.deepEqual(humanFeel('kick', 0, 1), humanFeel('kick', 0, 1));
});

test('removing a bar closes the gap and cuts off notes held across it', () => {
  let pattern = patternReducer(createPattern('deepJungle'), {
    type: 'paintNote',
    synth: 'bass',
    start: 14,
    end: 18,
    note: { note: 7, slide: false },
  });
  const before = pattern;
  pattern = patternReducer(pattern, { type: 'removeBar', bar: 0 });
  assert.equal(pattern.length, 48);
  assert.equal(pattern.bass.steps.length, 64);
  assert.deepEqual(pattern.tracks[0].steps.slice(0, 48), before.tracks[0].steps.slice(16));
  assert.deepEqual(pattern.keys.steps.slice(0, 48), before.keys.steps.slice(16));
  assert.deepEqual(pattern.bass.steps.slice(0, 4), ['off', 'off', 'off', 'off']);

  const uneven = patternReducer(before, { type: 'updateSettings', patch: { length: 20 } });
  assert.equal(patternReducer(uneven, { type: 'removeBar', bar: 1 }).length, 16);
  const single = createPattern('twoStep');
  assert.equal(patternReducer(single, { type: 'removeBar', bar: 0 }), single);
});
