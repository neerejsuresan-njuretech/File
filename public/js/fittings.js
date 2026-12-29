// What hangs on Kerala buildings: air conditioners on brackets, ribbed water tanks, dishes, window grilles, balcony rails, current meters.
// Each was modelled in Sculta (github.com/wrong-nebula/sculta) from tools/sculta/*.sculta. Builders note where one belongs in T.fit; it is drawn only near you.
import * as THREE from 'three';
import { Field } from './field.js';
const FAR = { ac: .34, tank: .9, dish: .5, grille: .26, meter: .2, rail: .34 };
// note one down, in the frame the builder is working in
export const fit = (T, B, k, x, y, z, a = 0, s = 1, sx = 1, sy = 1) => { const p = B.W(x, y, z); ((T.fit ||= {})[k] ||= []).push([p[0], p[1], p[2], B.t.a + a, s, sx, sy]); };
export class Fittings {
  constructor(level) { this.lv = level; this.g = null; this.T = null; }
  async start() { try { const J = await fetch('assets/fit.json').then(r => r.json()), un = (s, C) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new C(u.buffer); }, G = {}; for (const k in J) { const e = J[k], q = un(e.p, Int16Array), p = Float32Array.from(q, v => v / 32767 * e.s), c = Float32Array.from(un(e.c, Uint8Array), v => v / 255), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(un(e.n, Int8Array), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(un(e.i, Uint16Array), 1)); G[k] = g; } this.m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .05, envMapIntensity: .55 }); this.g = G; } catch (e) { console.warn('fittings', e); } }
  place(T) { if (!this.g || this.T === T || !T.fields || !T.fit) return; this.T = T; for (const k in T.fit) if (this.g[k]) T.fields.add(new Field(T.group, { [k]: this.g[k] }, null, T.fit[k], () => this.m, { fk: FAR[k], cast: this.lv > 1 && k !== 'grille' })); T.fields.x = 1e9; }
}
