/* Interactive figures of the second month. */
import * as m from './models.js';
import { svg, slider, buttons, out, text, mid, num, val, put, tell, onSlide, onPick, every, word, still } from './fig.js';

/* ---------- where air rises and sinks ---------- */
const BELTS = [[10, 'Дощі цілий рік. Амазонія, Конго, Індонезія.'], [20, 'Пів року ллє, пів року сухо: савани й мусони.'], [33, 'Повітря опускається. Сахара, Аравія, Калахарі, Австралія.'], [42, 'Сухе літо, дощова зима. Афіни, Каліфорнія, Чилі.'], [60, 'Дощі потроху цілий рік. Тут і Київ, 50°.'], [72, 'Холодно й похмуро: тайга, а далі тундра.'], [91, 'Повітря знову опускається. Опадів мало, як у пустелі, тільки сніг не тане.']];
function hadley(el) {
  const X = l => 14 + l * 3.25, loop = (a, b, up) => { const x1 = X(a) + 10, x2 = X(b) - 10, tip = up ? x1 : x2, foot = up ? x2 : x1;
    return `<rect class="i-thin" x="${x1}" y="42" width="${x2 - x1}" height="84" rx="20"/><path class="i-line" d="M${tip - 6} 88l6-9 6 9M${foot - 6} 78l6 9 6-9"/>`; };
  el.innerHTML = svg(320, 190, 'Повітря над екватором, пустелями й полюсом', `<rect class="i-soft" x="14" y="140" width="292" height="12" rx="3"/><g class="s"></g>${loop(0, 30, true)}${loop(30, 60, false)}${loop(60, 90, true)}${[0, 30, 60, 90].map(l => text(X(l), 172, l + '°', mid)).join('')}`) + slider('l', 'Широта', 0, 90, 5, 1, '°') + out;
  onSlide(el, () => {
    const l = val(el, 'l'), wet = l < 12 || (l > 44 && l < 70), dry = l >= 20 && l <= 33, x = X(l);
    const cloud = wet ? `<path class="i-soft" d="M${x - 20} 32a9 9 0 0 1 8-13 13 13 0 0 1 24 2 8 8 0 0 1 2 15H${x - 14}a7 7 0 0 1-6-4z"/><path class="i-line" d="M${x - 10} 112l-4 12M${x + 1} 112l-4 12M${x + 12} 112l-4 12"/>` : dry ? `<circle class="i-redf" cx="${x}" cy="22" r="9"/>` : '';
    put(el, '.s', `<path class="i-red" d="M${x} 134V158"/><rect class="${dry ? 'i-redf' : wet ? 'i-okf' : 'i-ink'}" x="${x - 9}" y="138" width="18" height="16" rx="3"/>${cloud}`);
    tell(el, BELTS.find(b => l < b[0])[1]);
  });
}

/* ---------- the hill of a reaction ---------- */
function barrier(el) {
  let cat = false;
  el.innerHTML = svg(320, 190, 'Гірка енергії активації', '<g class="s"></g>') + buttons(['Без каталізатора', 'З каталізатором'], 0) + slider('t', 'Температура', 0, 100, 20, 5, ' °C') + out;
  const draw = () => {
    const t = val(el, 't') + 273, top = cat ? 78 : 24, hill = y => `M12 110H70C112 110 122 ${y} 158 ${y}S206 156 246 156H308`, fast = Math.min(9, Math.max(1, Math.round((m.rate(50, t) / m.rate(50, 293)) ** .4 * (cat ? 4 : 1.4))));
    put(el, '.s', `${cat ? `<path class="i-thin" stroke-dasharray="5 5" d="${hill(24)}"/>` : ''}<path class="i-line" d="${hill(top)}"/>${Array.from({ length: 9 }, (_, i) => `<circle class="${i < fast ? 'i-redf' : 'i-soft'}" cx="${18 + (i % 5) * 12}" cy="${i < 5 ? 101 : 89}" r="5"/>`).join('')}${text(250, 146, 'продукти')}${text(12, 130, 'речовини')}<path class="i-red" d="M158 ${top + 6}V108M153 ${top + 13}l5-8 5 8"/>`);
    const x = m.rate(cat ? 30 : 50, t) / m.rate(50, 293);
    tell(el, `${x > .97 && x < 1.03 ? 'Це точка відліку: 20 градусів, без каталізатора.' : `Швидкість ×${num(x, x < 10 ? 1 : 0)} проти 20 °C без каталізатора.`} ${cat ? 'Перевал нижчий, а початок і кінець ті самі.' : 'Кожні 10 градусів – приблизно вдвічі.'}`);
  };
  onPick(el, i => { cat = i === 1; draw(); }); onSlide(el, draw);
}

