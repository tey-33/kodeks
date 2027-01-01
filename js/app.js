import * as c from './core.js';
import { days, path, deep, ideas, sphereOf, credits, spheres } from '../content/index.js';
import tasks from '../content/tasks.js';
import { play, keepBest, nextTask, kindName } from './tasks.js';
import { figures } from './figures.js';
import { wheel } from './wheel.js';
import { FIELDS, fieldOf, coverOf, weekOf, chapters, motif, longest } from './look.js';
import { reviewQuestion, mix, eventsToSort, gapBefore, yearLabel, nextNumbers, answerNumber } from './practice.js';
import numbers from '../content/numbers.js';
import timeline from '../content/timeline.js';
import { listenButton, stop as hushVoice } from './voice.js';
import { hush } from './audio.js';
import { pad } from './pad.js';
import { merge } from './merge.js';
import { sync, check, pathOf } from './sync.js';
import { addCopy, readCopies, restored } from './copies.js';

const KEY = 'kodeks', REVIEW_LIMIT = 8, MIX = 10;
const app = document.getElementById('app');
const sphereName = Object.fromEntries(spheres.map(s => [s.id, s.name]));
const today = () => c.dayKey();

/* ---------- state ---------- */
let S = load();
function load() {
  const raw = localStorage.getItem(KEY);
  if (raw) try { return c.importState(raw); } catch { localStorage.setItem(KEY + '-broken', raw); }
  return c.newState(today());
}
function save(next) { keep({ ...next, at: Date.now() }); syncSoon(); }
const COPIES = KEY + '-copies', copies = () => readCopies(localStorage.getItem(COPIES));
function copy(force) {
  const list = copies(), next = addCopy(list, S, Date.now(), force);
  if (next !== list) try { localStorage.setItem(COPIES, JSON.stringify(next)); } catch { /* no room: the progress itself matters more */ }
}
function restore(state) { copy(true); save(restored(state, S, Date.now())); toast('Прогрес відновлено.'); location.hash = '#/'; }
function keep(next) {
  copy();
  S = next;
  try { localStorage.setItem(KEY, c.exportState(S)); }
  catch { toast('Не вдалося зберегти прогрес: на телефоні немає місця.'); }
}

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const md = s => esc(s).replace(/\*([^*]+)\*/g, '<strong>$1</strong>').replace(/_([^_]+)_/g, '<em>$1</em>');
const paras = list => list.map(p => `<p>${md(p)}</p>`).join('');
const read = (list, lead) => (list.length ? `<div class="read${lead ? ' lead' : ''}">${paras(list)}</div>` : '');
const $ = (sel, root = app) => root.querySelector(sel);
const $$ = (sel, root = app) => [...root.querySelectorAll(sel)];
const F = sphere => `data-f="${fieldOf(sphere)}"`;
const metro = () => S.mode === 'metro';
const pos = n => path.indexOf(n) + 1; // the place of a day on the way, as the reader counts
const say = text => { document.getElementById('say').textContent = text; };
let cleanup = null;

