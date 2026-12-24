import * as m from './models.js';
import * as audio from './audio.js';

/* ---------- shared parts ---------- */
const svg = (w, h, label, inner = '') => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>`;
const slider = (id, label, min, max, value, step = 1, unit = null) => `<label>${label}${unit === null ? '' : ` <b class="v" data-v="${id}" data-u="${unit}"></b>`}<input class="range" type="range" data-k="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const buttons = (names, on = -1) => `<div class="row">${names.map((t, i) => `<button type="button" data-i="${i}" ${on === null ? '' : `aria-pressed="${i === on}"`}>${t}</button>`).join('')}</div>`;
const out = '<p class="out" aria-live="polite"></p>';
const text = (x, y, s, attrs = '') => `<text x="${x}" y="${y}" ${attrs}>${s}</text>`;
const mid = 'text-anchor="middle"';
const num = (x, d = 0) => x.toLocaleString('uk', { maximumFractionDigits: d });
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const val = (el, k) => +el.querySelector(`[data-k="${k}"]`).value;
const put = (el, sel, html) => { el.querySelector(sel).innerHTML = html; };
const tell = (el, html) => put(el, '.out', html);
const values = el => el.querySelectorAll('[data-v]').forEach(b => { b.textContent = num(val(el, b.dataset.v), 1) + b.dataset.u; });
const onSlide = (el, draw) => { const both = () => { values(el); draw(); }; el.querySelectorAll('input').forEach(i => { i.oninput = both; }); both(); };
function onPick(el, fn, row = 0) {
  const bs = [...el.querySelectorAll('.row')[row].querySelectorAll('button')];
  bs.forEach((b, i) => { b.onclick = () => { bs.forEach(x => x.hasAttribute('aria-pressed') && x.setAttribute('aria-pressed', x === b)); fn(i, b); }; });
}
const every = (el, ms, fn) => { const t = setInterval(() => { if (!el.isConnected || fn() === false) clearInterval(t); }, ms); return () => clearInterval(t); };
const word = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };

/* ---------- 1. Gothic vault ---------- */
function arch(el) {
  el.innerHTML = svg(320, 210, 'Розріз собору', '<g class="s"></g>') + buttons(['З аркбутанами', 'Без них', 'Товсті стіни'], 0) + out;
  const draw = k => {
    const lean = k === 1 ? 9 : 0, w = k === 2 ? 34 : 13, L = 105, R = 215;
    const wall = (x, dir) => `<g transform="rotate(${dir * lean} ${x} 190)" style="transition:transform .6s"><rect class="i-soft" x="${dir < 0 ? x - w : x}" y="80" width="${w}" height="110"/>${k === 2 ? `<rect class="i-chalk" x="${dir < 0 ? x - w + 12 : x + 12}" y="112" width="10" height="24"/>` : `<rect class="i-chalk" x="${dir < 0 ? x - w + 4 : x + 4}" y="96" width="5" height="78"/>`}</g>`;
    const vault = k === 1 ? '<path class="i-line" stroke-dasharray="7 6" d="M92 96Q118 74 146 92M228 96Q202 74 176 90"/><path class="i-ink" d="M130 180l12-9 9 9zM158 184l10-12 14 12zM190 186l7-8 8 8z"/>'
      : k === 2 ? '<path class="i-line" d="M105 82A55 48 0 0 1 215 82M105 74A55 52 0 0 1 215 74"/>' : '<path class="i-line" d="M105 82Q112 34 160 14Q208 34 215 82M105 72Q114 26 160 5Q206 26 215 72"/>';
    const butt = k ? '' : '<path class="i-line" d="M92 84Q56 92 42 124M92 98Q64 104 50 132M228 84Q264 92 278 124M228 98Q256 104 270 132"/><rect class="i-soft" x="30" y="112" width="20" height="78"/><rect class="i-soft" x="270" y="112" width="20" height="78"/><path class="i-soft" d="M30 112l10-18 10 18zM270 112l10-18 10 18z"/>';
    const force = k === 1 ? '<path class="i-red" d="M84 78H54M62 71l-8 7 8 7M236 78h30M258 71l8 7-8 7"/>' : k === 0 ? '<path class="i-red" d="M100 76Q58 82 40 116V182M34 174l6 8 6-8M220 76Q262 82 280 116V182M274 174l6 8 6-8"/>' : '<path class="i-red" d="M100 78L84 104V182M78 174l6 8 6-8M220 78L236 104V182M230 174l6 8 6-8"/>';
    put(el, '.s', `<path class="i-line" d="M10 190H310"/>${butt}${wall(L, -1)}${wall(R, 1)}${vault}${force}`);
    tell(el, ['Напіварки підхоплюють поштовх і відводять його в землю. Стіна вільна, тому вся вона вікно.', 'Склепіння розпирає стіни вбік, і їх нічого не тримає. Обвал.', 'Романський спосіб: поштовх гасить сама маса каменю. Міцно, але вікна крихітні.'][k]);
  };
  onPick(el, draw); draw(0);
}

/* ---------- 2. Square-cube law ---------- */
function cube(el) {
  el.innerHTML = svg(320, 200, 'Куб із маленьких кубиків', '<g class="s"></g>') + slider('n', 'У скільки разів більший:', 1, 10, 2, 1, '') + out;
  onSlide(el, () => {
    const n = val(el, 'n'), u = 13, a = n * u, x = 160, y = 192, dx = a * .866, dy = a / 2; let lines = '';
    for (let i = 1; i < n; i++) { const f = i * u, fx = f * .866, fy = f / 2;
      lines += `M${x} ${y - f}l${-dx} ${-dy}M${x} ${y - f}l${dx} ${-dy}M${x - fx} ${y - fy}v${-a}l${dx} ${-dy}M${x + fx} ${y - fy}v${-a}l${-dx} ${-dy}`; }
    put(el, '.s', `<path class="i-wash" d="M${x} ${y}l${-dx} ${-dy}v${-a}l${dx} ${dy}z"/><path class="i-soft" d="M${x} ${y}l${dx} ${-dy}v${-a}l${-dx} ${dy}z"/><path class="i-chalk" d="M${x} ${y - a}l${-dx} ${-dy}l${dx} ${-dy}l${dx} ${dy}z"/><path class="i-thin" d="${lines}"/><path class="i-line" d="M${x} ${y}l${-dx} ${-dy}v${-a}l${dx} ${-dy}l${dx} ${dy}v${a}zv${-a}l${-dx} ${-dy}M${x} ${y - a}l${dx} ${-dy}"/>`);
    tell(el, `Міцність (площа) ×${n * n}. Вага (об’єм) ×${num(n ** 3)}.<br><strong>Кожен сантиметр кістки несе в ${n} ${word(n, 'раз', 'рази', 'разів')} більше.</strong>`);
  });
}

