import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRESETS, createPattern } from '../src/constants/presets.ts';
import { createBass, paintNote, parseBassLine, toBass } from '../src/lib/synth.ts';
import { createHistory, historyReducer } from '../src/lib/history.ts';
import { activePart, createSong, isBeatEdited, songReducer, songSections } from '../src/lib/song.ts';
import { toSong } from '../src/lib/storage.ts';
import type { BassStep } from '../src/types/sequencer.ts';

const line = (text: string) => parseBassLine(text);
const C = { note: 0, slide: false };

test('every preset bass and keys line is exactly as long as its pattern', () => {
  for (const [id, preset] of Object.entries(PRESETS)) {
    for (const synth of ['bass', 'keys'] as const) {
      const line = preset[synth]?.line;
      if (!line) continue;
      const words = line.trim().split(/\s+/);
      assert.equal(words.length, preset.length, `${id} / ${synth}`);
      // A typo would be read as silence.
      const silent = words.filter((word) => word === '.').length;
      const steps = createPattern(id)[synth].steps.slice(0, preset.length);
      assert.equal(steps.filter((step) => step === 'off').length, silent, `${id} / ${synth}`);
    }
  }
});

test('dragging makes a note longer or shorter, and never stretches another one', () => {
  let steps: BassStep[] = paintNote(createBass().steps, 2, 6, C);
  assert.deepEqual(steps, line('. . C1 - - - -'));
  steps = paintNote(steps, 2, 4, C);
  assert.deepEqual(steps, line('. . C1 - -'));
  // A new note in the middle of a held one cuts it short.
  assert.deepEqual(paintNote(line('C1 - - - -'), 2, 2, { note: 5, slide: true }), line('C1 - ~F1'));
  assert.deepEqual(paintNote(line('C1 - - . C2'), 0, 0, null), line('. . . . C2'));
});

test('parts share a kit and tempo but keep their own notes', () => {
  let song = createSong(createPattern('twoStep'));
  song = songReducer(song, { type: 'addPart', partId: 'b', entryId: 'e' });
  song = songReducer(song, { type: 'clearSteps' });
  song = songReducer(song, { type: 'updateSettings', patch: { bpm: 150, length: 64 } });
  song = songReducer(song, { type: 'updateTrack', trackId: 'kick', patch: { sampleId: 'kick3' } });
  song = songReducer(song, { type: 'duplicateTrack', trackId: 'snare', newId: 'copy' });
  const [a, b] = song.parts.map(({ pattern }) => pattern);
  const original = createPattern('twoStep');
  assert.deepEqual([a.bpm, a.length, b.length], [150, 16, 64]);
  assert.equal(a.tracks[0].sampleId, 'kick3');
  assert.deepEqual(a.tracks[0].steps, original.tracks[0].steps);
  assert.deepEqual(a.tracks.find(({ id }) => id === 'copy')?.steps, original.tracks[1].steps);
  assert.ok(b.tracks.every(({ steps }) => steps.every((kind) => kind === 'off')));
});

test('loading a beat into one part of many leaves the others alone', () => {
  let song = createSong(createPattern('twoStep'));
  song = songReducer(song, { type: 'addPart', partId: 'b', entryId: 'e' });
  const before = song.parts[0].pattern;
  song = songReducer(song, { type: 'load', pattern: createPattern('reeseRoller') });
  assert.deepEqual(song.parts[0].pattern, before);
  const { pattern } = activePart(song);
  assert.equal(pattern.length, 32);
  assert.deepEqual(pattern.bass.steps, createPattern('reeseRoller').bass.steps);
});

test('the running order can be edited, and never ends up empty', () => {
  let song = createSong(createPattern());
  const [first] = song.order;
  song = songReducer(song, { type: 'addPart', partId: 'b', entryId: 'e' });
  assert.deepEqual(song.parts.map(({ name }) => name), ['A', 'B']);
  song = songReducer(song, { type: 'setTimes', entryId: 'e', times: 4 });
  song = songReducer(song, { type: 'moveEntry', entryId: 'e', by: -1 });
  song = songReducer(song, { type: 'moveEntry', entryId: 'e', by: -1 });
  assert.deepEqual(songSections(song).map(({ partId, times }) => [partId, times]), [['b', 4], ['part-a', 1]]);
  song = songReducer(song, { type: 'removeEntry', entryId: first.id });
  song = songReducer(song, { type: 'removePart' });
  assert.deepEqual(song.order.map(({ partId }) => partId), ['part-a']);
  assert.equal(songReducer(song, { type: 'removePart' }), song);
  assert.equal(songReducer(song, { type: 'removeEntry', entryId: 'e' }), song);
});

test('undo goes back to the part where the edit was made', () => {
  let history = createHistory(createSong(createPattern()));
  history = historyReducer(history, { type: 'edit', action: { type: 'addPart', partId: 'b', entryId: 'e' } });
  history = historyReducer(history, { type: 'edit', action: { type: 'clearSteps' } });
  history = historyReducer(history, { type: 'select', partId: 'part-a' });
  history = historyReducer(history, { type: 'undo' });
  assert.equal(history.present.activeId, 'b');
  assert.deepEqual(activePart(history.present).pattern, createPattern());
});

test('a beat is marked as edited until it is put back', () => {
  for (const id of Object.keys(PRESETS)) {
    const song = createSong(createPattern(id));
    assert.equal(isBeatEdited(song), false, id);
    // Saving and loading shouldn't look like an edit.
    assert.equal(isBeatEdited(toSong(JSON.parse(JSON.stringify(song)))!), false, id);
  }
  let song = createSong(createPattern('twoStep'));
  song = songReducer(song, { type: 'updateSettings', patch: { bpm: 150 } });
  assert.equal(isBeatEdited(song), true);
  song = songReducer(song, { type: 'load', pattern: createPattern('twoStep') });
  assert.equal(isBeatEdited(song), false);

  // With several parts only the notes count, because the kit belongs to all of them.
  song = songReducer(song, { type: 'addPart', partId: 'b', entryId: 'e' });
  song = songReducer(song, { type: 'load', pattern: createPattern('tearOut') });
  assert.deepEqual(song.parts.map(({ pattern }) => pattern.beatId), ['twoStep', 'tearOut']);
  song = songReducer(song, { type: 'updateSettings', patch: { bpm: 150 } });
  assert.equal(isBeatEdited(song), false);
  song = songReducer(song, { type: 'clearSteps' });
  assert.equal(activePart(song).pattern.beatId, null);
});

test('instruments remember which sound they started from', () => {
  let song = createSong(createPattern());
  song = songReducer(song, { type: 'chooseSound', synth: 'bass', soundId: 'growl' });
  song = songReducer(song, { type: 'updateSound', synth: 'bass', patch: { dirt: 1 } });
  assert.equal(activePart(song).pattern.bass.soundId, 'growl');
  // Saved by an earlier version: recognised by its knobs, if they still match.
  const old = (soundId: string, dirt?: number) => {
    const { sound } = createBass(undefined, soundId);
    return toBass({ sound: dirt === undefined ? sound : { ...sound, dirt } }).soundId;
  };
  assert.equal(old('neuro'), 'neuro');
  assert.equal(old('neuro', 3), null);
});
