/* A sheet to draw on with a finger: a thin line and a wide soft shade, like chalk on its side. */
export function pad(el) {
  el.innerHTML = '<canvas class="pad" aria-label="Аркуш для малювання пальцем"></canvas><div class="row"><button type="button" aria-pressed="true">Лінія</button><button type="button" aria-pressed="false">Тінь</button><button type="button">Стерти все</button></div>';
  const c = el.querySelector('canvas'), g = c.getContext('2d'), [line, shade, clear] = el.querySelectorAll('button'), css = getComputedStyle(document.documentElement);
  let soft = false, last = null;
  const size = () => { const b = c.getBoundingClientRect(), k = Math.min(3, devicePixelRatio || 1); c.width = b.width * k; c.height = b.height * k; g.scale(k, k); g.lineCap = g.lineJoin = 'round'; };
  const at = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const stroke = (a, b) => { g.strokeStyle = css.getPropertyValue('--ink'); g.globalAlpha = soft ? .07 : 1; g.lineWidth = soft ? 30 : 2.6; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
  size();
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); last = at(e); stroke(last, [last[0] + .1, last[1]]); };
  c.onpointermove = e => { if (!last) return; for (const p of e.getCoalescedEvents?.() ?? [e]) { const q = at(p); stroke(last, q); last = q; } };
  c.onpointerup = c.onpointercancel = () => { last = null; };
  const mode = on => { soft = on; line.setAttribute('aria-pressed', !on); shade.setAttribute('aria-pressed', on); };
  line.onclick = () => mode(false); shade.onclick = () => mode(true); clear.onclick = () => g.clearRect(0, 0, c.width, c.height);
}