/* ---------- 3. Peppered moths ---------- */
function moths(el) {
  const N = 24, rnd = m.random(7), spots = Array.from({ length: N }, (_, i) => [22 + (i % 6) * 54 + rnd() * 20, 24 + Math.floor(i / 6) * 43 + rnd() * 16, rnd() * 360, rnd()]);
  let share = .08, gen = 0, dark = true;
  el.innerHTML = svg(320, 190, 'Метелики на корі', '<g class="s"></g>') + buttons(['Кора в сажі', 'Чиста кора'], 0) + buttons(['Наступне покоління'], null) + out;
  const draw = () => {
    const k = Math.round(share * N), order = spots.map((s, i) => [s[3], i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), isDark = new Set(order.slice(0, k));
    put(el, '.s', `<rect width="320" height="190" rx="6" fill="${dark ? '#3b3734' : '#cfcabd'}"/><path d="M0 40Q80 30 160 44T320 36M0 96Q90 86 170 100T320 90M0 150Q70 142 150 156T320 146" fill="none" stroke="${dark ? '#2a2725' : '#b4ae9f'}" stroke-width="5"/>${spots.map(([x, y, r], i) => `<path transform="translate(${x.toFixed()} ${y.toFixed()}) rotate(${r.toFixed()})" d="M0-3L13 9Q6 12 0 6Q-6 12-13 9Z" fill="${isDark.has(i) ? '#2b2826' : '#dcd8cc'}" stroke="${isDark.has(i) ? '#4d4844' : '#a9a496'}"/>`).join('')}`);
    tell(el, `Покоління ${gen}: темних ${k} з ${N}. ${gen === 0 ? 'Кого птахам легше помітити?' : 'Жоден метелик не перефарбувався. Змінився склад натовпу.'}`);
  };
  onPick(el, i => { dark = i === 0; draw(); });
  onPick(el, () => { share = Math.min(.97, Math.max(.03, m.nextDarkShare(share, dark))); gen++; draw(); }, 1);
  draw();
}

/* ---------- 4. Light and shadow ---------- */
function light(el) {
  el.innerHTML = svg(320, 200, 'Куля під променем світла', '<defs><radialGradient id="lg"><stop offset="0"/><stop offset=".55"/><stop offset="1"/></radialGradient><radialGradient id="ls"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><rect class="bg" width="320" height="200" rx="6"/><ellipse class="sh" ry="13" fill="url(#ls)"/><circle cx="160" cy="98" r="66" fill="url(#lg)"/><circle class="sun" r="8" fill="#f7e7b4"/>') + slider('a', 'Звідки світло', 0, 180, 45) + slider('d', 'Глибина тіні', 0, 100, 45) + out;
  onSlide(el, () => {
    const a = val(el, 'a') * Math.PI / 180, d = val(el, 'd') / 100, cx = 160 - Math.cos(a) * 88, cy = 98 - Math.sin(a) * 84, q = s => el.querySelector(s);
    const mix = (from, to, t) => `rgb(${from.map((x, i) => Math.round(x + (to[i] - x) * t)).join()})`;
    const g = q('#lg'); g.setAttribute('cx', .5 - Math.cos(a) * .32); g.setAttribute('cy', .5 - Math.sin(a) * .32); g.setAttribute('r', .82 - d * .16);
    const st = g.querySelectorAll('stop'); st[0].setAttribute('stop-color', mix([232, 214, 190], [250, 226, 186], d)); st[1].setAttribute('stop-color', mix([206, 184, 158], [104, 74, 52], d)); st[2].setAttribute('stop-color', mix([176, 156, 134], [14, 10, 9], d));
    q('.bg').setAttribute('fill', mix([190, 180, 166], [13, 11, 11], d ** .8));
    const e = q('.sh'); e.setAttribute('cx', 160 + Math.cos(a) * 62); e.setAttribute('cy', 172); e.setAttribute('rx', 58 + Math.abs(Math.cos(a)) * 36);
    q('.sun').setAttribute('cx', cx * 1.28 - 45); q('.sun').setAttribute('cy', Math.max(12, cy));
    tell(el, d < .3 ? '<strong>Розсіяне світло.</strong> Форму видно, але драми немає.' : d < .75 ? '<strong>К’яроскуро.</strong> Перехід від світла до тіні ліпить кулю на пласкому екрані.' : '<strong>Тенебризм.</strong> Темрява з’їла все, крім того, на що ти мусиш дивитися.');
  });
}

/* ---------- 5. Opportunity cost ---------- */
function choice(el) {
  const names = ['Концерт', 'Підробіток', 'Вечір із другом', 'Серіал'], v = [600, 1000, 800, 200];
  el.innerHTML = '<p><strong>Один вечір, чотири плани.</strong> Число показує, у скільки гривень ти сам оцінюєш таке задоволення чи користь.</p>' + svg(320, 150, 'Чотири плани на вечір', '<g class="s"></g>') + buttons(names, 0) + out;
  const draw = p => {
    const { cost, index } = m.costOf(v, p);
    put(el, '.s', names.map((n, i) => `<rect class="${i === p ? 'i-ink' : i === index ? 'i-redf' : 'i-soft'}" x="0" y="${i * 37 + 17}" width="${v[i] * .25}" height="14" rx="2"/>${text(0, i * 37 + 12, n)}${text(v[i] * .25 + 8, i * 37 + 29, v[i])}`).join(''));
    const gain = v[p] - cost;
    tell(el, `Твій вибір: ${names[p].toLowerCase()}. <strong>Ціна вибору: ${cost}</strong>, бо найкраще з відкинутого – «${names[index].toLowerCase()}». Решту не додаємо: в один вечір ти все одно встиг би лише щось одне. ${gain > 0 ? `Виграш ${gain}.` : `Втрата ${-gain}, хоч у гаманці цього й не видно.`}`);
  };
  onPick(el, draw); draw(0);
}

/* ---------- 7. Hero's journey ---------- */
function hero(el) {
  const steps = ['Звичний світ', 'Поклик', 'Наставник', 'Поріг', 'Випробування', 'Прірва', 'Нагорода', 'Повернення'];
  const films = { 'Зоряні війни': ['Ферма на Татуїні', 'Послання принцеси Леї', 'Обі-Ван Кенобі', 'Відліт із Татуїна', 'Порятунок Леї зі Зірки Смерті', 'Гине Обі-Ван', 'Довіра до Сили', 'Зірку Смерті знищено, повстанці врятовані'],
    'Гаррі Поттер': ['Комірчина під сходами', 'Листи з Гоґвортсу', 'Геґрід, згодом Дамблдор', 'Платформа 9¾', 'Троль, квідич, шахи', 'Віч-на-віч із Волдемортом', 'Філософський камінь', 'Повертається до Дурслів, але вже іншим'],
    'Володар перснів': ['Шир', 'Перстень і тривога Ґандальфа', 'Ґандальф', 'Вихід зі Ширу', 'Морія, Мордор', 'Фродо не може кинути Перстень', 'Перстень знищено', 'Шир той самий, а Фродо вже ні'] };
  const names = Object.keys(films); let f = 0, at = 0;
  el.innerHTML = svg(320, 300, 'Коло подорожі героя', '<g class="s"></g>') + '<div class="row"><button type="button" data-go="-1" aria-label="Попередній етап">Назад</button><button type="button" data-go="1">Наступний етап</button></div>' + buttons(names, 0) + out;
  const draw = () => {
    put(el, '.s', `<circle class="i-thin" cx="160" cy="150" r="96"/><path class="i-line" stroke-dasharray="4 6" d="M40 150H280"/>${text(160, 141, 'відоме', mid)}${text(160, 168, 'невідоме', mid)}${steps.map((s, i) => { const a = (i * 45 - 135) * Math.PI / 180, x = 160 + 96 * Math.cos(a), y = 150 + 96 * Math.sin(a), on = i === at;
      return `<g data-s="${i}" style="cursor:pointer"><circle class="${on ? 'i-redf' : 'i-ink'}" cx="${x}" cy="${y}" r="${on ? 11 : 7}"/><circle cx="${x}" cy="${y}" r="24" fill="transparent"/>${text(x, y + (Math.sin(a) < .1 ? -18 : 28), s, `${mid} class="halo" ${on ? 'font-weight="700"' : ''}`)}</g>`; }).join('')}`);
    el.querySelectorAll('[data-s]').forEach(g => { g.onclick = () => { at = +g.dataset.s; draw(); }; });
    tell(el, `<strong>${steps[at]}.</strong> ${films[names[f]][at]}.`);
  };
  el.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { at = (at + +b.dataset.go + 8) % 8; draw(); }; });
  onPick(el, i => { f = i; draw(); }, 1); draw();
}

