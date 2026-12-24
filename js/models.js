/* The arithmetic behind the interactive figures. No DOM here, so tests can check it. */
export const MONTH = 29.53;
export const moonLit = day => (1 - Math.cos(2 * Math.PI * day / MONTH)) / 2;
export function moonPhase(day) {
  const f = day / MONTH, near = (x, w) => Math.abs(f - x) < w;
  if (near(0, .035) || near(1, .035)) return 'молодик';
  if (near(.5, .035)) return 'повня';
  if (near(.25, .025)) return 'перша чверть';
  if (near(.75, .025)) return 'остання чверть';
  return f < .25 ? 'молодий серп' : f < .5 ? 'Місяць росте' : f < .75 ? 'Місяць старіє' : 'старий серп';
}

/* Everyone sick tests positive; a share of the healthy is scared for nothing. */
export function positives(people, sick, falseRate) {
  const scared = Math.round((people - sick) * falseRate);
  return { sick, scared, chance: sick / (sick + scared) };
}
export const priceFactor = (percent, years) => (1 + percent / 100) ** years;
export const grains = square => ({ here: 2n ** BigInt(square - 1), total: 2n ** BigInt(square) - 1n });
export const gamma = v => 1 / Math.sqrt(1 - v * v);

/* Birds find the visible moths twice as often as the hidden ones. */
export function nextDarkShare(share, darkBark) {
  const dark = darkBark ? 1 : .5, light = darkBark ? .5 : 1;
  return share * dark / (share * dark + (1 - share) * light);
}
export function costOf(values, picked) {
  let index = -1;
  values.forEach((v, i) => { if (i !== picked && (index < 0 || v > values[index])) index = i; });
  return { cost: values[index], index };
}
export const fitsRule = ([a, b, c]) => a < b && b < c;

export function random(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/* Waves of infection on a grid. Each sick person meets `contacts` people nearby. Returns growing sets of everyone infected so far. */
export function outbreak(w, h, vaccinated, contacts, seed) {
  const rnd = random(seed), n = w * h, order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const immune = new Set(order.slice(0, Math.round(n * vaccinated)));
  const first = order.at(-1), hit = new Set([first]), waves = [new Set(hit)]; waves.immune = immune;
  for (let front = [first]; front.length;) {
    const next = [];
    for (const p of front) for (let k = 0; k < contacts; k++) {
      const x = p % w + Math.floor(rnd() * 7) - 3, y = Math.floor(p / w) + Math.floor(rnd() * 7) - 3, q = y * w + x;
      if (x < 0 || y < 0 || x >= w || y >= h || immune.has(q) || hit.has(q)) continue;
      hit.add(q); next.push(q);
    }
    if (next.length) waves.push(new Set(hit));
    front = next;
  }
  return waves;
}

/* A shower: you turn the tap by how wrong the water feels, but it answers `delay` seconds later. */
export const GOAL = 38;
export function shower(delay, push, seconds = 60) {
  const tap = [15], temp = [];
  for (let t = 0; t < seconds; t++) {
    temp.push(tap[Math.max(0, t - delay)]);
    tap.push(Math.min(70, Math.max(8, tap[t] + (GOAL - temp[t]) * push / 10)));
  }
  return temp;
}
export function showerVerdict(temp) {
  const end = temp.slice(-20), swing = Math.max(...end) - Math.min(...end);
  return swing > 6 ? 'wild' : swing > 1.5 || Math.abs(end.at(-1) - GOAL) > 1.5 ? 'slow' : 'calm';
}

/* Monty Hall: three doors, one car, and a host who knows. `first` is 1 when the first pick was right. */
export const montyWins = (change, first) => change !== !!first;
export const montyOpens = (car, pick, seed) => { const free = [0, 1, 2].filter(d => d !== car && d !== pick); return free[seed % free.length]; };
export function montyMany(games, seed) {
  const rnd = random(seed); let stay = 0;
  for (let i = 0; i < games; i++) stay += Math.floor(rnd() * 3) === Math.floor(rnd() * 3);
  return { stay, change: games - stay };
}
export function sharedBirthday(people) {
  let none = 1; for (let i = 0; i < people; i++) none *= (365 - i) / 365;
  return 1 - none;
}
/* true = cooperate */
export const titForTat = history => history.length ? history.at(-1) : true;
export const payoff = (me, other) => me ? (other ? 3 : 0) : (other ? 5 : 1);
