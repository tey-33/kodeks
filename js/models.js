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

/* ---------- second month ---------- */
export const rate = (barrier, kelvin) => Math.exp(-barrier * 1000 / (8.314 * kelvin)); // Arrhenius: share of molecules that get over the hill
/* Ballots: [how many people, their order of preference as letters]. */
export function oneRound(ballots) { const n = {}; for (const [k, o] of ballots) n[o[0]] = (n[o[0]] ?? 0) + k; return n; }
export function twoRounds(ballots) {
  const first = oneRound(ballots), out = Object.keys(first).sort((a, b) => first[a] - first[b])[0], left = Object.keys(first).filter(x => x !== out), n = Object.fromEntries(left.map(x => [x, 0]));
  for (const [k, o] of ballots) n[[...o].find(x => x !== out)] += k;
  return { out, ...n };
}
export function duels(ballots) {
  const all = [...ballots[0][1]], wins = Object.fromEntries(all.map(x => [x, 0]));
  all.forEach((a, i) => all.slice(i + 1).forEach(b => { const forA = ballots.reduce((s, [k, o]) => s + (o.indexOf(a) < o.indexOf(b) ? k : -k), 0); if (forA) wins[forA > 0 ? a : b]++; }));
  return wins;
}
/* Griffith and Irwin: stress at failure = toughness / √(π · crack). A crack in mm, the load in kg per cm². Steel yields first if it can. */
const METAL = { glass: [.75, Infinity], steel: [100, 300] };
export function holds(kind, crack) { const [k, yields] = METAL[kind], s = k / Math.sqrt(Math.PI * crack / 1000); return { load: Math.min(s, yields) * 10.2, bends: s > yields }; }
export const diagonal = list => list.map((x, i) => (x[i] === '5' ? '4' : '5')).join('');
export const stretch = lat => 1 / Math.cos(lat * Math.PI / 180);
export const mercY = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
export const ways = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
export const hop = (balls, rnd) => { const i = Math.floor(rnd() * balls.length); return balls.map((b, j) => (j === i ? !b : b)); }; // Ehrenfest's urns
/* Five people fish in one lake of 100 tonnes that regrows fastest when it is half full. */
export function lake(each, years = 30) {
  let s = 100, total = 0, dead = null; const stock = [s];
  for (let y = 1; y <= years; y++) { const c = Math.min(s, each * 5); s -= c; total += c; s = Math.min(100, s + .5 * s * (1 - s / 100)); if (s < 1) { s = 0; dead ??= y; } stock.push(s); }
  return { stock, total, dead };
}
/* Sixty people, two rounds. A score is part skill, which stays, and part luck, which is drawn anew. */
export function rounds(luck, seed = 4) {
  const rnd = random(seed), bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  return Array.from({ length: 60 }, () => { const s = bell() * Math.sqrt(1 - luck), score = () => 100 + 15 * (s + bell() * Math.sqrt(luck)); return [score(), score()]; });
}
/* A chain of rigid links zigzagging over a given width: pulling only flattens it. */
export const chain = (width, links = 24, link = 11) => { const dx = width / links, dy = Math.sqrt(Math.max(0, link * link - dx * dx)); return Array.from({ length: links + 1 }, (_, i) => [i * dx, i % 2 ? dy / 2 : -dy / 2]); };
/* Where one electron lands, from −1 to 1. */
const FRINGE = 14, sinc = x => (Math.abs(x) < 1e-6 ? 1 : Math.sin(x) / x), wide = x => sinc(3.6 * x) ** 2;
export const darkest = Math.PI / 2 / FRINGE;
const glow = { two: x => wide(x) * Math.cos(FRINGE * x) ** 2, one: wide, seen: wide };
export function hit(mode, rnd) { for (;;) { const x = rnd() * 2 - 1; if (rnd() < glow[mode](x)) return x; } }
export const bits = p => (p <= 0 || p >= 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p)); // what a yes-or-no answer tells on average
/* Five-year age groups, 0–4 … 95–99. Women bear children from 20 to 39; survival is that of a rich country. */
export function people(perWoman, years) {
  let g = Array.from({ length: 20 }, (_, i) => (i < 13 ? 5 : Math.max(0, 5 - (i - 12) * .7))); const total = [], old = [], pyramids = [];
  const note = () => { const t = g.reduce((a, b) => a + b, 0); total.push(t); old.push(g.slice(13).reduce((a, b) => a + b, 0) / t); pyramids.push(g); };
  note();
  for (let y = 0; y < years; y += 5) { const born = (g[4] + g[5] + g[6] + g[7]) / 2 * perWoman / 4 * .98; g = [born, ...g.slice(0, 19).map((v, i) => v * (i < 11 ? .995 : i < 14 ? .95 : i < 16 ? .85 : .6))]; note(); }
  return { total, old, pyramids };
}
export const square = (waves, t) => Array.from({ length: waves }, (_, i) => 2 * i + 1).reduce((s, k) => s + Math.sin(2 * Math.PI * k * t) / k, 0) * 4 / Math.PI; // Fourier's odd waves
/* Conway's Life on a wrapped square board: cells as [x, y]. */
export function life(cells, size) {
  const near = new Map(), on = new Set(cells.map(([x, y]) => y * size + x));
  for (const [x, y] of cells) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const k = ((y + b + size) % size) * size + (x + a + size) % size; near.set(k, (near.get(k) ?? 0) + 1); }
  return [...near].filter(([k, n]) => n === 3 || (n === 2 && on.has(k))).map(([k]) => [k % size, Math.floor(k / size)]);
}