/* ---------- 8. Moon phases ---------- */
function moon(el) {
  el.innerHTML = svg(320, 180, 'Місяць, як його видно, і його місце на орбіті', '<g class="s"></g>') + slider('d', 'Минуло від молодика:', 0, 29.5, 4, .5, ' доби') + out;
  onSlide(el, () => {
    const d = val(el, 'd'), f = 2 * Math.PI * d / m.MONTH, wax = f <= Math.PI, g = wax ? f : 2 * Math.PI - f, R = 58, rx = Math.abs(Math.cos(g)) * R;
    const lit = `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${rx.toFixed(2)} ${R} 0 0 ${Math.cos(g) > 0 ? 0 : 1} 0 ${-R}Z`, ox = 232 + 52 * Math.cos(f), oy = 90 - 52 * Math.sin(f);
    put(el, '.s', `<circle cx="70" cy="90" r="66" fill="#10181f"/><circle cx="70" cy="90" r="${R}" fill="#2c3944"/><path transform="translate(70 90)${wax ? '' : ' scale(-1 1)'}" d="${lit}" fill="#f3eedd"/>
      <circle class="i-thin" cx="232" cy="90" r="52"/><circle class="i-ink" cx="232" cy="90" r="11"/>${text(232, 118, 'Земля', mid)}<circle cx="${ox}" cy="${oy}" r="8" fill="#2c3944"/><path d="M${ox} ${oy - 8}a8 8 0 0 1 0 16z" fill="#f3eedd" stroke="#2c3944"/><path class="i-red" d="M318 30h-14M318 90h-14M318 150h-14"/>${text(318, 18, 'Сонце', 'text-anchor="end"')}`);
    const name = m.moonPhase(d); tell(el, `<strong>${name[0].toUpperCase() + name.slice(1)}</strong>, освітлено ${Math.round(100 * m.moonLit(d))}%. Праворуч – погляд згори: ясна половина Місяця завжди дивиться на Сонце, міняється лише наш кут.`);
  });
}

/* ---------- 9. Base rates ---------- */
function bayes(el) {
  el.innerHTML = svg(320, 204, 'Тисяча людей крапками', '<path class="d0" stroke-width="5" stroke-linecap="round" fill="none"/><path class="d1" stroke-width="5" stroke-linecap="round" fill="none"/><path class="d2" stroke-width="7" stroke-linecap="round" fill="none"/>') + slider('p', 'Хворих на тисячу людей:', 1, 300, 1, 1, '') + out;
  const css = ['var(--line)', 'var(--ink)', 'var(--red)']; css.forEach((s, i) => { el.querySelector('.d' + i).style.stroke = s; });
  onSlide(el, () => {
    const { sick, scared, chance } = m.positives(1000, val(el, 'p'), .05), d = ['', '', ''];
    for (let i = 0; i < 1000; i++) d[i < sick ? 2 : i < sick + scared ? 1 : 0] += `M${4 + (i % 40) * 8} ${4 + Math.floor(i / 40) * 8}h0`;
    d.forEach((p, i) => el.querySelector('.d' + i).setAttribute('d', p));
    tell(el, `Позитивний тест мають ${sick + scared}: справді хворих <strong style="color:var(--red)">${sick}</strong>, наляканих даремно <strong>${scared}</strong>.<br>Отже, позитивний тест означає хворобу з імовірністю <strong>${num(chance * 100, chance < .1 ? 1 : 0)}%</strong>.`);
  });
}

/* ---------- 11. Ship of Theseus ---------- */
function ship(el) {
  const N = 9; let k = 0;
  el.innerHTML = svg(320, 170, 'Корабель, у якому міняють дошки', '<g class="s"></g>') + buttons(['Замінити дошку', 'Спочатку'], null) + buttons(['Важить матеріал', 'Важить історія', 'Важить домовленість'], -1) + out;
  const hull = (x, fill, sail) => `<g transform="translate(${x} 0)"><clipPath id="hull${x}"><path d="M0 106Q66 114 132 106Q126 142 96 152H34Q8 144 0 106Z"/></clipPath><path class="i-line" d="M66 108V22"/><path class="${sail ? 'i-chalk' : 'i-wash'}" stroke="var(--ink)" stroke-width="1.5" d="M70 28Q112 52 70 86Z"/><g clip-path="url(#hull${x})">${Array.from({ length: N }, (_, i) => { const r = Math.floor(i / 3), c = i % 3, cut = [0, 40, 92, 132], shift = c && (r % 2 ? -8 : 8), left = cut[c] + shift, right = cut[c + 1] + (c < 2 ? (r % 2 ? -8 : 8) : 0), f = fill(i); return `<rect x="${left}" y="${105 + r * 16}" width="${right - left}" height="16" ${f ? `class="${f}" stroke="var(--ink)"` : 'fill="none" stroke="var(--line)" stroke-dasharray="3 3"'}/>`; }).join('')}</g><path class="${sail ? 'i-line' : 'i-thin'}" d="M0 106Q66 114 132 106Q126 142 96 152H34Q8 144 0 106Z"/></g>`;
  const draw = () => {
    put(el, '.s', hull(4, i => i < k ? 'i-chalk' : 'i-soft', true) + hull(182, i => i < k ? 'i-soft' : '', false) + text(70, 167, 'плаває', mid) + text(248, 167, 'зі старих дощок', mid));
    tell(el, k === 0 ? 'Темні дошки справжні, їх торкався Тесей.' : k < N ? `Замінено ${k} з ${N}. Старі хтось складає поруч. Це ще той самий корабель?` : 'Жодної старої дошки. А поруч стоїть другий, з усіх первісних. Котрий справжній?');
  };
  onPick(el, i => { k = i ? 0 : Math.min(N, k + 1); draw(); });
  onPick(el, i => tell(el, ['<strong>Тоді справжній правий</strong>, зі старих дощок. Але чи правда, що ти вже не ти, бо більшість твоїх клітин оновилася?', '<strong>Тоді справжній лівий</strong>: він плавав без перерви. Але якщо правий украсти в музей, що там стоятиме?', '<strong>Тоді питай, навіщо тобі знати.</strong> Для музею справжній правий, для капітана – лівий.'][i]), 1);
  draw();
}

/* ---------- 12. Redundancy in a lift ---------- */
function ropes(el) {
  let cut = 0; const N = 5;
  el.innerHTML = svg(320, 220, 'Кабіна ліфта на п’яти тросах', '<g class="s"></g>') + buttons(['Перерізати трос', 'Відновити'], null) + out;
  const draw = () => {
    const y = cut === N ? 128 : 104 + cut * 2;
    put(el, '.s', `<path class="i-line" d="M92 6V214M228 6V214"/><rect class="i-soft" x="112" y="4" width="96" height="14" rx="3"/>${Array.from({ length: N }, (_, i) => { const x = 128 + i * 16; return i < cut ? `<path class="i-thin" d="M${x} 18v18q3 6-2 10M${x} ${y}v-14q-4-6 1-10"/>` : `<path class="i-line" stroke-width="3" d="M${x} 18V${y}"/>`; }).join('')}<rect class="i-chalk" stroke="var(--ink)" stroke-width="2" x="112" y="${y}" width="96" height="80" rx="4"/><path class="i-thin" d="M160 ${y + 6}v68"/><g class="${cut === N ? 'i-redf' : 'i-soft'}"><path d="M${cut === N ? 94 : 100} ${y + 58}h${cut === N ? 18 : 12}v18h-12z"/><path d="M${cut === N ? 226 : 220} ${y + 58}h${cut === N ? -18 : -12}v18h12z"/></g>`);
    tell(el, cut === 0 ? 'П’ять тросів, і кожен здатен утримати кабіну сам.' : cut < N ? `Лишилося ${N - cut}. Кабіна висить: для цього запас і роблять.` : '<strong>Тросів немає, а кабіна стоїть.</strong> Пружина викинула клини, і вони вчепилися в рейки. Це винахід Отіса.');
  };
  onPick(el, i => { cut = i ? 0 : Math.min(N, cut + 1); draw(); }); draw();
}

