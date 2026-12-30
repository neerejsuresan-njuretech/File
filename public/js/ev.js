// Electric vehicles. They share the bodies of the ordinary ones; what makes them electric is drawn only on them: a closed nose with a bar of light,
// a stripe along the sills, battery packs, and the green number plate that electric vehicles carry in India.
import * as THREE from 'three';
import { Shape } from './loft.js';
// which types can be electric, how often one turns up in traffic, and the colours they come in
export const EVS = { auto: [.3, ['#0f6b58', '#1d5f94', '#e3e6e2']], scooter: [.34, ['#dfe5e8', '#1c7fb5', '#2a2d31', '#5fb79a']], saloon: [.24, ['#dfe6ea', '#2f6fa3', '#1f2a33', '#7fa99b']], bus: [.22, ['#e9edf0', '#2c8f45', '#2f86c9']] };
export const EVNAME = { auto: 'Electric auto', scooter: 'Electric scooter', saloon: 'Electric car', bus: 'Electric bus' };
const TEAL = [[.10, .66, .55], [.35, .1, -1]], GLOW = [[.92, .97, 1], [.1, 0, -2]], BLANK = [[.035, .038, .042], [.12, .25, -1]], WHITE = [[.86, .88, .88], [.4, .1, -1]], VENT = [[.08, .085, .09], [.7, .2, -1]];
export function dress(type, parts) {
  if (!EVS[type]) return; const S = new Shape(), rc = new THREE.Raycaster(), ms = ['paint', 'misc'].map(k => new THREE.Mesh(parts[k], new THREE.MeshBasicMaterial({ side: 2 }))), O = new THREE.Vector3(), D = new THREE.Vector3();
  const hit = (ox, oy, oz, dx, dz, far = 6) => { rc.far = far; rc.set(O.set(ox, oy, oz), D.set(dx, 0, dz)); const h = rc.intersectObjects(ms, false)[0]; return h ? h.point : null; };
  // a strip laid on the skin: seen from the front or back (f = 1, -1), or from a side
  const across = (y0, y1, hw, n, f, m, lift = .008) => { const g = []; for (let i = 0; i <= n; i++) { const x = -hw + 2 * hw * i / n, a = hit(x, y0, f * 5, 0, -f, 5.2), b = hit(x, y1, f * 5, 0, -f, 5.2); if (!a || !b) continue; g.push([[x, y0, a.z + f * lift], [x, y1, b.z + f * lift]]); } if (g.length > 1) { S.sheet(g, m, { flip: f < 0 }); } };
  const along = (y0, y1, z0, z1, n, m, lift = .008) => { for (const s of [1, -1]) { let g = []; const end = () => { if (g.length > 1) S.sheet(g, m, { flip: s > 0 }); g = []; }; for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, a = hit(s * 5, y0, z, -s, 0, 5), b = hit(s * 5, y1, z, -s, 0, 5); if (!a || !b || Math.abs(a.x) < .1 || g.length && Math.abs(Math.abs(g.at(-1)[0][0]) - Math.abs(a.x)) > .05) { end(); continue; } g.push([[a.x + s * lift, y0, z], [b.x + s * lift, y1, z]]); } end(); } };
  if (type === 'saloon') { across(.36, .56, .46, 14, 1, BLANK, .012); across(.70, .725, .62, 24, 1, GLOW, .012); across(.84, .86, .5, 16, -1, TEAL); along(.33, .375, -.95, .78, 20, TEAL); }
  else if (type === 'auto') { along(.56, .62, -.62, -.12, 6, TEAL); across(.42, .455, .3, 8, 1, GLOW, .012); S.box(-.34, .34, .17, .31, -.55, .25, WHITE); S.box(-.36, .36, .2, .215, -.57, .27, TEAL); }
  else if (type === 'scooter') { along(.55, .585, -.78, -.22, 9, TEAL, .004); across(.70, .72, .11, 6, 1, GLOW, .01); S.box(-.14, .14, .2, .3, -.3, .12, WHITE); }
  else if (type === 'bus') { const y = parts.H - .06; S.box(-.95, .95, y, y + .27, -2.6, 1.6, WHITE); for (let z = -2.4; z < 1.4; z += .5) S.box(-.8, .8, y + .27, y + .285, z, z + .34, VENT); S.box(-.96, .96, y + .05, y + .10, -2.61, 1.61, TEAL); along(.62, .74, -4, 3.9, 40, TEAL, .006); }
  const g = parts.misc, a = g.attributes, n0 = a.position.count, cat = (k, extra, w) => { const o = a[k].array, F = new Float32Array(o.length + extra.length); F.set(o); F.set(extra, o.length); g.setAttribute(k, new THREE.BufferAttribute(F, w)); }, ix = [...g.index.array, ...S.i.map(i => i + n0)];
  cat('position', S.p, 3); cat('normal', S.n, 3); cat('color', S.c, 3); cat('_pbr', S.b, 3); g.setIndex(ix); for (const m of ms) m.material.dispose();
}
const ES = {};
// the same handling with the push of a motor: all of it at once, and a lower top speed
export const specOf = (v, S) => !v.ev ? S[v.type] : ES[v.type] ||= { ...S[v.type], acc: S[v.type].acc * 1.35, top: S[v.type].top * .92, hi: S[v.type].hi, ev: 1 };
