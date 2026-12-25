import { test } from 'node:test';
import assert from 'node:assert/strict';
import timeline from '../content/timeline.js';
import { days } from '../content/index.js';
import { eventsToSort, gapBefore } from '../js/practice.js';

test('the timeline runs forward, one entry a year, and points to real days', () => {
  timeline.forEach(([y, t, d], i) => { assert.ok(days[d - 1], t); if (i) assert.ok(y > timeline[i - 1][0], t); });
});
test('every week of lessons adds something to the timeline', () => {
  for (let w = 0; w < Math.floor(days.length / 7); w++) assert.ok(timeline.filter(([, , d]) => d > w * 7 && d <= w * 7 + 7).length >= 5, 'week ' + (w + 1));
});
test('sorting uses only finished days, in order, and never two dates that are too close to tell apart', () => {
  const done = new Set([1, 2, 3, 4, 5, 11, 16, 17, 20, 24]);
  for (let i = 0; i < 40; i++) {
    const list = eventsToSort(timeline, done, 5, 's' + i);
    assert.equal(list.length, 5);
    list.forEach(([y, , d], k) => { assert.ok(done.has(d)); if (k) assert.ok(y - list[k - 1][0] >= Math.max(5, (2026 - y) * .08), `${list[k - 1][0]} ${y}`); });
  }
  assert.notDeepEqual(eventsToSort(timeline, done, 5, 'a'), eventsToSort(timeline, done, 5, 'b'));
  assert.equal(eventsToSort(timeline, new Set([1]), 5, 's'), null);
});
test('long silences between events are named in years', () => {
  assert.equal(gapBefore(1054, 1145), 91); assert.equal(gapBefore(1949, 1957), 0);
});
