/* How knowledge looks: six fields with a colour each, covers, chapters of a lesson, and drawings for days without a picture. */
export const FIELDS = [
  { id: 'num', name: 'Числа й космос', spheres: ['astronomy', 'math', 'physics'] },
  { id: 'mat', name: 'Речі', spheres: ['chemistry', 'materials', 'engineering', 'architecture'] },
  { id: 'art', name: 'Мистецтво', spheres: ['art', 'music', 'films', 'books', 'memes'] },
  { id: 'soc', name: 'Суспільство', spheres: ['news', 'politics', 'law', 'economics', 'history'] },
  { id: 'mind', name: 'Думка', spheres: ['philosophy', 'psychology'] },
  { id: 'life', name: 'Життя й Земля', spheres: ['medicine', 'biology', 'survival', 'geography'] },
];
const of = Object.fromEntries(FIELDS.flatMap(f => f.spheres.map(s => [s, f.id])));
export const fieldOf = sphere => of[sphere];
export const coverOf = d => (d.a.pic ?? d.a.ex?.pic ?? d.b.pic)?.[0] ?? null;
export const weekOf = (path, n) => { const w = Math.floor(path.indexOf(n) / 7) * 7; return path.slice(w, w + 7); };

const chapterOf = { guess: 'Ідея', idea: 'Ідея', example: 'Ідея', hunt: 'Ідея', modern: 'Сучасне', modernQ: 'Сучасне', game: 'Гра', boss: 'Бос', quick: 'Бос', pro: 'Виклик', explain: 'Пояснення', task: 'Пояснення' };
export function chapters(names, at) {
  const out = [];
  names.forEach((n, i) => {
    const name = chapterOf[n.replace(/\d+$/, '')]; if (!name) return; // the last page is not a part of the way
    if (out.at(-1)?.name !== name) out.push({ name, size: 0, done: 0 });
    out.at(-1).size++; if (i < at) out.at(-1).done++;
  });
  return out;
}

/* ---------- drawings ---------- */
const rng = seed => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const f1 = x => +x.toFixed(1), dot = (x, y, r) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="currentColor"/>`, line = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
const draw = {
  num(r) { // orbits
    const cx = 130 + r() * 40, cy = 60 + r() * 60; let s = dot(cx, cy, 9 + r() * 8);
    for (let i = 1; i <= 6; i++) { const R = 14 + i * 22, a = r() * 6.28; s += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${R}" fill="none" stroke="currentColor" stroke-width="2"/>${dot(cx + R * Math.cos(a), cy + R * Math.sin(a), 3 + r() * 7)}`; }
    return s;
  },
  mat(r) { // masonry
    let s = '';
    for (let y = 0; y < 7; y++) for (let x = -r() * 50; x < 200;) { const w = 26 + r() * 44, h = r() > .22; s += `<rect x="${f1(x)}" y="${y * 29}" width="${f1(w)}" height="25" ${h ? 'fill="none" stroke="currentColor" stroke-width="2"' : 'fill="currentColor"'}/>`; x += w + 4; }
    return s;
  },
  art(r) { // cut paper
    let s = '';
    for (let i = 0; i < 4; i++) { const x = 30 + i * 46, y = 40 + r() * 110, R = 24 + r() * 30, a = Math.floor(r() * 4) * 90, k = i % 2; s += `<g transform="rotate(${a} ${x} ${f1(y)})"><path d="M${f1(x - R)} ${f1(y)}a${f1(R)} ${f1(R)} 0 0 1 ${f1(2 * R)} 0z" ${k ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="3"'}/></g>`; }
    return s + line(`M8 ${f1(60 + r() * 90)}C60 ${f1(r() * 200)} 130 ${f1(r() * 200)} 194 ${f1(40 + r() * 120)}`, 5);
  },
  soc(r) { // a crowd
    let s = ''; const hx = 1 + r() * 6, hy = 1 + r() * 6;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s += dot(14 + x * 25, 14 + y * 25, Math.max(2, 11.5 - 1.9 * Math.hypot(x - hx, y - hy) + r() * 2.5));
    return s;
  },
  mind(r) { // a thought turning in on itself
    let d = ''; const t0 = r() * 6.28, k = 3.3 + r() * 1.4, cx = 95 + r() * 30, cy = 90 + r() * 30;
    for (let t = 0; t < 27; t += .28) { const R = k * t + 3; d += `${d ? 'L' : 'M'}${f1(cx + R * Math.cos(t + t0))} ${f1(cy + R * Math.sin(t + t0))}`; }
    return line(d, 6);
  },
  life(r) { // branching
    let s = '';
    const grow = (x, y, a, len, w) => { const x2 = x + len * Math.cos(a), y2 = y + len * Math.sin(a); s += line(`M${f1(x)} ${f1(y)}L${f1(x2)} ${f1(y2)}`, w); if (len < 17) { s += dot(x2, y2, 3.4); return; } grow(x2, y2, a - .25 - r() * .4, len * (.68 + r() * .12), w * .7); grow(x2, y2, a + .25 + r() * .4, len * (.68 + r() * .12), w * .7); };
    grow(100, 200, -1.57 + (r() - .5) * .3, 54, 8);
    return s;
  },
};
export const motif = (field, n) => `<svg class="motif" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${draw[field](rng(n + 1))}</svg>`;
export const longest = text => Math.max(1, ...text.split(/[\s\u00a0–—-]+/).map(w => w.replace(/[«»"():;,.!?]/g, '').length));
