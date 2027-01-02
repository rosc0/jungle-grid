import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPattern } from '../src/constants/presets.ts';
import { PPQ, patternToMidi } from '../src/lib/midi.ts';
import { patternReducer } from '../src/lib/pattern.ts';

/** A small MIDI reader, so the tests check the file and not the code that wrote it. */
const readMidi = (bytes: number[]) => {
  let at = 0;
  const int = (size: number) => {
    let value = 0;
    for (let i = 0; i < size; i++) value = value * 256 + bytes[at++];
    return value;
  };
  const varInt = () => {
    let value = 0;
    let byte;
    do {
      byte = bytes[at++];
      value = value * 128 + (byte & 0x7f);
    } while (byte & 0x80);
    return value;
  };

  assert.equal(int(4), 0x4d546864); // "MThd"
  assert.equal(int(4), 6);
  const [format, trackCount, ppq] = [int(2), int(2), int(2)];
  let microsecondsPerBeat = 0;
  const tracks = Array.from({ length: trackCount }, () => {
    assert.equal(int(4), 0x4d54726b); // "MTrk"
    const end = int(4) + at;
    const track = { name: '', endTick: 0, notes: [] as { tick: number; note: number; velocity: number }[] };
    let tick = 0;
    while (at < end) {
      tick += varInt();
      const status = bytes[at++];
      if (status === 0xff) {
        const type = bytes[at++];
        const size = varInt();
        const data = bytes.slice(at, at + size);
        at += size;
        if (type === 0x03) track.name = new TextDecoder().decode(new Uint8Array(data));
        if (type === 0x51) microsecondsPerBeat = (data[0] << 16) | (data[1] << 8) | data[2];
        if (type === 0x2f) track.endTick = tick;
      } else {
        const [note, velocity] = [bytes[at++], bytes[at++]];
        if (status === 0x99) track.notes.push({ tick, note, velocity });
        else assert.equal(status, 0x89);
      }
    }
    assert.equal(at, end);
    return track;
  });
  assert.equal(at, bytes.length);
  return { format, ppq, microsecondsPerBeat, tracks };
};

test('writes tempo, names and notes at the right positions', () => {
  const midi = readMidi(patternToMidi({ ...createPattern('twoStep'), bpm: 150 }));
  assert.equal(midi.format, 1);
  assert.equal(midi.ppq, PPQ);
  assert.equal(midi.microsecondsPerBeat, 400_000);
  const kick = midi.tracks[1];
  assert.equal(kick.name, 'Kick');
  // Steps 1 and 11 of 16: the start of beat 1, and halfway through beat 3.
  assert.deepEqual(kick.notes, [
    { tick: 0, note: 36, velocity: 100 },
    { tick: 2.5 * PPQ, note: 36, velocity: 100 },
  ]);
  for (const track of midi.tracks) assert.equal(track.endTick, 4 * PPQ);
});

test('rolls become two notes and swing moves off-beat steps', () => {
  let pattern = { ...createPattern('empty'), swing: 100 };
  pattern = patternReducer(pattern, { type: 'paint', trackId: 'snare', from: 1, to: 1, kind: 'roll' });
  const snare = readMidi(patternToMidi(pattern)).tracks[2];
  assert.deepEqual(snare.notes.map((note) => note.tick), [160, 220]);
});

test('muted tracks are left out', () => {
  const pattern = patternReducer(createPattern(), { type: 'toggleMute', trackId: 'kick' });
  const names = readMidi(patternToMidi(pattern)).tracks.map((track) => track.name);
  assert.ok(!names.includes('Kick'));
  assert.equal(names.length, 8);
});

test('a humanised clip has loose timing but still loops cleanly', () => {
  const pattern = { ...createPattern('snareRush'), humanise: true, swing: 100, bpm: 300 };
  const straight = readMidi(patternToMidi({ ...pattern, humanise: false }));
  const loose = readMidi(patternToMidi(pattern));
  assert.notDeepEqual(loose.tracks[1].notes, straight.tracks[1].notes);
  for (const track of loose.tracks) assert.equal(track.endTick, 8 * PPQ);
});
