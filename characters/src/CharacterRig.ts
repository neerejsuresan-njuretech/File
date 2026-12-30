/**
 * CharacterRig: bodies that keep their volume, and hands that do not go through things.
 *   bakeCorrectives   morph targets for elbows, knees, shoulders and fists, worked out from the mesh (pose-space correction towards spherical blending); nobody sculpts them
 *   CorrectiveDriver  sets their strength from the bones after the animation has run
 *   BodyCapsules      the body as a few capsules; push() moves a hand out of it
 *   Grip              closes a hand round a wheel, a handlebar or nothing (a fist)
 */
import * as THREE from 'three';
import { boneWeight, type HandFrame } from './SkinBake';
import type { Capsule } from './ClothSolver';
const V3 = THREE.Vector3, Q = THREE.Quaternion;
export interface Joint { name: string; bone: string; /** the bone's local rotation in a strongly bent example pose, taken from any clip */ pose: THREE.Quaternion; strength?: number }
interface Driver { bone: THREE.Bone; rest: THREE.Quaternion; axis: THREE.Vector3; full: number; index: number }
export const bindLocal = (mesh: THREE.SkinnedMesh, i: number): THREE.Quaternion => { const S = mesh.skeleton, b = S.bones[i], p = S.bones.indexOf(b.parent as THREE.Bone), W = S.boneInverses[i].clone().invert(), m = p >= 0 ? S.boneInverses[p].clone().multiply(W) : W, q = new Q(); m.decompose(new V3(), q, new V3()); return q; };
export function bakeCorrectives(mesh: THREE.SkinnedMesh, joints: Joint[], hands: { left?: HandFrame; right?: HandFrame } = {}, curl = 1): { drivers: Driver[]; names: string[]; fists: { left: number; right: number } } {
  const g = mesh.geometry, n = g.attributes.position.count, S = mesh.skeleton, bind = mesh.bindMatrix, back = bind.clone().invert(), P: THREE.BufferAttribute[] = [], N: THREE.BufferAttribute[] = [], drivers: Driver[] = [], names: string[] = [], nm = new THREE.Matrix3().getNormalMatrix(bind), nb = new THREE.Matrix3().getNormalMatrix(back), p = new V3(), d = new V3(), a = new V3(), b = new V3(), q = new Q(), I = new THREE.Matrix3();
  for (const j of joints) {
    const i = S.bones.findIndex(o => o.name === j.bone), bone = S.bones[i]; if (!bone) continue; const pi = S.bones.indexOf(bone.parent as THREE.Bone); if (pi < 0) continue; const rest = bindLocal(mesh, i), rel = rest.clone().invert().multiply(j.pose); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w); const full = 2 * Math.acos(Math.min(1, rel.w)); if (full < .35) continue; const axis = new V3(rel.x, rel.y, rel.z).normalize();
    const W = S.boneInverses[i].clone().invert(), c = new V3().setFromMatrixPosition(W), wq = new Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(W)), ax = axis.clone().applyQuaternion(wq).normalize(), dp = new Float32Array(n * 3), dn = new Float32Array(n * 3), R = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationAxis(ax, full));
    for (let v = 0; v < n; v++) { const wj = boneWeight(g, v, i), wp = boneWeight(g, v, pi), s = wj + wp; if (wj < .02 || wp < .02 || s < .5) continue; const k = wj / s; p.fromBufferAttribute(g.attributes.position, v).applyMatrix4(bind).sub(c); a.copy(p).applyMatrix3(R).multiplyScalar(k).addScaledVector(p, 1 - k); b.copy(p).applyQuaternion(q.setFromAxisAngle(ax, full * k)); d.copy(b).sub(a).multiplyScalar((j.strength ?? .8) * s);
      const e = I.elements, r = R.elements; for (let t = 0; t < 9; t++) e[t] = r[t] * k + (t % 4 ? 0 : 1 - k); if (Math.abs(I.determinant()) < .08) continue; d.applyMatrix3(I.invert()); if (d.length() > .06) d.setLength(.06); d.applyMatrix3(new THREE.Matrix3().setFromMatrix4(back)).toArray(dp, v * 3); }
    drivers.push({ bone, rest, axis, full, index: P.length }); names.push(j.name); P.push(new THREE.BufferAttribute(dp, 3)); N.push(new THREE.BufferAttribute(dn, 3));
  }
  // a closed hand: three folds along the fingers, and the thumb laid across them
  const fists = { left: -1, right: -1 }; for (const side of ['left', 'right'] as const) { const h = hands[side]; if (!h) continue; const inv = h.toHand.clone().invert(), sc = new V3().setFromMatrixScale(h.toHand).x || 1, dp = new Float32Array(n * 3), dn = new Float32Array(n * 3), L = h.length * sc, width = h.width * sc, ax = new V3().crossVectors(h.fingers, h.palm).normalize(), nh = new THREE.Matrix3().getNormalMatrix(h.toHand), nu = new THREE.Matrix3().getNormalMatrix(inv), folds: [number, number][] = [[.52, 1.12 * curl], [.70, 1.42 * curl], [.84, .85 * curl]], nrm = new V3(), piv = new V3();
    for (const v of h.vertices) { p.fromBufferAttribute(g.attributes.position, v).applyMatrix4(h.toHand); nrm.fromBufferAttribute(g.attributes.normal, v).applyMatrix3(nh).normalize(); const n0 = nrm.clone(), p0 = p.clone(), u = p.dot(h.fingers) / L, t = p.dot(h.thumb) / width, th = THREE.MathUtils.smoothstep(t, .34, .66) * (1 - THREE.MathUtils.smoothstep(u, .70, .80)); if (th > .02 && u < .62) { piv.copy(h.fingers).multiplyScalar(L * .30).addScaledVector(h.thumb, width * .40); q.setFromAxisAngle(ax, .30 * curl * th); p.sub(piv).applyQuaternion(q).add(piv); nrm.applyQuaternion(q); } else for (let f = folds.length - 1; f >= 0; f--) { const [at, ang] = folds[f], k = THREE.MathUtils.smoothstep(u, at - .035, at + .035); if (k <= 0) continue; piv.copy(h.fingers).multiplyScalar(L * at).addScaledVector(h.palm, p0.dot(h.palm) * .0 + L * .02); q.setFromAxisAngle(ax, ang * k); p.sub(piv).applyQuaternion(q).add(piv); nrm.applyQuaternion(q); } p.sub(p0); if (p.lengthSq() < 1e-14) continue; const m3 = new THREE.Matrix3().setFromMatrix4(inv); p.applyMatrix3(m3).toArray(dp, v * 3); nrm.sub(n0).applyMatrix3(nu).toArray(dn, v * 3); }
    fists[side] = P.length; names.push('fist' + side); P.push(new THREE.BufferAttribute(dp, 3)); N.push(new THREE.BufferAttribute(dn, 3)); }
  g.morphTargetsRelative = true; g.morphAttributes.position = P; g.morphAttributes.normal = N; void nm; void nb; mesh.morphTargetInfluences = new Array(P.length).fill(0); return { drivers, names, fists };
}
export class CorrectiveDriver {
  private q = new Q(); private r = new Q(); constructor(readonly mesh: THREE.SkinnedMesh, readonly drivers: Driver[], readonly fists = { left: -1, right: -1 }) { mesh.morphTargetInfluences ??= []; }
  /** for a copy of the character: the same data, that copy's own bones */
  static for(mesh: THREE.SkinnedMesh, from: { drivers: Driver[]; fists: { left: number; right: number }; names: string[] }): CorrectiveDriver { mesh.morphTargetInfluences = new Array(from.names.length).fill(0); return new CorrectiveDriver(mesh, from.drivers.map(d => ({ ...d, bone: mesh.skeleton.bones.find(b => b.name === d.bone.name)! })), from.fists); }
  update(on = true): void { const I = this.mesh.morphTargetInfluences!; for (const d of this.drivers) { if (!on) { I[d.index] = 0; continue; } const r = this.r.copy(d.rest).invert().multiply(this.q.copy(d.bone.quaternion)); if (r.w < 0) r.set(-r.x, -r.y, -r.z, -r.w); const s = Math.hypot(r.x, r.y, r.z), ang = 2 * Math.atan2(s, r.w), al = s > 1e-5 ? (r.x * d.axis.x + r.y * d.axis.y + r.z * d.axis.z) / s : 0, k = Math.max(0, Math.min(1.15, ang / d.full)) * Math.max(0, al); I[d.index] = k * k; } }
  close(side: 'left' | 'right', k: number): void { const i = this.fists[side]; if (i >= 0) this.mesh.morphTargetInfluences![i] = k; }
}
export interface CapsuleSpec { a: string; b: string; r: number; r2?: number; /** let the capsule stop short of b, 0..1 */ to?: number }
export const HUMAN: CapsuleSpec[] = [{ a: 'Hips', b: 'Spine1', r: .125, r2: .12 }, { a: 'Spine1', b: 'Neck', r: .125, r2: .085 }, { a: 'LeftUpLeg', b: 'LeftLeg', r: .082, r2: .056 }, { a: 'RightUpLeg', b: 'RightLeg', r: .082, r2: .056 }, { a: 'LeftArm', b: 'LeftForeArm', r: .052, r2: .043 }, { a: 'RightArm', b: 'RightForeArm', r: .052, r2: .043 }, { a: 'Neck', b: 'Head', r: .058 }];
export class BodyCapsules {
  readonly capsules: (Capsule & { spec: CapsuleSpec })[] = []; private bones: [THREE.Object3D, THREE.Object3D][] = []; private d = new V3(); private e = new V3();
  constructor(root: THREE.Object3D, specs: CapsuleSpec[] = HUMAN, readonly scale = 1) { const B: Record<string, THREE.Object3D> = {}; root.traverse(o => { B[o.name] ??= o; }); for (const s of specs) if (B[s.a] && B[s.b]) { this.bones.push([B[s.a], B[s.b]]); this.capsules.push({ spec: s, a: new V3(), b: new V3(), r: s.r * scale, r2: (s.r2 ?? s.r) * scale }); } }
  /** read the bones; their world matrices must be up to date */
  update(): this { this.capsules.forEach((c, i) => { c.a.setFromMatrixPosition(this.bones[i][0].matrixWorld); c.b.setFromMatrixPosition(this.bones[i][1].matrixWorld); if (c.spec.to != null) c.b.lerp(c.a, 1 - c.spec.to); }); return this; }
  /** moves p (a hand of radius r) out of the body; true when it had to. `skip` names bones to leave out, such as the hand's own arm */
  push(p: THREE.Vector3, r: number, skip?: (s: CapsuleSpec) => boolean): boolean { let hit = false; for (const c of this.capsules) { if (skip?.(c.spec)) continue; const d = this.d.copy(c.b).sub(c.a), t = Math.max(0, Math.min(1, this.e.copy(p).sub(c.a).dot(d) / (d.lengthSq() || 1))), q = this.e.copy(c.a).addScaledVector(d, t), l = p.distanceTo(q), R = c.r + ((c.r2 ?? c.r) - c.r) * t + r; if (l < R && l > 1e-5) { p.sub(q).multiplyScalar(R / l).add(q); hit = true; } } return hit; }
}
/** where a hand holds something: a point on the bar, the way the bar runs, and how thick it is */
export interface Hold { point: THREE.Vector3; along: THREE.Vector3; radius: number }
export class Grip {
  k = 0; constructor(readonly driver: CorrectiveDriver, readonly side: 'left' | 'right') { }
  /** ease the hand open or shut; returns the wrist position that puts the closed fingers round the bar */
  update(dt: number, hold: Hold | null, fist: number, from?: THREE.Vector3, out = new V3()): THREE.Vector3 | null { const want = hold ? THREE.MathUtils.clamp(1.12 - hold.radius * 9, .3, 1) : fist; this.k += (want - this.k) * (1 - Math.exp(-dt * 14)); this.driver.close(this.side, this.k); if (!hold || !from) return null; const d = out.copy(from).sub(hold.point); d.addScaledVector(hold.along, -d.dot(hold.along)); return d.setLength(.085 + hold.radius).add(hold.point); }
}
