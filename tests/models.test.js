import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../js/models.js';

test('the Moon is dark at new moon, half lit at first quarter and full mid-month', () => {
  assert.equal(m.moonLit(0).toFixed(2), '0.00');
  assert.equal(m.moonLit(29.53 / 4).toFixed(2), '0.50');
  assert.equal(m.moonLit(29.53 / 2).toFixed(2), '1.00');
  assert.equal(m.moonPhase(3), 'молодий серп');
  assert.equal(m.moonPhase(14.8), 'повня');
  assert.equal(m.moonPhase(26), 'старий серп');
  assert.equal(m.moonPhase(29.5), 'молодик');
});

test('a rare disease makes most positive tests false', () => {
  assert.deepEqual(m.positives(1000, 1, .05), { sick: 1, scared: 50, chance: 1 / 51 });
  assert.equal(m.positives(1000, 200, .05).chance.toFixed(2), '0.83');
});

test('prices compound', () => {
  assert.equal(m.priceFactor(0, 40), 1);
  assert.equal(m.priceFactor(7, 10).toFixed(2), '1.97');
});

test('chessboard grains double and add up exactly', () => {
  assert.deepEqual(m.grains(1), { here: 1n, total: 1n });
  assert.equal(m.grains(64).total, 18446744073709551615n);
  assert.equal(m.grains(20).here, m.grains(19).total + 1n);
});

test('a moving clock slows down', () => {
  assert.equal(m.gamma(0), 1);
  assert.equal(m.gamma(.87).toFixed(1), '2.0');
});

test('selection favours whichever moth is hidden', () => {
  assert.ok(m.nextDarkShare(.1, true) > .1);
  assert.ok(m.nextDarkShare(.9, false) < .9);
  assert.equal(m.nextDarkShare(0, true), 0);
});

test('the cost of a choice is the single best thing given up', () => {
  assert.deepEqual(m.costOf([600, 1000, 800, 200], 0), { cost: 1000, index: 1 });
  assert.deepEqual(m.costOf([600, 1000, 800, 200], 1), { cost: 800, index: 2 });
});

test('the hidden 2-4-6 rule is simply ascending numbers', () => {
  assert.equal(m.fitsRule([2, 4, 6]), true);
  assert.equal(m.fitsRule([1, 2, 50]), true);
  assert.equal(m.fitsRule([6, 4, 2]), false);
  assert.equal(m.fitsRule([3, 3, 4]), false);
});

test('an outbreak spares the vaccinated, spreads freely without vaccines and dies out with many', () => {
  const run = share => { let sum = 0; for (let s = 1; s <= 20; s++) sum += m.outbreak(20, 14, share, 15, s).at(-1).size; return sum / 20; };
  assert.ok(run(0) > 270, 'nearly everyone catches it');
  assert.ok(run(.95) < 12, 'only a few catch it');
  const { immune } = m.outbreak(20, 14, .8, 15, 3), waves = m.outbreak(20, 14, .8, 15, 3);
  assert.ok([...waves.at(-1)].every(i => !waves.immune.has(i)));
  assert.equal(immune.size, 224);
});

test('quick feedback settles, delayed strong feedback swings', () => {
  const swing = xs => Math.max(...xs.slice(-20)) - Math.min(...xs.slice(-20));
  assert.ok(swing(m.shower(0, 3)) < 1);
  assert.ok(swing(m.shower(6, 5)) > 10);
  assert.equal(m.showerVerdict(m.shower(0, 3)), 'calm');
  assert.equal(m.showerVerdict(m.shower(6, 5)), 'wild');
  assert.ok(m.shower(8, 10).every(t => t >= 8 && t <= 70), 'water stays liquid');
});

test('switching doors wins two times out of three', () => {
  assert.equal(m.montyWins(true, 1), false, 'the first pick was right, so switching loses');
  assert.equal(m.montyWins(true, 0), true);
  assert.equal(m.montyWins(false, 1), true);
  const { stay, change } = m.montyMany(3000, 5);
  assert.ok(Math.abs(change / 3000 - 2 / 3) < .03 && Math.abs(stay / 3000 - 1 / 3) < .03);
});
test('the host opens a goat door that the player did not pick', () => {
  for (let car = 0; car < 3; car++) for (let pick = 0; pick < 3; pick++) { const d = m.montyOpens(car, pick, 1); assert.ok(d !== car && d !== pick); }
});
test('twenty-three people are enough for an even chance of a shared birthday', () => {
  assert.ok(m.sharedBirthday(22) < .5); assert.equal(m.sharedBirthday(23).toFixed(3), '0.507'); assert.equal(m.sharedBirthday(1), 0);
});
test('tit for tat opens kindly and then copies the last move', () => {
  assert.equal(m.titForTat([]), true); assert.equal(m.titForTat([true, false]), false); assert.equal(m.titForTat([false, true]), true);
  assert.deepEqual([m.payoff(true, true), m.payoff(true, false), m.payoff(false, true), m.payoff(false, false)], [3, 0, 5, 1]);
});

