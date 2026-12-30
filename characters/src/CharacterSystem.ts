/** CharacterSystem: ties the parts together for one scene. A game with its own person class can use the parts directly instead (see INTEGRATION.md). */
import * as THREE from 'three';
import { bakeSkin, type SkinBakeResult } from './SkinBake';
import { createSkinMaterial, type SkinUniforms } from './SkinMaterial';
import { eyeChunks, eyeUniforms, Pupil, type EyeUniforms } from './EyeMaterial';
import { CharacterLOD, BUDGETS, FEATURES, type LODEntry, type Tier } from './CharacterLOD';
import { bakeCorrectives, CorrectiveDriver, BodyCapsules, type Joint } from './CharacterRig';
import type { ClothSolver, ClothMesh } from './ClothSolver';
export interface CharacterOptions { hero?: boolean; melanin?: number; iris?: THREE.ColorRepresentation; joints?: Joint[]; map?: THREE.Texture; cloth?: { solver: ClothSolver; mesh: ClothMesh; pins: () => void }[] }
const baked = new WeakMap<THREE.BufferGeometry, { skin: SkinBakeResult; fix: ReturnType<typeof bakeCorrectives> }>();
export class Character implements LODEntry {
  readonly position = new THREE.Vector3(); readonly capsules: BodyCapsules; readonly skin: SkinUniforms; readonly eye: EyeUniforms; readonly driver: CorrectiveDriver; readonly pupil = new Pupil(); hero: boolean; tier: Tier = 3; private off: () => void; private old: THREE.Material | THREE.Material[]; private was = new THREE.Matrix4();
  constructor(readonly sys: CharacterSystem, readonly root: THREE.Object3D, readonly mesh: THREE.SkinnedMesh, readonly o: CharacterOptions) {
    let b = baked.get(mesh.geometry); if (!b) { const skin = bakeSkin(mesh); b = { skin, fix: bakeCorrectives(mesh, o.joints ?? [], skin) }; baked.set(mesh.geometry, b); } this.driver = CorrectiveDriver.for(mesh, b.fix); this.capsules = new BodyCapsules(root); this.hero = !!o.hero; const src = mesh.material as THREE.MeshStandardMaterial, m = createSkinMaterial({ map: o.map ?? src.map, normalMap: src.normalMap, melanin: o.melanin }); this.skin = m.skin; this.eye = eyeUniforms({ iris: o.iris, seed: mesh.id % 97 });
    const skin = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { skin.call(m, s, r); Object.assign(s.uniforms, this.eye); const c = eyeChunks; s.vertexShader = c.axes() + s.vertexShader.replace('#include <common>', '#include <common>\n' + c.vertexPars).replace('#include <project_vertex>', c.vertexMain + '\n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + c.pars).replace('#include <color_fragment>', '#include <color_fragment>\n' + c.albedo('vRg.z')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.08,vRg.z*uEyeOn);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + c.light('vRg.z')); }; m.customProgramCacheKey = () => 'tc-person';
    this.old = mesh.material; mesh.material = m; this.off = sys.lod.add(this); this.onTier(3);
  }
  visible = (): boolean => this.root.visible;
  onTier = (t: Tier): void => { this.tier = t; const f = FEATURES[t]; this.skin.uSkinDetail.value = f.prints ? 1 : f.veins ? .6 : 0; this.skin.uVeins.value = f.veins ? 1 : 0; this.skin.uTrans.value = f.translucency ? 1 : 0; this.eye.uEyeOn.value = f.eyes ? 1 : 0; if (!f.correctives) this.driver.update(false); };
  set(p: { melanin?: number; iris?: THREE.ColorRepresentation }): void { if (p.melanin != null) this.skin.uMelanin.value = p.melanin; if (p.iris != null) this.eye.uIris.value.set(p.iris); }
  tick(dt: number, light: number, wind: THREE.Vector3): void { this.root.getWorldPosition(this.position); const f = FEATURES[this.tier]; if (f.eyes) this.eye.uPupil.value = this.pupil.update(dt, light); if (f.correctives) this.driver.update(); if (this.o.cloth?.length) { this.capsules.update(); for (const c of this.o.cloth) { c.mesh.visible = f.cloth !== 'none' && this.root.visible; if (!c.mesh.visible) continue; c.pins(); if (f.cloth === 'live' && this.sys.lod.mayDrape(this)) { c.solver.capsules = this.capsules.capsules; c.solver.wind.copy(wind); c.solver.step(dt); } else c.solver.carry(new THREE.Matrix4().multiplyMatrices(this.root.matrixWorld, this.was.clone().invert())); c.mesh.sync(); } } this.was.copy(this.root.matrixWorld); }
  dispose(): void { this.off(); this.sys.drop(this); (this.mesh.material as THREE.Material).dispose(); this.mesh.material = this.old; for (const c of this.o.cloth ?? []) c.mesh.dispose(); }
}
export class CharacterSystem {
  readonly lod: CharacterLOD; readonly wind = new THREE.Vector3(); /** 0 dark .. 1 bright day, for the pupils */ light = .6; private all = new Set<Character>();
  constructor(readonly scene: THREE.Scene, readonly camera: THREE.Camera, quality = 2) { this.lod = new CharacterLOD(BUDGETS[quality]); }
  setQuality(q: number): void { this.lod.budget = BUDGETS[q]; }
  add(root: THREE.Object3D, o: CharacterOptions = {}): Character { let mesh: THREE.SkinnedMesh | undefined; root.traverse(c => { if ((c as THREE.SkinnedMesh).isSkinnedMesh && !mesh) mesh = c as THREE.SkinnedMesh; }); if (!mesh) throw new Error('CharacterSystem: this object has no skinned mesh'); const c = new Character(this, root, mesh, o); this.all.add(c); for (const k of o.cloth ?? []) this.scene.add(k.mesh); return c; }
  drop(c: Character): void { this.all.delete(c); }
  /** once a frame: after the mixers, before the picture is drawn */
  tick(dt: number, frameMs?: number): void { this.lod.update(this.camera, dt, frameMs); for (const c of this.all) c.tick(dt, this.light, this.wind); }
  dispose(): void { for (const c of [...this.all]) c.dispose(); }
}
