import { sphereLevels, LEVELS } from './core.js';

const C = 230, R0 = 74, STEP = 21, LABEL = R0 + STEP * 4 + 8;
const at = (r, a) => [C + r * Math.sin(a), C - r * Math.cos(a)].map(x => +x.toFixed(1));

function cell(r1, r2, a1, a2) {
  const [x1, y1] = at(r1, a1), [x2, y2] = at(r2, a1), [x3, y3] = at(r2, a2), [x4, y4] = at(r1, a2);
  return `M${x1} ${y1}L${x2} ${y2}A${r2} ${r2} 0 0 1 ${x3} ${y3}L${x4} ${y4}A${r1} ${r1} 0 0 0 ${x1} ${y1}Z`;
}

/* A sector for each sphere, four rings of memory, and chords for links between spheres already met. */
export function wheel(state, spheres, sphereOf, chords, { fresh = null, still = false }) {
  const levels = sphereLevels(state, sphereOf), w = 2 * Math.PI / spheres.length, pos = Object.fromEntries(spheres.map((s, i) => [s.id, i * w]));
  const sectors = spheres.map((s, i) => {
    const a = i * w, lv = levels[s.id]?.level ?? -1, flip = a > Math.PI + .01, deg = a * 180 / Math.PI, [x, y] = at(LABEL, a);
    const cells = LEVELS.map((_, k) => `<path class="cell ${k <= lv ? 'on' : ''}" d="${cell(R0 + STEP * k, R0 + STEP * (k + 1), a - w / 2, a + w / 2)}"/>`).join('');
    const label = `<text x="${x}" y="${y}" transform="rotate(${flip ? deg + 90 : deg - 90} ${x} ${y})" text-anchor="${flip ? 'end' : 'start'}" dominant-baseline="central">${s.name}</text>`;
    const aria = `${s.name}: ${lv < 0 ? 'ще попереду' : LEVELS[lv]}`;
    return still ? `<g>${cells}${label}</g>` : `<g class="sector" data-s="${s.id}" role="link" tabindex="0" aria-label="${aria}">${cells}${label}</g>`;
  }).join('');
  const seen = new Set(), lines = [...chords].reverse().map(([p, q, n]) => {
    const key = [p, q].sort().join(); if (p === q || seen.has(key)) return ''; seen.add(key);
    const [x1, y1] = at(R0 - 3, pos[p]), [x2, y2] = at(R0 - 3, pos[q]);
    return `<path class="chord ${n === fresh ? 'new' : ''}" d="M${x1} ${y1}Q${C} ${C} ${x2} ${y2}"/>`;
  }).join('');
  return `<svg class="wheel" viewBox="0 0 460 460" ${still ? 'aria-hidden="true"' : 'role="group" aria-label="Коло сфер"'}><circle class="ring" cx="${C}" cy="${C}" r="${R0 - 3}"/>${lines}${sectors}</svg>`;
}
