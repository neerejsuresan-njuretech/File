// Real players on the same page: names, looks, chat, waves, gifts and shared rides. Everything travels as "presence", which each viewer
// may set only for themselves. Whatever arrives from other players is checked before use and shown only as plain text.
import * as THREE from 'three';
import { clamp, damp, angDiff } from './util.js';
const num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : 0, txt = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, n) : '';
const MOVES = { wave: 2.6, jump: 1.1, talk: 2.6, punchL: .5, punchR: .5, kick: .85, bat: .6, shot: .3, hit: .4, fall: 3 }, POSES = new Set(['sit', 'guard', 'block', 'aim', 'handsup', 'cuff']);
const LOOKS = ['m3', 'm1', 'f1', 'f3', 'm2', 'f2', 'hero', 'm6', 'm7', 'm8', 'm9', 'f4', 'f5', 'f7']; const HEX = /^#[0-9a-f]{6}$/i;
export { LOOKS, txt };
export class Players {
  constructor(g) { this.g = g; this.map = new Map(); this.all = new Map(); this.muted = new Set(); this.room = null; this.me = null; this.t = 0; this.out = {}; this.gift = new Map(); this.seq = 1 + Math.floor(Math.random() * 1e6); }
  get size() { return this.map.size; }
  list() { return [...this.map.values()]; }
  async start() { try { this.room = await window.claude?.use?.('room'); } catch { } if (!this.room) return; this.room.onPeers(({ peers }) => this.sync(peers), () => { }); }
  sync(L) {
    const g = this.g, seen = new Set(); this.all.clear();
    for (const p of L) {
      if (p.sameTab) { this.me = p.peer; continue; } if (p.kind !== 'viewer') continue; const d = p.presence?.tc; if (!d || typeof d !== 'object') continue; const id = String(p.peer), name = txt(d.n, 16) || 'Guest', town = txt(d.t, 40), photo = txt(d.p, 24) || null; this.all.set(id, { id, name, town, photo, away: typeof d.x !== 'number' });
      if (town !== g.town() || photo !== g.photo()) continue; seen.add(id); let r = this.map.get(id); const type = typeof d.c === 'string' && Object.hasOwn(g.fleet.T, d.c) ? d.c : null, look = LOOKS[num(d.k, 0, LOOKS.length - 1) | 0] || 'm3', dye = typeof d.d === 'string' && HEX.test(d.d) ? d.d : '#ffffff';
      if (!r) { r = { id, x: num(d.x, -400, 400), z: num(d.z, -450, 450), y: 0, h: num(d.h, -1e4, 1e4), s: 0, m0: d.m?.[0], e0: d.e?.[0], g0: null, act: 0 }; this.map.set(id, r); g.note(`${name} is here`); }
      r.name = name; { const b = JSON.stringify(d.b ?? 0).slice(0, 400); if (b !== r.b0) { r.b0 = b; r.shops = g.cleanShops(d.b); g.shopsSeen(); } } if (r.look !== look) { if (r.body) this.drop(r); r.look = look; r.body = g.cast.make(g.cast.src[look] ? look : 'm1', dye); g.scene.add(r.body.root); } r.body.mesh.material.userData.dye.value.set(dye); r.tx = num(d.x, -400, 400); r.tz = num(d.z, -450, 450); r.th = num(d.h, -1e4, 1e4); r.s = num(d.s, 0, 60); r.sit = d.a === 'sit'; r.ride = txt(d.r, 80) || null;
      if (r.type !== type) { if (r.car) g.fleet.remove(r.car); r.type = type; if (typeof d.y === 'string' && type) g.shared.place([d.y]); r.car = type ? g.fleet.add(type, r.x, r.z, r.th, { taken: 1, peer: id, ...(typeof d.cc === 'string' && HEX.test(d.cc) ? { color: d.cc } : {}) }) : null; if (r.car) r.car.rider = null; } r.u = num(d.u, 0, 60); r.horn = d.hn === 1; if (r.car && Array.isArray(d.q)) g.bent(r.car, d.q, num(d.tp, -3.2, 3.2)); else if (r.car && (d.tp || r.car.tipTo)) g.bent(r.car, null, num(d.tp, -3.2, 3.2)); const mute = this.muted.has(id);
      if (Array.isArray(d.m) && d.m[0] !== r.m0) { r.m0 = d.m[0]; const s = txt(d.m[1], 140); if (s && !mute) { g.chat(name, s); g.say(r, s, 3 + s.length * .05); } }
      if (Array.isArray(d.e) && d.e[0] !== r.e0) { r.e0 = d.e[0]; if (!mute && Object.hasOwn(MOVES, d.e[1])) { r.emo = d.e[1]; r.act = MOVES[r.emo]; if (r.act < 1 || r.emo === 'fall') r.body.once(r.emo, 1.1, .08); } }
      r.pvp = d.v === 1; r.pose = typeof d.a === 'string' && POSES.has(d.a) ? d.a : null; const wp = [null, 'bat', 'gun'][num(d.w, 0, 2) | 0]; if (!r.car) g.arm(r.body, wp);
      if (Array.isArray(d.h) && d.h[0] !== r.h0) { const first = r.h0 === undefined; r.h0 = d.h[0]; if (!first && d.h[1] === this.me && g.S.pvp && r.pvp && !mute && Number.isInteger(d.h[2]) && d.h[2] > 0 && d.h[2] <= 60 && d.h[3] == null && Math.hypot(r.tx - g.P.x, r.tz - g.P.z) < (d.h[2] === 40 ? 60 : 4)) g.struck(d.h[2], r, d.h[2] === 40 ? 'gun' : 'hit'); if (!first && d.h[1] === this.me && Number.isFinite(d.h[3]) && Number.isInteger(d.h[2]) && d.h[2] > 0 && d.h[2] <= 60) g.copHit(d.h[3], d.h[2], r); } else if (!Array.isArray(d.h)) r.h0 = null;
      g.shared.apply(id, name, d.z2);
      if (Array.isArray(d.g) && d.g[0] !== r.g0 && d.g[1] === this.me) { r.g0 = d.g[0]; const a = Number.isInteger(d.g[2]) && d.g[2] <= 500 ? d.g[2] : 0, k = this.gift.get(id) || 0; if (a > 0 && k + a <= 2000 && !mute) { this.gift.set(id, k + a); g.got(a, name); } }
    }
    for (const [k, r] of this.map) if (!seen.has(k)) { this.drop(r); if (r.car) g.fleet.remove(r.car); this.map.delete(k); g.shared.leave(k); if (g.P.ride === k) g.getDown('Your ride has gone'); }
  }
  drop(r) { r.blow?.stop(); r.blow = null; if (!r.body) return; this.g.scene.remove(r.body.root); r.body.mesh.material.dispose(); r.body.mesh.skeleton.dispose(); r.body = null; }
  clear() { for (const [, r] of this.map) { this.drop(r); if (r.car) this.g.fleet.remove(r.car); } this.map.clear(); }
  near(x, z, d) { let b = null; for (const r of this.map.values()) { const o = r.car || r, k = Math.hypot(o.x - x, o.z - z) - (r.car ? r.car.W * .6 : 0); if (k < d) { d = k; b = r; } } return b; }
  carOf(id) { return id === this.me ? this.g.P.car : this.map.get(id)?.car; }
  // seat somebody in or on a vehicle; false when they sit out of sight inside
  static seat(b, v, D, M) { if (!v || !['auto', 'scooter', 'bike'].includes(v.type)) return false; const p = v.type === 'auto' ? [.05, .27, -.52] : v.type === 'bike' ? [0, .06, -.62] : [0, .04, -.55]; b.play(v.type === 'auto' ? 'sit' : 'ride', .1); D.position.set(v.x, v.y, v.z); D.rotation.set(v.pitch, v.h, v.roll, 'YXZ'); D.scale.set(1, 1, 1); D.updateMatrix(); M.makeTranslation(...p).premultiply(D.matrix).decompose(b.root.position, b.root.quaternion, b.root.scale); return true; }
  send(k, v) { this.out[k] = [++this.seq, ...[].concat(v)]; this.t = 0; }
  tick(dt, D, M) {
    const g = this.g; for (const r of this.map.values()) { r.x = damp(r.x, r.tx, 8, dt); r.z = damp(r.z, r.tz, 8, dt); r.h += angDiff(r.h, r.th) * Math.min(1, dt * 8); const b = r.body; r.act = Math.max(0, r.act - dt); b.mixer.update(dt); const v = r.ride && this.carOf(r.ride);
      if (r.car) { Object.assign(r.car, { x: r.x, z: r.z, h: r.h, v: r.s, y: g.surface(r.x, r.z) }); r.car.wr += r.s * dt * 3; const open = ['auto', 'scooter', 'bike'].includes(r.type); b.root.visible = open; if (open) { const s = g.fleet.meta[r.type].driver, c = r.car; b.play('ride', .1); D.position.set(c.x, c.y, c.z); D.rotation.set(0, c.h, 0, 'YXZ'); D.scale.set(1, 1, 1); D.updateMatrix(); M.makeTranslation(...s).premultiply(D.matrix).decompose(b.root.position, b.root.quaternion, b.root.scale); } }
      else if (v) { r.x = r.tx = v.x; r.z = r.tz = v.z; b.root.visible = Players.seat(b, v, D, M); }
      else { b.root.visible = true; b.root.scale.setScalar(1); b.root.rotation.set(0, 0, 0); b.x = r.x; b.z = r.z; b.y = r.y = r.u || g.surface(r.x, r.z); b.h = r.h; if (r.act > 0) { if (MOVES[r.emo] >= 1 && r.emo !== 'fall') b.play(r.emo, .15); } else if (r.pose && r.pose !== 'sit') { const l = r.s > 2.6 ? '_run' : r.s > .3 ? '_walk' : ''; b.play(r.pose + l, .15, l ? Math.max(.7, r.s / (r.s > 2.6 ? 3.7 : 1.3)) : 1); } else if (r.sit) b.play('sit', .3); else if (r.s > 2.4) b.play('run', .2, r.s / 3.7); else b.play(r.s > .3 ? 'walk' : 'idle', .2, Math.max(1, r.s / 1.3)); b.place(); } }
    this.t -= dt; if (!this.room || !g.started() || this.t > 0) return; const P = g.P, o = P.car || P, S = g.S, m = { x: +o.x.toFixed(2), z: +o.z.toFixed(2), h: +(P.car ? P.car.h : P.h).toFixed(2), s: +Math.abs(o.v || 0).toFixed(1), c: P.car?.type ?? null, y: P.car?.vid ?? null, u: g.up(), q: P.car ? g.dents(P.car) : 0, hn: g.horn() ? 1 : 0, tp: P.car?.tip ? +P.car.tip.toFixed(2) : 0, cc: P.car?.color ?? null, t: g.town(), p: g.photo(), n: g.name(), k: Math.max(0, LOOKS.indexOf(S.look)), b: g.shops(), d: S.dye || '#ffffff', a: P.sit ? 'sit' : g.pose(), w: g.weapon(), v: S.pvp ? 1 : 0, h: this.out.h ?? null, r: P.ride || null, m: this.out.m ?? null, e: this.out.e ?? null, g: this.out.g ?? null, z2: g.shared.build() }; const key = JSON.stringify(m); this.t = m.z2 ? .17 : .12; if (key === this.key && (this.idle = (this.idle || 0) + .12) < 6) return; this.key = key; this.idle = 0; this.room.presence({ tc: m }).catch(() => { this.t = 1.5; });
  }
}
