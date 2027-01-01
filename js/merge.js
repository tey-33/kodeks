/* Joins the progress of two devices. Nothing learned on either of them is lost; the order of joining does not matter. */
const keys = (a, b) => [...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])].sort();
const sorted = x => Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, sorted(x[k])])) : x;
const text = s => JSON.stringify(sorted({ ...s, at: 0 }));
export const same = (a, b) => text(a) === text(b);

/* More answers means later. With as many answers, the earlier date: practice may have brought the idea forward. */
function idea(a, b) {
  if (!a || !b) return a ?? b;
  if (a.n !== b.n) return a.n > b.n ? a : b;
  if (a.due !== b.due) return a.due < b.due ? a : b;
  return a.s <= b.s ? a : b;
}
function day(newer, older) {
  if (!newer || !older) return newer ?? older;
  return { done: newer.done < older.done ? newer.done : older.done, rating: newer.rating ?? older.rating, ...((newer.deep || older.deep) && { deep: true }) };
}

export function merge(a, b) {
  if ((a.epoch ?? 0) !== (b.epoch ?? 0)) return (a.epoch ?? 0) > (b.epoch ?? 0) ? a : b; // a copy was restored: it replaces, not joins
  const later = a.at !== b.at ? a.at > b.at : text(a) > text(b), n = later ? a : b, o = later ? b : a;
  const days = Object.fromEntries(keys(n.days, o.days).map(k => [k, day(n.days[k], o.days[k])]));
  const run = [n.run, o.run].find(r => r && !days[r.day]) ?? null;
  return {
    v: 1, at: n.at, epoch: n.epoch ?? 0, started: n.started < o.started ? n.started : o.started,
    ideas: Object.fromEntries(keys(n.ideas, o.ideas).map(k => [k, idea(n.ideas[k], o.ideas[k])])),
    days, active: [...new Set([...n.active, ...o.active])].sort(), run, mode: n.mode ?? o.mode,
    backup: [n.backup, o.backup].filter(Boolean).sort().at(-1) ?? null,
    numbers: Object.fromEntries(keys(n.numbers, o.numbers).map(k => [k, n.numbers[k] ?? o.numbers[k]])),
    tasks: Object.fromEntries(keys(n.tasks, o.tasks).map(k => [k, Math.max(n.tasks[k] ?? 0, o.tasks[k] ?? 0)])),
  };
}
