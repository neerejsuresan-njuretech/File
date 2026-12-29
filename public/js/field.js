// Trees, palms and bushes, drawn only where they can be seen: full detail close by, a light version further off, nothing behind your back.
import * as THREE from 'three';
export class Field {
  // hi and lo: { material name: geometry }. L: [x, y, z, turn, size]
  constructor(group, hi, lo, L, mat, o = {}) {
    this.n = L.length; this.o = o; const n = this.n, D = new THREE.Object3D(), A = this.A = new Float32Array(n * 16), C = this.C = new Float32Array(n * 3); L.forEach(([x, y, z, a, s, sx = 1, sy = 1], i) => { D.position.set(x, y, z); D.rotation.set(0, a, 0); D.scale.set(s * sx, s * sy, s); D.updateMatrix(); D.matrix.toArray(A, i * 16); C.set([x, z, s], i * 3); });
    const make = (parts, cast) => { const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16).setUsage(THREE.DynamicDrawUsage), ms = []; for (const k in parts) { const m = new THREE.InstancedMesh(parts[k], mat(k), 1); m.instanceMatrix = at; m.count = 0; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; if (o.refl !== false) m.layers.enable(1); group.add(m); ms.push(m); } return { at, ms, n: 0 }; };
    this.hi = make(hi, o.cast !== false); this.lo = lo ? make(lo, o.cast !== false && !!o.far) : null;
  }
  // near: where the light version takes over; far: where nothing is left; back: how far behind the camera things still throw shadows
  update(x, z, fx, fz, cos, near, far, back) {
    const { A, C, n, hi, lo } = this, H = hi.at.array, W = lo?.at.array; let a = 0, b = 0; const F = far * far, N = near * near, B = back * back, e = far * .85;
    for (let i = 0; i < n; i++) { const dx = C[i * 3] - x, dz = C[i * 3 + 1] - z, d2 = dx * dx + dz * dz; if (d2 > F) continue; if (d2 > B) { const d = Math.sqrt(d2); if ((dx * fx + dz * fz) / d < cos - 7 / d) continue; } const t = i * 16; let T, q; if (!W || d2 < N) { T = H; q = a++ * 16; } else { T = W; q = b++ * 16; } for (let k = 0; k < 16; k++) T[q + k] = A[t + k]; if (d2 > e * e) { const s = Math.max(.02, (far - Math.sqrt(d2)) / (far - e)); for (let k = 0; k < 11; k++) T[q + k] *= s; } }
    this.put(hi, a); if (lo) this.put(lo, b);
  }
  put(s, n) { s.n = n; for (const m of s.ms) { m.count = n; m.visible = n > 0; } if (n) { s.at.clearUpdateRanges(); s.at.addUpdateRange(0, n * 16); s.at.needsUpdate = true; } }
}
export class Fields {
  constructor(level) { this.L = []; this.lv = level; this.k = 1; this.x = 1e9; this.a = 9; }
  add(f) { this.L.push(f); return f; }
  // k: how much the graphics chip can take, 1 for everything
  update(cam, k = 1) {
    const e = cam.matrixWorld.elements, x = e[12], z = e[14], fx0 = -e[8], fz0 = -e[10], l = Math.hypot(fx0, fz0); const a = Math.atan2(fx0, fz0); let da = Math.abs(a - this.a) % 6.2832; if (da > 3.1416) da = 6.2832 - da; if (Math.hypot(x - this.x, z - this.z) < 1.6 && da < .09 && k === this.k) return; this.x = x; this.z = z; this.a = a; this.k = k;
    const half = Math.atan(Math.tan(cam.fov * .00873) * Math.max(1, cam.aspect)) + .16, cos = l < .25 ? -2 : Math.cos(half), v = this.lv, near = [26, 44, 64, 100][v] * (.4 + .6 * k), far = [150, 230, 340, 460][v] * (.45 + .55 * k), back = [14, 22, 40, 60][v] * k; for (const f of this.L) f.update(x, z, fx0 / (l || 1), fz0 / (l || 1), cos, near * (f.o.nk || 1), far * (f.o.fk || 1), back);
  }
}
