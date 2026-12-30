/** EyeMaterial for WebGPURenderer: parallax iris under a clear cornea. Same look as EyeMaterial.ts. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { EyeParams } from './EyeMaterial';
/* eslint-disable @typescript-eslint/no-explicit-any */
const T = TSL as any, { Fn, If, float, vec2, vec3, uniform, attribute, varying, mix, smoothstep, clamp, abs, length, dot, fract, floor, sin, sqrt, atan2, normalize, refract, cameraPosition, modelWorldMatrixInverse, positionLocal } = T;
const H = Fn(([p]: any) => { const q = fract(p.mul(vec2(123.34, 456.21))).toVar(); q.addAssign(dot(q, q.add(45.32))); return fract(q.x.mul(q.y)); });
/** noise that closes on itself after `per` cells in x, so the fibres meet all the way round */
const N = Fn(([p, per]: any) => { const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(float(3).sub(f0.mul(2))), a = i.x.mod(per), b = i.x.add(1).mod(per); return mix(mix(H(vec2(a, i.y)), H(vec2(b, i.y)), f.x), mix(H(vec2(a, i.y.add(1))), H(vec2(b, i.y.add(1))), f.x), f.y); });
export class EyeNodeMaterial extends THREE.MeshPhysicalNodeMaterial {
  readonly uPupil: any; readonly uIris: any;
  /** `eyeSpace`: a node giving the camera direction in the eye's axes, when the eyeball is skinned; by default the mesh's own space is used */
  constructor(p: EyeParams & { eyeSpace?: any; baked?: boolean } = {}) {
    super(); this.uPupil = uniform(p.pupil ?? .4); this.uIris = uniform(new THREE.Color(p.iris ?? '#3a2010')); const seed = uniform(p.seed ?? 0), R = uniform(p.irisSize ?? .5), red = uniform(p.redness ?? .25), P0 = p.baked === false ? varying(positionLocal.normalize()) : varying(attribute('aSk', 'vec4').yzw), view = p.eyeSpace ?? varying(modelWorldMatrixInverse.mul(T.vec4(cameraPosition, 1)).xyz.sub(positionLocal));
    this.colorNode = Fn(() => {
      const P = normalize(P0).toVar(), V = normalize(view), zi = sqrt(R.mul(R).oneMinus()).sub(.10), q = P.xy.toVar(); If(P.z.greaterThan(0).and(length(P.xy).lessThan(R.mul(1.12))), () => { const cn = normalize(P.add(vec3(P.xy.mul(.55), 0))), r = refract(V.negate(), cn, .752); If(r.z.lessThan(-.05), () => { q.assign(P.xy.add(r.xy.mul(P.z.sub(zi)).div(r.z.negate()))); }); });
      const d = length(q).div(R), an = atan2(q.y, q.x).div(6.28318).add(.5), pr = mix(float(.18), float(.66), this.uPupil), w = vec3(.80, .77, .73).toVar(), n = N(vec2(an.mul(24), length(P.xy).mul(3).add(seed)), 24), l = smoothstep(0, .05, abs(N(vec2(an.mul(36).add(n.mul(1.6)), length(P.xy).mul(4).add(seed.mul(3))), 36).sub(.5))).oneMinus();
      w.assign(mix(w, vec3(.72, .24, .18), l.mul(smoothstep(.55, 1, length(P.xy))).mul(red).mul(.55))); w.mulAssign(mix(vec3(1), vec3(.92, .72, .66), smoothstep(.72, 1, abs(P.x)).mul(.6)));
      const t = clamp(d.sub(pr).div(pr.oneMinus()), 0, 1), u = an.add(sin(t.mul(9).add(seed)).mul(.004)), f1 = N(vec2(u.mul(150), t.mul(2.2).add(seed)), 150), f2 = N(vec2(u.mul(64).add(7), t.mul(1.4).add(seed.mul(2))), 64), f3 = N(vec2(u.mul(20), t.mul(4)), 20), cr = N(vec2(u.mul(30), 3), 30).sub(.5).mul(.05).add(.30), c = this.uIris.mul(f1.mul(f1).mul(.75).add(f2.mul(.45)).add(.42)).toVar();
      c.assign(mix(c, c.mul(vec3(1.75, 1.35, .95)).add(vec3(.02, .010, .002)), smoothstep(cr.sub(.10), cr.add(.06), t).oneMinus())); c.mulAssign(smoothstep(0, .05, abs(t.sub(cr))).oneMinus().mul(.75).mul(f2.mul(.8).add(.4)).add(1)); c.mulAssign(smoothstep(.62, .85, f3).mul(smoothstep(.35, .6, t)).mul(.45).oneMinus()); c.mulAssign(mix(1, .16, smoothstep(.76, 1.02, d))); c.assign(mix(vec3(.0035, .003, .003), c, smoothstep(pr.sub(.012), pr.add(.035), d)));
      return mix(w, mix(c, w, smoothstep(.97, 1.13, d)), smoothstep(-.02, .02, P.z)); })();
    this.roughness = .35; this.clearcoat = 1; this.clearcoatRoughness = .03; this.ior = 1.376;
  }
}
export const createEyeNodeMaterial = (p: ConstructorParameters<typeof EyeNodeMaterial>[0] = {}): THREE.Material => new EyeNodeMaterial(p) as unknown as THREE.Material;
