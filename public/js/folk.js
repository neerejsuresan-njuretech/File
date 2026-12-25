// What people remember. Whoever you helped, fed, hit or robbed knows you again, word gets round the town, and passers-by have something to say.
import { clamp, angDiff } from './util.js';
import { say as line } from './lines.js';
const hyp = Math.hypot, rnd = Math.random;
const GOOD = { fight: 1, aid: 3, thief: 3, parcel: 1, tea: 1, ride: 1, shop: 1, visit: 1 }, BAD = { hit: 2, rob: 3, seen: 1 };
const WORDS = { fight: 'stopped a fight you were in', aid: 'helped you when you were unwell', thief: 'caught the thief who robbed you', parcel: 'delivered your parcel', tea: 'bought you a tea', ride: 'gave you a lift', shop: 'sold you something at their shop', visit: 'had you over at their house', hit: 'hit you', rob: 'robbed you', seen: 'made trouble in front of you' };
export class Folk {
  constructor(g) { this.g = g; this.t = 3; this.last = new Map(); this.quiet = 0; g.S.mem ||= {}; g.S.fame ||= {}; this.word = []; }
  name(t) { const n = this.g.name(); return t.replaceAll('{n}', /^Guest \d/.test(n) ? 'ചങ്ങാതി' : n).replace('ചങ്ങാതി-ന്റെ', 'ചങ്ങാതീടെ').replace(/\|(.*)/, (m) => m.replaceAll('ചങ്ങാതി', 'friend')); }
  mem(p) { return Object.hasOwn(this.g.S.mem, p.id) ? this.g.S.mem[p.id] : null; }
  fame() { const f = this.g.S.fame, k = this.g.town(); return f[k] ||= { up: 0, down: 0 }; }
  // p remembers what the player did; everybody else hears of it a little later
  note(p, k, tell = true) {
    const S = this.g.S, w = GOOD[k] || -BAD[k] || 0; if (!w || !p?.id) return; const m = this.mem(p) || { w: 0, n: 0 }; if (w < 0 !== m.w < 0 && m.w) m.w = w < 0 ? w : m.w + w; else m.w = clamp(m.w + w, -9, 9); this.g.feel?.()?.event(p, k); m.k = k; m.n++; m.t = Date.now(); S.mem[p.id] = m; const K = Object.keys(S.mem); if (K.length > 240) delete S.mem[K[0]]; if (w < 0) this.g.rel(p, w * 9);
    if (tell) this.word.push({ at: this.g.t() + 25 + rnd() * 30, up: w > 0 ? w : 0, down: w < 0 ? -w : 0, town: this.g.town() });
  }
  about(p) { const m = this.mem(p); return m ? `You remember that the player ${WORDS[m.k]}${m.n > 1 ? `, and has crossed your path ${m.n} times` : ''}.` : ''; }
  // how the town feels: -1 feared, 0 unknown, 1 well liked
  mood() { const f = this.fame(); return f.up - f.down * 1.2 > 5 ? 1 : f.down > 3 && f.down > f.up ? -1 : 0; }
  // who would run after a thief for you
  brave(p) { const m = this.mem(p); return (m ? m.w * .06 : 0) + this.mood() * .15 + this.g.rel(p) * .004 + p.mood; }
  pickLine(p, d) {
    const g = this.g, P = g.P, m = this.mem(p), r = g.rel(p); if (g.lv()) return null; const c = g.crime();
    if (m && m.w < 0) return ['m_' + (BAD[m.k] ? m.k : 'seen'), 'back']; if (g.armed()) return ['c_arms', 'back']; if (m && m.w > 0 && GOOD[m.k] && (Date.now() - m.t > 45000 || m.n > 1)) return ['m_' + m.k, 'wave']; if (r > 15) return ['m_friend', 'wave'];
    const mood = this.mood(); if (mood < 0 && rnd() < .5) return ['m_seen', 'back']; if (g.S.record[0] && Date.now() - (g.S.outAt || 0) < 240000 && rnd() < .6) return ['m_jail', '']; if (c.hp < 45) return ['c_hurt', '']; if (mood > 0 && rnd() < .55) return ['m_heard', 'wave']; if (rnd() > .42) return null; const own = g.owns(), h = g.hour(), k = g.S.look, L = [];
    if (g.rain() > .15 && !g.indoors()) L.push('c_wet', 'c_wet'); if (h >= 23 || h < 4) L.push('c_night', 'c_night'); if (P.v > 4.5) L.push('c_run', 'c_run'); if (g.S.hunger < 22) L.push('c_hungry', 'c_hungry'); if (k === 'm9') L.push('c_suit'); if (k === 'm2') L.push('c_mundu'); if (k === 'f2' || k === 'f4') L.push('c_saree'); if (own.shop) L.push('c_shop', 'c_shop'); if (own.home) L.push('c_home'); return L.length ? [L[Math.floor(rnd() * L.length)], ''] : rnd() < .4 ? ['hello', 'wave'] : null;
  }
  step(dt) {
    const g = this.g, P = g.P, now = g.t(); for (const w of [...this.word]) if (now > w.at) { const f = g.S.fame[w.town] ||= { up: 0, down: 0 }; f.up = Math.min(40, f.up + w.up); f.down = Math.min(40, f.down + w.down); if (w.up) f.down = Math.max(0, f.down - w.up * .5); this.word.splice(this.word.indexOf(w), 1); }
    this.t -= dt; if (this.t > 0) return; this.t = .5; const L = g.crowd().list; if (g.busy()) return;
    if (P.car) { if (Math.abs(P.car.v) > 14 && now > this.quiet) { const p = L.find(p => p.vis && !p.st && p.role !== 'follow' && hyp(p.x - P.car.x, p.z - P.car.z) < 5.5); if (p) { this.quiet = now + 14; g.say(p, line('c_fast'), 2.4); } } return; }
    if (now < this.quiet) return; let best = null, bd = 6.2; for (const p of L) { if (!p.vis || p.st || p.talking || p.held_ || p.role === 'follow' || p.role === 'dealer' || now - (this.last.get(p.id) ?? -999) < 150) continue; const d = hyp(p.x - P.x, p.z - P.z); if (d < bd && Math.abs(angDiff(p.h, Math.atan2(P.x - p.x, P.z - p.z))) < 1.5) { bd = d; best = p; } } if (!best) return;
    this.last.set(best.id, now); const c = this.pickLine(best, bd); if (!c) return; this.quiet = now + 5 + rnd() * 5; const known = c[0][0] === 'm'; if (c[1] === 'wave' && best.role !== 'sit') { g.crowd().hold(best, P.x, P.z, 2.6); best.held_ = 0; best.play(rnd() < .5 ? 'namaste' : 'wave', .2); } else if (c[1] === 'back') { g.crowd().hold(best, P.x, P.z, 1.6); best.held_ = 0; if (best.role !== 'sit') best.play('look', .2); } else if (best.role === 'walk') { best.look = null; }
    g.say(best, this.name(line(c[0])), 3.2 + (known ? .8 : 0));
  }
}
