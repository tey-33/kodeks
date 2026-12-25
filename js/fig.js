/* Parts every interactive figure is built from. */
export const svg = (w, h, label, inner = '') => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>`;
export const slider = (id, label, min, max, value, step = 1, unit = null) => `<label>${label}${unit === null ? '' : ` <b class="v" data-v="${id}" data-u="${unit}"></b>`}<input class="range" type="range" data-k="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
export const buttons = (names, on = -1) => `<div class="row">${names.map((t, i) => `<button type="button" data-i="${i}" ${on === null ? '' : `aria-pressed="${i === on}"`}>${t}</button>`).join('')}</div>`;
export const out = '<p class="out" aria-live="polite"></p>';
export const text = (x, y, s, attrs = '') => `<text x="${x}" y="${y}" ${attrs}>${s}</text>`;
export const mid = 'text-anchor="middle"';
export const num = (x, d = 0) => x.toLocaleString('uk', { maximumFractionDigits: d });
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const val = (el, k) => +el.querySelector(`[data-k="${k}"]`).value;
export const put = (el, sel, html) => { el.querySelector(sel).innerHTML = html; };
export const tell = (el, html) => put(el, '.out', html);
export const values = el => el.querySelectorAll('[data-v]').forEach(b => { b.textContent = num(val(el, b.dataset.v), 1) + b.dataset.u; });
export const onSlide = (el, draw) => { const both = () => { values(el); draw(); }; el.querySelectorAll('input').forEach(i => { i.oninput = both; }); both(); };
export function onPick(el, fn, row = 0) {
  const bs = [...el.querySelectorAll('.row')[row].querySelectorAll('button')];
  bs.forEach((b, i) => { b.onclick = () => { bs.forEach(x => x.hasAttribute('aria-pressed') && x.setAttribute('aria-pressed', x === b)); fn(i, b); }; });
}
export const every = (el, ms, fn) => { const t = setInterval(() => { if (!el.isConnected || fn() === false) clearInterval(t); }, ms); return () => clearInterval(t); };
export const word = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };
