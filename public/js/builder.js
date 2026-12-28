import * as THREE from 'three';
// Collects quads per material and street section, then turns them into a few big meshes.
export class Builder {
  constructor(chunk = 130) { this.chunk = chunk; this.parts = new Map(); this.boxes = []; this.at(0, 0, 0, 0); this.uo = 0; }
  at(x, y, z, a) { const b = this.base; if (b) { const c = Math.cos(b.a), n = Math.sin(b.a), dx = x - b.ox, dz = z - b.oz; x = b.x + c * dx + n * dz; z = b.z - n * dx + c * dz; y += b.y || 0; a += b.a; } this.t = { x, y, z, c: Math.cos(a), s: Math.sin(a), a }; return this; }
  W(x, y, z) { const t = this.t; return [t.x + t.c * x + t.s * z, t.y + y, t.z - t.s * x + t.c * z]; }
  part(mat) { mat = Builder.alias?.[mat] || mat; const k = mat + '|' + Math.floor((this.t.z + 2000) / this.chunk) + (this.t.x > 60 ? 'e' : this.t.x < -70 ? 'w' : ''); let p = this.parts.get(k); if (!p) this.parts.set(k, p = { mat, p: [], n: [], u: [], c: [], r: [], i: [] }); return p; }
  quad(mat, pts, n, uv, col = [1, 1, 1], rd) {
    { const [a, b, c] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0) { pts = [...pts].reverse(); uv = [...uv].reverse(); if (Array.isArray(col[0])) col = [...col].reverse(); if (rd) rd = [...rd].reverse(); } }
    const P = this.part(mat), b = P.p.length / 3, t = this.t, nx = t.c * n[0] + t.s * n[2], nz = -t.s * n[0] + t.c * n[2];
    for (let k = 0; k < pts.length; k++) { const w = this.W(...pts[k]); P.p.push(w[0], w[1], w[2]); P.n.push(nx, n[1], nz); P.u.push(uv[k][0], uv[k][1]); const c = Array.isArray(col[0]) ? col[k] : col; P.c.push(c[0], c[1], c[2]); if (rd) P.r.push(...rd[k]); }
    P.i.push(b, b + 1, b + 2); if (pts.length > 3) P.i.push(b, b + 2, b + 3);
  }
  // free quad: normal from winding
  face(mat, pts, col, uv, rd) { const [a, b, c] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; this.quad(mat, pts, n.map(x => x / l), uv, col, rd); }
  box(mat, x0, x1, y0, y1, z0, z1, col, o = {}) {
    const s = o.skip || '', u = this.uo;
    if (!s.includes('f')) this.quad(mat, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[x0 + u, y0], [x1 + u, y0], [x1 + u, y1], [x0 + u, y1]], col);
    if (!s.includes('b')) this.quad(mat, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [[-x1 + u, y0], [-x0 + u, y0], [-x0 + u, y1], [-x1 + u, y1]], col);
    if (!s.includes('r')) this.quad(mat, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[-z1 + u, y0], [-z0 + u, y0], [-z0 + u, y1], [-z1 + u, y1]], col);
    if (!s.includes('l')) this.quad(mat, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[z0 + u, y0], [z1 + u, y0], [z1 + u, y1], [z0 + u, y1]], col);
    if (!s.includes('t')) this.quad(mat, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[x0 + u, -z1], [x1 + u, -z1], [x1 + u, -z0], [x0 + u, -z0]], col);
    if (!s.includes('d')) this.quad(mat, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[x0 + u, z0], [x1 + u, z0], [x1 + u, z1], [x0 + u, z1]], col);
    if (o.solid) this.solid(x0, x1, z0, z1, y0, y1);
  }
  solid(x0, x1, z0, z1, y0 = 0, y1 = 3, tag) { const a = this.W(x0, y0, z0), b = this.W(x1, y1, z1), c = this.W(x0, y0, z1), d = this.W(x1, y0, z0); const X = [a[0], b[0], c[0], d[0]], Z = [a[2], b[2], c[2], d[2]]; const o = { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), y0: a[1], y1: b[1], tag }; if (Math.abs(this.t.c * this.t.s) > .02) o.q = [this.t.x, this.t.z, this.t.c, this.t.s, Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]; this.boxes.push(o); return o; }
  cyl(mat, x, y0, z, r0, r1, h, seg, col, cap = true) {
    const P = this.part(mat), b = P.p.length / 3; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const [r, y, v] of [[r0, y0, 0], [r1, y0 + h, h]]) { const w = this.W(x + c * r, y, z + s * r); P.p.push(...w); const n = [c, (r0 - r1) / h, s]; const t = this.t; P.n.push(t.c * n[0] + t.s * n[2], n[1], -t.s * n[0] + t.c * n[2]); P.u.push(i / seg * r0 * 6.28, v); P.c.push(...col); } }
    for (let i = 0; i < seg; i++) { const q = b + i * 2; P.i.push(q, q + 1, q + 3, q, q + 3, q + 2); }
    if (cap) { const m = P.p.length / 3, w = this.W(x, y0 + h, z); P.p.push(...w); P.n.push(0, 1, 0); P.u.push(0, 0); P.c.push(...col); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; P.p.push(...this.W(x + Math.cos(a) * r1, y0 + h, z + Math.sin(a) * r1)); P.n.push(0, 1, 0); P.u.push(Math.cos(a) * r1, Math.sin(a) * r1); P.c.push(...col); } for (let i = 0; i < seg; i++) P.i.push(m, m + 2 + i, m + 1 + i); }
  }
  tube(mat, pts, r, seg, col) { // world-space polyline in the current frame
    const P = this.part(mat), b = P.p.length / 3; const V = pts.map(p => new THREE.Vector3(...this.W(...p))); const d = new THREE.Vector3(), up = new THREE.Vector3(), sd = new THREE.Vector3(); let L = 0;
    V.forEach((v, i) => { d.subVectors(V[Math.min(i + 1, V.length - 1)], V[Math.max(i - 1, 0)]).normalize(); up.set(0, 1, 0); if (Math.abs(d.y) > .95) up.set(1, 0, 0); sd.crossVectors(up, d).normalize(); up.crossVectors(d, sd); if (i) L += v.distanceTo(V[i - 1]); for (let k = 0; k <= seg; k++) { const a = k / seg * 6.2832, nx = sd.x * Math.cos(a) + up.x * Math.sin(a), ny = sd.y * Math.cos(a) + up.y * Math.sin(a), nz = sd.z * Math.cos(a) + up.z * Math.sin(a), rr = Array.isArray(r) ? r[i] : r; P.p.push(v.x + nx * rr, v.y + ny * rr, v.z + nz * rr); P.n.push(nx, ny, nz); P.u.push(k / seg * rr * 6.28, L); P.c.push(...col); } });
    for (let i = 0; i < V.length - 1; i++) for (let k = 0; k < seg; k++) { const a = b + i * (seg + 1) + k, c = a + seg + 1; P.i.push(a, a + 1, c + 1, a, c + 1, c); }
  }
  build(M, group) { const g = this.steps(M, group); let r; do r = g.next(); while (!r.done); return r.value; }
  *steps(M, group) {
    let tris = 0; for (const P of this.parts.values()) {
      yield;
      const g = new THREE.BufferGeometry(), n = P.p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P.p, 3)); g.setAttribute('normal', new THREE.Int8BufferAttribute(P.n.map(x => Math.round(x * 127)), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(P.c, 3)); if (P.r.length) g.setAttribute('rd', new THREE.Float32BufferAttribute(P.r, 4)); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(P.i, 1) : new THREE.Uint16BufferAttribute(P.i, 1));
      const big = P.i.length > 24000, L = big ? tiles(g, P) : [g]; for (const g of L) { const m = new THREE.Mesh(g, M[P.mat]); if (!m.material) throw Error('no material ' + P.mat); const road = P.mat === 'road' || P.mat === 'ground'; m.castShadow = !road && P.mat !== 'wire' && P.mat !== 'paver'; m.receiveShadow = true; if (!road && P.mat !== 'paver' && P.mat !== 'wire' && P.mat !== 'ground') m.layers.enable(1); m.matrixAutoUpdate = false; group.add(m); } tris += P.i.length / 3;
    } return tris;
  }
}
// A town's walls share one set of points but are cut into squares, so that only the squares in view, or near enough to throw a shadow, are drawn.
function tiles(g, P, S = 130) {
  const p = P.p, I = P.i, by = new Map(); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, k = Math.floor(p[a] / S) * 4096 + Math.floor(p[a + 2] / S); let L = by.get(k); if (!L) by.set(k, L = []); L.push(I[t], I[t + 1], I[t + 2]); } if (by.size < 2) return [g];
  const wide = p.length / 3 > 65535; return [...by.values()].map(L => { const e = new THREE.BufferGeometry(); for (const k in g.attributes) e.setAttribute(k, g.attributes[k]); e.setIndex(wide ? new THREE.Uint32BufferAttribute(L, 1) : new THREE.Uint16BufferAttribute(L, 1)); let a = 1e9, b = -1e9, c = 1e9, d = -1e9, m = 1e9, n = -1e9; for (const i of L) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; if (z < m) m = z; if (z > n) n = z; } e.boundingSphere = new THREE.Sphere(new THREE.Vector3((a + b) / 2, (c + d) / 2, (m + n) / 2), Math.hypot(b - a, d - c, n - m) / 2 + .5); return e; });
}
