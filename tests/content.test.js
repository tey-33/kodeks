import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { days, path, deep, ideas, sphereOf, credits, spheres } from '../content/index.js';
import { figures } from '../js/figures.js';

const root = new URL('../', import.meta.url);
const ids = new Set(spheres.map(s => s.id));
const optionKey = o => Array.isArray(o) ? o[0] : o;

// Every question in a day, with a label that says where it lives.
const questions = d => [
  ['guess', d.a.guess],
  ...d.a.hunt.map((q, i) => ['hunt ' + i, q]),
  ...d.a.r.map((q, i) => ['a.r ' + i, q]),
  ['b.q', d.b.q],
  ...d.b.r.map((q, i) => ['b.r ' + i, q]),
  ...(d.boss?.quick ?? []).map((q, i) => ['boss ' + i, q]),
  ['deep', deep[d.n].q],
];
const each = f => days.flatMap(d => (f(d) || []).map(x => `day ${d.n}: ${x}`));
const strings = x => typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : [];

test('days are numbered in order, and each opens exactly once', () => {
  assert.deepEqual(days.map(d => d.n), Array.from({ length: days.length }, (_, i) => i + 1));
  assert.deepEqual([...path].sort((a, b) => a - b), days.map(d => d.n));
});

test('idea ids are unique', () => {
  assert.equal(Object.keys(ideas).length, days.length * 2);
});

test('every sphere is known, and all of them get at least two ideas', () => {
  const count = Object.fromEntries(spheres.map(s => [s.id, 0]));
  for (const s of Object.values(sphereOf)) { assert.ok(ids.has(s), s); count[s]++; }
  assert.deepEqual(Object.entries(count).filter(([, n]) => n < 2), []);
});

test('every question has four different options and an explanation', () => {
  assert.deepEqual(each(d => questions(d).flatMap(([where, q]) => {
    const o = (q.pics ?? q.o ?? []).map(optionKey);
    return o.length === 4 && new Set(o).size === 4 && q.q && q.w ? [] : [where];
  })), []);
});

test('the right answer is not given away by being much longer than the others', () => {
  let longest = 0, total = 0;
  for (const d of days) for (const [, q] of questions(d)) if (q.o) {
    total++;
    if (q.o.slice(1).every(o => o.length < q.o[0].length)) longest++;
  }
  assert.ok(longest / total < 0.5, `the right answer is the longest in ${longest} of ${total}`);
});

test('lessons have the parts the screens expect', () => {
  assert.deepEqual(each(d => [
    d.a.idea.length >= 4 || 'idea paragraphs', !!d.a.key || 'key', d.a.ex?.p?.length >= 2 || 'example',
    d.a.hunt.length === 3 || 'hunt', d.a.pts.length === 5 || 'a.pts', d.a.r.length === 3 || 'a.r',
    d.b.p.length >= 3 || 'b.p', d.b.pts.length === 3 || 'b.pts', d.b.r.length === 2 || 'b.r',
    d.a.say && d.b.say ? true : 'say', d.a.short && d.b.short ? true : 'short',
    d.home && d.metro ? true : 'home/metro', !d.game !== !d.boss || 'needs a game or a boss',
  ].filter(x => typeof x === 'string')), []);
});

test('a lesson explains its ideas at length, in whole sentences', () => {
  const size = list => list.join('').length, words = s => s.split(/\s+/).filter(w => /[а-яіїєґ\d]/i.test(w)).length;
  assert.deepEqual(each(d => {
    const prose = [...d.a.idea, ...d.a.ex.p, ...d.b.p, ...deep[d.n].p, d.a.key, ...questions(d).map(([, q]) => q.w)];
    const sentences = prose.join(' ').split(/(?<=[.!?…])\s+/).filter(Boolean), choppy = sentences.filter(s => words(s) < 5).length / sentences.length;
    return [size(d.a.idea) >= 1100 || 'idea ' + size(d.a.idea), size(d.a.ex.p) >= 550 || 'example ' + size(d.a.ex.p), size(d.b.p) >= 900 || 'modern ' + size(d.b.p),
      size(deep[d.n].p) >= 600 || 'deep ' + size(deep[d.n].p), choppy <= .12 || 'choppy ' + choppy.toFixed(2)].filter(x => x !== true);
  }), []);
});

