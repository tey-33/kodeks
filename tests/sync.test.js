import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/core.js';
import { merge, same } from '../js/merge.js';
import { sync, check, SyncError, pathOf } from '../js/sync.js';

const D = '2027-01-10', D2 = '2027-01-11', D3 = '2027-01-14';
const at = (s, t) => ({ ...s, at: t });
const done = (s, n, day, ids) => c.completeDay(ids.reduce((x, id) => c.learnIdea(x, id, day), s), n, day, null);
const start = at(done(c.newState(D), 1, D, ['a', 'b']), 1);

test('two devices that went different ways end up with everything from both', () => {
  const phone = at(done(c.answerReview(start, 'a', true, D2), 2, D2, ['x', 'y']), 5);
  const laptop = at({ ...c.markActive(c.answerReview(start, 'b', true, D2), D2), numbers: { light: 2 }, tasks: { t1: 2 } }, 9);
  const m = merge(phone, laptop);
  assert.deepEqual(Object.keys(m.ideas).sort(), ['a', 'b', 'x', 'y']);
  assert.equal(m.ideas.a.s, 1); assert.equal(m.ideas.b.s, 1);
  assert.deepEqual(Object.keys(m.days), ['1', '2']);
  assert.equal(m.numbers.light, 2); assert.equal(m.tasks.t1, 2);
});
test('the order of merging does not matter, and merging again changes nothing', () => {
  const a = at(c.answerReview(start, 'a', false, D2), 5), b = at({ ...c.answerReview(start, 'b', true, D2), mode: 'metro', tasks: { q: 1 } }, 7);
  assert.ok(same(merge(a, b), merge(b, a)));
  assert.ok(same(merge(merge(a, b), b), merge(a, b)));
  assert.ok(same(merge(a, a), a));
});
test('the review that happened later wins, even when it was a miss', () => {
  const once = c.answerReview(start, 'a', true, D2), missed = c.answerReview(once, 'a', false, D3);
  assert.equal(merge(at(once, 9), at(missed, 3)).ideas.a.s, missed.ideas.a.s);
});
test('an idea brought forward by a miss in free practice stays early', () => {
  const later = c.answerReview(start, 'a', true, D2), soon = c.bringForward(later, 'a', D2);
  assert.equal(merge(at(later, 9), at(soon, 5)).ideas.a.due, soon.ideas.a.due);
});
test('ratings, notes and the first date of a day survive', () => {
  const a = at(c.completeDay(start, 1, D2, 3), 4), b = at(c.markDeep(start, 1), 6), m = merge(a, b);
  assert.equal(m.days[1].rating, 3); assert.equal(m.days[1].deep, true); assert.equal(m.days[1].done, D);
});
test('the place in an unfinished lesson is kept, but not of a finished one', () => {
  const mid = at(c.saveRun(start, { day: 2, step: 4 }), 3), other = at(start, 8);
  assert.deepEqual(merge(mid, other).run, { day: 2, step: 4 });
  assert.equal(merge(mid, at(done(start, 2, D2, ['x', 'y']), 8)).run, null);
});
test('a brand new device cannot wipe the progress', () => {
  const m = merge(at(c.newState(D3), 99), start);
  assert.deepEqual(m.ideas, start.ideas); assert.equal(m.started, D);
});

