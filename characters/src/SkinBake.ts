/**
 * SkinBake: data that every character needs once, worked out from the mesh itself when it loads. No extra textures are downloaded.
 *   aSk     vec4  x = thickness in metres (how far light travels to the other side), yzw = coordinates inside the region
 *   aRegion vec3  weights: hand, vein area (forearm + neck), eye
 * Region coordinates: hands: along the fingers 0..1, across -1..1 (thumb is +1), how much the surface faces the palm -1..1;
 * eyes: position on a unit eyeball, z forward; forearm and neck: metres along and around.
 */
import * as THREE from 'three';

export interface HandFrame { /** object space -> hand bone space */ toHand: THREE.Matrix4; fingers: THREE.Vector3; thumb: THREE.Vector3; palm: THREE.Vector3; length: number; width: number; vertices: number[] }
export interface SkinBakeResult { left?: HandFrame; right?: HandFrame; seconds: number }
export interface SkinBakeOptions { hands?: [string, string]; eyes?: string[]; forearms?: string[]; neck?: string[]; /** direction the face looks in bind space */ forward?: THREE.Vector3; maxThickness?: number }

const V = () => new THREE.Vector3();
const read = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number, v: THREE.Vector3) => v.fromBufferAttribute(a, i);

/** weight of one bone on one vertex */
export function boneWeight(g: THREE.BufferGeometry, i: number, bone: number): number { const s = g.attributes.skinIndex, w = g.attributes.skinWeight; let t = 0; for (let k = 0; k < 4; k++) if (s.getComponent(i, k) === bone) t += w.getComponent(i, k); return t; }

export function handFrame(mesh: THREE.SkinnedMesh, bone: string): HandFrame | undefined {
  const g = mesh.geometry, B = mesh.skeleton.bones, h = B.findIndex(b => b.name === bone); if (h < 0) return; const M = mesh.skeleton.boneInverses[h].clone().multiply(mesh.bindMatrix), scale = V().setFromMatrixScale(M).x || 1, L: [number, THREE.Vector3][] = [], F = V(), a = V();
  for (let i = 0; i < g.attributes.position.count; i++) if (boneWeight(g, i, h) > .6) { const p = read(g.attributes.position, i, V()).applyMatrix4(M); L.push([i, p]); F.add(p); } if (L.length < 20) return; F.normalize();
  let len = 0, far = 0; const T = V(); for (const [, p] of L) len = Math.max(len, p.dot(F)); for (const [, p] of L) { const f = p.dot(F); if (f > len * .72) continue; a.copy(p).addScaledVector(F, -f); if (a.length() > far) { far = a.length(); T.copy(a); } } T.normalize(); const X = V().crossVectors(T, F).normalize();
  // fingers always hang a little towards the palm, which tells the palm from the back of the hand
  let tip = 0, base = 0, nt = 0, nb = 0; for (const [, p] of L) { const f = p.dot(F) / len; if (f > .8) { tip += p.dot(X); nt++; } else if (f > .25 && f < .5) { base += p.dot(X); nb++; } } const palm = X.multiplyScalar(tip / (nt || 1) - base / (nb || 1) >= 0 ? 1 : -1);
  return { toHand: M, fingers: F, thumb: T, palm, length: len / scale, width: far / scale, vertices: L.map(e => e[0]) };
}

