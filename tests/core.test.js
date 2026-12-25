import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/core.js';

const D = '2027-01-10', PATH = [1, 2, 31, 3];
const learned = (ids, day = D) => ids.reduce((s, id) => c.learnIdea(s, id, day), c.newState(day));

test('dayKey uses the local calendar day, not UTC', () => {
  assert.equal(c.dayKey(new Date(2027, 0, 5, 0, 30)), '2027-01-05');
  assert.equal(c.dayKey(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
});

test('addDays crosses months and daylight saving changes', () => {
  assert.equal(c.addDays('2027-01-31', 1), '2027-02-01');
  assert.equal(c.addDays('2027-03-27', 2), '2027-03-29');
  assert.equal(c.daysBetween('2027-03-27', '2027-03-29'), 2);
});

test('a new idea starts at the first level and comes back tomorrow', () => {
  const s = learned(['a']);
  assert.equal(c.ideaLevel(s.ideas.a), 0);
  assert.equal(s.ideas.a.due, '2027-01-11');
});

test('learning the same idea again keeps its progress', () => {
  let s = c.answerReview(learned(['a']), 'a', true, '2027-01-11');
  s = c.learnIdea(s, 'a', '2027-01-12');
  assert.equal(c.ideaLevel(s.ideas.a), 1);
});

test('correct reviews raise the level and stretch the gap to 3, 7, 21, 45 days', () => {
  let s = learned(['a']); let day = '2027-01-11'; const gaps = []; const levels = [];
  for (let i = 0; i < 5; i++) {
    s = c.answerReview(s, 'a', true, day);
    gaps.push(c.daysBetween(day, s.ideas.a.due)); levels.push(c.ideaLevel(s.ideas.a)); day = s.ideas.a.due;
  }
  assert.deepEqual(gaps, [3, 7, 21, 45, 45]);
  assert.deepEqual(levels, [1, 2, 3, 3, 3]);
});

test('a forgotten idea drops one level and returns tomorrow', () => {
  let s = learned(['a']);
  s = c.answerReview(s, 'a', true, '2027-01-11');
  s = c.answerReview(s, 'a', true, '2027-01-14');
  s = c.answerReview(s, 'a', false, '2027-01-21');
  assert.equal(c.ideaLevel(s.ideas.a), 1);
  assert.equal(s.ideas.a.due, '2027-01-22');
});

test('an idea forgotten at the top level visibly drops', () => {
  let s = learned(['a']);
  for (let i = 0; i < 6; i++) s = c.answerReview(s, 'a', true, D);
  s = c.answerReview(s, 'a', false, D);
  assert.equal(c.ideaLevel(s.ideas.a), 2);
});

test('the lowest level never goes below zero', () => {
  const s = c.answerReview(learned(['a']), 'a', false, D);
  assert.equal(c.ideaLevel(s.ideas.a), 0);
});

test('state updates do not mutate the previous state', () => {
  const s = learned(['a']); const before = JSON.stringify(s);
  c.answerReview(s, 'a', true, D); c.learnIdea(s, 'b', D); c.completeDay(s, 1, D, 2);
  assert.equal(JSON.stringify(s), before);
});

test('dueIdeas returns only due ideas, most overdue first, up to the limit', () => {
  let s = learned(['a'], '2027-01-01'); s = c.learnIdea(s, 'b', '2027-01-05'); s = c.learnIdea(s, 'z', D);
  const sphere = { a: 'x', b: 'y', z: 'w' };
  assert.deepEqual(c.dueIdeas(s, D, 8, sphere), ['a', 'b']);
  assert.deepEqual(c.dueIdeas(s, D, 1, sphere), ['a']);
});

test('dueIdeas mixes spheres when it can', () => {
  const s = learned(['a1', 'a2', 'b1'], '2027-01-01');
  const out = c.dueIdeas(s, D, 8, { a1: 'a', a2: 'a', b1: 'b' });
  assert.deepEqual(out, ['a1', 'b1', 'a2']);
});

test('dueIdeas skips ideas that no longer exist in the lessons', () => {
  const s = learned(['a', 'gone'], '2027-01-01');
  assert.deepEqual(c.dueIdeas(s, D, 8, { a: 'x' }), ['a']);
});

test('the top level has to be earned by explaining, not by a quiz', () => {
  assert.equal(c.reviewKind({ s: 0, n: 0 }), 'quiz');
  assert.equal(c.reviewKind({ s: 1, n: 1 }), 'quiz');
  assert.equal(c.reviewKind({ s: 2, n: 2 }), 'explain');
});

test('an explanation counts when at least 60% of the points were covered', () => {
  assert.equal(c.explainPassed(3, 5), true);
  assert.equal(c.explainPassed(2, 5), false);
  assert.equal(c.explainPassed(2, 3), true);
  assert.equal(c.explainPassed(0, 0), false);
});

test('the next day opens after the previous one, at most one per calendar day', () => {
  let s = c.newState(D);
  assert.deepEqual(c.nextDay(s, PATH, D), { n: 1, status: 'open' });
  s = c.completeDay(s, 1, D, 3);
  assert.deepEqual(c.nextDay(s, PATH, D), { n: 2, status: 'tomorrow' });
  assert.deepEqual(c.nextDay(s, PATH, '2027-01-11'), { n: 2, status: 'open' });
});

test('skipping days does not skip lessons', () => {
  const s = c.completeDay(c.newState(D), 1, D, 3);
  assert.deepEqual(c.nextDay(s, PATH, '2027-02-20'), { n: 2, status: 'open' });
});

test('days open in the order of the path, not by their numbers', () => {
  let s = c.completeDay(c.completeDay(c.newState(D), 1, D, 1), 2, '2027-01-11', 1);
  assert.deepEqual(c.nextDay(s, PATH, '2027-01-12'), { n: 31, status: 'open' });
  s = c.completeDay(s, 31, '2027-01-12', 1);
  assert.deepEqual(c.nextDay(s, PATH, '2027-01-12'), { n: 3, status: 'tomorrow' });
});
test('new weeks are woven between the old ones, so new spheres come early', () => {
  assert.deepEqual(c.weave(30, 30), Array.from({ length: 30 }, (_, i) => i + 1));
  const p = c.weave(60, 30);
  assert.deepEqual(p.slice(0, 16), [1, 2, 3, 4, 5, 6, 7, 31, 32, 33, 34, 35, 36, 37, 8, 9]);
  assert.deepEqual([...p].sort((a, b) => a - b), Array.from({ length: 60 }, (_, i) => i + 1));
  assert.deepEqual(p.slice(-4), [29, 30, 59, 60]);
});
test('whoever finished some of the first month keeps going without losing a day', () => {
  let s = c.newState(D); for (let n = 1; n <= 9; n++) s = c.completeDay(s, n, D, 1);
  const p = c.weave(60, 30), seen = [];
  for (let k = 0; k < 51; k++) { const { n } = c.nextDay(s, p, '2027-02-01'); seen.push(n); s = c.completeDay(s, n, '2027-01-20', 1); }
  assert.equal(new Set(seen).size, 51); assert.equal(c.nextDay(s, p, '2027-02-01').status, 'finished');
});

test('after the last day there is nothing new to open', () => {
  let s = c.newState(D);
  for (let n = 1; n <= 3; n++) s = c.completeDay(s, n, D, 1);
  assert.deepEqual(c.nextDay(s, [1, 2, 3], D), { n: null, status: 'finished' });
});

test('repeating a finished day keeps its first completion date', () => {
  let s = c.completeDay(c.newState(D), 1, D, 1);
  s = c.completeDay(s, 1, '2027-01-15', 3);
  assert.equal(s.days[1].done, D);
  assert.equal(s.days[1].rating, 3);
});

test('lastWeek shows which of the last seven days had any work', () => {
  let s = c.markActive(c.newState(D), D); s = c.markActive(s, D); s = c.markActive(s, '2027-01-08');
  assert.deepEqual(c.lastWeek(s, D).map(x => x.on), [false, false, false, false, true, false, true]);
  assert.equal(s.active.length, 2);
});

test('sphere level is the average level of the ideas met so far, rounded down', () => {
  let s = learned(['a', 'b', 'q']);
  s = c.answerReview(s, 'a', true, D); s = c.answerReview(s, 'a', true, D); s = c.answerReview(s, 'b', true, D);
  const lv = c.sphereLevels(s, { a: 'x', b: 'x', c: 'x', q: 'y', w: 'z' });
  assert.deepEqual(lv.x, { known: 2, total: 3, level: 1 });
  assert.deepEqual(lv.y, { known: 1, total: 1, level: 0 });
  assert.deepEqual(lv.z, { known: 0, total: 1, level: -1 });
});

test('an exported backup restores the same progress', () => {
  let s = learned(['a']); s = c.completeDay(s, 1, D, 2);
  assert.deepEqual(c.importState(c.exportState(s)), s);
});

test('a broken or foreign backup file is refused', () => {
  for (const bad of ['', 'hello', '{}', '[]', 'null', '{"app":"other","state":{}}',
    '{"app":"kodeks","state":{"v":1,"ideas":{"a":{"s":"9","due":"x"}},"days":{},"active":[]}}',
    '{"app":"kodeks","state":{"v":1,"ideas":{},"days":{"1":{"done":5}},"active":[]}}'])
    assert.throws(() => c.importState(bad), /BAD_BACKUP/, bad);
});

test('imported text cannot smuggle unknown fields into the state', () => {
  const raw = JSON.parse(c.exportState(learned(['a']))); raw.state.evil = '<img>'; raw.state.ideas.a.x = '<b>';
  const s = c.importState(JSON.stringify(raw));
  assert.equal(s.evil, undefined); assert.equal(s.ideas.a.x, undefined);
});

test('a backup is suggested a week after the last one, but not to an empty app', () => {
  assert.equal(c.needsBackup(c.newState(D), '2027-03-01'), false);
  let s = learned(['a']);
  assert.equal(c.needsBackup(s, '2027-01-16'), false);
  assert.equal(c.needsBackup(s, '2027-01-17'), true);
  s = c.markBackup(s, '2027-01-17');
  assert.equal(c.needsBackup(s, '2027-01-20'), false);
});

test('shuffle is repeatable for a seed and keeps every item', () => {
  const a = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(c.shuffle(a, 'k'), c.shuffle(a, 'k'));
  assert.deepEqual([...c.shuffle(a, 'k')].sort(), a);
  assert.deepEqual(a, [1, 2, 3, 4, 5, 6]);
});

test('shuffle spreads the first item across positions', () => {
  const seen = new Set();
  for (let i = 0; i < 60; i++) seen.add(c.shuffle([0, 1, 2, 3], 'q' + i).indexOf(0));
  assert.equal(seen.size, 4);
});

test('scrambled never shows the finished order', () => {
  for (let i = 0; i < 80; i++) assert.notDeepEqual(c.scrambled([0, 1, 2], 's' + i), [0, 1, 2]);
});

test('estimate is judged by the ratio to the true value', () => {
  assert.equal(c.judgeEstimate(500, 500), 'exact');
  assert.equal(c.judgeEstimate(300, 500), 'close');
  assert.equal(c.judgeEstimate(1000, 500), 'close');
  assert.equal(c.judgeEstimate(100, 500), 'order');
  assert.equal(c.judgeEstimate(1, 500), 'far');
});

test('saved place in a day survives and is cleared when the day is finished', () => {
  let s = c.saveRun(c.newState(D), { day: 1, step: 4 });
  assert.deepEqual(s.run, { day: 1, step: 4 });
  s = c.completeDay(s, 1, D, 2);
  assert.equal(s.run, null);
});

test('a deeper note is remembered with its day, through a rating and through a backup file', () => {
  let s = c.completeDay(c.newState('2026-01-01'), 3, '2026-01-01', null);
  s = c.completeDay(c.markDeep(s, 3), 3, '2026-01-02', 2);
  assert.equal(s.days[3].deep, true); assert.equal(s.days[3].rating, 2);
  assert.equal(c.importState(c.exportState(s)).days[3].deep, true);
  assert.equal(c.markDeep(s, 9), s, 'a day that is not finished cannot have one');
  assert.ok(!('deep' in c.importState(c.exportState(c.completeDay(c.newState('2026-01-01'), 1, '2026-01-01', null))).days[1]));
});
