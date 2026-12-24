/* Reads a lesson aloud with a Ukrainian voice, if the device has one. */
const synth = window.speechSynthesis, plain = s => s.replace(/[*_]/g, '');
const voice = () => synth?.getVoices().find(v => /^uk/i.test(v.lang));
export const stop = () => { synth?.cancel(); };

/* Adds a "listen" button before `anchor`. It stays hidden on devices without a Ukrainian voice. */
export function listenButton(anchor, texts) {
  if (!synth) return;
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'text-btn listen', textContent: 'Слухати', hidden: !voice() });
  if (b.hidden) synth.addEventListener?.('voiceschanged', () => { b.hidden = !voice(); }, { once: true });
  let on = false;
  const reset = () => { on = false; b.textContent = 'Слухати'; };
  b.onclick = () => {
    stop(); if (on) return reset();
    on = true; b.textContent = 'Зупинити';
    texts.forEach((t, i) => { const u = new SpeechSynthesisUtterance(plain(t)); u.voice = voice(); u.lang = 'uk-UA'; if (i === texts.length - 1) u.onend = reset; synth.speak(u); });
  };
  anchor.before(b);
}
