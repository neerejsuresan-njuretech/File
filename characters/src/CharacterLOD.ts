/**
 * CharacterLOD: who gets what. Everything costly is asked for here, so a crowded street costs the same as an empty one.
 *   tier 0  the player, cut scenes, a face you are talking to: prints, veins, translucency, layered eyes, correctives, grips, live cloth
 *   tier 1  people a few steps away: skin and eyes without prints, correctives, cloth from a small budget
 *   tier 2  across the road: ordinary PBR, cloth carried stiffly
 *   tier 3  crowds: baked animation, no per-person work
 */
import type * as THREE from 'three';
export type Tier = 0 | 1 | 2 | 3;
export interface Features { prints: boolean; veins: boolean; translucency: boolean; eyes: boolean; correctives: boolean; selfCollision: boolean; cloth: 'live' | 'carried' | 'none'; /** seconds between animation updates */ animate: number }
export const FEATURES: Record<Tier, Features> = { 0: { prints: true, veins: true, translucency: true, eyes: true, correctives: true, selfCollision: true, cloth: 'live', animate: 0 }, 1: { prints: false, veins: true, translucency: true, eyes: true, correctives: true, selfCollision: true, cloth: 'live', animate: 0 }, 2: { prints: false, veins: false, translucency: false, eyes: false, correctives: false, selfCollision: false, cloth: 'carried', animate: 1 / 30 }, 3: { prints: false, veins: false, translucency: false, eyes: false, correctives: false, selfCollision: false, cloth: 'none', animate: 1 / 12 } };
export interface LODEntry { position: THREE.Vector3; /** the player, or anybody in a cut scene */ hero?: boolean; visible?: () => boolean; onTier?: (tier: Tier, f: Features, before: Tier) => void }
export interface LODBudget { /** metres where tiers 0, 1 and 2 end */ far: [number, number, number]; /** how many may hold tiers 0 and 1 at once */ slots: [number, number]; cloth: number }
/** by the game's graphics setting: phone, low, high, best */
export const BUDGETS: LODBudget[] = [{ far: [1.6, 4, 16], slots: [1, 2], cloth: 1 }, { far: [2.4, 7, 24], slots: [2, 4], cloth: 1 }, { far: [3.2, 11, 34], slots: [3, 8], cloth: 3 }, { far: [4.5, 16, 50], slots: [4, 14], cloth: 5 }];
interface Slot { e: LODEntry; tier: Tier; d: number; cloth: boolean }
export class CharacterLOD {
  private list = new Map<LODEntry, Slot>(); private t = 0; cost = 1;
  constructor(public budget: LODBudget = BUDGETS[2]) { }
  add(e: LODEntry): () => void { this.list.set(e, { e, tier: 3, d: 1e9, cloth: false }); return () => { this.list.delete(e); }; }
  tier(e: LODEntry): Tier { return this.list.get(e)?.tier ?? 3; }
  mayDrape(e: LODEntry): boolean { return !!this.list.get(e)?.cloth; }
  /** frameMs lets the budget shrink when the frame runs late and grow back slowly when there is time to spare */
  update(camera: THREE.Camera, dt: number, frameMs?: number): void {
    if (frameMs) this.cost = Math.max(.35, Math.min(1, this.cost + (frameMs > 18 ? -.5 : frameMs < 15.5 ? .08 : 0) * dt)); if ((this.t -= dt) > 0) return; this.t = .12; const c = camera.position, [a, b, f] = this.budget.far, L = [...this.list.values()]; for (const s of L) s.d = s.e.visible && !s.e.visible() ? 1e9 : s.e.position.distanceTo(c); L.sort((p, q) => (q.e.hero ? 1 : 0) - (p.e.hero ? 1 : 0) || p.d - q.d); let n0 = 0, n1 = 0, nc = 0; const m0 = Math.max(1, Math.round(this.budget.slots[0] * this.cost)), m1 = Math.round(this.budget.slots[1] * this.cost), mc = Math.max(1, Math.round(this.budget.cloth * this.cost));
    for (const s of L) { const k = (edge: number, held: boolean) => s.d < edge * (held ? 1.12 : 1); let t: Tier = k(f, s.tier <= 2) ? 2 : 3; if ((s.e.hero ? k(a * 2.2, s.tier === 0) : k(a, s.tier === 0)) && n0 < m0) { t = 0; n0++; } else if (k(b, s.tier <= 1) && n1 < m1) { t = 1; n1++; } s.cloth = t < 2 && nc < mc && (nc++, true); if (t !== s.tier) { const o = s.tier; s.tier = t; s.e.onTier?.(t, FEATURES[t], o); } }
  }
}
