import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPattern } from '../src/constants/presets.ts';
import { moodOf } from '../src/lib/mood.ts';
import { patternReducer } from '../src/lib/pattern.ts';

test('an empty grid is a quiet, dry day', () => {
  assert.deepEqual(moodOf(createPattern('empty')), {
    isNight: false,
    rain: 0,
    croc: false,
    butterfly: false,
    monkey: false,
    jaguar: false,
  });
});

test('busy beats bring animals and rain, and dirty bass brings night', () => {
  const grumpy = createPattern('grumpyStepper');
  assert.deepEqual(moodOf(grumpy), { isNight: true, rain: 1, croc: true, butterfly: false, monkey: true, jaguar: true });
  const reese = moodOf(createPattern('reeseRoller'));
  assert.deepEqual([reese.isNight, reese.croc], [false, true]);
  assert.ok(moodOf(createPattern('deepJungle')).butterfly);
});

test('the jungle only hears what is playing', () => {
  const muted = patternReducer(createPattern('grumpyStepper'), { type: 'toggleSynthMute', synth: 'bass' });
  assert.deepEqual([moodOf(muted).isNight, moodOf(muted).croc], [false, false]);
  const kickOnly = patternReducer(createPattern('grumpyStepper'), { type: 'toggleSolo', trackId: 'kick' });
  assert.deepEqual([moodOf(kickOnly).rain, moodOf(kickOnly).monkey], [0, false]);
});
