import { test } from 'node:test';
import assert from 'node:assert/strict';
import numbers from '../content/numbers.js';
import { spheres } from '../content/index.js';
import { nextNumbers, answerNumber } from '../js/practice.js';
import { newState, importState, exportState } from '../js/core.js';

test('every number can be guessed on its scale, and the middle of the slider is never the answer', () => {
  const ids = new Set(spheres.map(s => s.id)), bad = numbers.filter(x => {
    const at = Math.log(x.v / x.min) / Math.log(x.max / x.min);
    return !(ids.has(x.s) && x.id && x.q.endsWith('?') && x.u && x.w.length > 30 && at > .1 && at < .9 && Math.abs(at - .5) > .06);
  });
  assert.deepEqual(bad.map(x => x.id), []);
  assert.equal(new Set(numbers.map(x => x.id)).size, numbers.length);
});
test('answers do not cluster on one side of the slider', () => {
  const high = numbers.filter(x => Math.log(x.v / x.min) / Math.log(x.max / x.min) > .5).length / numbers.length;
  assert.ok(high > .35 && high < .65, String(high));
});
test('a round brings missed numbers back first, then new ones, and leaves known ones for last', () => {
  let s = newState('2026-01-01'); const [a, b, c1] = numbers;
  s = answerNumber(answerNumber(answerNumber(s, a.id, true), b.id, false), c1.id, true);
  assert.equal(nextNumbers(s, numbers, 5, 'x')[0].id, b.id);
  assert.ok(!nextNumbers(s, numbers, 5, 'x').some(x => [a.id, c1.id].includes(x.id)));
  s = numbers.reduce((t, x) => answerNumber(t, x.id, true), s);
  s = numbers.slice(1).reduce((t, x) => answerNumber(t, x.id, true), s);
  assert.equal(nextNumbers(s, numbers, 5, 'x').length, 5);
  assert.ok(nextNumbers(s, numbers, numbers.length, 'y').length === numbers.length);
});
test('number progress survives a backup, and nonsense in the file is dropped', () => {
  const s = answerNumber(answerNumber(newState('2026-01-01'), 'light', true), 'moon', false);
  assert.deepEqual(importState(exportState(s)).numbers, { light: 1, moon: 0 });
  const raw = JSON.parse(exportState(s)); raw.state.numbers = { light: 'x', '<b>': 1, moon: 2 };
  assert.deepEqual(importState(JSON.stringify(raw)).numbers, { moon: 2 });
  delete raw.state.numbers; assert.deepEqual(importState(JSON.stringify(raw)).numbers, {});
});
