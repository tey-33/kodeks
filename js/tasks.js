/* «Виклики»: longer, harder tasks of six kinds. The rules are at the top and are tested; the screens are below.
   A score is 2 for clean work, 1 for getting there with help, 0 for not yet. */
import { shuffle } from './core.js';

export function parseNumber(s) {
  const t = String(s).replace(/[\s\u00a0\u202f]/g, '').replace(/−/g, '-').replace(/%$/, ''), one = x => (/^-?\d+([.,]\d+)?$/.test(x) ? Number(x.replace(',', '.')) : NaN);
  const parts = t.split('/');
  if (parts.length === 2) { const v = one(parts[0]) / one(parts[1]); return Number.isFinite(v) ? v : NaN; }
  return parts.length === 1 ? one(t) : NaN;
}
export const near = (x, a, tol = .02) => Math.abs(x - a) <= Math.abs(a) * tol + 1e-9;
export const bySlips = (slips, size) => (slips === 0 ? 2 : slips <= size / 3 ? 1 : 0);
export const byShare = (right, all) => (right === all ? 2 : right / all >= .65 ? 1 : 0);
export const byRatio = (x, truth) => { const r = Math.max(x, truth) / Math.min(x, truth); return r <= 3 ? 2 : r <= 10 ? 1 : 0; };
export const product = parts => parts.reduce((a, [v, divide]) => (divide ? a / v : a * v), 1);
export const keepBest = (state, id, score) => ({ ...state, tasks: { ...state.tasks, [id]: Math.max(score, state.tasks?.[id] ?? 0) } });
export function nextTask(state, list, seed, last = null) {
  const rank = t => { const n = state.tasks?.[t.id]; return n === undefined ? 0 : n + 1; };
  return shuffle(list.filter(t => t.id !== last || list.length === 1), seed).sort((a, b) => rank(a) - rank(b))[0] ?? null;
}
export const kindName = { num: 'порахуй', flaw: 'знайди помилку', case: 'ухвали рішення', sort: 'розсортуй', fermi: 'прикинь', pairs: 'знайди пару' };