/* A small stand-in for the two GitHub addresses the app talks to. */
function github({ isPrivate = true, file = null, key = 'github_pat_good', race = 0 } = {}) {
  const g = { file, sha: file ? 's0' : null, puts: 0, log: [] };
  g.fetch = async (url, o = {}) => {
    g.log.push(`${o.method ?? 'GET'} ${url}`);
    const res = (status, body) => ({ ok: status < 300, status, json: async () => body });
    if (o.headers.authorization !== `Bearer ${key}`) return res(401, {});
    if (/\/repos\/me\/kodeks-progress$/.test(url)) return res(200, { private: isPrivate });
    if (!url.startsWith('https://api.github.com/repos/me/kodeks-progress/contents/progress.json')) return res(404, {});
    if (o.method === 'PUT') {
      const body = JSON.parse(o.body);
      if (race-- > 0) { g.sha = 'other' + race; return res(409, {}); }
      if ((body.sha ?? null) !== g.sha) return res(g.sha ? 409 : 422, {});
      g.puts++; g.file = Buffer.from(body.content, 'base64').toString('utf8'); g.sha = 's' + g.puts;
      return res(200, { content: { sha: g.sha } });
    }
    return g.file === null ? res(404, {}) : res(200, { sha: g.sha, content: Buffer.from(g.file).toString('base64').replace(/.{60}/g, '$&\n') });
  };
  return g;
}
const cfg = { repo: 'me/kodeks-progress', key: 'github_pat_good' };
const code = p => p.then(() => 'no error', e => (e instanceof SyncError ? e.code : 'other: ' + e.message));

test('the first save creates the file, the second device reads it back', async () => {
  const g = github(), one = await sync(cfg, start, g.fetch);
  assert.equal(one.sent, true); assert.equal(one.changed, false);
  const two = await sync(cfg, c.newState(D3), g.fetch);
  assert.equal(two.changed, true); assert.deepEqual(two.state.ideas, start.ideas);
});
test('nothing is sent when nothing is new', async () => {
  const g = github(); await sync(cfg, start, g.fetch);
  const again = await sync(cfg, { ...start, at: 50 }, g.fetch);
  assert.equal(again.sent, false); assert.equal(g.puts, 1);
});
test('if the other device saves at the same moment, the app merges and tries again', async () => {
  const g = github({ file: c.exportState(at(done(start, 2, D2, ['x', 'y']), 3)), race: 1 });
  const r = await sync(cfg, at(c.answerReview(start, 'a', true, D2), 4), g.fetch);
  assert.equal(r.sent, true); assert.ok(r.state.ideas.x); assert.equal(c.importState(g.file).ideas.a.s, 1);
});
test('a public repository is refused', async () => {
  assert.equal(await code(check(cfg, github({ isPrivate: false }).fetch)), 'public');
  assert.equal(await code(check(cfg, github().fetch)), 'no error');
});
test('a key to the whole account is refused before it is sent anywhere', async () => {
  const g = github();
  assert.equal(await code(check({ ...cfg, key: 'ghp_wholeaccount' }, g.fetch)), 'wide');
  assert.deepEqual(g.log, []);
});
test('problems have names the screen can explain', async () => {
  assert.equal(await code(check({ ...cfg, key: 'github_pat_old' }, github().fetch)), 'key');
  assert.equal(await code(check({ ...cfg, repo: 'me/none' }, github().fetch)), 'missing');
  assert.equal(await code(sync(cfg, start, async () => { throw new TypeError('Failed to fetch'); })), 'offline');
  assert.equal(await code(sync(cfg, start, github({ file: '{"half":' }).fetch)), 'broken');
});
test('a broken file on GitHub is never overwritten', async () => {
  const g = github({ file: 'oops' }); await code(sync(cfg, start, g.fetch));
  assert.equal(g.file, 'oops'); assert.equal(g.puts, 0);
});
test('the key travels only to api.github.com, in a header and never in the address', async () => {
  const g = github(); await check(cfg, g.fetch); await sync(cfg, start, g.fetch);
  assert.ok(g.log.length && g.log.every(x => x.includes(' https://api.github.com/') && !x.includes(cfg.key)));
});
test('the key is never part of a backup file', () => {
  assert.ok(!c.exportState({ ...start, key: 'github_pat_x' }).includes('github_pat') || !JSON.stringify(c.importState(c.exportState({ ...start, key: 'github_pat_x' }))).includes('github_pat'));
});
test('the owner comes from the address of the site', () => {
  assert.equal(pathOf('tey.github.io'), 'tey/kodeks-progress'); assert.equal(pathOf('localhost'), '');
});
