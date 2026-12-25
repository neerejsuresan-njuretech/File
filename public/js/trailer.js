// The opening trailer, wide or upright to suit the screen. It plays while the game loads on a first visit, and again from the Trailer button.
// Browsers keep films silent until the first tap, so it starts silent and a tap brings the song in from the top.
const $ = id => document.getElementById(id), KEY = 'tc-trailer-2';
export function trailer({ skip, onclose } = {}) {
  const box = $('trailer'), v = $('trv'), snd = $('trSound'); let open = false;
  const seen = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, mark = () => { try { localStorage.setItem(KEY, '1'); } catch { } };
  const close = () => { if (!open) return; open = false; mark(); v.pause(); box.classList.add('off'); setTimeout(() => { if (!open) box.hidden = true; }, 500); onclose?.(); const p = $('play'); if (p && !p.disabled) p.focus({ preventScroll: true }); };
  const show = async loud => { if (open) return; open = true; box.hidden = false; box.classList.remove('off'); const up = innerHeight > innerWidth * 1.15, f = up ? 'video/trailer-tall-2.mp4' : 'video/trailer-2.mp4'; if (v.dataset.f !== f) { v.dataset.f = f; v.poster = up ? 'video/poster-tall-2.jpg' : 'video/poster-2.jpg'; v.src = f; } v.currentTime = 0; v.muted = !loud; snd.hidden = !!loud; try { await v.play(); } catch { v.muted = true; snd.hidden = false; try { await v.play(); } catch { close(); } } };
  const sound = () => { if (!v.muted) return; v.muted = false; v.currentTime = 0; snd.hidden = true; v.play().catch(() => { }); };
  snd.onclick = sound; v.onclick = () => v.muted ? sound() : v.paused ? v.play() : v.pause(); $('trSkip').onclick = close; v.onended = close; v.onerror = close; addEventListener('keydown', e => { if (!open) return; if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); e.code === 'Space' && v.muted ? sound() : close(); } }, true);
  $('seeTr').onclick = () => show(true); const n = navigator.connection, slow = n && (n.saveData || /2g|3g/.test(n.effectiveType || '')) || matchMedia('(prefers-reduced-motion:reduce)').matches; if (!skip && !seen() && !slow) show(false);
  return { on: () => open, close, note: t => { $('trLoad').textContent = t; } };
}
