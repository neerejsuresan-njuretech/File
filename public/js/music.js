// The songs of True City. One plays at a time, chosen by what is going on: rain and night, driving and daylight, or a police chase.
// They fade in and out, leave quiet stretches between them, and step back when someone is talking.
export const SONGS = { city: ['true-city', 'True City'], rain: ['midnight-monsoon', 'Midnight Monsoon'], light: ['where-the-light-goes-cold', 'Where the Light Goes Cold'] };
const rnd = Math.random;
export class Music {
  constructor(a) { this.a = a; this.vol = .5; this.el = {}; this.cur = null; this.rest = 0; this.chase = 0; this.duck = 1; this.t = 0; this.hush = 0; }
  // phones only let sound begin from a tap, so all three are opened in one
  start() { const c = this.a.c; if (!c || this.bus) return; this.bus = c.createGain(); this.bus.gain.value = this.vol; this.bus.connect(c.destination); for (const k in SONGS) { const e = document.createElement('audio'), g = c.createGain(); e.preload = 'none'; e.playsInline = true; g.gain.value = 0; try { c.createMediaElementSource(e).connect(g).connect(this.bus); } catch { continue; } e.onended = () => { if (this.cur === k) { this.cur = null; this.rest = 45 + rnd() * 60; } }; this.el[k] = { e, g }; } document.addEventListener('visibilitychange', () => this.pause(document.hidden)); }
  async load(k) { const o = this.el[k]; if (!o || o.ok || o.busy) return; o.busy = 1; try { const r = await fetch('music/' + SONGS[k][0] + '.mp3'); if (!r.ok) throw 0; o.e.src = URL.createObjectURL(await r.blob()); o.ok = 1; } catch { o.bad = this.t + 30; } o.busy = 0; }
  fade(k, v, s) { const o = this.el[k]; if (!o) return; const g = o.g.gain, t = this.a.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, s / 3); }
  async play(k, at = 0, s = 3) { if (!this.el[k] || this.want === k) return; this.want = k; await this.load(k); if (this.want !== k) return; this.want = null; const o = this.el[k]; if (!o.ok) { this.rest = 30; return; } this.stop(s); this.cur = k; this.rest = 0; try { o.e.currentTime = at; await o.e.play(); this.fade(k, 1, s); } catch { this.cur = null; this.rest = 8; } }
  stop(s = 3) { const k = this.cur; this.cur = null; if (!k) return; this.fade(k, 0, s); const o = this.el[k]; setTimeout(() => { if (this.cur !== k) o.e.pause(); }, s * 1400); }
  pause(h) { const o = this.cur && this.el[this.cur]; if (!o) return; h ? o.e.pause() : o.e.play().catch(() => { }); }
  next(w) { const L = Object.keys(SONGS), k = this.cur ? L[(L.indexOf(this.cur) + 1) % 3] : this.pick(w); this.play(k, 0, 1.5); }
  pick(w = {}) { if (!this.first) { this.first = 1; return 'city'; } const k = w.rain > .4 ? 'rain' : w.night > .6 ? (this.last === 'rain' ? 'light' : 'rain') : w.drive ? (this.last === 'city' ? 'light' : 'city') : this.last === 'light' ? 'city' : 'light'; return k; }
  name() { return this.cur ? SONGS[this.cur][1] : null; }
  // w: dt, rain, night, drive, lv (wanted level), talk (someone is speaking or a programme is near)
  tick(w) {
    if (!this.bus) return; this.t += w.dt; const d = w.talk ? .38 : 1; if (Math.abs(d - this.duck) > .01 || this.set !== this.vol) { this.duck = d; this.set = this.vol; this.bus.gain.setTargetAtTime(this.vol * d, this.a.c.currentTime, d < 1 ? .25 : .9); } if (this.vol < .01) { if (this.cur) this.stop(.6); return; }
    if (w.lv >= 2) { this.calm = 14; if (!this.chase) { this.chase = 1; if (this.cur !== 'city') this.play('city', 131.28, .8); } } else if (this.chase && (this.calm -= w.dt) < 0) { this.chase = 0; this.stop(6); this.rest = 40; }
    if (!this.cur && !this.want && !this.chase && (this.rest -= w.dt) < 0) { const k = this.pick(w); this.last = k; this.play(k, 0, 5); }
  }
}