/* ---------- 13. Chords ---------- */
function chords(el) {
  const list = [['I', 'До', [0, 4, 7], 'дім'], ['V', 'Соль', [7, 11, 14], 'напруга, хочеться додому'], ['vi', 'Ля мінор', [9, 12, 16], 'сумніший родич дому'], ['IV', 'Фа', [5, 9, 12], 'простір, прогулянка неподалік']];
  const white = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16], black = [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5], [13, 7], [15, 8]], names = { 0: 'до', 2: 'ре', 4: 'мі', 5: 'фа', 7: 'соль', 9: 'ля', 11: 'сі', 12: 'до', 14: 'ре', 16: 'мі' };
  const hz = s => 261.63 * 2 ** (s / 12);
  el.innerHTML = svg(320, 130, 'Клавіатура', '<g class="s"></g>') + buttons(list.map(c => `${c[0]}<br>${c[1]}`), -1) + buttons(['Зіграти коло двічі', 'Почати з шостого'], null) + out + '<p class="small soft">Не чути? Перемкни беззвучний режим збоку iPhone. У метро потрібні навушники, але вистачить і клавіш.</p>';
  const chordRow = [...el.querySelectorAll('.row')[0].querySelectorAll('button')]; let stop = () => {};
  const keys = on => put(el, '.s', white.map((s, i) => `<rect class="${on.includes(s) ? 'i-redf' : 'i-chalk'}" stroke="var(--ink)" x="${i * 32}" y="1" width="31" height="126" rx="3"/>${text(i * 32 + 15.5, 118, names[s], `${mid} font-size="12" ${on.includes(s) ? 'style="fill:var(--on-red)"' : ''}`)}`).join('') + black.map(([, i]) => `<rect class="i-ink" x="${(i + 1) * 32 - 10}" y="1" width="20" height="76" rx="2"/>`).join(''));
  const play = (i, len = 1.6) => { const c = list[i]; audio.wake(); c[2].forEach(s => audio.tone(hz(s), audio.now() + .03, len)); audio.tone(hz(c[2][0] - 12), audio.now() + .03, len, .2); keys(c[2]); chordRow.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); tell(el, `<strong>${c[0]}, ${c[1]}:</strong> ${c[3]}.`); };
  onPick(el, i => { stop(); play(i); });
  onPick(el, which => { stop(); const seq = which ? [2, 3, 0, 1, 2, 3, 0, 1] : [0, 1, 2, 3, 0, 1, 2, 3, 0]; let k = 0; play(seq[k++], 1.1); stop = every(el, 950, () => { if (k >= seq.length) return false; play(seq[k++], 1.1); }); }, 1);
  keys([]); tell(el, 'Послухай кожен акорд, а тоді коло. Чи впізнаєш якусь пісню?');
}

/* ---------- 17. Perspective ---------- */
function persp(el) {
  el.innerHTML = svg(320, 220, 'Коридор, що сходиться в точку', '<g class="s"></g>') + slider('x', 'Де ти стоїш: лівіше чи правіше', 40, 280, 160) + slider('y', 'Висота очей', 30, 190, 110) + out;
  const s = el.querySelector('svg'), at = (vx, vy, x, y, t) => `${(x + (vx - x) * t).toFixed(1)} ${(y + (vy - y) * t).toFixed(1)}`;
  s.style.touchAction = 'pan-y'; s.style.cursor = 'crosshair';
  const draw = () => {
    const vx = val(el, 'x'), vy = 220 - val(el, 'y'), p = (x, y, t) => at(vx, vy, x, y, t), far = .8; let g = '';
    for (const t of [0, .33, .55, .7, .8]) g += `M${p(0, 220, t)}L${p(320, 220, t)}`;
    for (let i = 1; i < 6; i++) g += `M${p(i * 320 / 6, 220, 0)}L${p(i * 320 / 6, 220, far)}`;
    const door = (x, t1, t2) => `<path class="i-soft" d="M${p(x, 220, t1)}L${p(x, 66, t1)}L${p(x, 66, t2)}L${p(x, 220, t2)}Z"/>`;
    put(el, '.s', `<rect class="i-chalk" width="320" height="220"/><path class="i-wash" d="M0 0L${p(0, 0, far)}L${p(0, 220, far)}L0 220ZM320 0L${p(320, 0, far)}L${p(320, 220, far)}L320 220Z"/>${door(0, .2, .42)}${door(0, .55, .66)}${door(320, .2, .42)}${door(320, .55, .66)}<path class="i-thin" d="${g}"/><path class="i-line" d="M0 0L${p(0, 0, far)}L${p(320, 0, far)}L${p(320, 220, far)}L${p(0, 220, far)}ZM0 220L${p(0, 220, far)}M320 0L${p(320, 0, far)}M320 220L${p(320, 220, far)}M0 0H320V220H0Z"/><path class="i-red" stroke-width="1.5" style="stroke-width:1.5" stroke-dasharray="6 5" d="M0 ${vy}H320"/><circle class="i-redf" cx="${vx}" cy="${vy}" r="6"/>`);
    const h = val(el, 'y'); tell(el, h < 75 ? '<strong>Погляд дитини.</strong> Стеля височить, підлогу майже не видно.' : h > 150 ? '<strong>Погляд з-під стелі.</strong> Видно всю підлогу, кімната мов на долоні.' : '<strong>Погляд дорослого.</strong> Червоний пунктир – горизонт, рівень твоїх очей. Усі лінії вглиб біжать у точку на ньому.');
  };
  const drag = e => { const b = s.getBoundingClientRect(), set = (k, v) => { el.querySelector(`[data-k="${k}"]`).value = v; }; set('x', (e.clientX - b.left) / b.width * 320); set('y', 220 - (e.clientY - b.top) / b.height * 220); draw(); };
  s.onpointerdown = e => { s.setPointerCapture(e.pointerId); drag(e); }; s.onpointermove = e => { if (e.buttons) drag(e); };
  onSlide(el, draw);
}

