// Scanned and photo-textured furniture from Poly Haven (public domain, CC0). Rooms are built at once from simple shapes; the real pieces
// arrive a moment later and take the place of the shapes they stand for.
import * as THREE from 'three';
const C = new Map(); let load = null, small = true;
export const setup = (f, lv) => { load = f; small = lv < 2; };
const get = k => { if (!C.has(k)) C.set(k, load(`assets/ph_${k}${small ? '_s' : ''}.glb`).then(s => { const L = []; s.updateMatrixWorld(true); s.traverse(o => { if (o.isMesh) { const m = o.material; m.envMapIntensity = .5; if (m.map) m.map.anisotropy = 8; L.push([o.geometry, m, o.matrixWorld.clone()]); } }); return L; }).catch(e => { console.warn('furniture', k, e.message); C.delete(k); return null; })); return C.get(k); };
// L: [name, x, y, z, turn, size, shapes it replaces]
export function furnish(group, L) { if (!load) return; for (const [k, x, y, z, a = 0, s = 1, swap] of L) get(k).then(P => { if (!P || group.userData.gone) return; const g = new THREE.Group(); for (const [ge, m, mx] of P) { const e = new THREE.Mesh(ge, m); e.applyMatrix4(mx); e.userData.keep = 1; e.castShadow = e.receiveShadow = true; e.layers.enable(1); g.add(e); } g.position.set(x, y, z); g.rotation.y = a; Array.isArray(s) ? g.scale.set(...s) : g.scale.setScalar(s); group.add(g); if (swap) for (const m of swap) m.visible = false; }); }
