// The box you carry on deliveries and loading jobs: a taped cardboard carton held between both hands.
import * as THREE from 'three';
let face;
function card() {
  if (face) return face; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#a97c4e'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '70,44,20' : '222,184,134'},${Math.random() * .12})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 14, 1); }
  for (let x = 0; x < 256; x += 5) { g.fillStyle = 'rgba(60,36,14,.05)'; g.fillRect(x, 0, 2, 256); }
  g.fillStyle = 'rgba(206,176,128,.75)'; g.fillRect(0, 108, 256, 40); g.strokeStyle = 'rgba(90,60,30,.45)'; g.strokeRect(-1, 108, 258, 40); g.fillStyle = 'rgba(40,24,10,.5)'; g.fillRect(0, 126.5, 256, 1.6);
  g.fillStyle = '#efece2'; g.fillRect(150, 164, 88, 66); g.fillStyle = '#222'; for (let x = 158; x < 228; x += 3) g.fillRect(x, 206, Math.random() * 2.2 + .4, 16); for (const [w, y] of [[58, 172], [44, 181], [66, 190]]) g.fillRect(158, y, w, 3);
  const s = g.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, 'rgba(255,240,210,.08)'); s.addColorStop(1, 'rgba(30,16,4,.28)'); g.fillStyle = s; g.fillRect(0, 0, 256, 256);
  face = new THREE.CanvasTexture(c); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4; return face;
}
const L = new THREE.Vector3(), R = new THREE.Vector3();
export class Parcel {
  constructor(scene) { this.scene = scene; }
  step(hero, on, h) {
    if (!on) { if (this.m) this.m.visible = false; return; }
    if (this.of !== hero.root) { this.of = hero.root; this.l = hero.bone('LeftHand'); this.r = hero.bone('RightHand'); } if (!this.l || !this.r) return;
    this.m ||= (() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: card(), roughness: .88 })); m.castShadow = m.receiveShadow = true; this.scene.add(m); return m; })();
    hero.root.updateMatrixWorld(true); this.l.getWorldPosition(L); this.r.getWorldPosition(R); const w = Math.max(.28, Math.hypot(L.x - R.x, L.z - R.z) - .07), m = this.m;
    m.visible = true; m.scale.set(w, .30, .34); m.position.set((L.x + R.x) / 2 + Math.sin(h) * .06, (L.y + R.y) / 2 + .07, (L.z + R.z) / 2 + Math.cos(h) * .06); m.rotation.set(0, h, 0);
  }
}
