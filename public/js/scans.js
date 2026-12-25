// Photoscanned things lying about: real rocks, a stump, crates, barrels, boxes, tyres, pots and chairs from Poly Haven (CC0).
// They stand in the same places for every player, load after the game has begun, and are drawn only near you.
import * as THREE from 'three';
import { mulberry, hash } from './util.js';
import { Field } from './field.js';
const NAMES = { rock: .62, stump: .6, crate: .52, barrel: .92, box: .38, pot: .85, tyre: .22, chair: .84 }; // height in metres
export class Scans {
  constructor(load, level) { this.load = load; this.lv = level; this.m = null; this.T = null; }
  async start() { if (this.busy) return; this.busy = 1; const M = {}; for (const k in NAMES) try { const s = await this.load('assets/scan_' + k + '.glb'); s.updateMatrixWorld(true); let g, mt; s.traverse(o => { if (o.isMesh && !g) { g = o.geometry.clone().applyMatrix4(o.matrixWorld); mt = o.material; } }); if (!g) continue; if (!g.attributes.normal) g.computeVertexNormals(); g.computeBoundingBox(); const b = g.boundingBox, h = k === 'tyre' ? Math.min(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) : b.max.y - b.min.y, f = NAMES[k] / h; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(f, f, f); if (k === 'tyre' && b.max.y - b.min.y > h * 1.5) g.rotateX(Math.PI / 2).computeBoundingBox(), g.translate(0, -g.boundingBox.min.y, 0); mt.envMapIntensity = .5; if (mt.map) mt.map.anisotropy = 4; M[k] = { g, m: mt }; } catch (e) { console.warn('scan', k, e.message); } this.m = M; this.T = null; }
  // called now and then; fills a town the first time it is seen
  place(T) {
    if (!this.m || this.T === T || !T.fields || T.photo || T.jail) return; this.T = T; const R = mulberry(hash('scan' + (T.town?.key || T.town?.name || ''))), L = {}, put = (k, x, z, s = 1, y) => (L[k] ||= []).push([x, y ?? T.surface(x, z), z, R() * 6.28, s * (.88 + R() * .24)]), clear = (x, z) => !(T.near && T.near(x, z, .45).length) && !(T.real && T.real.fine(x, z)) && T.surface(x, z) > (T.waterY ?? -999) + .05;
    const around = (b, d0, d1, w) => { const s = (R() < .5 ? -1 : 1) * w * (.35 + R() * .5), d = d0 + R() * (d1 - d0), a = b.a || 0; return [b.p[0] + Math.sin(a) * d + Math.cos(a) * s, b.p[2] + Math.cos(a) * d - Math.sin(a) * s]; };
    for (const b of (T.blocks || []).slice(0, 90)) { if (!b.p) continue; for (let i = 0; i < 3; i++) { const [x, z] = around(b, .5, 1.3, (b.w || 6) * .5); if (!clear(x, z)) continue; const k = ['crate', 'box', 'barrel', 'box', 'chair', 'crate'][Math.floor(R() * 6)]; put(k, x, z); if (k === 'crate' && R() < .5) put('crate', x + .06, z + .04, .82, T.surface(x, z) + .5); if (k === 'box' && R() < .6) put('box', x + .45, z + .2, .8); } }
    for (const h of (T.homes || []).slice(0, 160)) { if (!h.p) continue; const r = R(); for (let i = 0; i < (r < .6 ? 2 : 1); i++) { const [x, z] = around(h, -1, .8, 3); if (clear(x, z)) put(['pot', 'pot', 'tyre', 'chair', 'barrel'][Math.floor(R() * 5)], x, z); } }
    const s = T.spawn || [0, 0], n = [40, 110, 200, 300][this.lv]; for (let i = 0, c = 0; i < n * 7 && c < n; i++) { const a = R() * 6.28, d = 6 + Math.sqrt(R()) * 210, x = s[0] + Math.cos(a) * d, z = s[1] + Math.sin(a) * d; if (!T.isFree?.(x, z) || !clear(x, z)) continue; c++; if (R() < .1) put('stump', x, z); else { put('rock', x, z, .28 + R() * R() * .9); if (R() < .4) put('rock', x + .5, z + .3, .2 + R() * .3); } }
    for (const k in L) { const M = this.m[k]; if (!M) continue; T.fields.add(new Field(T.group, { [k]: M.g }, null, L[k], () => M.m, { fk: .32, cast: this.lv > 0 })); } T.fields.x = 1e9;
  }
}