/* ---------- nine friends, three rules ---------- */
function vote(el) {
  const ballots = [[4, 'ГОМ'], [3, 'МОГ'], [2, 'ОМГ']], name = { Г: 'гори', М: 'місто', О: 'озеро' };
  el.innerHTML = svg(320, 170, 'Підсумок голосування', '<g class="s"></g>') + buttons(['Один тур', 'Два тури', 'Кожен проти кожного'], 0) + out;
  const draw = k => {
    const r = [m.oneRound, m.twoRounds, m.duels][k](ballots), top = Math.max(...['Г', 'М', 'О'].map(x => r[x] ?? 0)), unit = k === 2 ? 90 : 44;
    put(el, '.s', ['Г', 'М', 'О'].map((x, i) => { const v = r[x], y = 14 + i * 52, w = (v ?? 0) * unit;
      return `${text(0, y + 24, name[x])}<rect class="i-wash" x="70" y="${y}" width="220" height="36" rx="4"/>${v ? `<rect class="${v === top ? 'i-redf' : 'i-soft'}" x="70" y="${y}" width="${w}" height="36" rx="4"/>` : ''}${text(Math.min(300, 78 + w), y + 24, v === undefined ? 'вибуло' : String(v), 'font-weight="700"')}`; }).join(''));
    tell(el, ['Рахуємо лише перші місця. <strong>Перемагають гори</strong>, хоч п’ятеро з дев’яти ставлять їх останніми.', 'Озеро вибуває, його двоє йдуть до міста. <strong>Перемагає місто</strong>, 5 : 4.', 'Рахуємо виграні двобої. Озеро бере гору над горами 5 : 4 і над містом 6 : 3. <strong>Перемагає озеро</strong>, яке в турах вилетіло першим.'][k]);
  };
  onPick(el, draw); draw(0);
}

/* ---------- a crack under load ---------- */
function crack(el) {
  let kind = 'glass';
  el.innerHTML = svg(320, 170, 'Пластина з тріщиною, яку тягнуть угору й униз', '<g class="s"></g>') + buttons(['Скло', 'Сталь'], 0) + slider('c', 'Тріщина', -4, 4, -2, .5) + out;
  const draw = () => {
    const a = +(10 ** (val(el, 'c') / 2)).toPrecision(1), r = m.holds(kind, a), len = 14 + (val(el, 'c') + 4) * 14, tip = 90 + len;
    put(el, '.s', `<rect class="i-soft" x="90" y="30" width="150" height="110" rx="3"/><path d="M90 81L${tip} 85L90 89Z" fill="var(--sheet)"/>${kind === 'steel' && r.bends ? `<circle cx="${tip}" cy="85" r="7" fill="var(--sheet)"/>` : ''}
      <path class="i-red" d="${[0, 1, 2].map(i => { const s = 9 + i * 9, x = tip + 9 + i * 11; return `M${x} ${85 - s}Q${x + 9} 85 ${x} ${85 + s}`; }).join('')}"/><path class="i-line" d="M120 22V6M115 13l5-8 5 8M210 22V6M205 13l5-8 5 8M120 148v16M115 157l5 8 5-8M210 148v16M205 157l5 8 5-8"/>`);
    tell(el, `Тріщина ${num(a, 2)} мм. Кожен квадратний сантиметр витримає <strong>${num(+r.load.toPrecision(2))} кг</strong>. ${kind === 'glass' ? 'Тоді скло лусне без попередження.' : r.bends ? 'Тоді сталь почне гнутися, а не тріскати: кінчик тупиться.' : 'Тріщина вже завелика: лусне й сталь.'}`);
  };
  onPick(el, i => { kind = i ? 'steel' : 'glass'; draw(); }); onSlide(el, draw);
}

