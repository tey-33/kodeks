/* Small synth. The audio context is created on the first tap, as browsers require. */
let ctx = null, bus = null, noise = null;
export function wake() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor(); bus = ctx.createGain(); bus.gain.value = .5; bus.connect(comp).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}
export const now = () => ctx?.currentTime ?? 0;
function envelope(at, vol, len) {
  const g = ctx.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .012); g.gain.exponentialRampToValueAtTime(.0001, at + len); g.connect(bus); return g;
}
export function tone(freq, at, len = 1, vol = .22) {
  const g = envelope(at, vol, len);
  for (const [k, v] of [[1, 1], [2, .35], [3, .12]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = freq * k; a.gain.value = v; o.connect(a).connect(g); o.start(at); o.stop(at + len); }
}
export function drum(kind, at) {
  if (kind === 'kick') { const o = ctx.createOscillator(); o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(45, at + .12); o.connect(envelope(at, .9, .22)); o.start(at); o.stop(at + .23); return; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1600;
  s.connect(f).connect(envelope(at, kind === 'hat' ? .18 : .6, kind === 'hat' ? .05 : .16)); s.start(at); s.stop(at + .2);
}
/* Lets a figure stop its sounds when the reader moves on. */
export const hush = () => { if (ctx?.state === 'running') ctx.suspend(); };