/* ---------- 18. CRISPR ---------- */
function crispr(el) {
  const dna = 'ATTCGCTAAGATTACAGGCT', guide = 'GATTACA', hit = dna.indexOf(guide), u = 15.6; let pos = 0, stage = 0, stop = () => {};
  el.innerHTML = svg(320, 130, 'Нитка ДНК і білок-ножиці', '<g class="s"></g>') + buttons(['Знайти', 'Розрізати', 'Полагодити'], null) + out;
  const bs = [...el.querySelectorAll('button')];
  const draw = () => {
    const found = pos === hit, gap = stage === 2 ? 16 : 0, cut = hit + 4;
    const cell = (ch, i, y, cls, dx) => `<rect class="${cls}" x="${i * u + 4 + dx}" y="${y}" width="${u - 1.5}" height="24" rx="2"/>${text(i * u + 4 + u / 2 - .75 + dx, y + 17, ch, `${mid} font-size="13" ${cls === 'i-redf' ? 'style="fill:var(--on-red)"' : ''}`)}`;
    put(el, '.s', `${stage < 3 ? `<rect class="i-wash" stroke="var(--ink)" x="${pos * u - 2 + (0)}" y="12" width="${guide.length * u + 10}" height="100" rx="14"/>${[...guide.replace(/T/g, 'U')].map((c, i) => cell(c, pos + i, 24, 'i-chalk', 0)).join('')}` : ''}${[...dna].map((c, i) => cell(stage === 3 && i === cut ? 'C' : c, i, 72, stage === 3 && i === cut ? 'i-redf' : found && stage < 3 && i >= hit && i < hit + guide.length ? 'i-soft' : 'i-chalk', i < cut ? -gap / 2 : gap / 2)).join('')}${stage === 2 ? `<path class="i-red" d="M${cut * u + 3} 62v46"/>` : ''}`);
    bs[1].disabled = !(found && stage === 1); bs[2].disabled = stage !== 2; bs.forEach(b => { b.style.opacity = b.disabled ? .45 : 1; });
  };
  onPick(el, i => {
    stop();
    if (i === 0) { stage = 0; pos = still() ? hit : 0; draw(); tell(el, 'Білок Cas9 іде вздовж ДНК і звіряє її з підказкою…'); const done = () => { stage = 1; draw(); tell(el, '<strong>Збіг.</strong> Підказка з РНК лягла на свій відрізок (у РНК замість T стоїть U).'); }; if (pos === hit) return done(); stop = every(el, 170, () => { pos++; draw(); if (pos === hit) { done(); return false; } }); }
    if (i === 1) { stage = 2; draw(); tell(el, '<strong>Розріз.</strong> Тепер клітина кинеться латати нитку. Якщо поспіхом, вона зіпсує ген, і він вимкнеться. Іноді саме це й треба.'); }
    if (i === 2) { stage = 3; draw(); tell(el, '<strong>Латка за зразком.</strong> Разом із ножицями підклали правильний текст, і клітина вписала одну нову літеру.'); }
  });
  draw(); tell(el, 'Верхній рядок – підказка, нижній – ДНК. Почни з пошуку.');
}

/* ---------- 19. Inflation ---------- */
function inflation(el) {
  el.innerHTML = svg(320, 170, 'Скільки купить тисяча гривень', '<g class="s"></g>') + slider('r', 'Інфляція на рік:', 0, 25, 7, 1, '%') + slider('y', 'Скільки років чекати:', 1, 40, 10, 1, '') + out;
  onSlide(el, () => {
    const r = val(el, 'r'), y = val(el, 'y'), X = t => 8 + t * 7.6, Y = v => 150 - v * 1.35, worth = t => 100 / m.priceFactor(r, t);
    put(el, '.s', `<path class="i-wash" d="M8 150L${Array.from({ length: y + 1 }, (_, t) => `${X(t)} ${Y(worth(t))}`).join('L')}L${X(y)} 150Z"/><path class="i-thin" d="M8 ${Y(50)}H312"/>${text(312, Y(50) - 5, 'половина', 'text-anchor="end" class="halo"')}<path class="i-line" d="M8 10V150H312"/><path class="i-red" d="M${Array.from({ length: 41 }, (_, t) => `${X(t)} ${Y(worth(t)).toFixed(1)}`).join('L')}"/><circle class="i-ink" cx="${X(y)}" cy="${Y(worth(y))}" r="6"/>${text(8, 166, 'сьогодні')}${text(312, 166, '40 років', 'text-anchor="end"')}`);
    tell(el, r === 0 ? 'Без інфляції тисяча лишається тисячею.' : `За ${y} ${word(y, 'рік', 'роки', 'років')} тисяча гривень під матрацом купить стільки, скільки сьогодні <strong>${num(worth(y) * 10)}</strong>. Ціни подвояться приблизно за 70 / ${r} = <strong>${num(70 / r, 0)}</strong> ${word(Math.round(70 / r), 'рік', 'роки', 'років')}.`);
  });
}

/* ---------- 20. Light clock ---------- */
function clock(el) {
  el.innerHTML = svg(320, 170, 'Два світлові годинники', '<g class="s"></g>') + slider('v', 'Швидкість ракети від світлової:', 0, 95, 60, 1, '%') + out;
  onSlide(el, () => {
    const v = val(el, 'v') / 100, g = m.gamma(v), h = 88, w = Math.min(212, h * v * g), x = 88;
    const mirrors = (cx, cls) => `<path class="${cls}" stroke-width="5" style="stroke-width:5" d="M${cx - 18} 30h36M${cx - 18} ${30 + h}h36"/>`;
    put(el, '.s', `${mirrors(28, 'i-line')}<path class="i-red" d="M28 ${30 + h - 4}V34"/>${text(28, 146, 'вдома', mid)}${v ? `<g opacity=".35">${mirrors(x + 4, 'i-line')}</g>` : ''}${mirrors(x + w, 'i-line')}<path class="i-red" d="M${x + (v ? 4 : 0)} ${30 + h - 4}L${x + w} 34"/>${text(x + w, 146, 'у ракеті', w > 150 ? 'text-anchor="end"' : mid)}`);
    tell(el, `Світло в ракеті для нас летить навскіс, у <strong>${num(g, 2)}</strong> раза довшим шляхом, а швидкість та сама. Тож поки вдома минуло 10 років, у ракеті – <strong>${num(10 / g, 1)}</strong>.`);
  });
}

/* ---------- 21. Wason's 2-4-6 ---------- */
function wason(el) {
  let t = [2, 4, 6]; const log = [[...t]];
  el.innerHTML = '<p>Трійка <strong>2, 4, 6</strong> підходить під таємне правило. Склади свої трійки й перевір.</p><div class="steppers"></div>' + buttons(['Перевірити трійку'], null) + '<ul class="tries"></ul><p><strong>Коли певен, назви правило:</strong></p>' + buttons(['Парні поспіль', 'Щоразу плюс 2', 'Просто ростуть', 'Перше й друге дають третє'], null) + out;
  const draw = () => {
    put(el, '.steppers', t.map((v, i) => `<div><button type="button" data-d="1" data-n="${i}" aria-label="Більше число ${i + 1}">+</button><b>${v}</b><button type="button" data-d="-1" data-n="${i}" aria-label="Менше число ${i + 1}">−</button></div>`).join(''));
    el.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => { const i = +b.dataset.n; t[i] = Math.max(0, Math.min(99, t[i] + +b.dataset.d)); draw(); el.querySelector(`[data-n="${i}"][data-d="${b.dataset.d}"]`).focus(); }; });
    put(el, '.tries', log.map(x => `<li>${x.join(', ')}: <strong>${m.fitsRule(x) ? 'так' : 'ні'}</strong></li>`).join(''));
  };
  onPick(el, () => { log.push([...t]); draw(); tell(el, m.fitsRule(t) ? 'Так, підходить.' : 'Ні, не підходить. Оце цінна відповідь.'); });
  onPick(el, i => {
    const no = log.filter(x => !m.fitsRule(x)).length, tries = log.length - 1;
    if (i === 2) return tell(el, `<strong>Так: будь-які три числа, що зростають.</strong> ${no ? `Ти почув «ні» ${no} ${word(no, 'раз', 'рази', 'разів')}. Саме «ні» й ламає хибні здогади.` : 'Але жодного «ні» ти не почув. Чи не пощастило?'}`);
    const bad = [[1, 3, 5], [1, 2, 9], null, [1, 2, 9]][i];
    tell(el, `<strong>Ні.</strong> Спробуй ${bad.join(', ')}: твоє правило каже «не підійде», а що скаже таємне? ${tries && !no ? 'Досі ти перевіряв лише те, що мало підійти.' : ''}`);
  }, 1);
  draw();
}

