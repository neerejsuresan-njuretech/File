/** SkinMaterial for WebGPURenderer (and its WebGL2 backend): MeshPhysicalNodeMaterial with its own light response. Same inputs and numbers as SkinMaterial.ts. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { SIGMA, type SkinParams } from './SkinMaterial';
/* eslint-disable @typescript-eslint/no-explicit-any -- the published types of three's node system do not cover chained maths */
const T = TSL as any, { Fn, float, vec2, vec3, uniform, attribute, varying, mix, smoothstep, clamp, exp, pow, sin, abs, length, dot, fract, floor, fwidth, max, positionView, positionViewDirection, transformedNormalView, diffuseColor, texture, uv, bumpMap } = T; void bumpMap;
const hash2 = Fn(([p]: any) => { const q = fract(p.mul(vec2(123.34, 456.21))).toVar(); q.addAssign(dot(q, q.add(45.32))); return fract(q.x.mul(q.y)); });
export const noise2 = Fn(([p]: any) => { const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(float(3).sub(f0.mul(2))); return mix(mix(hash2(i), hash2(i.add(vec2(1, 0))), f.x), mix(hash2(i.add(vec2(0, 1))), hash2(i.add(vec2(1, 1))), f.x), f.y); });
const vein = Fn(([p0]: any) => { const w = vec2(noise2(p0.mul(1.3).add(7)), noise2(p0.mul(1.3).add(19))).sub(.5), p = p0.add(w.mul(.9)), a = smoothstep(0, .075, abs(noise2(p).sub(.5))).oneMinus(), b = smoothstep(0, .045, abs(noise2(p.mul(1.9).add(31)).sub(.5))).oneMinus(); return max(a, b.mul(.55)); });
const line = (d: any, w: number) => smoothstep(0, w, abs(d)).oneMinus();

