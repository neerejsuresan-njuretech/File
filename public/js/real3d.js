// Real buildings rebuilt from photographs (tools/photo3d). assets/real/index.json: [{ file, lat, lon, turn, r, by }]
// turn: which way its front looks, in degrees from north, clockwise; r: metres round it kept free of made-up buildings.
import * as THREE from 'three';
export class Real3D {
  constructor(load) { this.load = load; this.T = null; }
  place(T) {
    if (this.T === T || T.photo || T.jail) return; this.T = T; const L = T.real?.A?.scans; if (!L?.length) return;
    for (const s of L) this.load('assets/real/' + s.file).then(o => { if (this.T !== T) return; const a = Math.PI - s.turn * Math.PI / 180, y = T.surface(s.x, s.z); o.position.set(s.x, y, s.z); o.rotation.y = a; o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.layers.enable(1); m.material = new THREE.MeshStandardMaterial({ vertexColors: true, map: m.material.map || null, roughness: .88, envMapIntensity: .5, side: THREE.DoubleSide }); }); T.group.add(o); o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o); T.boxes.push({ x0: b.min.x + .3, x1: b.max.x - .3, z0: b.min.z + .3, z1: b.max.z - .3, y0: y, y1: b.max.y }); this.last = o; }).catch(e => console.warn('real building', s.file, e));
  }
}
