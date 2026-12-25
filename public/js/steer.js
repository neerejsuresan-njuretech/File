// Steering. Keys turn the wheel as hands would, quick at first and gentler at speed; it comes back by itself, and faster still when you
// catch a slide. On a touch screen there is a real wheel with pedals, or the stick, or tilting the phone.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), $ = id => document.getElementById(id);
export class Steer {
  constructor(S, buzz) {
    this.S = S; this.buzz = buzz; this.x = 0; this.gas = 0; this.brk = 0; this.w = 0; this.id = null; this.tilt = 0; this.on = 0; const el = $('swheel'), rim = el.firstElementChild; let a0 = 0;
    const ang = e => { const r = el.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
    el.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); this.id = e.pointerId; a0 = ang(e); try { el.setPointerCapture(e.pointerId); } catch { } };
    el.onpointermove = e => { if (this.id !== e.pointerId) return; const a = ang(e); let d = a - a0; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; a0 = a; this.w = clamp(this.w + d / 1.75 * (this.S.wsens ?? 1), -1, 1); };
    el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => { if (this.id === e.pointerId) this.id = null; }; this.draw = () => { rim.style.transform = `rotate(${(this.w * 100).toFixed(1)}deg)`; };
    for (const [k, id] of [['gas', 'pGas'], ['brk', 'pBrk']]) { const b = $(id), set = v => { this[k + 'T'] = v; b.classList.toggle('on', !!v); }; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { } const r = b.getBoundingClientRect(); set(clamp(1.25 - (e.clientY - r.top) / r.height, .45, 1)); this.buzz(7); }; b.onpointermove = e => { if (this[k + 'T']) { const r = b.getBoundingClientRect(); set(clamp(1.25 - (e.clientY - r.top) / r.height, .45, 1)); } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => set(0); b.oncontextmenu = e => e.preventDefault(); }
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; const o = (screen.orientation?.angle ?? window.orientation ?? 0), v = o === 90 ? e.beta : o === 270 || o === -90 ? -e.beta : e.gamma; this.tilt = clamp(v / 26, -1, 1); });
  }
  get mode() { return this.S.steer || 'wheel'; }
  // phones ask before a page may feel how they are held
  async ask() { try { const D = window.DeviceOrientationEvent; if (D?.requestPermission) return await D.requestPermission() === 'granted'; return !!D; } catch { return false; } }
  show(on) { if (this.on === on) return; this.on = on; $('swheel').hidden = !on || this.mode !== 'wheel'; $('pedals').hidden = !on || this.mode === 'stick'; if (!on) { this.gasT = this.brkT = 0; this.w = 0; this.id = null; this.x = 0; } }
  refresh() { const o = this.on; this.on = null; this.show(o); }
  // raw: -1 to 1 from keys or a stick. Answers with the turn of the wheel and the pedals
  read(v, raw, keys, dt, y) {
    const sp = Math.abs(v.v), k = this.S.ssens ?? 1; if (this.on && this.mode === 'wheel') { if (this.id === null) this.w += -this.w * Math.min(1, dt * (5 + sp * .25)); this.draw(); if (Math.abs(this.w) > .015) { this.x = this.w; return this.out(y); } }
    if (this.on && this.mode === 'tilt' && Math.abs(raw) < .05) { const t = Math.abs(this.tilt) < .07 ? 0 : this.tilt - Math.sign(this.tilt) * .07; this.x += (t * k - this.x) * Math.min(1, dt * 11); return this.out(y); }
    if (!keys) { const t = Math.sign(raw) * Math.pow(Math.abs(raw), 1.45); this.x += (clamp(t * k, -1, 1) - this.x) * Math.min(1, dt * 13); return this.out(y); }
    const to = raw, slide = Math.abs(v.slip || 0) > .08, back = !to || Math.sign(to) !== Math.sign(this.x), rate = (back ? 6.2 : 5.4 - Math.min(2.5, sp * .085)) * k * (slide ? 1.5 : 1), d = to - this.x; this.x += Math.sign(d) * Math.min(Math.abs(d), rate * dt); return this.out(y);
  }
  out(y) { this.gas += ((this.gasT || 0) - this.gas) * .35; this.brk += ((this.brkT || 0) - this.brk) * .5; if (this.on && this.mode !== 'stick' && (this.gas > .02 || this.brk > .02)) y = this.brk > .05 ? -this.brk : this.gas; return { x: clamp(this.x, -1, 1), y }; }
  // a light hand on the wheel: with nobody steering, the vehicle settles along the road
  help(v, T, dt) { if (this.S.assist === false || Math.abs(this.x) > .06 || v.v < 6 || !T.edge) return; const e = T.edge(v.x, v.z, 6); if (!e || e.d > .4) return; let d = (e.ang - v.h) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; if (Math.abs(d) < .3) v.h += d * Math.min(1, dt * 1.5); }
}
