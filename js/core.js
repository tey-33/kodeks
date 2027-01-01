// Learning rules. No DOM here, so everything can be tested with `npm test`.

export const LEVELS = ['чув', 'впізнаю', 'підтримаю розмову', 'поясню іншому'];
const GAPS = [1, 3, 7, 21, 45]; // days until the next review, by stage
const TOP = GAPS.length - 1;
const BACKUP_EVERY = 7;

const pad = n => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = key => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const addDays = (key, n) => new Date(utc(key) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);

export const newState = today => ({ v: 1, started: today, ideas: {}, days: {}, active: [], run: null, mode: null, backup: null, numbers: {}, tasks: {}, at: 0, epoch: 0 });

export const ideaLevel = idea => Math.min(LEVELS.length - 1, idea.s);

export function learnIdea(state, id, today) {
  if (state.ideas[id]) return state;
  return { ...state, ideas: { ...state.ideas, [id]: { s: 0, n: 0, due: addDays(today, GAPS[0]) } } };
}

export function answerReview(state, id, ok, today) {
  const old = state.ideas[id];
  if (!old) return state;
  const s = ok ? Math.min(TOP, old.s + 1) : Math.max(0, ideaLevel(old) - 1);
  const due = addDays(today, ok ? GAPS[s] : GAPS[0]);
  return { ...state, ideas: { ...state.ideas, [id]: { s, n: old.n + 1, due } } };
}

// A miss in free practice: ask again tomorrow, but leave the level to the scheduled reviews.
export function bringForward(state, id, today) {
  const old = state.ideas[id], soon = addDays(today, 1);
  return !old || old.due <= soon ? state : { ...state, ideas: { ...state.ideas, [id]: { ...old, due: soon } } };
}

