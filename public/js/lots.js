// Who stands where. Every building claims an exact rectangle here before it is built. A claim is turned to the street, trimmed back from roads,
// footpaths, water and neighbours, and refused when too little of it is left.
import { clamp } from './util.js';
const hyp = Math.hypot, CELL = 24;
export class Lots {
  constructor(A, real) {
    this.A = A; this.real = real; this.G = new Map(); this.all = []; this.stamp = 0;
    for (const w of A.ways) { if (w.fl & 2 || !w.P) continue; for (let i = 1; i < w.P.length; i++) this.wall(w.P[i - 1], w.P[i], w.hw, w); }
    for (const l of A.lines) if (l.k === 3) for (let i = 1; i < l.P.length; i++) this.wall(l.P[i - 1], l.P[i], 2.6, { c: 0, rail: 1 }); // railways
  }
  put(e, x0, x1, z0, z1) { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i * 8192 + j; const L = this.G.get(k); L ? L.push(e) : this.G.set(k, [e]); } }
  wall(a, b, hw, w) { this.put({ a, b, hw, w }, Math.min(a[0], b[0]) - hw, Math.max(a[0], b[0]) + hw, Math.min(a[1], b[1]) - hw, Math.max(a[1], b[1]) + hw); }
  near(x, z, r) { const o = [], s = ++this.stamp; for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const e of this.G.get(i * 8192 + j) || []) if (e.s !== s) { e.s = s; o.push(e); } return o; }
  // a rectangle that is now taken: x, z its centre, a its direction, w wide and d deep
  take(x, z, a, w, d, tag) { const c = Math.cos(a), s = Math.sin(a), P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]), X = P.map(p => p[0]), Z = P.map(p => p[1]), e = { lot: 1, x, z, a, w, d, P, tag }; this.all.push(e); this.put(e, Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)); return e; }
  // is this spot on the tar of some other road
  road(x, z, not, m = .1) { for (const e of this.G.get(Math.floor(x / CELL) * 8192 + Math.floor(z / CELL)) || []) { if (e.lot || e.w === not || e.w.c > 9 || e.w.rail) continue; const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], t = clamp(((x - e.a[0]) * dx + (z - e.a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (hyp(x - e.a[0] - dx * t, z - e.a[1] - dz * t) < e.hw + m) return e.w; } return null; }
  // the part of a segment that lies inside a rectangle, in the rectangle's own axes
  clip(p, q, x0, x1, y0, y1) { let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1]; for (const [d, n] of [[-dx, p[0] - x0], [dx, x1 - p[0]], [-dy, p[1] - y0], [dy, y1 - p[1]]]) { if (Math.abs(d) < 1e-9) { if (n < 0) return null; continue; } const t = n / d; if (d < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; } } return t1 - t0 < 1e-6 ? null : [p[0] + dx * t0, p[1] + dy * t0, p[0] + dx * t1, p[1] + dy * t1]; }
  // fit a building of w by d into its place. gap: clear ground beside roads; front: more of it before the door; keep: least share that must remain
  fit(x, z, a, w, d, o = {}) {
    const gap = o.gap ?? .7, front = o.front ?? 0, keep = o.keep ?? .45, c = Math.cos(a), s = Math.sin(a), L = (p) => { const X = p[0] - x, Z = p[1] - z; return [X * c - Z * s, X * s + Z * c]; }, E = this.near(x, z, hyp(w, d) / 2 + 9); let x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2; const A0 = w * d, mw = o.mw ?? 3.6, md = o.md ?? 4;
    const S = []; for (const e of E) { if (e.lot) { if (e.tag && e.tag === o.tag) continue; const Q = e.P.map(L); let ins = 0; { const X = x - e.x, Z = z - e.z, cc = Math.cos(e.a), ss = Math.sin(e.a), u = X * cc - Z * ss, v = X * ss + Z * cc; if (Math.abs(u) < e.w / 2 && Math.abs(v) < e.d / 2) ins = 1; } if (ins) return null; const m = o.side ?? .12; for (let i = 0; i < 4; i++) S.push([Q[i], Q[(i + 1) % 4], m, m]); } else if (!(o.paths === false && e.w.c > 8)) S.push([L(e.a), L(e.b), e.hw + (e.w.c > 8 ? Math.min(gap, .4) : gap), e.hw + (e.w.c > 8 ? Math.min(front, 1) + .3 : gap + front)]); }
    for (let k = 0; k < 14; k++) { let worst = null; for (const [p, q, m, f] of S) { const h = this.clip(p, q, x0 - m, x1 + m, y0 - m, y1 + f); if (!h) continue; const W = x1 - x0, D = y1 - y0, lo = Math.min(h[0], h[2]), hi = Math.max(h[0], h[2]), l2 = Math.min(h[1], h[3]), h2 = Math.max(h[1], h[3]), C = [[(hi + m - x0) / W, 0, hi + m], [(x1 - lo + m) / W, 1, lo - m], [(h2 + m - y0) / D, 2, h2 + m], [(y1 - l2 + f) / D, 3, l2 - f]].filter(e => e[0] > 0).sort((e, g) => e[0] - g[0])[0]; if (!worst || C[0] > worst[0]) worst = C; } if (!worst) { const W = x1 - x0, D = y1 - y0, u = (x0 + x1) / 2, v = (y0 + y1) / 2; return { x: x + c * u + s * v, z: z - s * u + c * v, a, w: W, d: D, cut: 1 - W * D / A0 }; }
      if (worst[1] === 0) x0 = worst[2] + .01; else if (worst[1] === 1) x1 = worst[2] - .01; else if (worst[1] === 2) y0 = worst[2] + .01; else y1 = worst[2] - .01; if (x1 - x0 < mw || y1 - y0 < md || (x1 - x0) * (y1 - y0) < A0 * keep) return null; } return null;
  }
  free(x, z, a, w, d, o = {}) { return !!this.fit(x, z, a, w, d, { ...o, keep: .985 }); }
}
// the direction a house really faces: along its long walls, and square to the street when it nearly is
export function lie(P, road) {
  let best = 0, bs = -1; const E = P.map((p, i) => { const q = P[(i + 1) % P.length], l = hyp(q[0] - p[0], q[1] - p[1]); return [Math.atan2(-(q[1] - p[1]), q[0] - p[0]), l]; }).filter(e => e[1] > .3), H = Math.PI / 2, D = (a, b) => { let v = (a - b) % H; if (v > H / 2) v -= H; if (v < -H / 2) v += H; return v; }; for (const [a] of E) { let s = 0, m = 0; for (const [b, l] of E) { const k = D(b, a); if (Math.abs(k) < .14) { s += l; m += k * l; } } if (s > bs + .01) { bs = s; best = a + m / s; } }
  if (road != null) { const k = D(road, best); if (Math.abs(k) < .30) best += k; } const c = Math.cos(best), s = Math.sin(best); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, ar = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = p[0] * c - p[1] * s, v = p[0] * s + p[1] * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); ar += p[0] * q[1] - q[0] * p[1]; } ar = Math.abs(ar / 2);
  let w = u1 - u0, d = v1 - v0, u = (u0 + u1) / 2, v = (v0 + v1) / 2; const full = ar / (w * d || 1); if (full < .82) { const k = Math.sqrt(clamp(full / .82, .3, 1)); let gx = 0, gz = 0; for (const p of P) { gx += p[0]; gz += p[1]; } gx /= P.length; gz /= P.length; const gu = gx * c - gz * s, gv = gx * s + gz * c; w *= k; d *= k; u = clamp(gu, u0 + w / 2, u1 - w / 2); v = clamp(gv, v0 + d / 2, v1 - d / 2); }
  return { x: c * u + s * v, z: -s * u + c * v, a: best, w, d };
}