/* ---------- Cantor's diagonal ---------- */
function cantor(el) {
  const rnd = m.random(11), N = 6; let list = Array.from({ length: N }, () => Array.from({ length: N }, () => Math.floor(rnd() * 10)).join('')), step = 0, added = 0;
  el.innerHTML = `<div class="digits"></div>${buttons(['Далі'], null)}${out}`;
  const draw = () => {
    const d = m.diagonal(list);
    put(el, '.digits', list.map((x, i) => `<p><span>${i + 1}.</span> 0,${[...x].map((ch, j) => (i === j ? `<b>${ch}</b>` : `<i>${ch}</i>`)).join('')}…</p>`).join('') + (step ? `<p class="new"><span>?</span> 0,${[...d].map(ch => `<b>${ch}</b>`).join('')}…</p>` : ''));
    el.querySelector('.row button').textContent = step ? 'Дописати його в список' : 'Змінити діагональ';
    tell(el, step ? 'Нове число відрізняється від першого першою цифрою, від другого другою, і так до кінця. Його в списку немає.' : added ? `Дописали вже ${added} ${word(added, 'число', 'числа', 'чисел')}. Список знову «повний»?` : 'Хтось каже, що тут *усі* числа від 0 до 1.'.replace(/\*(.+?)\*/, '<strong>$1</strong>'));
  };
  onPick(el, () => { if (step) { list = [m.diagonal(list) , ...list].slice(0, N).map((x, i) => (i ? x : x.slice(0, N))); added++; step = 0; } else step = 1; draw(); });
  draw();
}

/* ---------- Mercator's price ---------- */
function mercator(el) {
  const y0 = 186, k = 66, Y = l => y0 - m.mercY(l) * k, at = [[8, 'Конго й Амазонія'], [24, 'Сахара й Мумбаї'], [38, 'Афіни й Сан-Франциско'], [47, 'Одеса й Мілан'], [55, 'Київ і Лондон'], [63, 'Гельсінкі й Осло'], [72, 'південь Гренландії'], [90, 'північ Гренландії']];
  el.innerHTML = svg(320, 206, 'Коло на карті Меркатора', `${[0, 20, 40, 60, 80].map(l => `<path class="i-thin" d="M34 ${Y(l)}H312"/>${text(0, Y(l) + 5, l + '°')}`).join('')}<g class="s"></g>`) + slider('l', 'Широта', 0, 78, 0, 1, '°') + out;
  onSlide(el, () => {
    const l = val(el, 'l'), f = m.stretch(l), r = 11;
    put(el, '.s', `<circle class="i-soft" cx="110" cy="${Y(l)}" r="${r}"/><circle class="i-redf" cx="230" cy="${Y(l)}" r="${r * f}"/>${text(110, y0 + 17, 'на глобусі', mid)}${text(230, y0 + 17, 'на карті', mid)}`);
    tell(el, `${at.find(a => l < a[0])[1]}: довжини ×${num(f, f < 3 ? 2 : 1)}, а площа <strong>×${num(f * f, f < 3 ? 1 : 0)}</strong>. ${l > 76 ? 'Ще трохи, і коло не влізе. Полюс на цій карті нескінченно далеко.' : ''}`);
  });
}