export function bakeSkin(mesh: THREE.SkinnedMesh, o: SkinBakeOptions = {}): SkinBakeResult {
  const t0 = performance.now(), g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, n = P.count, B = mesh.skeleton.bones, idx = (k: string) => B.findIndex(b => b.name === k), MAX = o.maxThickness ?? .09;
  const sk = new Float32Array(n * 4), rg = new Float32Array(n * 3), p = V(), q = V(), m = V(), w = V(); for (let i = 0; i < n; i++) sk[i * 4] = MAX;
  const out: SkinBakeResult = { seconds: 0 }, thin = new Set<number>(); const [LH, RH] = o.hands ?? ['LeftHand', 'RightHand'];
  for (const [k, name] of [['left', LH], ['right', RH]] as const) { const f = handFrame(mesh, name); if (!f) continue; out[k] = f; const h = idx(name), sc = V().setFromMatrixScale(f.toHand).x || 1, nm = new THREE.Matrix3().getNormalMatrix(f.toHand); for (const i of f.vertices) { read(P, i, p).applyMatrix4(f.toHand).divideScalar(sc); m.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); sk[i * 4 + 1] = p.dot(f.fingers) / f.length; sk[i * 4 + 2] = p.dot(f.thumb) / f.width; sk[i * 4 + 3] = m.dot(f.palm); rg[i * 3] = boneWeight(g, i, h); thin.add(i); } }
  const zone = (names: string[], heads: boolean) => { for (const name of names) { const b = idx(name); if (b < 0) continue; const M = mesh.skeleton.boneInverses[b].clone().multiply(mesh.bindMatrix), sc = V().setFromMatrixScale(M).x || 1; for (let i = 0; i < n; i++) { const wt = boneWeight(g, i, b); if (wt < .3 || rg[i * 3] > .5) continue; read(P, i, p).applyMatrix4(M).divideScalar(sc); rg[i * 3 + 1] = wt; sk[i * 4 + 1] = p.y; sk[i * 4 + 2] = Math.atan2(p.z, p.x) * .045; if (heads) thin.add(i); } } };
  zone(o.forearms ?? ['LeftForeArm', 'RightForeArm'], false); zone(o.neck ?? ['Neck'], true); const hd = idx('Head'); if (hd >= 0) for (let i = 0; i < n; i++) if (boneWeight(g, i, hd) > .5) thin.add(i);
  const F = (o.forward ?? new THREE.Vector3(0, 0, 1)).clone().normalize(), U = new THREE.Vector3(0, 1, 0), X = V().crossVectors(U, F).normalize(), Y = V().crossVectors(F, X);
  for (const name of o.eyes ?? ['LeftEye', 'RightEye']) { const b = idx(name); if (b < 0) continue; const L: number[] = []; for (let i = 0; i < n; i++) if (boneWeight(g, i, b) > .5) L.push(i); if (L.length < 12) continue; const lo = V().setScalar(1e9), hi = V().setScalar(-1e9); for (const i of L) { read(P, i, p).applyMatrix4(mesh.bindMatrix); lo.min(p); hi.max(p); }
    // the eyeball may be only its front half: the radius comes from its width, the centre lies one radius behind its foremost point
    const c = lo.clone().add(hi).multiplyScalar(.5), r = Math.max(hi.x - lo.x, hi.y - lo.y) / 2, front = Math.max(hi.dot(F), lo.dot(F)); c.addScaledVector(F, front - r - c.dot(F)); for (const i of L) { read(P, i, p).applyMatrix4(mesh.bindMatrix).sub(c).divideScalar(r); sk[i * 4 + 1] = p.dot(X); sk[i * 4 + 2] = p.dot(Y); sk[i * 4 + 3] = p.dot(F); rg[i * 3 + 2] = 1; thin.delete(i); } }
  // thickness: from each point straight in, the nearest skin that faces the other way
  const S = .012, grid = new Map<number, number[]>(), key = (x: number, y: number, z: number) => (Math.floor(x / S) + 512) * 1048576 + (Math.floor(y / S) + 512) * 1024 + Math.floor(z / S) + 512, W: THREE.Vector3[] = [], NW: THREE.Vector3[] = [], nm = new THREE.Matrix3().getNormalMatrix(mesh.bindMatrix);
  for (const i of thin) { W[i] = read(P, i, V()).applyMatrix4(mesh.bindMatrix); NW[i] = V().fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); const k = key(W[i].x, W[i].y, W[i].z); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); }
  for (const i of thin) { let best = MAX; for (let d = .004; d < best; d += S * .75) { q.copy(W[i]).addScaledVector(NW[i], -d); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const L = grid.get(key(q.x + a * S, q.y + b * S, q.z + c * S)); if (L) for (const j of L) { if (NW[i].dot(NW[j]) > -.25) continue; w.copy(W[j]).sub(W[i]); const t = -w.dot(NW[i]); if (t < .0015 || t > best) continue; if (w.addScaledVector(NW[i], t).lengthSq() < .00012) best = t; } } } sk[i * 4] = best; }
  g.setAttribute('aSk', new THREE.BufferAttribute(sk, 4)); g.setAttribute('aRegion', new THREE.BufferAttribute(rg, 3)); out.seconds = (performance.now() - t0) / 1000; return out;
}
