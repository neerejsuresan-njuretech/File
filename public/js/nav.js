// Ways for people on foot, worked out by Recast and Detour (github.com/recastnavigation) in a worker. The town's ground, roads, walls and posts go
// in once; after that anybody can ask for a way from here to there that goes round buildings and keeps to the footpath where it can.
import { hash, mulberry, angDiff } from './util.js';
const hyp = Math.hypot, R = 200, CELL = 1, N = R * 2 / CELL + 1;
export class Nav {
  constructor(g) { this.g = g; this.on = false; this.key = 0; this.wait = new Map(); this.id = 0; this.q = []; this.job = null; }
  boot() { if (this.w || this.bad) return; try { this.w = new Worker('lib/nav/worker.js'); this.w.onmessage = e => this.got(e.data); this.w.onerror = e => { this.bad = e.message || 1; this.on = false; }; } catch (e) { this.bad = e.message; } }
  // a new town, or the map has slid on: measure the ground a little every frame, then hand it over
  open(T) { this.on = false; this.key++; this.T = T; this.wait.clear(); this.q = []; this.job = null; if (!this.w || T.photo || T.jail || !T.boxes) return; this.job = { i: 0, h: new Float32Array(N * N), a: new Uint8Array(N * N), t: performance.now() }; }
  measure(ms) {
    const j = this.job, T = this.T, wy = T.waterY > -900 ? T.waterY - .25 : -999, t0 = performance.now(); while (j.i < N * N) { for (let k = 0; k < 160 && j.i < N * N; k++, j.i++) { const x = -R + (j.i % N) * CELL, z = -R + Math.floor(j.i / N) * CELL, y = this.y(x, z); j.h[j.i] = y > -60 ? y : -60; j.a[j.i] = y < wy || y < -60 ? 0 : (T.real ? T.real.onRoad(x + .5, z + .5) : Math.abs(y) < .002) ? 2 : 1; } if (performance.now() - t0 > ms) return; }
    const B = []; for (const b of T.boxes) { if (b.x1 < -R || b.x0 > R || b.z1 < -R || b.z0 > R) continue; const q = b.q, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, i = Math.round((cz + R) / CELL) * N + Math.round((cx + R) / CELL), y = j.h[i] ?? 0; if (b.y0 > y + 1.7 || b.y1 < y + .4) continue; if (q) { const lx = (q[4] + q[5]) / 2, lz = (q[6] + q[7]) / 2; B.push(q[0] + lx * q[2] + lz * q[3], q[1] - lx * q[3] + lz * q[2], (q[5] - q[4]) / 2, (q[7] - q[6]) / 2, Math.atan2(q[3], q[2]), y - 1, Math.max(b.y1, y + .5)); } else B.push(cx, cz, (b.x1 - b.x0) / 2, (b.z1 - b.z0) / 2, 0, y - 1, Math.max(b.y1, y + .5)); }
    const boxes = new Float32Array(B); this.w.postMessage({ k: 'build', key: this.key, n: N, cell: CELL, cs: [.5, .5, .4, .4][this.g.level] || .5, x0: -R, z0: -R, h: j.h, area: j.a, boxes }, [j.h.buffer, j.a.buffer, boxes.buffer]); this.job = null;
  }
  got(m) { if (m.key !== this.key) return; if (m.k === 'built') { this.on = true; this.info = m; this.routes(); } else if (m.k === 'fail') { this.info = m; console.warn('navigation:', m.why); } else if (m.k === 'paths') { const f = this.wait.get(m.id); this.wait.delete(m.id); f?.(m.out); } }
  ask(list, f) { const id = ++this.id; this.wait.set(id, f); this.w.postMessage({ k: 'paths', key: this.key, id, list }); }
  // the ground, or a step or shop floor on it; never the storey above
  y(x, z) { const T = this.T; return T.surface(x, z, T.surface(x, z, -50) + .6); }
  in(x, z) { return Math.abs(x) < R - 3 && Math.abs(z) < R - 3; }
  // ---------- somebody going to a place that moves: which way to face now
  aim(p, tx, tz, a) {
    if (p.afl || !this.on || !this.in(p.x, p.z) || !this.in(tx, tz)) return a; const d = hyp(tx - p.x, tz - p.z), t = this.g.t(); if (d < 1.9) return a; let n = p.nav; if (!n || n.key !== this.key) n = p.nav = { key: this.key, t: -9, L: null, i: 0, x: 1e9, z: 0 };
    if (!n.busy && (t - n.t > 2.5 || t - n.t > .45 && hyp(tx - n.x, tz - n.z) > 1.1)) { n.busy = 1; n.t = t; n.x = tx; n.z = tz; this.q.push([[p.x, this.y(p.x, p.z), p.z, tx, this.y(tx, tz), tz, 0], L => { n.busy = 0; n.L = L; n.i = 1; }]); }
    const L = n.L; if (!L) return a; while (n.i < L.length / 2 - 1 && hyp(L[n.i * 2] - p.x, L[n.i * 2 + 1] - p.z) < .75) n.i++; if (n.i >= L.length / 2 - 1) return a; p.dodge = Math.min(p.dodge || 0, .34); return Math.atan2(L[n.i * 2] - p.x, L[n.i * 2 + 1] - p.z);
  }
  // ---------- townspeople's own errands: three or four places, joined by footpaths, there and back. Worked out from the name, so it is the same for every player
  routes() {
    const T = this.T, C = this.g.crowd(), L = [], who = [], W = T.walks.slice(0, T.walks0 ?? T.walks.length).map(w => [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]).filter(p => this.in(...p)); if (T.photo || W.length < 6) return; const seed = T.town?.key || T.town?.name || ''; for (const p of C.list) { if (p.role !== 'walk' || p.rt || p.extra || !p.key || !p.w) continue; const r = mulberry(hash(seed + p.key + 'errand')), S = [[p.w.a[0], p.w.a[1]]]; if (!this.in(...S[0])) continue; const k = 2 + Math.floor(r() * 2.4); for (let i = 0; i < k; i++) { const c = S.at(-1), F = W.filter(q => { const d = hyp(q[0] - c[0], q[1] - c[1]); return d > 28 && d < 120; }); if (!F.length) break; S.push(F[Math.floor(r() * F.length)]); } if (S.length < 2) continue; who.push([p, L.length, S.length - 1]); for (let i = 1; i < S.length; i++) L.push([S[i - 1][0], this.y(...S[i - 1]), S[i - 1][1], S[i][0], this.y(...S[i]), S[i][1], 1]); }
    if (L.length) this.ask(L, out => { for (const [p, i, n] of who) { const P = []; let ok = 1; for (let k = 0; k < n; k++) { const a = out[i + k]; if (!a) { ok = k ? 2 : 0; break; } for (let q = P.length && !(k === 0) ? 2 : 0; q < a.length; q += 2) P.push([a[q], a[q + 1]]); } if (!ok || P.length < 2) continue; const D = [0]; for (let k = 1; k < P.length; k++) D.push(D[k - 1] + hyp(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); if (D.at(-1) < 24) continue; p.rt_ = { P, D, L: D.at(-1) }; } });
  }
  step() { if (this.job) this.measure(this.g.level > 1 ? 3 : 2); if (this.q.length && this.on) { const q = this.q.splice(0, 40); this.ask(q.map(e => e[0]), out => q.forEach((e, i) => e[1](out[i]))); } }
}
// a point on somebody's errand, and which way it leads
export const along = (r, s) => { const D = r.D; let a = 1, b = D.length - 1; while (a < b) { const m = (a + b) >> 1; if (D[m] < s) a = m + 1; else b = m; } const l = D[a] - D[a - 1] || 1, t = Math.max(0, Math.min(1, (s - D[a - 1]) / l)), p = r.P[a - 1], q = r.P[a]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