/* ---------- 23. Chessboard ---------- */
function chess(el) {
  const scale = [[1e-3, 'дрібка, вміститься на нігті'], [.05, 'жменя'], [2, 'пачка борошна'], [60, 'мішок'], [2e4, 'вантажівка'], [3e6, 'довгий потяг'], [2e8, 'флот суховантажів'], [8e11, 'урожай цілої країни, а далі й світу'], [1e15, 'багато світових урожаїв поспіль']];
  el.innerHTML = svg(320, 320, 'Шахівниця із зерном', '<g class="s"></g>') + slider('n', 'Клітинка', 1, 64, 8, 1, '') + out;
  onSlide(el, () => {
    const n = val(el, 'n'), { here, total } = m.grains(n), kg = Number(total) * 6.5e-5;
    put(el, '.s', Array.from({ length: 64 }, (_, i) => { const x = i % 8 * 40, y = Math.floor(i / 8) * 40, on = i < n; return `<rect class="${(i + (i >> 3)) % 2 ? 'i-soft' : 'i-chalk'}" x="${x}" y="${y}" width="40" height="40"/>${on ? `<circle class="${i === n - 1 ? 'i-redf' : 'i-ink'}" cx="${x + 20}" cy="${y + 20}" r="${(2 + i * .27).toFixed(1)}"/>` : ''}`; }).join('') + '<path class="i-line" d="M0 0H320V320H0Z"/>');
    tell(el, `На ${n}-й клітинці <strong>${here.toLocaleString('uk')}</strong> ${here < 5n ? (here === 1n ? 'зерно' : 'зерна') : 'зерен'}, а на всіх попередніх разом ${(here - 1n).toLocaleString('uk')}.<br>Усього це ${scale.find(s => kg < s[0])?.[1] ?? 'понад тисяча світових урожаїв пшениці'}.`);
  });
}

/* ---------- 24. Herd immunity ---------- */
function herd(el) {
  const W = 20, H = 14; let seed = 1, stop = () => {}, contacts = 15;
  el.innerHTML = svg(320, 226, 'Люди на полі: щеплені й ні', '<g class="s"></g>') + slider('v', 'Щеплено:', 0, 98, 60, 2, '%') + buttons(['Кір', 'Щось як грип'], 0) + buttons(['Запустити вірус'], null) + out;
  const paint = (immune, hit) => put(el, '.s', Array.from({ length: W * H }, (_, i) => `<circle class="${hit.has(i) ? 'i-redf' : immune.has(i) ? 'i-okf' : 'i-soft'}" cx="${8 + i % W * 16}" cy="${8 + Math.floor(i / W) * 16}" r="${hit.has(i) ? 6.5 : 5.5}"/>`).join(''));
  const reset = () => { stop(); paint(m.outbreak(W, H, val(el, 'v') / 100, contacts, seed).immune, new Set()); tell(el, `Зелені щеплені, їх ${val(el, 'v')}%. Сірі беззахисні.`); };
  const report = (waves) => { const open = W * H - waves.immune.size, n = waves.at(-1).size; tell(el, `Заразилося <strong>${n}</strong> з ${open} незахищених. ${n / open > .5 ? 'Вірусу завжди було куди йти.' : n / open > .15 ? 'Спалах зачепив частину й натрапив на глухі кути.' : 'Вірус одразу вперся в захищених. Більшість сірих уціліла <strong>завдяки сусідам</strong>.'}`); };
  el.querySelector('input').oninput = () => { values(el); reset(); }; values(el);
  onPick(el, i => { contacts = i ? 2 : 15; reset(); });
  onPick(el, () => {
    stop(); seed++; const waves = m.outbreak(W, H, val(el, 'v') / 100, contacts, seed); let k = 0;
    if (still()) { paint(waves.immune, waves.at(-1)); return report(waves); }
    paint(waves.immune, waves[0]); stop = every(el, 260, () => { if (++k >= waves.length) { report(waves); return false; } paint(waves.immune, waves[k]); });
  }, 1);
  reset();
}

/* ---------- 25. Lives of stars ---------- */
function star(el) {
  const lives = [['Червоний карлик', [['Хмара газу', 40, '#7d8fa8', .35], ['Тьмяна червона зоря', 16, '#e06a45', 1], ['Так само світить', 16, '#e06a45', 1], ['Колись стане білим карликом', 6, '#e8efff', 1]], ['', 'Горітиме трильйони років.', 'Усесвіт ще замолодий: жоден червоний карлик досі не помер від старості.', 'Це буде дуже нескоро.']],
    ['Як Сонце', [['Хмара газу', 40, '#7d8fa8', .35], ['Звичайна зоря', 24, '#ffd76a', 1], ['Червоний велетень', 74, '#e4572e', 1], ['Білий карлик у туманності', 6, '#eef4ff', 1]], ['', 'Близько 10 мільярдів років рівноваги. Ми десь посередині.', 'Водень у центрі скінчився, зоря роздулася.', 'Оболонка розлетілася, лишилося ядро завбільшки із Землю.']],
    ['Удвадцятеро важча', [['Хмара газу', 40, '#7d8fa8', .35], ['Блакитна зоря', 36, '#9cc4ff', 1], ['Червоний надвелетень', 92, '#d8432a', 1], ['Наднова', 60, '#fff3d6', 1], ['Нейтронна зоря або чорна діра', 4, '#bcd6ff', 1]], ['', 'Лише кілька мільйонів років: паливо горить шалено.', 'У ядрі зліплюється все важче, аж до заліза.', 'Залізо енергії не дає. Ядро падає, оболонка вибухає.', 'А розкидані елементи стануть новими зорями, планетами й кимось на кшталт тебе.']]];
  let k = 1, t = 0;
  el.innerHTML = svg(320, 200, 'Зоря в різному віці', '<g class="s"></g>') + buttons(lives.map(l => l[0]), 1) + '<div class="row"><button type="button" class="go2">Далі в часі</button></div>' + out;
  const sky = m.random(3), dots = Array.from({ length: 40 }, () => `<circle cx="${(sky() * 320).toFixed()}" cy="${(sky() * 200).toFixed()}" r="${(sky() + .4).toFixed(1)}" fill="#c9d6e2" opacity=".7"/>`).join('');
  const draw = () => {
    const [, st, notes] = lives[k], [name, r, color, o] = st[t], nova = name === 'Наднова', nebula = name.includes('туманності');
    put(el, '.s', `<rect width="320" height="200" rx="6" fill="#0e151c"/>${dots}${nebula ? '<circle cx="160" cy="100" r="62" fill="none" stroke="#5fb8a8" stroke-width="16" opacity=".45"/><circle cx="160" cy="100" r="74" fill="none" stroke="#d8744f" stroke-width="7" opacity=".5"/>' : ''}${nova ? Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7, q = i % 2 ? 96 : 78; return `<path d="M160 100L${160 + q * Math.cos(a)} ${100 + q * Math.sin(a)}" stroke="#ffb066" stroke-width="3" opacity=".7"/>`; }).join('') : ''}<circle cx="160" cy="100" r="${r * 1.25}" fill="${color}" opacity="${o * .25}"/><circle cx="160" cy="100" r="${r}" fill="${color}" opacity="${o}"/>${st.map((_, i) => `<circle cx="${160 + (i - (st.length - 1) / 2) * 18}" cy="190" r="4" fill="${i <= t ? '#fff' : '#50677a'}"/>`).join('')}`);
    tell(el, `<strong>${name}.</strong> ${notes[t] || 'Газ стискається під власною вагою й нагрівається.'}`);
    el.querySelector('.go2').textContent = t === st.length - 1 ? 'Спочатку' : 'Далі в часі';
  };
  onPick(el, i => { k = i; t = 0; draw(); }); el.querySelector('.go2').onclick = () => { t = (t + 1) % lives[k][1].length; draw(); }; draw();
}