class SkinLighting extends (THREE as any).PhysicalLightingModel {
  constructor(readonly skin: SkinNodes, sheen: boolean) { super(false, sheen); }
  direct(input: any, ...rest: any[]) {
    super.direct(input, ...rest); const { lightDirection: L, lightColor: C, reflectedLight: R } = input, s = this.skin, N = transformedNormalView, V = positionViewDirection, h = L.add(V).normalize(), nl = dot(N, L), n1 = nl.clamp(), nh = dot(N, h).clamp(), vh = dot(V, h).clamp(), nv = dot(N, V).clamp(.02, 1);
    // the second, tighter lobe: a film of oil over the skin
    const a = mix(float(.075), float(.12), s.melanin), a2 = a.mul(a), dn = nh.mul(nh).mul(a2.sub(1)).add(1), D = a2.div(dn.mul(dn).mul(Math.PI)), F = pow(vh.oneMinus(), 5).mul(.972).add(.028), G = float(.25).div(mix(max(n1.mul(nv), .02), float(1), .25)); R.directSpecular.addAssign(C.mul(D.mul(F).mul(G).min(3)).mul(n1).mul(s.oil).mul(.22).mul(s.mask));
    // light that comes through: Beer-Lambert over the baked thickness, tinted by blood
    const through = exp(s.thickness.sub(.002).max(0).negate().mul(vec3(62, 210, 330))), back = nl.negate().mul(.75).add(.25).clamp(), look = pow(dot(V, L.add(N.mul(.35)).normalize().negate()).clamp(), 3).add(.22); R.directDiffuse.addAssign(C.mul(through).mul(s.scatter).mul(vec3(1, .42, .30)).mul(back.mul(look).mul(.13)).mul(s.translucency).mul(s.melanin.mul(.62).oneMinus()).mul(s.mask));
  }
}
interface SkinNodes { melanin: any; oil: any; translucency: any; thickness: any; scatter: any; mask: any }
export class SkinNodeMaterial extends THREE.MeshPhysicalNodeMaterial {
  readonly uMelanin: any; readonly uDetail: any; readonly uVeins: any; readonly uTranslucency: any; readonly uOil: any; private nodes: SkinNodes;
  constructor(p: SkinParams & { map?: THREE.Texture | null; color?: THREE.ColorRepresentation; roughness?: number; baked?: boolean } = {}) {
    super(); this.uMelanin = uniform(p.melanin ?? .5); this.uDetail = uniform(p.detail ?? 1); this.uVeins = uniform(p.veins ?? 1); this.uTranslucency = uniform(p.translucency ?? 1); this.uOil = uniform(p.oil ?? 1); const baked = p.baked !== false, sk = varying(baked ? attribute('aSk', 'vec4') : T.vec4(.09, 0, 0, 0)), rg = varying(baked ? attribute('aRegion', 'vec3') : vec3(0)), m = this.uMelanin, base = p.baseMelanin ?? .5, dist = length(positionView), mask = rg.z.oneMinus();
    const near = smoothstep(.7, 2.6, dist).oneMinus().mul(this.uDetail), close = smoothstep(.45, 1.7, dist).oneMinus().mul(this.uDetail).mul(rg.x), tex = p.map ? texture(p.map, uv()).rgb : uniform(new THREE.Color(p.color ?? '#b98263'));
    const v = Fn(() => { const r = float(0).toVar(); T.If(near.greaterThan(.01), () => { const bk = rg.x.mul(smoothstep(-.35, .25, sk.w).oneMinus()).mul(smoothstep(.02, .16, sk.y)).mul(smoothstep(.44, .62, sk.y).oneMinus()); r.assign(max(vein(vec2(sk.z.mul(2.6), sk.y.mul(3.4))).mul(bk), vein(vec2(sk.z.mul(46), sk.y.mul(11)).add(3)).mul(rg.y).mul(rg.x.oneMinus()).mul(.7)).mul(this.uVeins).mul(near).mul(m.mul(.72).oneMinus())); }); return r; })();
    const pad = smoothstep(.80, .86, sk.y).mul(smoothstep(.05, .45, sk.w)), f = sk.z.mul(2.15), q = vec2(fract(f).sub(.5).mul(.017), sk.y.sub(.925).mul(.175)), ph = length(q.mul(vec2(1, .62)).add(vec2(sin(q.y.mul(900)).mul(.0008), .0022))).mul(12566).add(noise2(q.mul(700).add(floor(f).mul(9))).mul(2.4)), ridge = sin(ph).mul(pad).mul(smoothstep(1.1, 2.6, fwidth(ph)).oneMinus()).mul(close);
    const pp = sk.yz, crease = max(line(pp.x.sub(float(.47).sub(pp.y.mul(.05)).sub(pp.y.mul(pp.y).mul(.05))), .012), max(line(pp.x.sub(float(.38).sub(pp.y.mul(.02)).add(pp.y.negate().max(0).mul(.09))), .012), line(length(pp.sub(vec2(.10, .95))).sub(.62), .014).mul(T.step(pp.x, .46)))).mul(smoothstep(.1, .5, sk.w)).mul(close);
    const mel = exp(m.sub(base).negate().mul(vec3(...SIGMA))), palm = rg.x.mul(smoothstep(-.1, .6, sk.w)); let c: any = tex.mul(mix(vec3(1), mel, mask)); c = c.mul(mix(vec3(1), mix(vec3(1), vec3(1.55, 1.30, 1.22), clamp(m.mul(1.3).sub(.2), 0, 1)), palm.mul(.75))); c = mix(c, c.mul(vec3(.62, .90, .84)), v.mul(.55)); c = c.mul(crease.mul(.20).oneMinus()); this.colorNode = c;
    this.roughnessNode = float(p.roughness ?? .52).sub(m.sub(.5).mul(.05)).clamp(.2, 1); const height = v.mul(.00035).add(ridge.mul(.000035)).sub(crease.mul(.0005));
    // the slope of that height, taken in screen space
    this.normalNode = Fn(() => { const N = T.normalView, dx = T.dFdx(positionView), dy = T.dFdy(positionView), r1 = T.cross(dy, N), r2 = T.cross(N, dx), d = dot(dx, r1); return abs(d).mul(N).sub(T.sign(d).mul(T.dFdx(height).mul(r1).add(T.dFdy(height).mul(r2)))).normalize(); })();
    this.nodes = { melanin: m, oil: this.uOil, translucency: this.uTranslucency, thickness: sk.x, scatter: vec3(1, m.mul(-.16).add(.34), m.mul(-.13).add(.20)), mask };
  }
  setupLightingModel(): any { return new SkinLighting(this.nodes, this.useSheen as boolean); }
}
void diffuseColor;
export const createSkinNodeMaterial = (p: ConstructorParameters<typeof SkinNodeMaterial>[0] = {}): THREE.Material => new SkinNodeMaterial(p) as unknown as THREE.Material;