// sphereOf: { ideaId: sphereId } for every idea that exists in the lessons.
export function dueIdeas(state, today, limit, sphereOf) {
  const left = Object.keys(state.ideas)
    .filter(id => sphereOf[id] && state.ideas[id].due <= today)
    .sort((a, b) => state.ideas[a].due.localeCompare(state.ideas[b].due) || a.localeCompare(b))
    .slice(0, limit);
  const out = [];
  while (left.length) {
    const last = out.length ? sphereOf[out[out.length - 1]] : null;
    const i = left.findIndex(id => sphereOf[id] !== last);
    out.push(left.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return out;
}

export const reviewKind = idea => (idea.s === 2 || (idea.s > 2 && idea.n % 2 === 0) ? 'explain' : 'quiz');
export const explainPassed = (covered, total) => total > 0 && covered / total >= 0.6;

/* The first month was published as days 1–30. Newer weeks keep their own numbers and are woven in between,
   so new spheres come early and nobody's finished days change. Weeks stay whole: each ends with a boss. */
export function weave(total, first, week = 7) {
  const old = Array.from({ length: first }, (_, i) => i + 1), fresh = Array.from({ length: total - first }, (_, i) => first + 1 + i), out = [];
  while (old.length || fresh.length) out.push(...old.splice(0, week), ...fresh.splice(0, week));
  return out;
}
export function nextDay(state, path, today) {
  const n = path.find(x => !state.days[x]);
  if (!n) return { n: null, status: 'finished' };
  return { n, status: Object.values(state.days).some(d => d.done >= today) ? 'tomorrow' : 'open' };
}

export function completeDay(state, n, today, rating) {
  const old = state.days[n];
  return { ...state, run: null, days: { ...state.days, [n]: { ...old, done: old?.done ?? today, rating } } };
}
// The optional deeper note of a finished day has been read.
export const markDeep = (state, n) =>
  state.days[n] ? { ...state, days: { ...state.days, [n]: { ...state.days[n], deep: true } } } : state;

export const saveRun = (state, run) => ({ ...state, run });

export const markActive = (state, today) =>
  state.active.includes(today) ? state : { ...state, active: [...state.active, today] };

export const lastWeek = (state, today) =>
  Array.from({ length: 7 }, (_, i) => { const day = addDays(today, i - 6); return { day, on: state.active.includes(day) }; });

export function sphereLevels(state, sphereOf) {
  const out = {};
  for (const [id, sphere] of Object.entries(sphereOf)) {
    const row = out[sphere] ??= { known: 0, total: 0, sum: 0 };
    row.total++;
    if (state.ideas[id]) { row.known++; row.sum += ideaLevel(state.ideas[id]); }
  }
  for (const [k, { known, total, sum }] of Object.entries(out))
    out[k] = { known, total, level: known ? Math.floor(sum / known) : -1 };
  return out;
}

export const needsBackup = (state, today) =>
  Object.keys(state.ideas).length > 0 && daysBetween(state.backup ?? state.started, today) >= BACKUP_EVERY;
export const markBackup = (state, today) => ({ ...state, backup: today });

export const exportState = state => JSON.stringify({ app: 'kodeks', state }, null, 1);

const isDay = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;

export function importState(text) {
  const bad = () => { throw new Error('BAD_BACKUP'); };
  let raw;
  try { raw = JSON.parse(text); } catch { bad(); }
  const s = raw?.app === 'kodeks' ? raw.state : null;
  if (!s || s.v !== 1 || !isDay(s.started) || typeof s.ideas !== 'object' || typeof s.days !== 'object' || !Array.isArray(s.active)) bad();
  const ideas = {}, days = {};
  for (const [id, x] of Object.entries(s.ideas)) {
    if (!/^[\w-]+$/.test(id) || !isInt(x?.s, 0, TOP) || !isInt(x.n, 0, 1e6) || !isDay(x.due)) bad();
    ideas[id] = { s: x.s, n: x.n, due: x.due };
  }
  for (const [n, x] of Object.entries(s.days)) {
    if (!/^\d+$/.test(n) || !isDay(x?.done)) bad();
    days[n] = { done: x.done, rating: isInt(x.rating, 1, 3) ? x.rating : null, ...(x.deep === true && { deep: true }) };
  }
  if (!s.active.every(isDay)) bad();
  const run = isInt(s.run?.day, 1, 999) && isInt(s.run.step, 0, 99) ? { day: s.run.day, step: s.run.step } : null;
  return {
    v: 1, started: s.started, ideas, days, active: [...new Set(s.active)], run,
    mode: ['home', 'metro'].includes(s.mode) ? s.mode : null, backup: isDay(s.backup) ? s.backup : null,
    numbers: Object.fromEntries(Object.entries(s.numbers ?? {}).filter(([id, n]) => /^\w+$/.test(id) && isInt(n, 0, 99))),
    tasks: Object.fromEntries(Object.entries(s.tasks ?? {}).filter(([id, n]) => /^\w+$/.test(id) && isInt(n, 0, 2))),
    at: Number.isSafeInteger(s.at) && s.at > 0 ? s.at : 0,
    epoch: Number.isSafeInteger(s.epoch) && s.epoch > 0 && s.epoch < Date.now() + 30 * 864e5 ? s.epoch : 0, // when a copy was last restored
  };
}

function random(seed) { // small seeded generator, so a question keeps its order while it is on screen
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return () => {
    h = (h + 0x6D2B79F5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, seed) {
  const a = [...list], r = random(seed);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function scrambled(list, seed) {
  const a = shuffle(list, seed);
  return a.length > 1 && a.every((x, i) => x === list[i]) ? [...a.slice(1), a[0]] : a;
}

export function judgeEstimate(guess, truth) {
  const ratio = Math.max(guess, truth) / Math.max(Math.min(guess, truth), Number.MIN_VALUE);
  return ratio <= 1.15 ? 'exact' : ratio <= 2 ? 'close' : ratio <= 10 ? 'order' : 'far';
}