/* ---------- the arrow of time ---------- */
function entropy(el) {
  const N = 20, all = Array(N).fill(true), rnd = Math.random; let balls = all, steps = 0;
  const at = i => [12 + (i % 5) * 28 + (i * 7) % 9, 16 + Math.floor(i / 5) * 21 + (i * 5) % 7], most = m.ways(N, N / 2);
  el.innerHTML = svg(320, 200, 'Двадцять кульок у коробці з двома половинами', `<rect class="i-wash" x="2" y="2" width="316" height="96" rx="8"/><path class="i-thin" stroke-dasharray="5 5" d="M160 2V98"/><g class="s"></g>`) + buttons(['Струснути', 'Усі ліворуч'], null) + out;
  const draw = () => {
    const left = balls.filter(Boolean).length;
    put(el, '.s', balls.map((b, i) => { const [x, y] = at(i); return `<circle class="${b ? 'i-redf' : 'i-ink'}" cx="${x + (b ? 0 : 160)}" cy="${y}" r="7"/>`; }).join('')
      + Array.from({ length: N + 1 }, (_, k) => { const h = Math.max(1.5, m.ways(N, k) / most * 66); return `<rect class="${k === left ? 'i-redf' : 'i-soft'}" x="${6 + k * 15}" y="${180 - h}" width="11" height="${h}" rx="2"/>`; }).join('') + text(6 + left * 15 + 5, 197, left, mid));
    tell(el, `Ліворуч ${left}. Способів так розкластися: <strong>${num(m.ways(N, left), 0)}</strong> з ${num(2 ** N, 0)}. ${steps === 0 ? 'Найрідкісніший лад.' : left === N ? 'Неймовірно, вони повернулися!' : steps > 4 ? `Струшували вже ${steps} ${word(steps, 'раз', 'рази', 'разів')}. Назад вони не збираються, хоч ніхто їм не забороняє.` : ''}`);
  };
  onPick(el, i => { if (i) { balls = all; steps = 0; } else { for (let j = 0; j < 14; j++) balls = m.hop(balls, rnd); steps++; } draw(); });
  draw();
}

/* ---------- a shared lake ---------- */
function commons(el) {
  el.innerHTML = svg(320, 168, 'Риба в озері за тридцять років', `<path class="i-thin" d="M34 10V140H314M34 75H314"/>${text(28, 16, '100', 'text-anchor="end"')}${text(28, 80, '50', 'text-anchor="end"')}${text(34, 160, 'сьогодні')}${text(314, 160, 'через 30 років', 'text-anchor="end"')}<g class="s"></g>`) + slider('c', 'Кожен із п’яти рибалок бере за рік', 0, 6, 2, .5, ' т') + out;
  onSlide(el, () => {
    const c = val(el, 'c'), r = m.lake(c), X = i => 34 + i * 280 / 30, Y = v => 140 - v * 1.3;
    put(el, '.s', `<path class="i-red" d="M${r.stock.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}"/>${r.dead ? `<circle class="i-redf" cx="${X(r.dead)}" cy="140" r="6"/>` : ''}`);
    tell(el, `За 30 років усі разом зловлять <strong>${num(r.total, 0)} т</strong>. ${c === 0 ? 'Озеро повне, а люди голодні.' : r.dead ? `Озеро порожнє на ${r.dead}-й рік. Хотіли більше, а вийшло менше.` : c < 2.5 ? 'Риби вистачає. Може, взяти трохи більше?' : 'Це межа: риба росте найшвидше, коли озеро наполовину повне.'}`);
  });
}

/* ---------- the best fall back ---------- */
function regression(el) {
  const Y = v => 100 - (v - 100) * 1.75, avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  el.innerHTML = svg(320, 214, 'Десятка найкращих у першому турі й вона ж у другому', `<path class="i-thin" stroke-dasharray="5 5" d="M20 100H300"/>${text(160, 95, 'середина', mid)}${text(60, 210, 'перший тур', mid)}${text(260, 210, 'другий тур', mid)}<g class="s"></g>`) + slider('l', 'Частка удачі', 0, 100, 50, 10, ' %') + out;
  onSlide(el, () => {
    const l = val(el, 'l') / 100, r = m.rounds(l).sort((a, b) => b[0] - a[0]), top = r.slice(0, 10), a = avg(top.map(x => x[0])), b = avg(top.map(x => x[1])), c = v => Math.max(8, Math.min(188, Y(v)));
    put(el, '.s', r.slice(10).map(x => `<circle class="i-soft" cx="60" cy="${c(x[0])}" r="4"/><circle class="i-soft" cx="260" cy="${c(x[1])}" r="4"/>`).join('') + top.map(x => `<path class="i-red" style="stroke-width:1.5;opacity:.6" d="M60 ${c(x[0])}L260 ${c(x[1])}"/><circle class="i-redf" cx="60" cy="${c(x[0])}" r="5"/><circle class="i-redf" cx="260" cy="${c(x[1])}" r="5"/>`).join(''));
    tell(el, `Найкраща десятка: було <strong>${num(a, 0)}</strong>, стало <strong>${num(b, 0)}</strong>, а середина – 100. ${l === 0 ? 'Самі вміння: кожен лишився, де був.' : l === 1 ? 'Сама удача: вчорашні переможці нічим не кращі.' : 'Їх ніхто не сварив і не хвалив.'}`);
  });
}