function toast(text) {
  $$('.toast', document.body).forEach(t => t.remove());
  const t = Object.assign(document.createElement('div'), { className: 'toast', textContent: text });
  t.setAttribute('role', 'status'); document.body.append(t); setTimeout(() => t.remove(), 4000);
}
const icon = d => `<svg viewBox="0 0 26 26" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
const TABS = [['', 'Сьогодні', icon('M3 3h20v13H3zM3 18h20v5H3z')], ['codex', 'Кодекс', icon('M3 3h9v9H3zM14 3h9v9h-9zM3 14h9v9H3zM14 14h9v9h-9z')],
  ['train', 'Тренування', icon('M2 8h4v10H2zM7 5h4v16H7zM11 11h4v4h-4zM15 5h4v16h-4zM20 8h4v10h-4z')], ['summary', 'Пам’ять', icon('M13 2a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 4.500v4.500a2 2 0 1 1-2 2H6.500A6.500 6.500 0 1 0 13 6.500z')]];
const tabOf = { codex: 'codex', deep: 'codex', time: 'codex', train: 'train', tasks: 'train', numbers: 'train', mix: 'train', summary: 'summary', sphere: 'summary', settings: 'summary', credits: 'summary', sync: 'summary' };
const tabs = () => { const now = tabOf[location.hash.split('/')[1]] ?? ''; return `<nav class="tabs" aria-label="Розділи"><span class="name" aria-hidden="true">Кодекс</span>${TABS.map(([to, name, svg]) => `<a href="#/${to}" ${to === now ? 'aria-current="page"' : ''}>${svg}${name}</a>`).join('')}</nav>`; };
/* `field` colours the whole screen; a page gets the tabs, a lesson does not. */
function show(html, field = 'none') {
  cleanup?.(); cleanup = null; hushVoice(); hush(); $$('dialog', document.body).forEach(d => d.remove());
  const page = /^\s*<main class="page(?! bare)/.test(html);
  document.body.dataset.f = field; document.body.classList.toggle('tabbed', page);
  app.innerHTML = html + (page ? tabs() : ''); scrollTo(0, 0);
  const top = getComputedStyle(document.body).getPropertyValue($('.bar, .band') ? '--f' : '--paper').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.content = top; });
  const h = $('h1, h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
const imgSrc = id => `img/${id}.webp`;
function credit(id) {
  const x = credits[id];
  return `${esc(x.author)}, <a href="${esc(x.page)}" target="_blank" rel="noopener">${esc(x.lic)}</a>`;
}
const pic = ([id, text]) => `<figure class="pic"><button class="zoom" data-zoom="${id}" aria-label="Збільшити зображення"><img src="${imgSrc(id)}" alt="${esc(text)}" width="${credits[id].w}" height="${credits[id].h}"></button><figcaption>${md(text)} <span>Зображення: ${credit(id)}</span></figcaption></figure>`;
const met = () => Object.keys(S.ideas).filter(id => ideas[id]);
const dayOf = Object.fromEntries(days.flatMap(d => [[d.a.id, d.n], [d.b.id, d.n]]));
const deepQ = id => (days[dayOf[id] - 1].a.id === id && S.days[dayOf[id]]?.deep ? deep[dayOf[id]].q : null);
const figBox = id => (id ? `<div class="fig" data-fig="${id}"></div>` : '');
/* An idea reads as a page: a lead, a picture to set the scene, the mechanism, the figure to try it on, and the gist. */
const ideaPage = a => `${read(a.idea.slice(0, 1), true)}${a.pic ? pic(a.pic) : ''}${read(a.idea.slice(1, 3))}${figBox(a.fig)}${read(a.idea.slice(3))}<p class="key">${md(a.key)}</p>`;
const modernPage = b => `${read(b.p.slice(0, 1))}${b.pic ? pic(b.pic) : ''}${read(b.p.slice(1, 3))}${figBox(b.fig)}${read(b.p.slice(3))}`;
const mountFigs = () => $$('[data-fig]').forEach(el => figures[el.dataset.fig]?.(el));
const levelMark = lv => `<span class="lv" aria-hidden="true">${c.LEVELS.map((_, i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many}`; };
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------- progress in a private GitHub repository ---------- */
const LINK = KEY + '-sync', PROBLEM = {
  offline: 'Немає зв’язку з GitHub. Прогрес поки на пристрої, відправлю пізніше.',
  key: 'Ключ не діє: він закінчився, видалений або вставлений не повністю.',
  denied: 'Ключ не дає записувати. Йому потрібен дозвіл Contents: Read and write.',
  missing: 'Не бачу такого репозиторію. Перевір назву й те, чи вибрано його для ключа.',
  public: 'Цей репозиторій відкритий для всіх. Зроби його приватним і спробуй ще раз.',
  wide: 'Потрібен ключ, що починається з github_pat_. Інші відкривають увесь акаунт.',
  broken: 'Файл прогресу на GitHub пошкоджений, тому я його не чіпаю. Видали його в репозиторії, і я запишу новий.',
  busy: 'Інший пристрій саме зберігає прогрес. Спробую ще раз за хвилину.',
};
let link = null, syncing = false, waiting = false, syncTimer = null;
try { link = JSON.parse(localStorage.getItem(LINK)); } catch { /* not linked */ }
const keepLink = x => { link = x; if (x) localStorage.setItem(LINK, JSON.stringify(x)); else localStorage.removeItem(LINK); };
function syncSoon() {
  if (!link) return;
  waiting = true; clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, /^#\/(day|quick|mix|guess|task\/)/.test(location.hash) ? 45e3 : 2e3); // one save for a stretch of work, not one per answer
}
async function syncNow() {
  if (!link || syncing) return;
  syncing = true; waiting = false; clearTimeout(syncTimer);
  const sent = S;
  try {
    const got = await sync(link, sent, (...a) => fetch(...a));
    if (!link) return;
    keepLink({ ...link, last: Date.now(), problem: null });
    if (got.changed) { keep(S === sent ? got.state : merge(got.state, S)); if (['', '#/', '#/codex', '#/summary'].includes(location.hash)) render(); }
    if (S !== sent && !got.changed) waiting = true;
  } catch (e) { waiting = true; if (link) keepLink({ ...link, problem: PROBLEM[e.code] ? e.code : 'offline' }); }
  finally { syncing = false; syncStatus(); }
}
const syncStatus = () => { const el = $('.sync-state'); if (el && link) el.textContent = link.problem ? PROBLEM[link.problem] : link.last ? `Збережено ${new Date(link.last).toLocaleString('uk', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Зберігаю…'; };
const copied = () => link && !link.problem && Date.now() - (link.last ?? 0) < 7 * 864e5;

/* ---------- a question with options ---------- */
function choice(root, q, seed, done) {
  hint(q.pics ? 'Вибери картинку' : 'Вибери відповідь');
  const list = q.pics ? q.pics.map((p, i) => ({ pic: p[0], label: p[1], right: i === 0 })) : q.o.map((t, i) => ({ label: t, right: i === 0 }));
  const items = c.shuffle(list, seed);
  root.innerHTML = `<h2>${md(q.q)}</h2><div class="opts ${q.pics ? 'pics' : ''}">${items.map((x, i) =>
    x.pic ? `<button class="opt" data-i="${i}" aria-label="Варіант ${i + 1}"><img src="${imgSrc(x.pic)}" alt=""></button>`
      : `<button class="opt" data-i="${i}">${md(x.label)}</button>`).join('')}</div><div class="after"></div>`;
  $$('.opt', root).forEach(b => b.onclick = () => {
    const picked = items[b.dataset.i];
    $$('.opt', root).forEach((o, i) => {
      if (items[i].pic) { o.onclick = null; setTimeout(() => { o.dataset.zoom = items[i].pic; }); } else o.disabled = true; // later, or this very tap would zoom
      if (items[i].pic) { o.insertAdjacentHTML('beforeend', `<span>${md(items[i].label)}</span>`); o.removeAttribute('aria-label'); }
      o.classList.add(items[i].right ? 'right' : o === b ? 'wrong' : 'dim');
    });
    verdict($('.after', root), picked.right, q.w);
    if (q.pics) $('.after', root).insertAdjacentHTML('beforeend', '<p class="small soft">Торкнися картинки, щоб роздивитися її.</p>');
    done(picked.right);
  });
}
function verdict(root, ok, why, title) {
  const head = title ?? (ok ? 'Так' : 'Ні');
  root.innerHTML = `<div class="why ${ok ? 'ok' : 'no'}"><b>${esc(head)}</b>${md(why)}</div>`;
  say(`${head}. ${why}`);
  root.firstChild.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
const setFoot = html => { const el = $('.slot'); if (el) el.innerHTML = html; };
const hint = text => setFoot(`<p>${text}</p>`);
const next = (label, fn) => { setFoot(`<button class="go">${label}</button>`); $('.foot .go').onclick = fn; };

/* ---------- checklist after an explanation ---------- */
function checklist(root, points, onChange) {
  root.innerHTML = `<div class="opts">${points.map((p, i) => {
    const [text, sphere] = Array.isArray(p) ? [p[1], p[0]] : [p];
    return `<button class="check" aria-pressed="false" data-i="${i}"><span>${md(text)}${sphere ? `<small>${esc(sphereName[sphere])}</small>` : ''}</span></button>`;
  }).join('')}</div>`;
  $$('.check', root).forEach(b => b.onclick = () => {
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    onChange($$('.check[aria-pressed="true"]', root).length);
  });
}

/* Think or speak, then compare with the list. */
function explain(root, prompt, points, done) {
  root.innerHTML = `<h2>${md(prompt)}</h2>
    <p>${metro() ? 'Поясни подумки, ніби сусідові в метро. Повними реченнями, без підглядання.' : 'Поясни вголос за 30 секунд, ніби другові за столом.'}</p>
    ${metro() ? '' : '<div class="clock" role="timer">30</div>'}`;
  let timer = null;
  const compare = () => {
    clearInterval(timer);
    root.innerHTML = `<h2>${md(prompt)}</h2><p>Познач, що справді прозвучало. Чесність тут вигідна: забуте просто повернеться раніше.</p><div class="after"></div>`;
    let n = 0;
    checklist($('.after', root), points, k => { n = k; });
    scrollTo(0, 0);
    next('Готово', () => done(n, points.length));
  };
  if (metro()) return next('Звірити зі списком', compare);
  next('Почати', () => {
    let left = 30;
    timer = setInterval(() => { left--; const el = $('.clock', root); if (!el || left <= 0) return compare(); el.textContent = left; }, 1000);
    cleanup = () => clearInterval(timer);
    next('Я вже все', compare);
  });
}

/* Metro version: put the explanation together in the right order. */
function chain(root, prompt, points, seed, done) {
  const mixed = c.scrambled(points, seed); let at = 0, slips = 0; hint('Торкайся думок по порядку');
  root.innerHTML = `<h2>${md(prompt)}</h2><p>Збери пояснення: торкайся думок у тому порядку, у якому їх варто сказати.</p>
    <ol class="steps"></ol><div class="opts">${mixed.map((p, i) => `<button class="opt" data-i="${i}">${md(p)}</button>`).join('')}</div><div class="after"></div>`;
  $$('.opt', root).forEach(b => b.onclick = () => {
    const text = mixed[b.dataset.i];
    if (text !== points[at]) { slips++; b.classList.add('wrong'); say('Ще ні'); setTimeout(() => b.classList.remove('wrong'), 700); return; }
    at++; b.remove();
    $('.steps', root).insertAdjacentHTML('beforeend', `<li><span>${at}</span>${md(text)}</li>`);
    if (at === points.length) { verdict($('.after', root), true, 'Тепер прокажи цей ланцюжок подумки ще раз, не дивлячись.', slips ? `Зібрано, помилок: ${slips}` : 'Зібрано без помилок'); done(); }
  });
}

/* ---------- games ---------- */
const games = {
  lie(root, g, seed, done) {
    hint('Знайди вигадане');
    root.innerHTML = `<h2>${md(g.t)}</h2><p>Одне з цих тверджень вигадане. Торкнися його.</p><div class="opts lie">${g.p.map((p, i) => `<button class="opt" data-i="${i}">${md(p)}</button>`).join('')}</div><div class="after"></div>`;
    $$('.opt', root).forEach(b => b.onclick = () => {
      const ok = +b.dataset.i === g.x;
      $$('.opt', root).forEach((o, i) => { o.disabled = true; o.classList.add(i === g.x ? 'right' : o === b ? 'wrong' : 'dim'); });
      verdict($('.after', root), ok, g.w, ok ? 'Спіймано' : 'Це правда, а брехня в іншому'); done();
    });
  },
  est(root, g, seed, done) {
    const lo = Math.log(g.min), hi = Math.log(g.max);
    const nice = x => { const p = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return x < 10 ? Math.round(x * 10) / 10 : Math.round(x / p) * p; };
    const fmt = x => big(x);
    root.innerHTML = `<h2>${md(g.q)}</h2><p>Не шукай точності, влуч у порядок величини.</p><p class="big" aria-hidden="true"></p>
      <input class="range" type="range" min="0" max="1000" value="500" aria-label="Твоя оцінка"><div class="after"></div>`;
    const input = $('input', root), out = $('.big', root), val = () => nice(Math.exp(lo + (hi - lo) * input.value / 1000));
    const draw = () => { const t = `${fmt(val())} ${g.u}`; out.textContent = t; input.setAttribute('aria-valuetext', t); };
    input.oninput = draw; draw();
    next('Моя відповідь', () => {
      const j = c.judgeEstimate(val(), g.v); input.disabled = true;
      const head = { exact: 'Майже точно', close: 'Дуже близько', order: 'Порядок поруч', far: 'Далеко, і це цікаво' }[j];
      verdict($('.after', root), j !== 'far', `Насправді ${g.approx ?? 'приблизно'} ${fmt(g.v)} ${g.u}. ${g.w}`, head); done(j);
    });
  },
  order(root, g, seed, done) {
    const mixed = c.scrambled(g.items, seed); let at = 0; hint('Торкайся по порядку');
    root.innerHTML = `<h2>${md(g.q)}</h2><ol class="steps"></ol><div class="opts">${mixed.map((p, i) => `<button class="opt" data-i="${i}">${md(p)}</button>`).join('')}</div><div class="after"></div>`;
    $$('.opt', root).forEach(b => b.onclick = () => {
      if (mixed[b.dataset.i] !== g.items[at]) { b.classList.add('wrong'); say('Ще ні'); setTimeout(() => b.classList.remove('wrong'), 700); return; }
      at++; b.remove(); $('.steps', root).insertAdjacentHTML('beforeend', `<li><span>${at}</span>${md(g.items[at - 1])}</li>`);
      if (at === g.items.length) { verdict($('.after', root), true, g.w, 'Порядок правильний'); done(); }
    });
  },
};
function big(x) {
  for (const [v, name] of [[1e12, 'трлн'], [1e9, 'млрд'], [1e6, 'млн']]) if (x >= v) return `${(x / v).toLocaleString('uk', { maximumFractionDigits: 1 })} ${name}`;
  return x.toLocaleString('uk', { maximumFractionDigits: 1 });
}

/* ---------- lesson ---------- */
const taskOf = Object.fromEntries(tasks.filter(t => t.d).map(t => [t.d, t]));
const lessonSteps = d => ['guess', 'idea', 'example', ...d.a.hunt.map((_, i) => 'hunt' + i), 'modern', 'modernQ', d.boss ? 'boss' : 'game', ...(d.boss ? d.boss.quick.map((_, i) => 'quick' + i) : []), ...(taskOf[d.n] ? ['pro'] : []), 'explain', 'task', 'end'];
const stageName = { guess: 'Вгадай', idea: 'Ідея', example: 'Приклад', hunt: 'Знайди серед схожих', modern: 'Сучасне', modernQ: 'Сучасне', game: 'Гра', boss: 'Бос тижня', quick: 'Бос тижня', pro: 'Виклик', explain: 'Поясни', task: 'Спробуй', end: 'Готово' };

function frame(way, stage, field = 'none', prev = null) {
  const size = way.reduce((n, x) => n + x.size, 0), done = way.reduce((n, x) => n + x.done, 0);
  show(`<div class="bar"><button class="x" aria-label="Вийти, місце збережеться">×</button>
      <div class="track" role="progressbar" aria-label="Пройдено" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(100 * done / size)}">${way.map(x => `<span style="flex-grow:${x.size}"><i style="width:${100 * x.done / x.size}%"></i></span>`).join('')}</div>
      <button class="mode">${metro() ? 'У метро' : 'Вдома'}</button></div>
    <main class="lesson"><p class="stage">${stage}</p><div class="body"></div></main>
    <div class="foot"><div class="hold">${prev ? '<button class="prev" aria-label="На крок назад"></button>' : ''}<div class="slot"></div></div></div>`, field);
  $('.bar .x').onclick = () => { location.hash = '#/'; };
  if (prev) $('.prev').onclick = prev;
  $('.bar .mode').onclick = () => { save({ ...S, mode: metro() ? 'home' : 'metro' }); toast(metro() ? 'Режим «У метро»: усе мовчки й однією рукою.' : 'Режим «Вдома»: уголос і руками.'); render(); };
  return $('.body');
}
const whole = (done, size) => [{ size, done }];

/* Reviews come first. `then` runs when nothing is left for this session. */
function reviews(session, then) {
  const due = session.left > 0 ? c.dueIdeas(S, today(), session.left, sphereOf) : [];
  if (!due.length) return then();
  const id = due[0], idea = ideas[id], st = S.ideas[id];
  session.total = Math.max(session.total ?? 0, session.done + due.length);
  const root = frame(whole(session.done, session.total), `Згадай, лишилося ${due.length}`, fieldOf(sphereOf[id]));
  const finish = ok => {
    const before = c.ideaLevel(st);
    save(c.markActive(c.answerReview(S, id, ok, today()), today())); session.left--; session.done++;
    const after = c.ideaLevel(S.ideas[id]);
    const gap = c.daysBetween(today(), S.ideas[id].due);
    return `${levelMark(after)} ${esc(idea.short)}: ${after > before ? 'рівень вищий, ' : after < before ? 'рівень нижчий, ' : ''}«${c.LEVELS[after]}». Повернеться ${gap === 1 ? 'завтра' : `через ${plural(gap, 'день', 'дні', 'днів')}`}.`;
  };
  if (c.reviewKind(st) === 'explain') {
    explain(root, idea.say, idea.pts, (n, total) => {
      const ok = c.explainPassed(n, total);
      root.innerHTML = '<div class="after"></div>';
      verdict($('.after', root), ok, ok ? 'Головне на місці.' : 'Цього разу замало. Перечитай суть:', ok ? 'Пояснення склалося' : 'Ще раз');
      $('.after', root).insertAdjacentHTML('beforeend', `${ok ? '' : `<ul class="sources">${idea.pts.map(p => `<li>${md(p)}</li>`).join('')}</ul>`}<p class="small">${finish(ok)}</p>`);
      next('Далі', () => reviews(session, then));
    });
  } else {
    const q = reviewQuestion(idea, st.n, ideas, met(), deepQ(id));
    choice(root, q, id + st.n + today(), ok => {
      $('.after', root).insertAdjacentHTML('beforeend', `<p class="small">${finish(ok)}</p>`);
      next('Далі', () => reviews(session, then));
    });
  }
}

let session = null;
function lesson(n) {
  const d = days[n - 1], fresh = !S.days[n];
  if (!session || session.day !== n) session = { day: n, left: REVIEW_LIMIT, done: 0, step: S.run?.day === n ? S.run.step : 0 };
  const go = () => step(d, session.step);
  if (fresh && session.step === 0) reviews(session, go); else go();
}
const listen = (root, texts) => listenButton($('.read', root), texts);
function step(d, i) {
  const names = lessonSteps(d), name = names[i], kind = name.replace(/\d+$/, ''), k = +(name.match(/\d+$/)?.[0] ?? 0);
  session.step = i;
  if (!S.days[d.n]) save(c.markActive(c.saveRun(S, { day: d.n, step: i }), today()));
  const sphere = ['modern', 'modernQ'].includes(kind) ? d.b.s : kind === 'game' ? d.game.s : kind === 'pro' ? taskOf[d.n].s : ['boss', 'quick', 'end'].includes(kind) ? null : d.a.s;
  const root = frame(chapters(names, i), `${stageName[kind]}${sphere ? `, ${sphereName[sphere]}` : ''}`, sphere ? fieldOf(sphere) : kind === 'end' ? fieldOf(d.a.s) : 'none', i > 0 && name !== 'end' ? () => step(d, i - 1) : null);
  if (['idea', 'example', 'modern'].includes(kind)) root.classList.add('long');
  const on = (label = 'Далі') => next(label, () => step(d, i + 1));
  const ask = q => choice(root, q, `${d.n}${name}`, () => on());
  ({
    guess: () => ask(d.a.guess),
    idea: () => { root.innerHTML = `<h2>${md(d.a.t)}</h2>${ideaPage(d.a)}`; listen(root, [...d.a.idea, d.a.key]); on('Зрозуміло'); },
    example: () => { root.innerHTML = `<h2>${md(d.a.ex.t)}</h2>${d.a.ex.pic ? pic(d.a.ex.pic) : ''}${read(d.a.ex.p)}`; listen(root, d.a.ex.p); on(); },
    hunt: () => ask(d.a.hunt[k]),
    modern: () => { root.innerHTML = `<h2>${md(d.b.t)}</h2>${modernPage(d.b)}`; listen(root, d.b.p); on(); },
    modernQ: () => ask(d.b.q),
    game: () => games[d.game.k](root, d.game, `${d.n}game`, () => on()),
    boss: () => explain(root, d.boss.q, d.boss.pts, (got, total) => {
      root.innerHTML = '<div class="after"></div>';
      verdict($('.after', root), got / total >= .5, `${d.boss.w}`, `Зв’язків знайдено: ${got} з ${total}`); on('Швидкі питання');
    }),
    quick: () => ask(d.boss.quick[k]),
    pro: () => { playTask(root, taskOf[d.n], () => on()); $('.slot').insertAdjacentHTML('afterbegin', skipButton); $('.foot .skip').onclick = () => step(d, i + 1); },
    explain: () => metro() ? chain(root, d.a.say, d.a.pts, `${d.n}chain`, () => on())
      : explain(root, d.a.say, d.a.pts, (got, total) => {
        root.innerHTML = '<div class="after"></div>';
        const ok = c.explainPassed(got, total);
        verdict($('.after', root), ok, ok ? 'Цю ідею вже можна комусь розповісти.' : 'Нічого страшного: завтра вона повернеться, і стане легше.', `Прозвучало ${got} з ${total}`); on();
      }),
    task: () => { root.innerHTML = `<h2>${metro() ? 'Просто зараз, у вагоні' : 'Дві хвилини руками'}</h2>${paras([].concat(metro() ? d.metro : d.home))}${metro() && d.draw ? `<p><strong>${md(d.draw)}</strong></p><div class="fig sheet"></div>` : ''}`; if ($('.sheet', root)) pad($('.sheet', root)); on('Зроблено'); $('.slot').insertAdjacentHTML('afterbegin', skipButton); $('.foot .skip').onclick = () => step(d, i + 1); },
    end: () => finishDay(root, d),
  })[kind]();
  mountFigs();
}

const skipButton = '<button class="text-btn skip">Пропустити</button>';
const ui = { md, paras, verdict, big: x => big(x), say, next: (label, fn) => next(label, fn), rest: () => setFoot('') };
const playTask = (root, t, done) => play(root, t, `${t.id}${today()}`, ui, score => { save(c.markActive(keepBest(S, t.id, score), today())); done(score); });

function finishDay(root, d) {
  const first = !S.days[d.n];
  if (first) {
    let s = c.learnIdea(c.learnIdea(S, d.a.id, today()), d.b.id, today());
    save(c.completeDay(s, d.n, today(), null)); session = null;
  }
  const links = (d.link ?? []).filter(([id]) => S.ideas[id]);
  root.innerHTML = `<div class="done-poster"><div class="poster" ${F(d.a.s)}><div class="in"><p class="of">${first ? `День ${pos(d.n)} у кодексі` : `День ${pos(d.n)} повторено`}</p><h2>${esc(d.a.short)}</h2></div></div>${also(d)}</div>
    <section><h3>Фраза для розмови</h3><p class="read">${esc(d.talk)}</p></section>
    ${links.length ? `<section><h3>З чим це пов’язано</h3>${links.map(([id, t]) => `<p><strong>${esc(ideas[id].short)}.</strong> ${md(t)}</p>`).join('')}</section>` : ''}
    <section><h3>Ще три хвилини?</h3><a class="alt" href="#/deep/${d.n}">${md(deep[d.n].t)}</a></section>
    <section><h3>Було цікаво?</h3><div class="rate">${[['3', 'Дуже'], ['2', 'Нормально'], ['1', 'Нудно']].map(([v, t]) => `<button data-v="${v}" aria-pressed="${S.days[d.n].rating === +v}">${t}</button>`).join('')}</div>
    <p class="soft small">Завтра повернуться «${esc(d.a.short)}» і «${esc(d.b.short)}», уже з іншими питаннями.</p></section>`;
  $$('.rate button').forEach(b => b.onclick = () => {
    save(c.completeDay(S, d.n, today(), +b.dataset.v));
    $$('.rate button').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  next('На головну', () => { location.hash = '#/'; });
}

/* ---------- free practice ---------- */
let run = null;
function practice() {
  run ??= { list: mix(S, ideas, MIX, String(Date.now()), deepQ), at: 0, right: 0, missed: [] };
  if (!run.list.length) { run = null; location.hash = '#/'; return; }
  if (run.at === run.list.length) {
    const { right, missed, list } = run; run = null;
    show(`<main class="page">${back('#/train', 'Тренування')}<h1>${right} з ${list.length}</h1>
      ${missed.length ? `<p>Ці ідеї хитаються. Вони повернуться вже завтра, а перечитати можна зараз.</p><ul class="list">${missed.map(ideaRow).join('')}</ul>` : '<p>Жодної помилки. Спробуй завтра, коли частина встигне призабутися: тоді від міксу більше користі.</p>'}
      <button class="alt again">Ще один мікс</button></main>`);
    $('.again').onclick = practice; return;
  }
  const { id, q } = run.list[run.at], root = frame(whole(run.at, run.list.length), `Мікс, ${sphereName[sphereOf[id]]}`, fieldOf(sphereOf[id]));
  $('.bar .mode').remove(); $('.bar .x').onclick = () => { location.hash = '#/train'; };
  choice(root, q, `mix${run.at}${id}`, ok => {
    if (ok) run.right++; else { run.missed.push(id); save(c.bringForward(S, id, today())); }
    save(c.markActive(S, today())); run.at++;
    next('Далі', practice);
  });
}

/* ---------- wheel links between spheres ---------- */
function chords() {
  const out = [];
  for (const d of days) if (S.days[d.n]) {
    out.push([d.a.s, d.b.s, d.n]);
    for (const [id] of d.link ?? []) if (S.ideas[id]) out.push([d.a.s, sphereOf[id], d.n]);
  }
  return out;
}

/* ---------- pages ---------- */
const also = d => `<div class="also" ${F(d.b.s)}><span>${cap(sphereName[d.b.s])}</span><b>${esc(d.b.short)}</b></div>`;
const picture = (d, side) => { const id = coverOf(d); return id ? `<img src="${imgSrc(id)}" alt="" loading="lazy" width="${credits[id].w}" height="${credits[id].h}">` : motif(fieldOf(d[side ?? 'a'].s), d.n); };
const poster = (d, head, tag = 'h1') => `<div class="poster" ${F(d.a.s)}><div class="art">${picture(d)}</div><div class="in"><p class="of">${head}</p><${tag}>${esc(d.a.short)}</${tag}><p class="hook">${md(d.a.guess.q)}</p></div></div>${also(d)}`;
function pathway(n, open, all = false) {
  const week = weekOf(path, n), no = Math.ceil(pos(n) / 7);
  return `<section><h3>${all ? 'Усі дні' : `Тиждень ${no}`}</h3><div class="pathway">${(all ? path : week).map(k => { const d = days[k - 1], done = S.days[k], now = k === n && open, t = `${F(d.a.s)} title="${esc(d.a.short)}"`, inner = `<span>${d.boss ? 'Бос' : pos(k)}</span><i ${F(d.b.s)}></i>`, cls = `${d.boss ? 'short ' : ''}${done ? '' : now ? 'now' : 'ahead'}`;
    return done || now ? `<a class="${cls}" ${t} href="#/${done ? 'codex' : 'day'}/${k}" aria-label="День ${pos(k)}: ${esc(d.a.short)}">${inner}</a>` : `<div class="${cls}" ${t}>${inner}</div>`; }).join('')}</div></section>`;
}
function home() {
  const nd = c.nextDay(S, path, today()), d = nd.n && days[nd.n - 1];
  const due = c.dueIdeas(S, today(), 99, sphereOf).length, known = Object.keys(S.ideas).length, week = c.lastWeek(S, today());
  const started = S.run && d && S.run.day === d.n && S.run.step > 0;
  const weekEnd = nd.status !== 'open' && nd.n && (pos(nd.n) - 1) % 7 === 0;
  const many = x => plural(x, 'повторення', 'повторення', 'повторень');
  const notes = `${weekEnd ? '<div class="note"><strong>Тиждень позаду.</strong> <a href="#/summary">Подивися, що лишилося в голові</a>.</div>' : ''}
    ${link?.problem && link.problem !== 'offline' ? `<div class="note"><strong>Прогрес не зберігається на GitHub.</strong> ${PROBLEM[link.problem]} <a href="#/sync">Виправити</a>.</div>`
      : !copied() && c.needsBackup(S, today()) ? '<div class="note"><strong>Збережи копію прогресу.</strong> Він живе лише на цьому пристрої. <a href="#/settings">Зберегти файл</a> або <a href="#/sync">увімкнути GitHub</a>.</div>' : ''}`;
  const hello = text => `<div class="hello"><p>${text}</p><div class="streak" role="img" aria-label="З останніх семи днів навчання було у ${week.filter(x => x.on).length}">${week.map(x => `<i class="${x.on ? 'on' : ''}"></i>`).join('')}</div></div>`;
  let html;
  if (nd.status === 'open') html = `${hello(`День ${pos(d.n)} з ${path.length}`)}<div>${poster(d, cap(sphereName[d.a.s]))}</div>
    <div class="side"><div class="start"><a class="go" href="#/day/${d.n}">${started ? 'Продовжити' : 'Почати, 15–20 хв'}</a>
      <div class="switch modes" role="group" aria-label="Де ти зараз"><button data-m="home" aria-pressed="${S.mode !== 'metro'}">Вдома</button><button data-m="metro" aria-pressed="${S.mode === 'metro'}">У метро</button></div>
      ${due > 2 * REVIEW_LIMIT ? `<div class="note" style="margin:0"><strong>Накопичилося ${many(due)}.</strong> Нове зачекає: сьогодні корисніше <a href="#/quick">лише повторити</a>.</div>` : due ? `<a class="text-btn mid" href="#/quick">Лише ${many(Math.min(due, REVIEW_LIMIT))}, 3 хв</a>` : ''}</div>${notes}
      ${known ? '' : `<section><h3>Як це працює</h3><ol class="how"><li>Щодня один урок із двох тем: велика ідея і щось сучасне. Колір показує галузь.</li><li>Ідеї повертаються питаннями завтра, через три дні, через тиждень, доки не запам’ятаються.</li><li>Кожен сьомий день – бос: одна історія очима багатьох наук.</li></ol></section>`}
      ${pathway(d.n, true)}</div>`;
  else if (nd.status === 'tomorrow') html = `${hello(`Пройдено ${Object.keys(S.days).length} з ${path.length}`)}<div><h1>На сьогодні все</h1><p class="soft">Паузи між днями роблять половину роботи: пам’ять закріплюється, коли встигаєш трохи забути.</p>
      <div class="start">${due ? `<a class="go" href="#/quick">Ще ${many(Math.min(due, REVIEW_LIMIT))}</a>` : '<a class="go" href="#/train">Потренуватися</a>'}</div>${notes}${pathway(d.n, false)}</div>
    <div class="side"><section><h3>Завтра</h3>${poster(d, cap(sphereName[d.a.s]), 'h2')}<a class="text-btn mid" href="#/day/${d.n}">Хочу вже зараз</a></section></div>`;
  else html = `${hello(`Усі ${path.length} дні пройдено`)}<div><h1>Кодекс зібрано</h1><p class="soft">Тепер головне не розгубити. Ідеї повертатимуться дедалі рідше.</p>
      <div class="start">${due ? `<a class="go" href="#/quick">Повторити, чекає ${due}</a>` : '<a class="go" href="#/train">Потренуватися</a>'}</div>${notes}</div><div class="side">${pathway(path.at(-1), false, true)}</div>`;
  show(`<main class="page wide home">${html}</main>`);
  $$('.modes button').forEach(b => b.onclick = () => { save({ ...S, mode: b.dataset.m }); $$('.modes button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
}

/* ---------- training ---------- */
function trainPage() {
  const due = c.dueIdeas(S, today(), 99, sphereOf).length, known = met().length, solved = tasks.filter(t => S.tasks?.[t.id] > 0).length, nums = Object.keys(S.numbers ?? {}).length, sortable = eventsToSort(timeline, doneDays(), 5, 's');
  const gym = (to, name, text, n, unit, hot) => `<a class="gym ${hot ? 'hot' : ''}" href="${to}"><h2>${name}</h2><p>${text}</p><b>${n}<small>${unit}</small></b></a>`;
  show(`<main class="page wide"><h1>Тренування</h1><p class="soft">Тут можна займатися скільки завгодно, на новий день це не впливає.</p><div class="gyms">
    ${due ? gym('#/quick', 'Повторення', 'Ідеї, які саме час згадати.', due, due > REVIEW_LIMIT ? `по ${REVIEW_LIMIT} за раз` : 'чекає', true) : ''}
    ${known >= 4 ? gym('#/mix', 'Мікс', 'Питання з усього пройденого, найслабше спершу.', Math.min(MIX, known), 'питань') : ''}
    ${gym('#/tasks', 'Виклики', 'Довші задачі: порахувати, знайти помилку, ухвалити рішення.', solved, `з ${tasks.length}`)}
    ${gym('#/numbers', 'Опорні числа', 'Вгадай масштаб, щоб потім прикидати решту.', nums, `з ${numbers.length}`)}
    ${sortable ? gym('#/order', 'Що було раніше', 'Розстав п’ять подій за часом.', 5, 'подій') : ''}</div>
    ${known < 4 ? '<p class="soft" style="margin-top:20px">Мікс і повторення з’являться після перших двох уроків.</p>' : ''}</main>`);
}

const back = (href = '#/', text = 'Назад') => `<a class="back" href="${href}">${text}</a>`;
const ideaRow = id => { const st = S.ideas[id], lv = c.ideaLevel(st), gap = c.daysBetween(today(), st.due);
  return `<li class="idea-row"><a href="#/codex/${dayOf[id]}"><strong>${esc(ideas[id].short)}</strong><p class="small soft">${levelMark(lv)}${cap(c.LEVELS[lv])}, ${gap <= 0 ? 'чекає на повторення' : gap === 1 ? 'повернеться завтра' : `повернеться через ${plural(gap, 'день', 'дні', 'днів')}`}</p></a></li>`; };
const taskRow = t => `<li class="idea-row"><a href="#/task/${t.id}"><strong>${md(t.t)}</strong><p class="small soft">${hard(t.lv)}${cap(taskState(t))}</p></a></li>`;

/* Chips that narrow a list to one field of knowledge. */
function fieldChips(root, now, onPick) {
  root.innerHTML = `<button data-f="none" data-k="" aria-pressed="${!now}">Усі</button>${FIELDS.map(f => `<button data-f="${f.id}" data-k="${f.id}" aria-pressed="${now === f.id}">${f.name}</button>`).join('')}`;
  const mark = k => { root.classList.toggle('picked', !!k); $$('button', root).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); };
  mark(now); $$('button', root).forEach(b => b.onclick = () => { const k = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.k; mark(k); onPick(k); });
}
const tile = d => `<li data-n="${d.n}" ${d.boss ? 'class="boss"' : ''}><a class="tile ${coverOf(d) ? 'photo' : ''}" ${F(d.a.s)} href="#/codex/${d.n}"><div class="back-art">${picture(d)}</div><div class="txt"><span class="n">${pos(d.n)}</span><h3>${esc(d.a.short)}</h3></div><div class="with" ${F(d.b.s)}>${esc(d.b.short)}</div></a></li>`;
function codex() {
  const mine = path.filter(n => S.days[n]).map(n => days[n - 1]), rest = path.filter(n => !S.days[n]).map(n => days[n - 1]), weeks = Map.groupBy ? [...Map.groupBy(mine, d => Math.ceil(pos(d.n) / 7))] : [...mine.reduce((m, d) => { const w = Math.ceil(pos(d.n) / 7); return m.set(w, [...(m.get(w) ?? []), d]); }, new Map())];
  show(`<main class="page wide"><h1>Кодекс</h1><p class="soft">${mine.length ? `${plural(mine.length, 'день', 'дні', 'днів')} з ${path.length}. Торкнися плитки, щоб перечитати.` : 'Кожен пройдений день стає тут плиткою. Перша з’явиться сьогодні.'}</p>
    <label class="find">Пошук <input type="search" enterkeyhint="search" autocomplete="off" placeholder="слово з назви або тексту"></label><div class="chips" role="group" aria-label="Галузь"></div>
    ${mine.length ? '<a class="row-link" href="#/time">Стрічка часу <span>події з твоїх уроків</span></a>' : ''}
    <p class="none" hidden>Нічого не знайшлося. Спробуй коротше слово або іншу галузь.</p>
    ${weeks.map(([w, list]) => `<section class="week-list"><h3>Тиждень ${w}</h3><ol class="mosaic">${list.map(tile).join('')}</ol></section>`).join('')}
    ${rest.length ? `<section class="week-list"><details class="ahead-list" ${mine.length ? '' : 'open'}><summary>Попереду ${plural(rest.length, 'день', 'дні', 'днів')}</summary><ol class="list">${rest.map(d => `<li data-n="${d.n}"><div class="row"><strong>${esc(d.a.short)}</strong><br><span class="small soft">День ${pos(d.n)}, ${sphereName[d.a.s]} і ${sphereName[d.b.s]}</span></div></li>`).join('')}</ol></details></section>` : ''}</main>`);
  const text = Object.fromEntries(days.map(d => [d.n, [d.a, d.b].flatMap(x => [x.short, x.t, sphereName[x.s], x.key ?? '', ...(S.days[d.n] ? [...(x.idea ?? x.p), ...(x.ex?.p ?? [])] : [])]).concat(S.days[d.n] ? [deep[d.n].t, ...deep[d.n].p] : []).join(' ').toLowerCase().replace(/[*_]/g, '')]));
  let field = '';
  const sift = () => {
    const words = $('.find input').value.toLowerCase().trim().split(/\s+/).filter(Boolean); let n = 0;
    $$('li[data-n]').forEach(li => { const d = days[li.dataset.n - 1]; li.hidden = !words.every(w => text[d.n].includes(w)) || !!field && ![d.a.s, d.b.s].some(x => fieldOf(x) === field); n += !li.hidden; });
    $$('.week-list').forEach(w => { w.hidden = !$('li:not([hidden])', w); });
    if (words.length && $('.ahead-list')) $('.ahead-list').open = true;
    $('.none').hidden = n > 0;
  };
  $('.find input').oninput = sift; fieldChips($('.chips'), '', k => { field = k; sift(); });
}
function codexPage(n) {
  const d = days[n - 1]; if (!d || !S.days[n]) return void (location.hash = '#/codex');
  const { a, b } = d, been = path.filter(k => S.days[k]), at = been.indexOf(n), near = (k, label) => (k ? `<a ${F(days[k - 1].a.s)} href="#/codex/${k}"><small>${label}</small>${esc(days[k - 1].a.short)}</a>` : '');
  const parts = [['p-idea', 'Ідея'], ['p-ex', 'Приклад'], ['p-now', 'Сучасне'], ['p-more', 'Глибше'], ['p-src', 'Джерела']];
  show(`<main class="page"><header class="band">${back('#/codex', 'Кодекс')}<h1>${md(a.t)}</h1><p class="of">День ${pos(n)}, ${sphereName[a.s]}</p></header>
    <nav class="jump" aria-label="Частини сторінки">${parts.map(([id, t]) => `<button data-to="${id}">${t}</button>`).join('')}</nav>
    <div class="part" id="p-idea">${ideaPage(a)}</div>
    <section class="part" id="p-ex"><h3>${md(a.ex.t)}</h3>${a.ex.pic ? pic(a.ex.pic) : ''}${read(a.ex.p)}</section>
    <section class="part second" id="p-now" ${F(b.s)}><h3>${md(b.t)}</h3>${modernPage(b)}</section>
    <section><h3>Фраза для розмови</h3><p class="read">${esc(d.talk)}</p></section>
    <section class="part" id="p-more"><h3>Глибше</h3><a class="row-link" href="#/deep/${n}">${md(deep[n].t)}${S.days[n]?.deep ? '<span>прочитано</span>' : ''}</a>
      ${taskOf[n] ? `<a class="row-link" href="#/task/${taskOf[n].id}">Виклик: ${md(taskOf[n].t)} <span>${taskState(taskOf[n])}</span></a>` : ''}</section>
    <section class="part" id="p-src"><h3>Джерела</h3><ul class="sources">${d.src.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul></section>
    <a class="alt" href="#/day/${n}">Пройти ще раз</a>
    <nav class="around" aria-label="Сусідні дні">${near(been[at - 1], 'Попередній')}${near(been[at + 1], 'Наступний')}</nav></main>`, fieldOf(a.s));
  $$('.jump button').forEach(x => x.onclick = () => document.getElementById(x.dataset.to).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  mountFigs(); listen(app, [...a.idea, a.key, ...a.ex.p]);
}
function deepPage(n) {
  const x = deep[n]; if (!x || !S.days[n]) return void (location.hash = '#/codex');
  show(`<main class="page"><header class="band">${back(`#/codex/${n}`, esc(days[n - 1].a.short))}<h1>${md(x.t)}</h1></header>${read(x.p.slice(0, 1))}${figBox(x.fig)}${read(x.p.slice(1))}
    <section class="check-deep"></section>
    <p class="small soft">Джерело: <a href="${esc(x.src[1])}" target="_blank" rel="noopener">${esc(x.src[0])}</a></p></main>`, fieldOf(days[n - 1].a.s));
  mountFigs(); listen(app, x.p);
  choice($('.check-deep'), x.q, `deep${n}`, () => { save(c.markActive(c.markDeep(S, n), today())); });
}
const doneDays = () => new Set(Object.keys(S.days).map(Number));
function timePage() {
  const done = doneDays(), list = timeline.filter(e => done.has(e[2])), left = timeline.length - list.length;
  show(`<main class="page">${back('#/codex', 'Кодекс')}<h1>Стрічка часу</h1><p class="soft">Що було раніше, що пізніше і що водночас діялося в Україні.${left ? ` Ще ${plural(left, 'подія додасться', 'події додадуться', 'подій додасться')} з новими днями.` : ''}</p>
    ${eventsToSort(timeline, done, 5, 's') ? '<a class="go" href="#/order">Розставити події за часом</a>' : ''}
    <ol class="time">${list.map((e, i) => { const gap = i && gapBefore(list[i - 1][0], e[0]); return `${gap ? `<li class="gap" style="--h:${Math.round(34 + 9 * Math.sqrt(gap))}px"><i></i>минає ${Math.round(gap / 10) * 10} років</li>` : ''}<li><b ${F(days[e[2] - 1].a.s)}>${esc(yearLabel(e)).replace(/^близько /, '<small>близько</small>').replace(' до н. е.', '<small>до н. е.</small>')}</b><span><a href="#/codex/${e[2]}">${md(e[1])}</a>${e[3]?.u ? `<small class="ua">${esc(e[3].u)}</small>` : ''}</span></li>`; }).join('')}</ol></main>`);
}
const NUMBERS = 5;
function numbersPage() {
  const known = numbers.filter(x => S.numbers?.[x.id] !== undefined);
  show(`<main class="page">${back('#/train', 'Тренування')}<h1>Опорні числа</h1><p>Хто знає кілька десятків чисел напам’ять, той може прикинути майже будь-яке інше й почути, коли в новинах щось не сходиться.</p>
    ${known.length < numbers.length ? `<a class="go" href="#/guess">${known.length ? 'Ще п’ять чисел' : 'Вгадати перші п’ять'}</a>` : '<a class="go" href="#/guess">Перевірити себе</a>'}
    ${known.length ? `<ul class="facts">${known.map(x => `<li ${F(x.s)}><b>${big(x.v)} ${esc(x.u)}</b><p>${md(x.q)}</p><p class="small">${md(x.w)}</p></li>`).join('')}</ul>` : ''}
    ${known.length < numbers.length ? `<p class="small soft" style="margin-top:20px">Попереду ще ${plural(numbers.length - known.length, 'число', 'числа', 'чисел')}.</p>` : ''}</main>`);
}
function guessPage() {
  run ??= { list: nextNumbers(S, numbers, NUMBERS, String(Date.now())), at: 0 };
  if (run.at === run.list.length) { run = null; return void (location.hash = '#/numbers'); }
  const x = run.list[run.at], root = frame(whole(run.at, run.list.length), `Опорні числа, ${sphereName[x.s]}`, fieldOf(x.s));
  $('.bar .mode').remove(); $('.bar .x').onclick = () => { location.hash = '#/numbers'; };
  games.est(root, x, '', j => { save(c.markActive(answerNumber(S, x.id, j === 'exact' || j === 'close'), today())); run.at++; next(run.at < run.list.length ? 'Далі' : 'До списку чисел', guessPage); });
}
function orderPage() {
  const seed = String(Date.now()), list = eventsToSort(timeline, doneDays(), 5, seed);
  if (!list) return void (location.hash = '#/time');
  const root = frame(whole(0, 1), 'Стрічка часу'); $('.bar .mode').remove(); $('.bar .x').onclick = () => { location.hash = '#/time'; };
  games.order(root, { q: 'Від найдавнішого до найновішого', items: list.map(e => e[1]), w: list.map(e => `${yearLabel(e)}: ${e[1]}`).join('. ') + '.' }, seed, () => {
    $$('.steps li > span').forEach((el, i) => { el.textContent = list[i][0]; el.parentNode.classList.add('dated'); }); $('.after').innerHTML = '';
    save(c.markActive(S, today())); $('.track i').style.width = '100%';
    next('Ще п’ять подій', orderPage);
  });
}
/* ---------- the bank of harder tasks ---------- */
const taskState = t => ['спробуй ще', 'розв’язано з підказкою', 'розв’язано'][S.tasks?.[t.id]] ?? kindName[t.k];
const hard = lv => `<span class="lv" role="img" aria-label="Складність ${lv} з 3">${[1, 2, 3].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
let taskUse = '', taskField = '';
function tasksPage() {
  const solved = tasks.filter(t => S.tasks?.[t.id] > 0).length;
  show(`<main class="page">${back('#/train', 'Тренування')}<h1>Виклики</h1><p>Довші задачі, де треба порахувати, знайти помилку або щось вирішити. Аркуш, олівець і калькулятор дозволені.</p>
    <a class="go any" href="#/tasks">Дай будь-який</a>
    <div class="switch uses" role="group" aria-label="Вид" style="margin-top:12px">${[['', 'Усі'], ['life', 'Для життя'], ['theory', 'Теорія']].map(([v, t]) => `<button data-v="${v}">${t}</button>`).join('')}</div>
    <div class="chips" role="group" aria-label="Галузь"></div>
    <p class="soft">${solved ? `Розв’язано ${solved} з ${tasks.length}.` : `Усього їх ${tasks.length}. Частина трапиться в уроках.`}</p><div class="task-list"></div></main>`);
  const draw = () => {
    const list = tasks.filter(t => (!taskUse || t.use === taskUse) && (!taskField || fieldOf(t.s) === taskField));
    $$('.uses button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === taskUse));
    $('.task-list').innerHTML = spheres.filter(s => list.some(t => t.s === s.id)).map(s => `<section class="of-field" ${F(s.id)}><h3>${cap(s.name)}</h3><ul class="list">${list.filter(t => t.s === s.id).map(taskRow).join('')}</ul></section>`).join('');
    $('.any').href = `#/task/${nextTask(S, list, String(Date.now())).id}`;
  };
  $$('.uses button').forEach(b => b.onclick = () => { taskUse = b.dataset.v; draw(); });
  fieldChips($('.chips'), taskField, k => { taskField = k; draw(); }); draw();
}
function taskPage(id) {
  const t = tasks.find(x => x.id === id); if (!t) return void (location.hash = '#/tasks');
  const root = frame(whole(0, 1), `Виклик, ${sphereName[t.s]}`, fieldOf(t.s)); $('.bar .mode').remove(); $('.bar .x').onclick = () => { location.hash = '#/tasks'; };
  playTask(root, t, () => {
    $('.track i').style.width = '100%'; const to = nextTask(S, tasks, String(Date.now()), t.id);
    next('Наступний виклик', () => { location.hash = `#/task/${to.id}`; });
  });
}
function spherePage(id) {
  if (!sphereName[id]) return void (location.hash = '#/summary');
  const all = Object.keys(ideas).filter(k => sphereOf[k] === id), mine = all.filter(k => S.ideas[k]), lv = c.sphereLevels(S, sphereOf)[id];
  show(`<main class="page"><header class="band">${back('#/summary', 'Пам’ять')}<h1>${cap(sphereName[id])}</h1>
    <p class="of">${mine.length ? `Рівень: ${c.LEVELS[lv.level]}. Він рахується з того, що ти пам’ятаєш зараз.` : 'Ця сфера ще попереду.'}</p></header>
    ${mine.length ? `<ul class="list">${mine.map(ideaRow).join('')}</ul>` : ''}
    ${all.length > mine.length ? `<p class="small soft">Ще ${plural(all.length - mine.length, 'ідея', 'ідеї', 'ідей')} попереду.</p>` : ''}
    ${tasks.some(t => t.s === id) ? `<section><h3>Виклики</h3><ul class="list">${tasks.filter(t => t.s === id).map(taskRow).join('')}</ul></section>` : ''}</main>`, fieldOf(id));
}
function summary() {
  const ids = met(), by = lv => ids.filter(id => c.ideaLevel(S.ideas[id]) === lv), have = [3, 2, 1, 0].filter(lv => by(lv).length);
  const liked = days.filter(d => S.days[d.n]?.rating === 3), dull = days.filter(d => S.days[d.n]?.rating === 1);
  const fold = (title, n, body) => `<details class="fold"><summary><span>${title}</span><span style="margin-left:auto">${n}</span></summary>${body}</details>`;
  show(`<main class="page"><h1>Пам’ять</h1><p class="soft">${ids.length ? 'Клітинки зафарбовуються, коли ідея справді тримається в голові, і гаснуть, коли забувається. Торкнися сфери, щоб побачити її ідеї.' : 'Пройди перший день, і тут з’являться твої ідеї. Коло – це двадцять три сфери в шести галузях.'}</p>
    ${wheel(S, spheres, sphereOf, chords())}
    ${ids.length ? `<div class="levels" aria-hidden="true">${have.map(lv => `<span class="l${lv}" style="flex-grow:${by(lv).length}">${by(lv).length}</span>`).join('')}</div>${have.map(lv => fold(cap(c.LEVELS[lv]), by(lv).length, `<ul class="list">${by(lv).map(ideaRow).join('')}</ul>`)).join('')}` : ''}
    ${liked.length ? fold('Найцікавіше', liked.length, `<p>${liked.map(d => `<a href="#/codex/${d.n}">${esc(d.a.short)}</a>`).join(', ')}.</p>`) : ''}
    ${dull.length ? fold('Було нудно', dull.length, `<p>${dull.map(d => `<a href="#/codex/${d.n}">${esc(d.a.short)}</a>`).join(', ')}.</p>`) : ''}
    <section><h3>Застосунок</h3><a class="row-link" href="#/settings">Копія та офлайн <span class="offline"></span></a><a class="row-link" href="#/credits">Автори та ліцензії</a></section></main>`);
  offlineReady().then(ok => { const el = $('.offline'); if (el) el.textContent = ok ? 'працює без інтернету' : 'завантажується'; });
}

async function offlineReady() {
  if (!('caches' in window) || !navigator.serviceWorker?.controller) return false;
  const list = await fetch('precache.json').then(r => r.json()).catch(() => null);
  if (!list) return false;
  for (const f of list.files) if (!await caches.match(f)) return false;
  return true;
}
const swap = s => `${plural(Object.keys(s.days).length, 'день', 'дні', 'днів')} і ${plural(Object.keys(s.ideas).length, 'ідея', 'ідеї', 'ідей')}`;
const replaceAll = s => confirm(`Замінити поточний прогрес копією? У копії ${swap(s)}, зараз ${swap(S)}.${link ? ' Копія замінить прогрес і на GitHub, і на інших пристроях.' : ''}`);
function settings() {
  const saved = copies().reverse();
  show(`<main class="page">${back('#/summary', 'Пам’ять')}<h1>Копія та офлайн</h1>
    <section><h3>Прогрес на GitHub</h3>${link ? '<p class="sync-state"></p><a class="alt" href="#/sync">Керувати</a>' : '<p>Телефон і ноутбук матимуть спільний прогрес, а загублений телефон нічого не зітре.</p><a class="go" href="#/sync">Налаштувати</a>'}</section>
    <section><h3>Автоматичні копії</h3><p>Щодня, коли ти вчишся, застосунок сам відкладає копію на цьому пристрої. На GitHub їх немає, тож украдений ключ їх не зачепить.</p>
      ${saved.length ? `<label class="find">Копія <select class="copy-pick">${saved.map((x, i) => `<option value="${i}">${new Date(x.at).toLocaleString('uk', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}: ${swap(c.importState(x.text))}</option>`).join('')}</select></label><button class="alt copy-back" style="margin-top:12px">Відновити цю копію</button>` : '<p class="small soft">Перша з’явиться, щойно буде що зберігати.</p>'}</section>
    <section><h3>Копія у файл</h3><p>${link ? 'Запасний варіант, якщо не хочеш покладатися лише на GitHub.' : 'Поки прогрес зберігається лише на цьому пристрої. Раз на тиждень зберігай файл у «Файли» або надсилай собі.'}</p>
      <button class="alt export">Зберегти копію</button>
      <label class="alt" style="margin-top:10px;cursor:pointer">Відновити з файлу<input class="visually-hidden import" type="file" accept="application/json,.json"></label></section>
    <section><h3>Без інтернету</h3><p class="off">Перевіряю…</p></section>
    <section><h3>Малюнки та шрифти</h3><p>Картини, фото й шрифти вільні. <a href="#/credits">Автори та ліцензії</a>.</p></section>
    <section><h3>Режими</h3><p>«Вдома»: пояснюєш уголос, малюєш, міряєш, пробуєш. «У метро»: усе мовчки, однією рукою, замість розповіді збираєш думки по порядку. Перемкнути можна будь-коли, місце в уроці зберігається.</p><p>На комп’ютері відповідай клавішами 1–4, а Enter веде далі.</p></section></main>`);
  syncStatus();
  offlineReady().then(ok => { const el = $('.off'); if (el) el.textContent = ok ? 'Усе завантажено: уроки й картинки працюють у тунелі та в літаку.' : 'Ще завантажується. Побудь тут хвилину з інтернетом або відкрий застосунок ще раз.'; });
  $('.export').onclick = async () => {
    const file = new File([c.exportState(S)], `kodeks-${today()}.json`, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] }) && navigator.maxTouchPoints > 0) await navigator.share({ files: [file] });
      else { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
      save(c.markBackup(S, today())); toast('Копію збережено.');
    } catch (e) { if (e.name !== 'AbortError') toast('Не вдалося зберегти файл. Спробуй ще раз.'); }
  };
  if (saved.length) $('.copy-back').onclick = () => { const s = c.importState(saved[$('.copy-pick').value].text); if (replaceAll(s)) restore(s); };
  $('.import').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const s = c.importState(await f.text());
      if (Object.keys(S.ideas).length && !replaceAll(s)) return;
      restore(s);
    } catch { toast('Це не файл копії Кодексу або він пошкоджений. Прогрес не змінено.'); }
  };
}

function syncPage() {
  const repo = link?.repo ?? pathOf(location.hostname), name = repo.split('/')[1] ?? 'kodeks-progress';
  const to = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${text}</a>`;
  const keyLink = text => to(`https://github.com/settings/personal-access-tokens/new?name=Kodeks&description=${encodeURIComponent('Прогрес Кодексу')}&expires_in=366&contents=write`, text);
  const connect = async repoNow => { // the old key stays until the new one has proved to work
    const cfg = { repo: repoNow, key: $('.key-in').value.trim() }, b = $('.on'), out = $('.sync-problem'), label = b.textContent;
    out.textContent = ''; b.disabled = true; b.textContent = 'Перевіряю…';
    try { await check(cfg, (...a) => fetch(...a)); keepLink(cfg); await syncNow(); syncPage(); if (!link.problem) toast('Готово: прогрес тепер і на GitHub.'); }
    catch (e) { out.textContent = PROBLEM[e.code] ?? PROBLEM.offline; b.disabled = false; b.textContent = label; }
  };
  if (link) {
    const broken = ['key', 'denied', 'missing', 'wide'].includes(link.problem);
    show(`<main class="page">${back('#/settings', 'Копія та офлайн')}<h1>Прогрес на GitHub</h1><p class="soft">Репозиторій ${esc(link.repo)}</p><p class="sync-state" role="status"></p>
      <p>Зберігається саме: після уроку, коли закриваєш застосунок і коли з’являється інтернет. Якщо вчитися на двох пристроях, прогрес об’єднається.</p>
      ${broken ? '' : '<button class="go now">Зберегти зараз</button>'}
      <section><h3>${broken ? 'Встав новий ключ' : 'Замінити ключ'}</h3><p>${keyLink('Створи ключ')}. У Repository access вибери Only select repositories, а там ${esc(name)}. Унизу натисни Generate token і скопіюй ключ.</p>
      <label class="find">Новий ключ <input class="key-in" type="password" placeholder="github_pat_…" autocomplete="off"></label><p class="sync-problem" role="alert"></p>
      <button class="${broken ? 'go' : 'alt'} on" style="margin-top:12px">Замінити ключ</button><p class="small soft">Прогрес при цьому не зникне.</p></section>
      <section><h3>Якщо ключ украли</h3><p>Спершу ${to('https://github.com/settings/personal-access-tokens', 'видали його на GitHub')}: він одразу перестане діяти. Потім встав тут новий. Якщо прогрес зіпсовано, поверни його з <a href="#/settings">автоматичної копії</a>.</p></section>
      <button class="text-btn off-link">Вимкнути на цьому пристрої</button></main>`);
    syncStatus(); $('.on').onclick = () => connect(link.repo); if ($('.now')) $('.now').onclick = async () => { $('.sync-state').textContent = 'Зберігаю…'; await syncNow(); };
    $('.off-link').onclick = () => { if (!confirm('Прибрати ключ із цього пристрою? Прогрес лишиться і тут, і на GitHub.')) return; keepLink(null); toast('Вимкнено. Сам ключ можна видалити в налаштуваннях GitHub.'); syncPage(); };
    return;
  }
  show(`<main class="page">${back('#/settings', 'Копія та офлайн')}<h1>Прогрес на GitHub</h1><p>Налаштувати треба один раз на кожному пристрої, це хвилин п’ять. Прогрес лежатиме в приватному репозиторії, його бачиш лише ти.</p>
    <ol class="todo">
      <li><h3>Приватний репозиторій</h3><p>${to(`https://github.com/new?name=${name}&visibility=private&description=${encodeURIComponent('Прогрес Кодексу')}`, `Створи репозиторій ${esc(name)}`)}. Перевір, що вибрано Private. Якщо він уже є, іди далі.</p></li>
      <li><h3>Ключ лише до нього</h3><p>${keyLink('Створи ключ')}. У Repository access вибери Only select repositories, а там ${esc(name)}. Унизу натисни Generate token і скопіюй ключ.</p></li>
      <li><h3>Вставити сюди</h3><label class="find">Репозиторій <input class="repo" value="${esc(repo)}" placeholder="логін/${esc(name)}" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"></label>
        <label class="find">Ключ <input class="key-in" type="password" placeholder="github_pat_…" autocomplete="off"></label></li></ol>
    <p class="sync-problem" role="alert"></p><button class="go on">Увімкнути</button>
    <p class="small soft">Ключ лишається на цьому пристрої й надсилається тільки на GitHub. Він діє рік і не відкриває інших твоїх репозиторіїв. Нікому його не показуй.</p></main>`);
  $('.on').onclick = () => connect($('.repo').value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/$/, ''));
}

function creditsPage() {
  show(`<main class="page">${back('#/settings')}<h1>Автори та ліцензії</h1><p>Усі зображення з Вікісховища, зменшені. Назва веде на сторінку файлу, ліцензія – на її умови.</p>
    <ul class="sources">${Object.values(credits).map(x => `<li><a href="${esc(x.page)}" target="_blank" rel="noopener">${esc(decodeURIComponent(x.page.split('File:')[1] ?? x.page).replace(/_/g, ' ').replace(/\.\w+$/, ''))}</a>. ${esc(x.author)}, ${x.licUrl ? `<a href="${esc(x.licUrl)}" target="_blank" rel="noopener">${esc(x.lic)}</a>` : esc(x.lic)}</li>`).join('')}</ul>
    <p>Шрифти Roboto Serif, Literata та Fira Sans: SIL Open Font License 1.1.</p></main>`);
}

/* iPhone keeps separate storage for Safari and for the Home Screen app, so start in the right place. */
function install() {
  show(`<main class="page bare"><h1>Спершу додай на екран «Додому»</h1>
    <p>Safari може стерти прогрес сайту, яким не користувалися сім днів. Застосунок з екрана «Додому» зберігає його окремо й працює без інтернету.</p>
    <ol class="steps"><li><span>1</span>Торкнися кнопки «Поділитися» у Safari.</li><li><span>2</span>Вибери «На початковий екран» або «Додати на екран «Додому»».</li><li><span>3</span>Відкрий «Кодекс» з іконки. Перший раз – з інтернетом, щоб усе завантажилося.</li></ol>
    <button class="text-btn">Лише подивитися тут, прогрес може зникнути</button></main>`);
  $('.text-btn').onclick = () => { sessionStorage.setItem('peek', '1'); render(); };
}

/* ---------- routes ---------- */
function render() {
  const [, page, arg] = location.hash.split('/');
  if (navigator.standalone === false && !sessionStorage.getItem('peek') && !Object.keys(S.ideas).length) return install();
  if (page !== 'day') session = null;
  if (page === 'day' && days[arg - 1] && (S.days[arg] || c.nextDay(S, path, today()).n === +arg)) {
    if (!S.mode) save({ ...S, mode: 'home' });
    return lesson(+arg);
  }
  if (page === 'quick') { if (!S.mode) save({ ...S, mode: 'home' }); return reviews(quick ??= { left: REVIEW_LIMIT, done: 0 }, () => { const n = quick.done; quick = null; location.hash = '#/'; if (n) toast(`Повторено ${plural(n, 'ідею', 'ідеї', 'ідей')}.`); }); }
  if (page === 'codex') return arg ? codexPage(+arg) : codex();
  if (page === 'deep') return deepPage(+arg);
  if (page === 'sphere') return spherePage(arg);
  if (page === 'train') return trainPage();
  if (page === 'summary') return summary();
  if (page === 'settings') return settings();
  if (page === 'credits') return creditsPage();
  if (page === 'sync') return syncPage();
  if (page === 'mix') return practice();
  if (page === 'time') return timePage();
  if (page === 'order') return orderPage();
  if (page === 'numbers') return numbersPage();
  if (page === 'tasks') return tasksPage();
  if (page === 'task') return taskPage(arg);
  if (page === 'guess') return guessPage();
  home();
}
let quick = null;
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/quick')) quick = null; run = null; render(); });
app.addEventListener('click', e => { const s = e.target.closest?.('.sector'); if (s) location.hash = `#/sphere/${s.dataset.s}`; });
app.addEventListener('keydown', e => { const s = e.target.closest?.('.sector'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); location.hash = `#/sphere/${s.dataset.s}`; } });
/* On a laptop: 1–4 picks an option, Enter goes on. */
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog') || e.target.closest?.('input, textarea, select')) return;
  if (/^[1-9]$/.test(e.key)) { const o = $$('.body .opt:not([disabled]):not([data-zoom]), .body .check')[e.key - 1]; if (o) { e.preventDefault(); o.click(); } }
  else if (e.key === 'Enter' && !e.target.closest?.('button, a, .sector')) { const b = $('.foot .go'); if (b) { e.preventDefault(); b.click(); } }
});
/* Tap any picture to see it whole. */
app.addEventListener('click', e => {
  const b = e.target.closest?.('[data-zoom]'); if (!b) return;
  const d = document.createElement('dialog'), id = b.dataset.zoom; d.className = 'big-pic';
  d.innerHTML = `<button aria-label="Закрити"><img src="${imgSrc(id)}" alt=""></button><p class="small">${credit(id)}</p>`;
  d.firstChild.onclick = () => d.remove(); d.onclose = () => d.remove(); document.body.append(d); d.showModal();
});
/* Long Ukrainian words must not break in a large heading: the style sheet divides the width by the longest one. */
const fit = () => $$('h1, h2, h3').forEach(h => { const l = longest(h.textContent); if (h.dataset.l !== `${l}`) { h.dataset.l = l; h.style.setProperty('--l', l); } });
new MutationObserver(fit).observe(app, { childList: true, subtree: true });
let shownDay = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== shownDay) { shownDay = today(); if (!location.hash.startsWith('#/day') && !location.hash.startsWith('#/quick')) render(); } });
addEventListener('online', () => { if (link) syncNow(); });
document.addEventListener('visibilitychange', () => { if (link && (document.hidden ? waiting : Date.now() - (link.last ?? 0) > 6e4)) syncNow(); });
render();
syncNow();

navigator.storage?.persist?.();
if ('serviceWorker' in navigator) {
  const updating = !!navigator.serviceWorker.controller; // a new version is ready: show it at once, but never in the middle of a lesson
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating && ['', '#/'].includes(location.hash)) location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
