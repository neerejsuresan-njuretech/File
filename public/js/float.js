// Things that float. Four corners of a hull feel the water under them: each is pushed up by the weight of the water it has moved aside, and slowed
// by it. From that alone a boat heaves, pitches and rolls with the waves, sits low when it is heavy and rights itself after a wake.
import * as THREE from 'three';
import { clamp, mulberry, hash } from './util.js';
import { swell } from './sea.js';
const hyp = Math.hypot;
export class Hull {
  constructor(x, z, h, o = {}) { Object.assign(this, { x, z, h, L: 6.4, W: 1.8, draft: .28, H: .72, y: 0, vy: 0, a: 0, va: 0, b: 0, vb: 0 }, o); }
  // wy: still water, depth: how deep at a place, open: sea or lake. load: people aboard
  step(dt, wy, depth, open, load = 0) {
    const n = Math.max(1, Math.ceil(dt / .02)), h = dt / n, s = Math.sin(this.h), c = Math.cos(this.h), m = 1 + load * .16, P = [[0, this.L * .4], [0, -this.L * .4], [this.W * .42, 0], [-this.W * .42, 0]].map(([u, v]) => { const x = this.x + c * u + s * v, z = this.z - s * u + c * v; return [u, v, wy + swell(x, z, Math.max(.05, depth(x, z)), open).y]; }); this.top = (P[0][2] + P[1][2] + P[2][2] + P[3][2]) / 4;
    for (let i = 0; i < n; i++) { let F = 0, A = 0, B = 0; for (const [u, v, w] of P) { const y = this.y - this.a * v + this.b * u, vy = this.vy - this.va * v + this.vb * u, d = clamp(w - y, 0, this.H), f = 9.8 * d / this.draft / 4 - vy * (d > 0 ? 1.1 : 0) / 4; F += f; A -= f * v; B += f * u; } this.vy += (F / m - 9.8) * h; this.va += (A / (m * this.L * this.L * .055) - this.va * .5) * h; this.vb += (B / (m * this.W * this.W * .11) - this.vb * .8 - this.b * 3) * h; this.y += this.vy * h; this.a = clamp(this.a + this.va * h, -.5, .5); this.b = clamp(this.b + this.vb * h, -.6, .6); }
    if (Math.abs(this.y - wy) > 4 || !(this.y === this.y)) { this.y = wy; this.vy = this.a = this.va = this.b = this.vb = 0; } return this;
  }
  pose(o) { o.position.set(this.x, this.y, this.z); o.rotation.set(this.a, this.h, this.b, 'YXZ'); }
}
export class Moored {
  constructor(g, proto) { this.g = g; this.proto = proto; this.L = []; }
  open(T) { for (const b of this.L) this.g.scene.remove(b.o); this.L = []; this.T = T; if (!T.water || !T.depth || T.photo || T.jail) return; const R = mulberry(hash('boats' + (T.town?.key || T.town?.name || ''))), want = [3, 5, 8, 11][this.g.level], sp = T.real ? T.spawn : T.open ? [-128, 0] : [-75, 0], n0 = T.open ? 1.1 : .7; for (let i = 0; i < 900 && this.L.length < want; i++) { const r = 12 + Math.sqrt(R()) * (T.real ? 330 : 190), a = R() * 6.28, x = T.real ? (sp[0] || 0) + Math.sin(a) * r : sp[0] - R() * (T.open ? 60 : 90), z = T.real ? (sp[2] ?? sp[1] ?? 0) + Math.cos(a) * r : (R() - .5) * 380, d = T.depth(x, z); if (d < n0 || d > 6 || T.depth(x + 4, z) < n0 || T.depth(x - 4, z) < n0 || T.depth(x, z + 4) < n0 || T.depth(x, z - 4) < n0 || this.L.some(b => hyp(b.x0 - x, b.z0 - z) < 16) || T.real?.onRoad(x, z)) continue; const o = this.proto.clone(), k = R(); o.visible = true; [o.children[0]].forEach(m => { { m.material = m.material.clone(); m.material.color.set(['#8a4a22', '#1d5f8a', '#b5332a', '#d9a520', '#2f6b45'][Math.floor(R() * 5)]); } }); if (k < .7) for (const m of [...o.children].slice(5)) o.remove(m); this.g.scene.add(o); const f = new Hull(x, z, R() * 6.28, { y: T.waterY }); f.pose(o); this.L.push({ o, x0: x, z0: z, f, ph: R() * 9 }); } }
  step(dt) {
    const g = this.g, T = g.T(), P = g.P; if (!T) return; if (T !== this.T) this.open(T); for (const b of this.L) { const f = b.f, d = hyp(f.x - P.x, f.z - P.z); b.o.visible = d < 240; if (d > 150) continue; const s = swell(f.x, f.z, Math.max(.1, T.depth(f.x, f.z)), T.open); f.x += ((b.x0 - f.x) * .25 + s.nx * 1.3) * dt; f.z += ((b.z0 - f.z) * .25 + s.nz * 1.3) * dt; f.h += Math.sin(g.t() * .13 + b.ph) * .03 * dt; if (P.swim && d < 2.4) { f.va += dt * .5; f.vb += dt * .8; } f.step(Math.min(.06, dt), T.waterY, T.depth, T.open); f.pose(b.o); if (d < 40 && Math.abs(f.vy) > .28 && Math.random() < dt * 5) g.px?.()?.ripple(f.x + (Math.random() - .5) * 2, f.top + .03, f.z + (Math.random() - .5) * 4, 1.2, 1.4, 1); }
  }
}