/* ---------- chains ---------- */
function polymer(el) {
  let kind = 1; const rows = [22, 48, 74, 100];
  el.innerHTML = svg(320, 124, 'Ланцюги полімеру', '<g class="s"></g>') + buttons(['Не зшиті', 'Зрідка', 'Густо'], 1) + slider('p', 'Тягни', 0, 100, 0, 5, ' %') + out;
  const draw = () => {
    const p = val(el, 'p') / 100, w = kind === 2 ? 108 + p * 8 : 108 + p * 150, slip = kind === 0 ? Math.max(0, p - .3) * 110 : 0;
    const x0 = i => 160 - w / 2 + (kind === 0 ? (i % 2 ? slip : -slip) * .5 : 0), pts = m.chain(w), link = kind === 1 ? [4, 20] : kind === 2 ? [0, 3, 6, 9, 12, 15, 18, 21, 24] : [];
    put(el, '.s', rows.map((y, i) => `<path class="i-line" style="stroke-width:3" d="M${pts.map(q => `${(x0(i) + q[0]).toFixed(1)} ${(y + q[1]).toFixed(1)}`).join('L')}"/>`).join('')
      + rows.slice(0, 3).map((y, i) => link.map(k => k + (kind === 1 ? i * 3 % 7 : 0)).filter(k => k <= 24).map(k => `<path class="i-red" d="M${x0(i) + pts[k][0]} ${y + pts[k][1]}V${rows[i + 1] + pts[k][1]}"/>`).join('')).join(''));
    tell(el, [p < .3 ? 'Ланцюги просто сплутані. Тягни дужче.' : 'Ланцюги сповзли один з одного й назад не вернуться. Так тягнеться пакет, а розігрітий він тече.', p < .1 ? 'Кілька містків із сірки. Це гума: потягни.' : p < .9 ? 'Клубки випрямляються, а містки тримають. Відпустиш – усе вернеться.' : 'Ланцюги рівні, далі нікуди. Ось чому гумка раптом стає тугою.', p < .5 ? 'Містків повно. Потягни.' : 'Майже не тягнеться: рухатися нікуди. Це ручка сковороди, її вже не розплавиш.'][kind]);
  };
  onPick(el, i => { kind = i; draw(); }); onSlide(el, draw);
}

/* ---------- two slits ---------- */
function slits(el) {
  let mode = 'two'; const N = 3000, names = ['two', 'one', 'seen'], shots = {};
  for (const k of names) { const r = m.random(9); shots[k] = Array.from({ length: N }, () => [m.hit(k, r), r()]); }
  el.innerHTML = svg(320, 150, 'Влучання електронів на екрані', '<rect class="i-wash" x="0" y="0" width="320" height="150" rx="6"/><path class="s i-hit"/>') + buttons(['Дві щілини', 'Одна', 'Дві з лічильником'], 0) + slider('n', 'Електронів', 0, 100, 20, 1) + out;
  const draw = () => {
    const n = Math.round(10 ** (1 + val(el, 'n') / 100 * Math.log10(N / 10)));
    el.querySelector('.s').setAttribute('d', shots[mode].slice(0, n).map(([x, y]) => `M${(160 + x * 156).toFixed(1)} ${(6 + y * 138).toFixed(1)}h0`).join(''));
    tell(el, `Влучило <strong>${num(n, 0)}</strong>, по одному. ${n < 150 ? 'Поки що безлад. Додай ще.' : mode === 'two' ? 'Смуги! Кожен летів сам, а разом вони намалювали хвилю.' : mode === 'one' ? 'Одна широка пляма, смуг немає.' : 'Щілин дві, а смуг немає: лічильник записав, хто де пройшов.'}`);
  };
  onPick(el, i => { mode = names[i]; draw(); }); onSlide(el, draw);
}