/* ---------- 26. Trolley ---------- */
function trolley(el) {
  const q = [['Вагонетка їде на п’ятьох. Переведеш стрілку на колію, де один?', 'В опитуваннях «так» каже близько 90%.'], ['Стрілки немає. Зіштовхнеш з мосту одного, щоб зупинити вагонетку?', 'Арифметика та сама, але більшість відмовляється.'], ['Ти лікар. Візьмеш органи одного здорового, щоб урятувати п’ятьох хворих?', 'Майже всі здригаються й кажуть «ні».']], said = []; let i = 0;
  const man = (x, y) => `<circle cx="${x}" cy="${y - 15}" r="5"/><path d="M${x - 6} ${y}v-6a6 6 0 0 1 12 0v6z"/>`, five = (x, y) => [0, 1, 2, 3, 4].map(k => man(x + k * 15, y)).join('');
  const scene = [`<path class="i-line" d="M10 60H130H310M130 60Q170 60 190 100H310"/><g class="i-ink">${five(236, 56)}</g><g class="i-redf">${man(262, 96)}</g>`, `<path class="i-line" d="M10 110H310M120 110V62H190V110M106 62H204"/><g class="i-ink">${five(236, 106)}</g><g class="i-redf">${man(166, 58)}</g><g class="i-okf">${man(146, 58)}</g>`, `<path class="i-line" d="M20 100H120M210 100H310"/><g class="i-ink">${five(228, 96)}</g><g class="i-redf">${man(70, 96)}</g>`];
  const cart = '<rect class="i-soft" stroke="var(--ink)" x="18" y="-26" width="44" height="22" rx="3"/><circle class="i-ink" cx="29" cy="-3" r="4"/><circle class="i-ink" cx="52" cy="-3" r="4"/>';
  const draw = () => {
    if (i < 3) { el.innerHTML = svg(320, 125, 'Сцена вибору', scene[i] + (i < 2 ? `<g transform="translate(0 ${i ? 109 : 59})">${cart}</g>` : '')) + `<p><strong>${q[i][0]}</strong></p>` + buttons(['Так', 'Ні'], null) + out; onPick(el, a => { said[i] = a === 0; tell(el, q[i][1]); const r = el.querySelector('.row'); r.innerHTML = '<button type="button">Далі</button>'; r.firstChild.onclick = () => { i++; draw(); }; }); return; }
    const same = said.every(x => x === said[0]);
    el.innerHTML = `<p><strong>Твої відповіді:</strong> стрілка – ${said[0] ? 'так' : 'ні'}, міст – ${said[1] ? 'так' : 'ні'}, лікарня – ${said[2] ? 'так' : 'ні'}.</p>` + out + buttons(['Ще раз'], null);
    tell(el, same ? (said[0] ? 'Послідовний утилітарист: важить лише сума. Чи згоден ти жити в місті, де лікарі так роблять?' : 'Послідовне правило: своїми руками не шкодити нікому. Ціна його – п’ятеро там, де міг бути один.') : 'Щоразу один за п’ятьох, а відповіді різні. Отже, ти рахуєш не лише людей. Спробуй сказати одним реченням, що саме змінилося.');
    onPick(el, () => { i = 0; draw(); });
  };
  draw();
}

/* ---------- 27. Feedback with delay ---------- */
function thermo(el) {
  el.innerHTML = svg(320, 170, 'Температура води за хвилину', '<g class="s"></g>') + slider('d', 'Вода запізнюється на', 0, 8, 4, 1, ' с') + slider('p', 'Як різко ти крутиш кран:', 1, 10, 5, 1, '') + out;
  onSlide(el, () => {
    const temp = m.shower(val(el, 'd'), val(el, 'p')), Y = t => 160 - t * 2.1, how = m.showerVerdict(temp);
    put(el, '.s', `<rect x="0" y="${Y(70)}" width="320" height="${Y(46) - Y(70)}" fill="var(--bad-bg)"/><rect x="0" y="${Y(30)}" width="320" height="${Y(8) - Y(30)}" fill="var(--wash)"/>${text(4, Y(63), 'окріп', 'class="halo"')}${text(4, Y(12), 'холодно', 'class="halo"')}<path class="i-thin" stroke-dasharray="5 5" d="M0 ${Y(m.GOAL)}H320"/>${text(316, Y(m.GOAL) - 5, '38°', 'text-anchor="end"')}<path class="i-red" d="M${temp.map((t, i) => `${(i * 5.4).toFixed(1)} ${Y(t).toFixed(1)}`).join('L')}"/>`);
    tell(el, { calm: '<strong>Спокійно.</strong> Поправки встигають за водою.', slow: '<strong>Ще не влучило.</strong> Або поправки завеликі, або надто боязкі.', wild: '<strong>Гойдалка.</strong> Ти крутиш, не дочекавшись відповіді. Крути м’якше або вкороти затримку.' }[how]);
  });
}

/* ---------- 28. Rhythm ---------- */
function rhythm(el) {
  /* length, seconds per step, strong column every n steps, then the three rows */
  const sets = { 'Марш': [8, .28, 2, '10101010', '10001000', '00000000'], 'Вальс': [6, .38, 3, '100100', '011011', '111111'], 'Рок': [8, .27, 2, '10001000', '00100010', '11111111'], 'Синкопа': [8, .23, 2, '10010010', '00100010', '11111111'] };
  const names = Object.keys(sets), kinds = ['kick', 'clap', 'hat'], label = ['бас', 'плеск', 'клац']; let k = 2, len, grid, timer = null, at = -1;
  el.innerHTML = '<div class="grid"></div>' + buttons(names, 2) + buttons(['Грати'], null) + out + '<p class="small soft">Торкайся клітинок, щоб міняти ритм. Темніші стовпці – пульс.</p>';
  const load = i => { k = i; len = sets[names[i]][0]; grid = sets[names[i]].slice(3).map(s => [...s].map(Number)); draw(); tell(el, ['<strong>По два.</strong> Рівно, як кроки: раз-два, раз-два.', '<strong>По три.</strong> Раз-два-три: бас на перший, плеск на другий і третій.', '<strong>По чотири.</strong> Бас на 1 і 3, плеск на 2 і 4. Половина радіо грає так.', '<strong>Бас утік з-під пульсу:</strong> він іде по три, три й два. Тримай ногою рівний удар і почуєш, як вони сперечаються.'][i]); };
  const beat = () => sets[names[k]][2];
  const draw = () => {
    const g = el.querySelector('.grid'); g.style.gridTemplateColumns = `44px repeat(${len}, 1fr)`;
    g.innerHTML = grid.map((r, y) => `<span>${label[y]}</span>${r.map((v, x) => `<button type="button" class="${v ? 'on' : ''} ${x % beat() ? '' : 'pulse'}" data-c="${y},${x}" aria-label="${label[y]}, доля ${x + 1}" aria-pressed="${!!v}"></button>`).join('')}`).join('');
    g.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { const [y, x] = b.dataset.c.split(',').map(Number); grid[y][x] ^= 1; b.classList.toggle('on'); b.setAttribute('aria-pressed', !!grid[y][x]); }; });
  };
  const mark = x => el.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('now', +b.dataset.c.split(',')[1] === x));
  const btn = () => el.querySelectorAll('.row')[1].firstChild, halt = () => { timer?.(); timer = null; at = -1; mark(-1); btn().textContent = 'Грати'; };
  onPick(el, i => load(i));
  onPick(el, () => {
    if (timer) return halt();
    audio.wake(); btn().textContent = 'Стоп'; let due = audio.now() + .1; const queue = [];
    timer = every(el, 40, () => {
      while (due < audio.now() + .14) { at = (at + 1) % len; grid.forEach((r, y) => { if (r[at]) audio.drum(kinds[y], due); }); queue.push([due, at]); due += sets[names[k]][1]; }
      while (queue.length && queue[0][0] <= audio.now()) mark(queue.shift()[1]);
    });
  }, 1);
  load(2);
}

