/* Copies of the progress kept on this device only. Whoever gets hold of the GitHub key cannot reach them.
   A copy is { at, text }: text is the same as in a backup file. */
import { dayKey, exportState, importState } from './core.js';
import { same } from './merge.js';

const DAYS = 7, WEEKS = 8;
const week = at => Math.floor(Date.parse(dayKey(new Date(at))) / 6048e5);

/* Called with the state before a change, so the first change of a day leaves yesterday's state behind. */
export function addCopy(list, state, now, force = false) {
  if (!Object.keys(state.ideas).length) return list;
  if (!force && list.some(x => dayKey(new Date(x.at)) === dayKey(new Date(now)))) return list;
  if (list.length && same(importState(list.at(-1).text), state)) return list;
  return prune([...list, { at: now, text: exportState(state) }]);
}
function prune(list) {
  const last = (f, n) => new Set([...new Set(list.map(f))].slice(-n));
  const day = x => dayKey(new Date(x.at)), days = last(day, DAYS), weeks = last(x => week(x.at), WEEKS);
  return list.filter((x, i) => days.has(day(x)) ? list.filter(y => day(y) === day(x)).slice(-3).includes(x) || list.findIndex(y => day(y) === day(x)) === i
    : weeks.has(week(x.at)) && list.findIndex(y => week(y.at) === week(x.at)) === i);
}
export function readCopies(raw) {
  let list;
  try { list = JSON.parse(raw); } catch { return []; }
  return Array.isArray(list) ? list.filter(x => { try { importState(x.text); return Number.isSafeInteger(x.at); } catch { return false; } }) : [];
}

/* A restored state carries a newer epoch, so syncing replaces the other copies with it and does not mix them back in. */
export const restored = (state, current, now) => ({ ...state, at: now, epoch: Math.max(now, (current.epoch ?? 0) + 1) });
