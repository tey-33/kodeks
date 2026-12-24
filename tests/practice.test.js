import { test } from 'node:test';
import assert from 'node:assert/strict';
import { questionPool, reviewQuestion, whichIdea, mix } from '../js/practice.js';
import { bringForward, learnIdea, answerReview, newState } from '../js/core.js';
import { days, deep, ideas, sphereOf } from '../content/index.js';

const all = Object.keys(ideas);

test('the first reviews use questions written for review, later ones bring something new', () => {
  const g = ideas.gothic, seen = [0, 1, 2, 3, 4, 5, 6].map(n => reviewQuestion(g, n, ideas, all).q);
  assert.deepEqual(seen.slice(0, 3), g.r.map(q => q.q));
  assert.equal(new Set(seen).size, 7, 'seven reviews in a row never repeat a question');
});
test('every idea can be reviewed at least four times without repeating a question', () => {
  for (const id of all) assert.ok(questionPool(ideas[id], ideas, all).length >= 4, id);
});
test('"which idea is this" hides the name of the idea in the clue and offers four different names', () => {
  for (const id of all) {
    const q = whichIdea(ideas[id], ideas, all, 's');
    if (!q) continue;
    assert.equal(q.o[0], ideas[id].short);
    assert.equal(new Set(q.o).size, 4, id);
    const stem = ideas[id].short.toLowerCase().split(/[^\p{L}]+/u).filter(w => w.length > 4).map(w => w.slice(0, 5));
    assert.ok(!stem.some(w => q.q.toLowerCase().includes(w)), `${id}: ${q.q}`);
  }
});
test('"which idea is this" only offers ideas already met, and never the twin idea of the same day', () => {
  const five = all.slice(0, 5); // gothic, notredame, cube, antman, natural selection
  assert.deepEqual([...whichIdea(ideas.cube, ideas, five, 's').o].sort(), five.filter(id => id !== 'antman').map(id => ideas[id].short).sort());
  assert.equal(whichIdea(ideas.cube, ideas, five.slice(0, 4), 's'), null);
  for (const d of days) for (const [x, twin] of [[d.a, d.b], [d.b, d.a]]) for (let i = 0; i < 20; i++) assert.ok(!whichIdea(x, ideas, all, 's' + i)?.o.includes(twin.short), x.id);
});
test('a mix asks about different met ideas, weak ones first, and the same seed gives the same mix', () => {
  let s = newState('2026-01-01');
  for (const id of all.slice(0, 20)) s = learnIdea(s, id, '2026-01-01');
  for (const id of all.slice(0, 10)) for (let i = 0; i < 3; i++) s = answerReview(s, id, true, '2026-01-02');
  const a = mix(s, ideas, 10, 'x');
  assert.equal(new Set(a.map(x => x.id)).size, 10);
  assert.ok(a.filter(x => s.ideas[x.id].s === 0).length >= 6);
  assert.deepEqual(mix(s, ideas, 10, 'x'), a);
  assert.notDeepEqual(mix(s, ideas, 10, 'y').map(x => x.id), a.map(x => x.id));
  assert.equal(mix(newState('2026-01-01'), ideas, 10, 'x').length, 0);
});
test('a miss outside the schedule brings the idea back tomorrow without lowering its level', () => {
  let s = learnIdea(newState('2026-01-01'), 'a', '2026-01-01');
  s = answerReview(answerReview(s, 'a', true, '2026-01-02'), 'a', true, '2026-01-05');
  assert.equal(s.ideas.a.due, '2026-01-12');
  const t = bringForward(s, 'a', '2026-01-06');
  assert.deepEqual(t.ideas.a, { ...s.ideas.a, due: '2026-01-07' });
  assert.equal(bringForward(s, 'a', '2026-01-12').ideas.a.due, '2026-01-12');
  assert.equal(bringForward(s, 'nope', '2026-01-06'), s);
});
test('a question from a deeper note joins the repeats of its idea', () => {
  const extra = { q: 'Глибше?', o: ['1', '2', '3', '4'], w: '-' }, g = ideas.gothic;
  assert.ok(!questionPool(g, ideas, all).includes(extra));
  assert.equal(reviewQuestion(g, 3, ideas, all, extra), extra, 'right after the questions written for review');
  let s = learnIdea(newState('2026-01-01'), 'gothic', '2026-01-01');
  const asked = Array.from({ length: 60 }, (_, i) => mix(s, ideas, 1, 's' + i, () => extra)[0].q);
  assert.ok(asked.includes(extra));
});
test('questions used in repeats make sense on their own, away from the lesson', () => {
  const vague = /цьому уроці|цим уроком|(у|в) фільмі(?! «)|у книжці(?! «)|цю картинку|цій історії|саме цим|^Чим це |^На що це |^А |такого збою\?|сам термін|^Хто має рацію|щоб сюжет був|^Чому межа|при повторенні\?/;
  const bad = [];
  for (const [n, d] of Object.entries(days)) for (const x of [d.a, d.b])
    for (const q of [...x.r, ...(x.hunt ?? [x.q]), ...(x === d.a ? [deep[d.n].q] : [])]) if (vague.test(q.q)) bad.push(`${d.n}: ${q.q}`);
  assert.deepEqual(bad, []);
});