/* ---------- second month ---------- */
test('ten degrees roughly double the rate, and a lower pass multiplies it thousands of times', () => {
  const x = m.rate(50, 303) / m.rate(50, 293); assert.ok(x > 1.9 && x < 2.1, x);
  assert.ok(m.rate(30, 293) / m.rate(50, 293) > 3000);
});
test('the same nine ballots elect three different winners under three fair rules', () => {
  const b = [[4, 'ГОМ'], [3, 'МОГ'], [2, 'ОМГ']];
  assert.deepEqual(m.oneRound(b), { Г: 4, М: 3, О: 2 });
  assert.deepEqual(m.twoRounds(b), { out: 'О', Г: 4, М: 5 });
  assert.deepEqual(m.duels(b), { Г: 0, О: 2, М: 1 });
});
test('a crack four times longer halves the strength of glass; tough steel bends before it breaks', () => {
  const g = a => m.holds('glass', a).load; assert.ok(Math.abs(g(1) / g(4) - 2) < 1e-9);
  assert.equal(m.holds('glass', .1).bends, false); assert.equal(m.holds('steel', 1).bends, true); assert.equal(m.holds('steel', 90).bends, false);
});
test('the diagonal number differs from every number in the list', () => {
  const list = ['141592', '718281', '414213', '732050', '999999', '000000'], d = m.diagonal(list);
  assert.equal(d.length, 6); list.forEach((x, i) => assert.notEqual(x[i], d[i])); assert.ok(!/[09]/.test(d), 'no endless nines or zeros, which could spell the same number twice');
});
test('Mercator doubles lengths at 60 degrees and never reaches the pole', () => {
  assert.equal(m.stretch(0), 1); assert.ok(Math.abs(m.stretch(60) - 2) < 1e-9);
  assert.ok(Math.abs(m.mercY(0)) < 1e-9); assert.ok(m.mercY(80) > 2 * m.mercY(50));
});
test('balls hopping between two halves settle near the middle, where the ways are many', () => {
  assert.equal(m.ways(20, 0), 1); assert.equal(m.ways(20, 10), 184756); assert.equal(m.ways(6, 3), 20);
  const rnd = m.random(3); let s = Array(20).fill(true); for (let i = 0; i < 400; i++) s = m.hop(s, rnd);
  const left = s.filter(Boolean).length; assert.ok(left > 3 && left < 17, left);
  assert.equal(m.hop(Array(5).fill(true), () => .99).filter(Boolean).length, 4);
});
test('a lake feeds a modest village for ever; a greedy one catches less in the end', () => {
  const fair = m.lake(2.5), greedy = m.lake(3.5);
  assert.equal(fair.dead, null); assert.ok(fair.stock.at(-1) > 45); assert.ok(greedy.dead > 3 && greedy.dead < 20, greedy.dead);
  assert.ok(greedy.total < fair.total * .7, `${greedy.total} against ${fair.total}`); assert.equal(m.lake(0).total, 0);
});
test('the best of the first round fall back in the second, the more so the more luck there is', () => {
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length, top = l => { const r = m.rounds(l).sort((a, b) => b[0] - a[0]).slice(0, 10); return [avg(r.map(x => x[0])), avg(r.map(x => x[1]))]; };
  const [a0, b0] = top(0), [a5, b5] = top(.5), [a1, b1] = top(1);
  assert.ok(Math.abs(a0 - b0) < 1e-9); assert.ok(a5 - b5 > 6 && b5 > 104, `${a5} ${b5}`); assert.ok(a1 > 118 && Math.abs(b1 - 100) < 8, `${a1} ${b1}`);
});
test('a chain keeps its length however far it is pulled', () => {
  const long = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  assert.ok(Math.abs(long(m.chain(60)) - long(m.chain(230))) < 1); assert.ok(Math.abs(m.chain(150).at(-1)[0] - 150) < 1e-9);
});
test('two open slits leave dark stripes where one slit, or a watched pair, does not', () => {
  const near = (mode, x) => { const r = m.random(5); let n = 0; for (let i = 0; i < 4000; i++) if (Math.abs(m.hit(mode, r) - x) < .02) n++; return n; };
  const dark = m.darkest; assert.ok(near('two', 0) > 100); assert.ok(near('two', dark) < near('two', 0) / 8, near('two', dark));
  assert.ok(near('one', dark) > near('two', dark) * 5); assert.ok(near('seen', dark) > near('two', dark) * 5);
});
test('a yes-or-no question is worth most when both answers are equally likely', () => {
  assert.equal(m.bits(.5), 1); assert.equal(m.bits(1), 0); assert.ok(m.bits(.1) > .46 && m.bits(.1) < .48);
});
test('a population with two children per woman stays level; with one it shrinks and ages', () => {
  const a = m.people(2.1, 80), b = m.people(1.2, 80), c = m.people(4, 80);
  assert.ok(Math.abs(a.total.at(-1) / a.total[0] - 1) < .35, a.total.at(-1) / a.total[0]);
  assert.ok(b.total.at(-1) < b.total[0] * .75, b.total.at(-1) / b.total[0]); assert.ok(c.total.at(-1) > c.total[0] * 2.5);
  assert.ok(b.old.at(-1) > .33 && c.old.at(-1) < .15, `${b.old.at(-1)} ${c.old.at(-1)}`);
});
test('odd waves added one by one build a square', () => {
  assert.ok(Math.abs(m.square(1, .25) - 4 / Math.PI) < 1e-9); assert.ok(Math.abs(m.square(40, .25) - 1) < .02); assert.ok(Math.abs(m.square(40, .75) + 1) < .02);
});
test('three rules move a glider and keep a block still', () => {
  const g = [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]], s = p => p.map(String).sort().join(' ');
  let x = g; for (let i = 0; i < 4; i++) x = m.life(x, 20); assert.equal(s(x), s(g.map(([a, b]) => [a + 1, b + 1])));
  const b = [[5, 5], [5, 6], [6, 5], [6, 6]]; assert.equal(s(m.life(b, 20)), s(b)); assert.deepEqual(m.life([[3, 3]], 20), []);
});