/* `ui` brings the helpers of the app: md, paras, verdict(root, ok, why, title), next(label, fn), big, say. `done(score)` is called once. */
export function play(root, t, seed, ui, done) {
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)], { md, paras, verdict, next, big } = ui;
  const head = `<h2>${md(t.t)}</h2>${paras([].concat(t.q))}`;
  const finish = (score, why, title) => { verdict($('.after'), score > 0, why, title); done(score); };
  const wrongFlash = b => { b.classList.add('wrong'); ui.say('Ще ні'); setTimeout(() => b.classList.remove('wrong'), 700); };

  if (t.k === 'num') {
    let hint = 0, slips = 0, over = false;
    root.innerHTML = `${head}<label class="find answer">Відповідь${t.u ? `, ${md(t.u)}` : ''}<input inputmode="decimal" autocomplete="off" enterkeyhint="done"></label><p class="near" role="status"></p><ol class="hints"></ol>
      <div class="help"><button class="text-btn more">Підказка</button><button class="text-btn give">Показати розв’язок</button></div><div class="after"></div>`;
    const input = $('input'), solution = () => `<ol class="sol">${t.sol.map(x => `<li>${md(x)}</li>`).join('')}</ol>`;
    const end = (score, title) => { over = true; input.disabled = true; $('.help').remove(); $('.near').textContent = ''; $('.hints').remove(); finish(score, t.w ?? 'Ось як це виходить.', title); $('.why').insertAdjacentHTML('beforeend', solution()); };
    $('.more').onclick = () => { if (hint < t.hints.length) $('.hints').insertAdjacentHTML('beforeend', `<li>${md(t.hints[hint++])}</li>`); if (hint === t.hints.length) $('.more').disabled = true; };
    $('.give').onclick = () => end(0, `Відповідь: ${big(t.a)}${t.u ? ' ' + t.u : ''}`);
    const test = () => {
      if (over) return;
      const x = parseNumber(input.value);
      if (Number.isNaN(x)) { $('.near').textContent = 'Напиши число, наприклад 12,5 або 3/4.'; input.focus(); return; }
      if (near(x, t.a, t.tol)) return end(slips || hint ? 1 : 2, slips || hint ? 'Так, дійшло' : 'Точно, з першого разу');
      slips++; $('.near').textContent = `Ні, ${x > t.a ? 'це забагато' : 'це замало'}. Спробуй ще або візьми підказку.`; input.select();
    };
    input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); test(); } };
    next('Перевірити', test); return;
  }
  if (t.k === 'flaw') {
    root.innerHTML = `${head}<p class="soft">Торкнися кроку, де ламається логіка.</p><ol class="lines">${t.lines.map((x, i) => `<li><button class="opt" data-i="${i}">${md(x)}</button></li>`).join('')}</ol><div class="after"></div>`;
    let slips = 0;
    $$('.opt').forEach(b => { b.onclick = () => {
      const ok = +b.dataset.i === t.x;
      if (!ok && ++slips < 2) { wrongFlash(b); b.disabled = true; $('.after').innerHTML = '<p class="soft">Цей крок чесний. Є ще одна спроба.</p>'; return; }
      $$('.opt').forEach((o, i) => { o.disabled = true; o.classList.add(i === t.x ? 'right' : o === b ? 'wrong' : 'dim'); });
      finish(ok ? 2 - slips : 0, t.w, ok ? 'Спіймано' : 'Помилка була в іншому кроці');
    }; }); return;
  }
  if (t.k === 'case') {
    let at = 0, right = 0;
    const draw = () => {
      const s = t.steps[at], items = shuffle(s.o, seed + at);
      root.innerHTML = `${at ? `<h2>${md(t.t)}</h2>` : head}<p class="soft">Рішення ${at + 1} з ${t.steps.length}</p>${paras([].concat(s.t))}<div class="opts">${items.map((o, i) => `<button class="opt" data-i="${i}">${md(o[0])}</button>`).join('')}</div><div class="after"></div>`;
      if (at) ui.rest();
      $$('.opt').forEach(b => { b.onclick = () => {
        const o = items[b.dataset.i], ok = o[2] === 1; right += ok;
        $$('.opt').forEach((x, i) => { x.disabled = true; x.classList.add(items[i][2] === 1 ? 'right' : x === b ? 'wrong' : 'dim'); });
        const last = at === t.steps.length - 1;
        verdict($('.after'), ok, o[1] + (ok ? '' : ` Краще: ${s.o.find(x => x[2] === 1)[1]}`), ok ? 'Сильний хід' : 'Дорогий хід');
        if (last) { $('.after').insertAdjacentHTML('beforeend', `<p><strong>Влучних рішень: ${right} з ${t.steps.length}.</strong> ${md(t.w)}</p>`); done(byShare(right, t.steps.length)); }
        else next('Що далі?', () => { at++; draw(); scrollTo(0, 0); });
      }; });
    };
    draw(); return;
  }
  if (t.k === 'sort') {
    const items = shuffle(t.items, seed); let at = 0, right = 0;
    root.innerHTML = `${head}<div class="card"></div><div class="bins">${t.bins.map((b, i) => `<button class="opt" data-i="${i}">${md(b)}</button>`).join('')}</div><div class="after"></div>`;
    const draw = () => {
      $('.card').innerHTML = `<p class="soft small">${at + 1} з ${items.length}</p><p>${md(items[at][0])}</p>`; $('.after').innerHTML = ''; if (at) ui.rest(); // the last round's button goes away
      $$('.bins .opt').forEach(b => { b.disabled = false; b.classList.remove('right', 'wrong', 'dim'); });
    };
    $$('.bins .opt').forEach(b => { b.onclick = () => {
      const [, bin, why] = items[at], ok = +b.dataset.i === bin; right += ok; at++;
      $$('.bins .opt').forEach((o, i) => { o.disabled = true; o.classList.add(i === bin ? 'right' : o === b ? 'wrong' : 'dim'); });
      verdict($('.after'), ok, why);
      if (at === items.length) { $('.after').insertAdjacentHTML('beforeend', `<p><strong>Правильно ${right} з ${items.length}.</strong> ${md(t.w)}</p>`); done(byShare(right, items.length)); }
      else next('Наступне', draw);
    }; });
    draw(); return;
  }
  if (t.k === 'fermi') {
    root.innerHTML = `${head}<p class="soft">Не вгадуй відповідь. Розклади її на частини, які можеш уявити.</p><p class="soft small total">Разом</p><p class="big"></p><div class="parts">${t.f.map((f, i) => `<label>${md(f.t)} <b data-v="${i}"></b><input class="range" type="range" min="0" max="1000" value="500" data-i="${i}"></label>`).join('')}</div><div class="after"></div>`;
    const nice = x => { if (x < 1) return +x.toPrecision(1); const p = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return x < 10 ? Math.round(x * 10) / 10 : Math.round(x / p) * p; };
    const value = i => { const f = t.f[i]; return nice(Math.exp(Math.log(f.min) + Math.log(f.max / f.min) * $(`[data-i="${i}"]`).value / 1000)); };
    const total = () => nice(product(t.f.map((f, i) => [value(i), f.d])));
    const draw = () => { t.f.forEach((f, i) => { const s = `${big(value(i))}${f.u ? ' ' + f.u : ''}`; $(`[data-v="${i}"]`).textContent = s; $(`[data-i="${i}"]`).setAttribute('aria-valuetext', s); }); $('.big').textContent = `${big(total())} ${t.u}`; };
    $$('input').forEach(i => { i.oninput = draw; }); draw();
    next('Моя оцінка', () => {
      const x = total(), score = byRatio(x, t.v); $$('input').forEach(i => { i.disabled = true; });
      finish(score, `Насправді приблизно ${big(t.v)} ${t.u}. ${t.w}`, score === 2 ? 'Влучно' : score ? 'Порядок поруч' : 'Далеко, подивися на частини');
      $('.why').insertAdjacentHTML('beforeend', `<ul class="sol">${t.f.map(f => `<li>${md(f.t)}: ${big(f.v)}${f.u ? ' ' + f.u : ''}${f.w ? '. ' + md(f.w) : ''}</li>`).join('')}</ul>`);
    }); return;
  }
  /* pairs */
  const left = shuffle(t.p, seed), rights = shuffle(t.p.map(x => x[1]), seed + 'r'); let at = 0, slips = 0;
  root.innerHTML = `${head}<div class="card"></div><ul class="made"></ul><div class="opts">${rights.map((x, i) => `<button class="opt" data-i="${i}">${md(x)}</button>`).join('')}</div><div class="after"></div>`;
  const draw = () => { $('.card').innerHTML = `<p class="soft small">${at + 1} з ${left.length}</p><p>${md(left[at][0])}</p>`; };
  $$('.opt').forEach(b => { b.onclick = () => {
    if (rights[b.dataset.i] !== left[at][1]) { slips++; wrongFlash(b); return; }
    b.remove(); $('.made').insertAdjacentHTML('beforeend', `<li><strong>${md(left[at][0])}</strong> ${md(left[at][1])}</li>`); at++;
    if (at < left.length) return draw();
    $('.card').remove(); const score = bySlips(slips, left.length); verdict($('.after'), true, t.w, slips ? `Зібрано, помилок: ${slips}` : 'Зібрано без помилок'); done(score);
  }; });
  draw();
}
