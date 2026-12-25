import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNumber, near, bySlips, byShare, byRatio, product, nextTask, keepBest } from '../js/tasks.js';
import tasks from '../content/tasks.js';
import { spheres, days } from '../content/index.js';

test('a typed answer is read the way people write numbers here', () => {
  for (const [s, x] of [['12', 12], [' 3,5 ', 3.5], ['1 200,5', 1200.5], ['1 200', 1200], ['-4', -4], ['−4', -4], ['1/3', 1 / 3], ['50%', 50], ['2.5', 2.5]]) assert.ok(Math.abs(parseNumber(s) - x) < 1e-9, s);
  for (const s of ['', 'abc', '1/0', '1,2,3', '--2']) assert.ok(Number.isNaN(parseNumber(s)), s);
});
test('an answer may be off by the tolerance and no more', () => {
  assert.ok(near(16.1, 16, .02)); assert.ok(!near(17, 16, .02)); assert.ok(near(0, 0, .02)); assert.ok(!near(-16, 16, .02));
});
test('scores: 2 for clean work, 1 for getting there, 0 for not yet', () => {
  assert.deepEqual([0, 1, 2].map(n => bySlips(n, 4)), [2, 1, 0]);
  assert.deepEqual([bySlips(0, 6), bySlips(2, 6), bySlips(3, 6)], [2, 1, 0]);
  assert.deepEqual([byShare(6, 6), byShare(5, 6), byShare(3, 6)], [2, 1, 0]);
  assert.deepEqual([byRatio(100, 250), byRatio(100, 900), byRatio(1, 100)], [2, 1, 0]);
});
test('an estimate multiplies its parts and divides by the marked ones', () => {
  assert.equal(product([{ v: 10 }, { v: 6 }, { v: 4, d: 1 }].map(f => [f.v, f.d])), 15);
});
test('a solved task is never lost by trying again', () => {
  const s = { tasks: { a: 2 } };
  assert.equal(keepBest(s, 'a', 0).tasks.a, 2); assert.equal(keepBest(s, 'b', 1).tasks.b, 1); assert.deepEqual(s.tasks, { a: 2 });
});
test('a random task is a new one first, then one that did not work out, and never just the last one', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.equal(nextTask({ tasks: { a: 2, c: 0 } }, list, 'x').id, 'b');
  assert.equal(nextTask({ tasks: { a: 2, b: 2, c: 0 } }, list, 'x').id, 'c');
  assert.notEqual(nextTask({ tasks: { a: 2, b: 2, c: 2 } }, list, 'x', 'a').id, 'a');
});

/* The bank itself. */
const ids = new Set(spheres.map(s => s.id)), strings = x => typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : [];
const shape = {
  num: t => Number.isFinite(t.a) && t.hints.length >= 1 && t.sol.length >= 2 && typeof t.calc === 'function' && near(t.calc(), t.a, t.tol ?? .02),
  flaw: t => t.lines.length >= 4 && Number.isInteger(t.x) && t.x >= 0 && t.x < t.lines.length && !!t.w,
  case: t => t.steps.length >= 2 && !!t.w && t.steps.every(s => s.t && s.o.length >= 3 && s.o.filter(o => o[2] === 1).length === 1 && s.o.every(o => o[0] && o[1])),
  sort: t => t.bins.length >= 2 && t.items.length >= 6 && !!t.w && t.items.every(([a, b, w]) => a && w && t.bins[b]) && t.bins.every((_, i) => t.items.some(x => x[1] === i)),
  fermi: t => t.f.length >= 3 && !!t.w && t.f.every(f => f.min < f.v && f.v < f.max && f.t) && byRatio(product(t.f.map(f => [f.v, f.d])), t.v) === 2,
  pairs: t => t.p.length >= 4 && !!t.w && new Set(t.p.map(x => x[1])).size === t.p.length,
};
test('every task is complete, and its answer is confirmed by a separate calculation', () => {
  assert.deepEqual(tasks.filter(t => !/^\w+$/.test(t.id) || !ids.has(t.s) || !t.t || !t.q || ![1, 2, 3].includes(t.lv) || !['life', 'theory'].includes(t.use) || !shape[t.k]?.(t)).map(t => t.id), []);
  assert.equal(new Set(tasks.map(t => t.id)).size, tasks.length);
});
test('every day has its own task, and every sphere has at least three', () => {
  assert.deepEqual(days.filter(d => tasks.filter(t => t.d === d.n).length !== 1).map(d => d.n), []);
  assert.deepEqual(spheres.filter(s => tasks.filter(t => t.s === s.id).length < 3).map(s => s.id), []);
});
test('both practical and theoretical tasks are well represented, and hard ones are not rare', () => {
  const share = f => tasks.filter(f).length / tasks.length;
  assert.ok(share(t => t.use === 'life') > .35 && share(t => t.use === 'theory') > .35); assert.ok(share(t => t.lv === 3) > .2); assert.ok(share(t => t.lv === 1) < .25);
});
test('texts of tasks use proper letters, apostrophes and paired marks', () => {
  assert.deepEqual(tasks.flatMap(t => strings(t).flatMap(s => [...(s.match(/\p{Script=Cyrillic}[a-zA-Z]|[a-zA-Z]\p{Script=Cyrillic}/gu) ?? []), ...(s.match(/[ыъэёЫЪЭЁ]/g) ?? []), ...(s.match(/[а-яіїєґ]['ʼ][а-яіїєґ]/gi) ?? []), ...((s.match(/\*/g) ?? []).length % 2 ? ['stars'] : [])].map(x => `${t.id}: ${x}`))), []);
});
