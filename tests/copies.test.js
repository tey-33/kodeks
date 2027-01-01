import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/core.js';
import { merge, same } from '../js/merge.js';
import { sync } from '../js/sync.js';
import { addCopy, readCopies, restored } from '../js/copies.js';

const T = new Date(2027, 0, 4, 9).getTime(), DAY = 864e5;
const learned = (...ids) => ({ ...ids.reduce((s, id) => c.learnIdea(s, id, '2027-01-04'), c.newState('2027-01-04')), at: T });
const many = n => Array.from({ length: n }, (_, i) => `i${i}`);

test('one copy a day is kept: the state before the first change of that day', () => {
  let list = addCopy([], learned('a'), T);
  list = addCopy(list, learned('a', 'b'), T + 36e5);
  assert.equal(list.length, 1);
  assert.deepEqual(Object.keys(c.importState(list[0].text).ideas), ['a']);
  assert.equal(addCopy(list, learned('a', 'b'), T + DAY).length, 2);
});
test('nothing learned yet, nothing to copy; an unchanged state is not copied twice', () => {
  assert.deepEqual(addCopy([], c.newState('2027-01-04'), T), []);
  assert.equal(addCopy(addCopy([], learned('a'), T), learned('a'), T + DAY).length, 1);
});
test('before a restore a second copy is made on the same day', () => {
  assert.equal(addCopy(addCopy([], learned('a'), T), learned('a', 'b'), T + 5, true).length, 2);
});
test('after half a year there are the last seven days and eight weeks, no more', () => {
  let list = [];
  for (let i = 0; i < 180; i++) list = addCopy(list, learned(...many(i + 1)), T + i * DAY);
  const ages = list.map(x => Math.round((T + 179 * DAY - x.at) / DAY));
  for (let d = 0; d < 7; d++) assert.ok(ages.includes(d), `day ${d}`);
  assert.ok(list.length <= 15, String(list.length));
  assert.ok(Math.max(...ages) >= 42 && Math.max(...ages) < 63, String(Math.max(...ages)));
});
test('damaged storage gives the copies that can still be read', () => {
  assert.deepEqual(readCopies(null), []); assert.deepEqual(readCopies('{oops'), []); assert.deepEqual(readCopies('{"a":1}'), []);
  const good = addCopy([], learned('a'), T);
  assert.deepEqual(readCopies(JSON.stringify([...good, { at: T, text: 'x' }, null])), good);
});

const spoiled = { ...learned('a', 'b', 'junk'), at: T + 9 };
spoiled.ideas.a = { s: 0, n: 999999, due: '2099-01-01' };
function github(state) {
  let text = c.exportState(state);
  const b64 = s => Buffer.from(s, 'utf8').toString('base64');
  return { get state() { return c.importState(text); }, fetch: async (_, o = {}) => {
    if (o.method !== 'PUT') return new Response(JSON.stringify({ sha: 's', content: b64(text) }));
    text = Buffer.from(JSON.parse(o.body).content, 'base64').toString('utf8'); return new Response('{}');
  } };
}
test('a restored copy replaces spoiled progress on GitHub and on the other device', async () => {
  const far = github(spoiled), good = learned('a', 'b'), cfg = { repo: 'me/p', key: 'k' };
  const phone = restored(good, spoiled, T + DAY);
  const got = await sync(cfg, phone, far.fetch);
  assert.equal(got.sent, true); assert.ok(same(got.state, phone));
  assert.deepEqual(far.state.ideas, good.ideas);
  const laptop = await sync(cfg, spoiled, far.fetch);
  assert.deepEqual(laptop.state.ideas, good.ideas);
});
test('after a restore both devices join their progress as before', () => {
  const base = restored(learned('a'), spoiled, T + DAY);
  const m = merge(c.learnIdea(base, 'x', '2027-01-05'), c.learnIdea(base, 'y', '2027-01-05'));
  assert.deepEqual(Object.keys(m.ideas).sort(), ['a', 'x', 'y']);
});
test('a file with a far-off restore mark cannot block later restores', () => {
  const evil = c.importState(c.exportState({ ...spoiled, epoch: Number.MAX_SAFE_INTEGER }));
  assert.equal(evil.epoch, 0);
  const near = { ...spoiled, epoch: T + 5 * DAY };
  assert.ok(restored(learned('a'), near, T).epoch > near.epoch);
});
