// Effekseer (github.com/effekseer/Effekseer, MIT) for the big moments: a vehicle blowing up, hard metal on metal, fireworks, a bolt of lightning.
// It draws into the same picture as three.js, right after the last thing in the scene, so walls hide it as they should.
import * as THREE from 'three';
const NAMES = { boom: 1, spark: 1, works: 1, bolt: 1 };
export class Efk {
  constructor(g) { this.g = g; this.on = false; this.live = []; this.fx = {}; this.last = {}; const m = this.hook = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, -9999, 0, 0, -9999, 0, 0, -9999, 0], 3)), new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false, depthTest: false })); m.frustumCulled = false; m.renderOrder = 1e6; m.visible = false; m.userData.keep = 1; m.onAfterRender = (r, s, c) => { if (c === this.g.cam) this.draw(c); }; g.scene.add(m); this.P = new Float32Array(16); this.V = new Float32Array(16); }
  async load() {
    if (this.on || this.bad || this.busy) return; this.busy = 1; try {
      await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'lib/efk/effekseer.min.js'; s.onload = r; s.onerror = () => j(Error('script')); document.head.append(s); }); await new Promise((r, j) => effekseer.initRuntime('lib/efk/effekseer.wasm', r, () => j(Error('wasm')))); const c = effekseer.createContext(), n = [600, 1200, 2400, 4000][this.g.level]; c.init(this.g.renderer.getContext(), { instanceMaxCount: n, squareMaxCount: n * 2 }); this.c = c; await Promise.all(Object.keys(NAMES).map(k => new Promise(r => { const e = c.loadEffect(`lib/efk/${k}.efk`, 1, () => { this.fx[k] = e; r(); }, () => r()); setTimeout(r, 15000); }))); this.g.renderer.resetState(); this.on = true;
    } catch (e) { this.bad = e.message; console.warn('Effekseer is not available here:', e.message); }
  }
  play(k, x, y, z, s = 1, t = 6) { const e = this.fx[k], g = this.g; if (!this.on || !e || Math.hypot(x - g.P.x, z - g.P.z) > (k === 'bolt' ? 400 : 160)) return null; const now = performance.now(); if (k === 'spark' && now - (this.last[k] || 0) < 120 || this.live.length > [4, 7, 12, 18][g.level]) return null; this.last[k] = now; const h = this.c.play(e, x, y, z); if (!h) return null; h.setScale(s, s, s); this.live.push({ h, t }); this.hook.visible = true; return h; }
  step(dt) { if (!this.live.length) return; for (let i = this.live.length - 1; i >= 0; i--) { const l = this.live[i]; l.t -= dt; if (l.t <= 0) l.h.stop(); if (!l.h.exists || l.t < -3) this.live.splice(i, 1); } this.dt = (this.dt || 0) + dt; if (!this.live.length) { this.c.stopAll(); this.hook.visible = false; } }
  draw(c) { const E = this.c; E.update(Math.min(6, (this.dt || 0) * 60)); this.dt = 0; this.P.set(c.projectionMatrix.elements); this.V.set(c.matrixWorldInverse.elements); E.setProjectionMatrix(this.P); E.setCameraMatrix(this.V); E.draw(); }
}