/* ---------- what an answer is worth ---------- */
function bits(el) {
  const X = p => 34 + p * 272, Y = b => 136 - b * 116, curve = Array.from({ length: 51 }, (_, i) => `${X(i / 50).toFixed(1)} ${Y(m.bits(i / 50)).toFixed(1)}`).join('L');
  el.innerHTML = svg(320, 164, 'Скільки бітів дає відповідь за різних шансів', `<path class="i-thin" d="M34 20V136H306M34 78H306"/><path class="i-line" d="M${curve}"/>${text(28, 25, '1', 'text-anchor="end"')}${text(28, 141, '0', 'text-anchor="end"')}${text(34, 159, 'точно «ні»')}${text(306, 159, 'точно «так»', 'text-anchor="end"')}<g class="s"></g>`) + slider('p', 'Шанс почути «так»', 1, 99, 10, 1, ' %') + out;
  onSlide(el, () => {
    const p = val(el, 'p') / 100, b = m.bits(p), n = Math.ceil(Math.log2(1e6) / b);
    put(el, '.s', `<path class="i-red" d="M${X(p)} 136V${Y(b)}"/><circle class="i-redf" cx="${X(p)}" cy="${Y(b)}" r="7"/>`);
    tell(el, `Відповідь дає в середньому <strong>${num(b, 2)} біта</strong>. Щоб знайти одного з мільйона, таких запитань треба щонайменше <strong>${num(n)}</strong>. ${p > .4 && p < .6 ? 'Краще не буває: світ ділиться навпіл.' : p < .06 || p > .94 ? 'Ти майже напевно знаєш, що почуєш.' : ''}`);
  });
}

/* ---------- a country by age ---------- */
function people(el) {
  el.innerHTML = svg(320, 208, 'Піраміда віку країни', `<g class="s"></g>${[0, 20, 40, 60, 80].map(a => text(26, 198 - a * 1.9, a, 'text-anchor="end"')).join('')}`) + slider('k', 'Дітей на жінку', .7, 5, 2.1, .1, '') + slider('y', 'Минуло років', 0, 80, 0, 5, '') + out;
  onSlide(el, () => {
    const k = val(el, 'k'), y = val(el, 'y'), r = m.people(k, 80), i = y / 5, g = r.pyramids[i], size = r.total[i] / r.total[0], unit = Math.min(12, 138 / Math.max(...g));
    put(el, '.s', g.map((v, a) => `<rect class="${a > 12 ? 'i-redf' : a < 4 ? 'i-okf' : 'i-soft'}" x="${(176 - v * unit).toFixed(1)}" y="${(192 - a * 9.5).toFixed(1)}" width="${(v * unit * 2).toFixed(1)}" height="8" rx="1.5"/>`).join(''));
    tell(el, `Людей: <strong>${num(size * 100)} %</strong> від початку. Старших за 65: <strong>${num(r.old[i] * 100)} %</strong>. ${y === 0 ? 'Посунь роки.' : k < 1.6 ? (y < 30 ? 'Майже нічого не сталося. Почекай.' : 'Основа вузька: працювати нікому, а бабусь багато.') : k > 3 ? 'Широка основа: усім скоро потрібна школа, а тоді робота.' : 'Рівний стовп. Країна стоїть.'}`);
  });
}