/* ---------- deeper notes: four more to play with ---------- */
function contrast(el) {
  el.innerHTML = svg(320, 150, 'Два однакові квадрати на різному тлі', '<defs><linearGradient id="cg"><stop offset="0" stop-color="#1c1c1c"/><stop offset="1" stop-color="#f2f2f2"/></linearGradient></defs><rect class="bg" width="320" height="150" rx="6" fill="url(#cg)" style="transition:opacity .6s"/><rect class="br" x="80" y="52" width="160" height="46" fill="#828282" opacity="0" style="transition:opacity .6s"/><rect x="46" y="44" width="62" height="62" fill="#828282"/><rect x="212" y="44" width="62" height="62" fill="#828282"/>') + buttons(['Дивитися на тлі', 'Прибрати тло', 'З’єднати містком'], 0) + out;
  const show = i => { el.querySelector('.bg').style.opacity = i === 1 ? 0 : 1; el.querySelector('.br').style.opacity = i === 2 ? 1 : 0; tell(el, ['Котрий квадрат світліший?', 'Однакові. Змінилося лише тло.', 'Місток того самого сірого. Око сперечається, а фарба одна.'][i]); };
  onPick(el, show); show(0);
}
function monty(el) {
  let car, pick, open, seed = 1, stage; const tally = { stay: [0, 0], change: [0, 0] };
  const draw = () => {
    el.innerHTML = svg(320, 150, 'Троє дверей', [0, 1, 2].map(d => { const x = 12 + d * 104, seen = d === open || stage === 2; return `<g data-d="${d}" style="cursor:${stage === 0 ? 'pointer' : 'default'}"><rect class="${seen ? 'i-wash' : 'i-chalk'}" x="${x}" y="8" width="88" height="134" rx="4" stroke="var(--${d === pick ? 'red' : 'ink'})" stroke-width="${d === pick ? 5 : 2}"/>${seen ? text(x + 44, 80, d === car ? 'авто' : 'коза', `${mid} font-size="20" ${d === car ? 'font-weight="700"' : ''}`) : `<circle class="i-ink" cx="${x + 74}" cy="78" r="4"/>${text(x + 44, 80, d + 1, `${mid} font-size="30"`)}`}</g>`; }).join(''))
      + (stage === 0 ? buttons(['Двері 1', 'Двері 2', 'Двері 3'], null) : stage === 1 ? buttons(['Лишаюся', 'Міняю'], null) : buttons(['Ще раз', 'Зіграти 1000 разів'], null)) + out;
    const score = k => `${tally[k][0]} з ${tally[k][1]}`;
    tell(el, stage === 0 ? 'За одними дверима авто, за двома кози. Вибирай.' : stage === 1 ? `Ведучий <strong>знає</strong>, де авто, і відчинив двері ${open + 1}: коза. Лишишся чи зміниш вибір?` : `${tally.last ? '<strong>Авто твоє.</strong>' : '<strong>Коза.</strong>'} Хто лишався, виграв ${score('stay')}; хто міняв, виграв ${score('change')}.`);
    if (stage === 0) { el.querySelectorAll('[data-d]').forEach(g => { g.onclick = () => choose(+g.dataset.d); }); onPick(el, choose); }
    if (stage === 1) onPick(el, i => { const k = i ? 'change' : 'stay', win = m.montyWins(!!i, car === pick ? 1 : 0); if (i) pick = [0, 1, 2].find(d => d !== pick && d !== open); tally[k][0] += win; tally[k][1]++; tally.last = win; stage = 2; draw(); });
    if (stage === 2) onPick(el, i => { if (!i) return start(); const r = m.montyMany(1000, ++seed * 97); tell(el, `Тисяча ігор: якщо завжди лишатися, ${r.stay} авто. Якщо завжди міняти, <strong>${r.change}</strong>. Перший вибір хибний двічі з трьох разів, і тоді ведучий сам показує, де авто.`); });
  };
  const choose = d => { pick = d; open = m.montyOpens(car, pick, Math.floor(Math.random() * 2)); stage = 1; draw(); };
  const start = () => { car = Math.floor(Math.random() * 3); pick = open = -1; stage = 0; draw(); };
  start();
}
function birthday(el) {
  el.innerHTML = svg(320, 60, 'Ймовірність спільного дня народження', '<rect class="i-wash" y="14" width="320" height="26" rx="4"/><rect class="b i-redf" y="14" height="26" rx="4"/><path class="i-line" d="M160 8v38"/>' + text(160, 58, 'половина', mid)) + slider('n', 'Людей у кімнаті:', 2, 80, 10, 1, '') + out;
  onSlide(el, () => { const n = val(el, 'n'), p = m.sharedBirthday(n); el.querySelector('.b').setAttribute('width', (320 * p).toFixed(1)); tell(el, `Двоє мають спільний день народження з імовірністю <strong>${num(p * 100, p > .99 ? 2 : 0)}%</strong>. Пар у кімнаті вже ${n * (n - 1) / 2}, і кожна – окремий шанс.`); });
}
function dilemma(el) {
  const ROUNDS = 6; let mine = [], his = [], me = 0, he = 0;
  const draw = () => {
    const over = mine.length === ROUNDS, mark = x => `<b style="color:var(--${x ? 'ok' : 'red'})">${x ? 'мовчить' : 'здає'}</b>`;
    el.innerHTML = `<p>Вас із напарником допитують окремо, ${ROUNDS} разів поспіль. Обидва мовчать: по 3 очки. Обидва здають: по 1. Хтось один здав: йому 5, а тому, хто мовчав, 0.</p>` + (over ? buttons(['Зіграти ще'], null) : buttons(['Мовчати', 'Здати напарника'], null)) + out
      + `<ol class="sources">${mine.map((x, i) => `<li>Ти: ${mark(x).replace('мовчить', 'мовчиш').replace('здає', 'здаєш')}. Напарник ${mark(his[i])}.</li>`).join('')}</ol>`;
    const together = mine.filter((x, i) => x && his[i]).length;
    tell(el, !mine.length ? 'Він почує твоє рішення лише після раунду.' : `Рахунок: ти ${me}, напарник ${he}.${over ? ` ${together >= 5 ? '<strong>Обидва виграли більше, ніж дала б зрада.</strong>' : me > he ? '<strong>Ти попереду. Але якби обидва мовчали, було б по 18.</strong>' : 'Найбільше на двох дає мовчання: по 18.'} Його правило просте: почни по-доброму, далі повторюй за іншим.` : ''}`);
    onPick(el, i => { if (over) { mine = []; his = []; me = he = 0; } else { const h = m.titForTat(mine), x = i === 0; me += m.payoff(x, h); he += m.payoff(h, x); mine.push(x); his.push(h); } draw(); });
  };
  draw();
}

export const figures = { arch, cube, moths, light, choice, hero, moon, bayes, ship, ropes, chords, persp, crispr, inflation, clock, wason, chess, herd, star, trolley, thermo, rhythm, contrast, monty, birthday, dilemma };
