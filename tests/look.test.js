import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { days, path, spheres, credits } from '../content/index.js';
import { FIELDS, fieldOf, coverOf, weekOf, chapters, motif } from '../js/look.js';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => (x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

test('every sphere belongs to exactly one field, and a field is one unbroken arc of the wheel', () => {
  assert.deepEqual(FIELDS.flatMap(f => f.spheres).sort(), spheres.map(s => s.id).sort());
  const ring = spheres.map(s => fieldOf(s.id)), turns = ring.filter((f, i) => f !== ring.at(i - 1)).length;
  assert.equal(turns, FIELDS.length);
});
test('text can be read on every field colour, and field text on its own tint, in light and dark', () => {
  const [light, dark] = css.split('/* dark fields */');
  for (const f of FIELDS) {
    const rule = src => src.match(new RegExp(`\\[data-f="${f.id}"\\] \\{([^}]*)\\}`))[1], v = (src, k) => rule(src).match(new RegExp(`--${k}: (#[0-9a-f]{6})`))?.[1];
    assert.ok(ratio(v(light, 'f'), v(light, 'on')) >= 4.5, `${f.id} block`);
    assert.ok(ratio(v(light, 'acc'), v(light, 'tint')) >= 4.5, `${f.id} light`);
    assert.ok(ratio(v(dark, 'acc'), v(dark, 'tint')) >= 4.5, `${f.id} dark`);
  }
});
test('a day shows its first picture on the cover, or none', () => {
  for (const d of days) { const id = coverOf(d); if (id) assert.ok(credits[id], id); }
  assert.equal(coverOf({ a: { ex: { pic: ['x', ''] } }, b: { pic: ['y', ''] } }), 'x');
  assert.equal(coverOf({ a: { ex: {} }, b: {} }), null);
});
test('the week around a day is the seven lessons between two bosses', () => {
  assert.deepEqual(weekOf(path, path[0]), path.slice(0, 7));
  assert.deepEqual(weekOf(path, path[7]), path.slice(7, 14));
  assert.deepEqual(weekOf(path, path[73]), path.slice(70, 77));
});
test('the steps of a lesson fall into a few named chapters that keep their order', () => {
  const names = ['guess', 'idea', 'example', 'hunt0', 'hunt1', 'modern', 'modernQ', 'game', 'pro', 'explain', 'task', 'end'];
  assert.deepEqual(chapters(names, 0).map(x => [x.name, x.size, x.done]), [['Ідея', 5, 0], ['Сучасне', 2, 0], ['Гра', 1, 0], ['Виклик', 1, 0], ['Пояснення', 2, 0]]);
  assert.deepEqual(chapters(names, 6).map(x => x.done), [5, 1, 0, 0, 0]);
  assert.deepEqual(chapters(names, 11).map(x => x.done), [5, 2, 1, 1, 2]);
  assert.equal(chapters(['guess', 'boss', 'quick0', 'end'], 0)[1].name, 'Бос');
});
test('a day without a picture gets a drawing of its field, always the same one', () => {
  for (const f of FIELDS) {
    assert.equal(motif(f.id, 5), motif(f.id, 5)); assert.notEqual(motif(f.id, 5), motif(f.id, 6));
    assert.match(motif(f.id, 5), /^<svg [^>]*aria-hidden="true"/); assert.doesNotMatch(motif(f.id, 5), /NaN|undefined/); assert.ok(motif(f.id, 5).length < 9000);
  }
});