/* ---------- waves that add up to a corner ---------- */
function fourier(el) {
  const X = i => 8 + i * 304 / 160, line = f => Array.from({ length: 161 }, (_, i) => `${X(i).toFixed(1)} ${(66 - f(i / 80) * 44).toFixed(1)}`).join('L');
  el.innerHTML = svg(320, 196, 'Сума хвиль і її спектр', `<path class="i-thin" d="M8 66H312M8 180H312"/><path class="i-thin" stroke-dasharray="4 4" d="M${line(t => (t % 1 < .5 ? 1 : -1))}"/><g class="s"></g>`) + slider('n', 'Скільки хвиль додати', 1, 20, 1, 1, '') + out;
  onSlide(el, () => {
    const n = val(el, 'n');
    put(el, '.s', `<path class="i-red" d="M${line(t => m.square(n, t))}"/>${Array.from({ length: 20 }, (_, i) => { const h = 56 / (2 * i + 1); return `<rect class="${i < n ? 'i-redf' : 'i-soft'}" x="${10 + i * 15}" y="${(180 - h).toFixed(1)}" width="10" height="${h.toFixed(1)}" rx="2"/>`; }).join('')}`);
    tell(el, n === 1 ? 'Одна гладенька хвиля. До квадрата їй далеко.' : n < 5 ? `${n} хвилі. Кожна наступна швидша й тихіша.` : n < 14 ? `${n} хвиль. Кути гострішають, хоч жодна хвиля кутів не має.` : `${n} хвиль. Майже квадрат. Унизу його рецепт: скільки чого взяти.`);
  });
}

/* ---------- Conway's Life ---------- */
function life(el) {
  const N = 20, C = 16, start = { Планер: [[2, 1], [3, 2], [1, 3], [2, 3], [3, 3]], Маяк: [[8, 8], [9, 8], [8, 9], [11, 10], [10, 11], [11, 11]], Гриб: [[10, 9], [11, 9], [9, 10], [10, 10], [10, 11]] };
  let cells = start.Планер, step = 0, stop = null;
  el.innerHTML = svg(320, 320, 'Поле гри «Життя»: торкнися клітинки, щоб оживити її', `<rect class="i-wash" width="320" height="320" rx="6"/><path class="i-thin" style="opacity:.5" d="${Array.from({ length: N - 1 }, (_, i) => `M${(i + 1) * C} 0V320M0 ${(i + 1) * C}H320`).join('')}"/><g class="s"></g>`) + buttons(['Пуск', 'Один крок', 'Стерти'], null) + buttons(Object.keys(start), 0) + out;
  const go = el.querySelector('.row button');
  const draw = () => {
    put(el, '.s', cells.map(([x, y]) => `<rect class="i-redf" x="${x * C + 1.5}" y="${y * C + 1.5}" width="13" height="13" rx="3"/>`).join(''));
    tell(el, cells.length ? `Крок ${step}, живих ${cells.length}. ${step ? '' : 'Торкайся клітинок, щоб додати свої.'}` : 'Порожньо. Торкнися клітинок і натисни «Пуск».');
  };
  const pause = () => { stop?.(); stop = null; go.textContent = 'Пуск'; }, next = () => { cells = m.life(cells, N); step++; draw(); };
  onPick(el, i => {
    if (i === 0 && !stop) { go.textContent = 'Пауза'; stop = every(el, 140, next); return; }
    pause(); if (i === 1) next(); if (i === 2) { cells = []; step = 0; draw(); }
  });
  onPick(el, (i, b) => { pause(); cells = start[b.textContent]; step = 0; draw(); }, 1);
  el.querySelector('svg').onclick = e => {
    const r = e.currentTarget.getBoundingClientRect(), at = v => Math.min(N - 1, Math.max(0, Math.floor(v * N))), x = at((e.clientX - r.left) / r.width), y = at((e.clientY - r.top) / r.height), rest = cells.filter(c => c[0] !== x || c[1] !== y);
    cells = rest.length < cells.length ? rest : [...cells, [x, y]]; draw();
  };
  draw();
}

export default { hadley, barrier, vote, crack, cantor, mercator, entropy, commons, regression, polymer, slits, bits, people, fourier, life };