test('games are playable', () => {
  assert.deepEqual(each(d => {
    const g = d.game;
    if (!g) return d.boss.pts.length >= 5 && d.boss.quick.length === 3 && d.boss.pts.every(p => ids.has(p[0])) ? [] : ['boss'];
    if (!ids.has(g.s) || !g.w) return ['sphere or explanation'];
    if (g.k === 'est') return g.min < g.v && g.v < g.max ? [] : ['est range'];
    if (g.k === 'lie') return g.p.length === 4 && g.x >= 0 && g.x < 4 ? [] : ['lie'];
    if (g.k === 'order') return g.items.length >= 4 && new Set(g.items).size === g.items.length ? [] : ['order'];
    return ['unknown kind ' + g.k];
  }), []);
});

test('every seventh day on the way is a boss', () => {
  assert.deepEqual(path.filter((n, i) => i % 7 === 6 && i < 70 && !days[n - 1].boss), []);
});
test('links point to ideas met earlier on the way', () => {
  const dayOf = Object.fromEntries(days.flatMap(d => [[d.a.id, d.n], [d.b.id, d.n]]));
  assert.deepEqual(each(d => d.link.filter(([id]) => !(path.indexOf(dayOf[id]) >= 0 && path.indexOf(dayOf[id]) < path.indexOf(d.n))).map(([id]) => id)), []);
});

test('every lesson names https sources', () => {
  assert.deepEqual(each(d => d.src.length >= 2 && d.src.every(([t, u]) => t && u.startsWith('https://')) ? [] : ['src']), []);
});

test('every picture exists, is light, and is credited', () => {
  const used = new Set();
  for (const d of days) {
    for (const p of [d.a.pic, d.a.ex.pic, d.b.pic]) if (p) used.add(p[0]);
    for (const [, q] of questions(d)) for (const p of q.pics ?? []) used.add(p[0]);
  }
  const bad = [...used].filter(id => {
    const f = new URL(`img/${id}.webp`, root);
    return !existsSync(f) || readFileSync(f).length > 200_000 || !credits[id]?.author || !credits[id]?.lic || !credits[id]?.page?.startsWith('https://');
  });
  assert.deepEqual(bad, []);
});

test('every figure a lesson names is implemented', () => {
  assert.deepEqual(each(d => [d.a.fig, d.b.fig, deep[d.n].fig].filter(f => f && typeof figures[f] !== 'function')), []);
});

test('text has no letters from the wrong alphabet and no typewriter apostrophes', () => {
  assert.deepEqual(each(d => strings({ ...d, src: null, deep: { ...deep[d.n], src: null } }).flatMap(s => [
    ...(s.match(/\p{Script=Cyrillic}[a-zA-Z]|[a-zA-Z]\p{Script=Cyrillic}/gu) ?? []),
    ...(s.match(/[ыъэёЫЪЭЁ]/g) ?? []),
    ...(s.match(/[а-яіїєґ]['ʼ][а-яіїєґ]/gi) ?? []),
    ...((s.match(/\*/g) ?? []).length % 2 ? ['odd asterisks: ' + s.slice(0, 40)] : []),
  ])), []);
});

test('every day offers a line to start a real conversation, ending in a question', () => {
  assert.deepEqual(each(d => typeof d.talk === 'string' && d.talk.length > 40 && /\?[»)]?$/.test(d.talk) ? [] : ['talk']), []);
});

test('every day has a deeper note with a title, two paragraphs and a source', () => {
  assert.deepEqual(Object.keys(deep).map(Number), days.map(d => d.n));
  assert.deepEqual(each(d => { const x = deep[d.n]; return x.t && x.p.length === 2 && x.src?.[1].startsWith('https://') ? [] : ['deep']; }), []);
});

test('screens use proper apostrophes too', () => {
  for (const f of ['js/app.js', 'js/figures.js', 'js/voice.js', 'js/pad.js', 'js/wheel.js', 'index.html', 'content/numbers.js', 'content/timeline.js', 'js/figures2.js', 'js/tasks.js', 'js/sync.js'])
    assert.deepEqual(readFileSync(new URL(f, root), 'utf8').match(/[а-яіїєґ]\\?['ʼ][а-яіїєґ]+/gi) ?? [], [], f);
});
