// Small shape kit for trains and aircraft: boxes and lofted skins that carry the attributes the shared vehicle materials expect.
import * as THREE from 'three';
export class Solid {
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; this.i = []; }
  quad(P, n, col = [1, 1, 1], pbr = [.5, .1, 0]) { const a = this.p.length / 3; P.forEach((q, k) => { this.p.push(...q); this.n.push(...(Array.isArray(n[0]) ? n[k] : n)); this.c.push(...col); this.b.push(...pbr); }); this.i.push(a, a + 1, a + 2, a, a + 2, a + 3); }
  box(x0, x1, y0, y1, z0, z1, col, pbr, skip = '') { const f = (k, P, n) => skip.includes(k) || this.quad(P, n, col, pbr); f('f', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]); f('b', [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1]); f('l', [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]); f('r', [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]); f('t', [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0]); f('d', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]); }
  // rings of points (all the same count), skinned with smooth normals; ring order runs along +z, points run so that the outside is right
  loft(R, col, pbr, closed = true) {
    const m = R[0].length, a = this.p.length / 3, N = Array.from({ length: R.length * m }, () => [0, 0, 0]), at = (i, j) => R[i][j]; const tri = (x, y, z) => { this.i.push(a + x, a + y, a + z); const A = at(x / m | 0, x % m), B = at(y / m | 0, y % m), C = at(z / m | 0, z % m), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const k of [x, y, z]) for (let q = 0; q < 3; q++) N[k][q] += n[q]; };
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < (closed ? m : m - 1); j++) { const k = (j + 1) % m, p = i * m + j, q = i * m + k, r = p + m, s = q + m; tri(p, q, s); tri(p, s, r); }
    R.forEach((r, i) => r.forEach((q, j) => { const n = N[i * m + j], l = Math.hypot(...n) || 1; this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...(col || [1, 1, 1])); this.b.push(...(pbr || [.5, .1, 0])); }));
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('_pbr', new THREE.Float32BufferAttribute(this.b, 3)); g.setIndex(this.i); return g; }
}
// many copies of one model: painted skin, coloured detail and tinted glass
export class Herd {
  constructor(parts, cap, M, group) {
    this.cap = cap; this.n = 0; this.m = {}; for (const [k, mat] of [['paint', M.paint], ['misc', M.misc], ['glass', M.vglass]]) { const s = parts[k]; if (!s || !s.p.length) continue; const g = s.geo(); if (k === 'misc') g.setAttribute('aSt', this.st = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2)); const m = this.m[k] = new THREE.InstancedMesh(g, mat, cap); m.frustumCulled = false; m.castShadow = m.receiveShadow = k !== 'glass'; m.layers.enable(1); m.count = 0; if (k === 'glass') m.renderOrder = 3; if (k === 'paint') for (let i = 0; i < cap; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); group.add(m); }
  }
  begin() { this.n = 0; }
  put(mx, color, lights = 0, brake = 0) { if (this.n >= this.cap) return; const i = this.n++; for (const k in this.m) this.m[k].setMatrixAt(i, mx); this.m.paint?.setColorAt(i, color); this.st?.setXY(i, lights, brake); }
  end() { for (const k in this.m) { const m = this.m[k]; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } } if (this.st && this.n) this.st.needsUpdate = true; }
}
