/* Which question to ask next. Keeps repeats fresh, so the answer is recalled and not recognised by its wording. */
import { shuffle, ideaLevel } from './core.js';

const stems = text => text.toLowerCase().split(/[^\p{L}]+/u).filter(w => w.length > 4).map(w => w.slice(0, 5));
const pick = (list, seed) => shuffle(list, seed)[0];

/* "Which idea is this about?" The clue must not contain the name. Needs three other ideas already met,
   not counting the twin from the same day: the clue could fit both. */
export function whichIdea(idea, ideas, met, seed) {
  const name = stems(idea.short), clean = t => !name.some(s => t.toLowerCase().includes(s));
  const clues = [idea.key, ...idea.pts].filter(t => t && t.length > 25 && clean(t));
  const ids = Object.keys(ideas), twin = ids[ids.indexOf(idea.id) ^ 1]; // ideas come in pairs, two a day
  const others = shuffle(met.filter(id => id !== idea.id && id !== twin && ideas[id]), seed + idea.id).slice(0, 3);
  if (!clues.length || others.length < 3) return null;
  const clue = pick(clues, seed);
  return { q: `Про що це? «${clue.replace(/[.]$/, '')}»`, o: [idea.short, ...others.map(id => ideas[id].short)], w: idea.pts.find(p => p !== clue) };
}

/* `extra` is the question of a deeper note, once that note has been read. */
export function questionPool(idea, ideas, met, extra) {
  const names = [1, 2].map(k => whichIdea(idea, ideas, met, `${idea.id}${k}`)).filter(Boolean);
  const seen = new Set();
  return [...idea.r, ...(extra ? [extra] : []), ...(idea.hunt ?? [idea.q]), ...names].filter(q => !seen.has(q.q) && seen.add(q.q));
}
export function reviewQuestion(idea, n, ideas, met, extra) {
  const pool = questionPool(idea, ideas, met, extra);
  return pool[n % pool.length];
}

/* Free practice: different ideas, the shakiest ones first. */
export function mix(state, ideas, count, seed, extraOf = () => null) {
  const met = Object.keys(state.ideas).filter(id => ideas[id]), order = shuffle(met, seed);
  return order.map((id, i) => [ideaLevel(state.ideas[id]) + i / order.length, id]).sort((a, b) => a[0] - b[0]).slice(0, count)
    .map(([, id]) => ({ id, q: pick(questionPool(ideas[id], ideas, met, extraOf(id)), seed + id) }));
}

/* Events to put in order: from finished days, far enough apart that reasoning helps (older dates need wider gaps). */
export function eventsToSort(timeline, done, count, seed) {
  const picked = [];
  for (const e of shuffle(timeline.filter(x => done.has(x[2])), seed)) {
    if (picked.length < count && picked.every(p => Math.abs(p[0] - e[0]) >= Math.max(5, (2026 - Math.max(p[0], e[0])) * .08))) picked.push(e);
  }
  return picked.length < count ? null : picked.sort((a, b) => a[0] - b[0]);
}
export const yearLabel = ([y, , , x]) => x?.l ?? String(y);
export const gapBefore = (from, to) => (to - from >= 40 ? to - from : 0);

/* Anchor numbers. state.numbers[id] counts good guesses in a row; 0 means the last one was far off. */
export const answerNumber = (state, id, ok) =>
  ({ ...state, numbers: { ...state.numbers, [id]: ok ? Math.min(99, (state.numbers?.[id] ?? 0) + 1) : 0 } });
export function nextNumbers(state, numbers, count, seed) {
  const turn = x => { const n = state.numbers?.[x.id]; return n === 0 ? -1 : n ?? 0; }; // missed, new, then the least known
  return shuffle(numbers, seed).sort((a, b) => turn(a) - turn(b)).slice(0, count);
}
