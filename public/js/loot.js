// What people carry stays where they fall: a wallet, a phone, shopping, a key, a weapon. Anybody can bend down and take it, and then it
// is theirs. Each player's game looks after the things that fell on its own watch and tells the others; the first to reach out gets it.
import * as THREE from 'three';
import { clamp } from './util.js';
import { ITEM } from './goods.js';
const hyp = Math.hypot, rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], KINDS = ['cash', 'phone', 'gold', 'item', 'key', 'gun', 'bat', 'goods'], num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : 0;
const SIZE = { cash: [.055, .012, .045], phone: [.037, .006, .078], gold: [.05, .008, .05], item: [.13, .13, .09], key: [.03, .008, .05], gun: [.02, .06, .10], bat: [.04, .03, .4], goods: [.18, .12, .13] };
export class Loot {
  constructor(g) { this.g = g; this.L = []; this.n = 0; this.out = {}; this.seen = new Map(); this.m = {}; this.t = 0; }
  // little models, drawn once and shared
  model(k) {
    if (this.m[k]) return this.m[k]; const M = (c, r = .6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }), G = new THREE.Group(), box = (w, h, d, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); e.position.set(x, y, z); e.castShadow = true; G.add(e); return e; };
    if (k === 'cash') { box(.11, .018, .088, M('#3a2114', .5)); box(.112, .006, .004, M('#c8a26a', .6), 0, 0, .042); const c = document.createElement('canvas'); c.width = 128; c.height = 64; const q = c.getContext('2d'); q.fillStyle = '#b9b39a'; q.fillRect(0, 0, 128, 64); q.strokeStyle = '#6f7a63'; for (let i = 0; i < 9; i++) { q.beginPath(); q.arc(94, 32, 4 + i * 3, 0, 7); q.stroke(); } q.fillStyle = '#4b5a44'; q.font = 'bold 26px sans-serif'; q.fillText('₹', 12, 42); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const n = M('#ffffff', .85, 0, { map: t, side: 2 }); for (const [x, z, a] of [[.05, .03, .3], [-.04, .05, -.5], [.02, -.06, 1.2]]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(.13, .062), n); e.rotation.set(-Math.PI / 2, 0, a); e.position.set(x, .011, z); G.add(e); } }
    else if (k === 'phone') { box(.072, .009, .154, M('#101216', .25, .4)); box(.066, .002, .146, M('#0b2230', .08, .1, { emissive: '#3d8fd0', emissiveIntensity: .5 }), 0, .006, 0); }
    else if (k === 'gold') { const e = new THREE.Mesh(new THREE.TorusGeometry(.045, .0045, 8, 40), M('#f0b63a', .22, 1)); e.rotation.x = Math.PI / 2; e.castShadow = true; G.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(.011, 12, 8), M('#f0b63a', .2, 1)); p.position.z = .05; G.add(p); }
    else if (k === 'item') { const g = new THREE.CylinderGeometry(.10, .125, .24, 14, 3).scale(1, 1, .66), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + Math.sin(i * 7.1) * .06), p.getY(i), p.getZ(i) * (1 + Math.cos(i * 5.3) * .08)); g.computeVertexNormals(); const e = new THREE.Mesh(g, M('#d9d2bd', .8)); e.castShadow = true; G.add(e); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.045, .006, 6, 16, Math.PI), M('#8a5a34', .8)); h.position.set(0, .12, s * .045); G.add(h); } }
    else if (k === 'key') { box(.03, .008, .035, M('#15171a', .4), 0, 0, -.02); box(.008, .004, .045, M('#c9ced2', .3, .9), 0, 0, .02); const r = new THREE.Mesh(new THREE.TorusGeometry(.014, .002, 6, 18), M('#c9ced2', .3, .9)); r.rotation.x = Math.PI / 2; r.position.z = -.045; G.add(r); }
    else if (k === 'gun') { const m = M('#1b1d20', .35, .6); box(.026, .034, .17, m, 0, .02, 0); const h = box(.026, .10, .04, M('#2b2320', .7), 0, -.035, -.055); h.rotation.x = .25; }
    else if (k === 'bat') { box(.09, .04, .5, M('#c9a26a', .7), 0, 0, .12); const h = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .3, 10).rotateX(Math.PI / 2), M('#1d1d20', .9)); h.position.z = -.27; h.castShadow = true; G.add(h); }
    else { box(.36, .22, .26, M('#51442f', .95)); box(.37, .02, .27, M('#b08a4e', .8), 0, .06, 0); box(.02, .226, .27, M('#b08a4e', .8), .08, 0, 0); }
    return this.m[k] = G;
  }
  clear() { const g = this.g; for (const d of [...this.L]) { if (d.mine && !d.of && d.t < 300) (g.S.lost ||= []).push({ at: this.key, k: d.k, v: d.v, x: +d.b.p.x.toFixed(1), z: +d.b.p.z.toFixed(1), w: Date.now() }); this.remove(d); } if (g.S.lost?.length > 6) g.S.lost.splice(0, g.S.lost.length - 6); this.out = {}; }
  // your own things are still where you fell, for ten minutes
  open(key) { this.key = key; const S = this.g.S; if (!S.lost?.length) return; S.lost = S.lost.filter(o => Date.now() - o.w < 6e5); for (const o of S.lost.filter(o => o.at === key)) { S.lost.splice(S.lost.indexOf(o), 1); this.add({ k: o.k, v: o.v, x: o.x, z: o.z, who: 'you', mine: 1 }, 0); } }
  add(o, up = 1) { const g = this.g, s = SIZE[o.k] || SIZE.item, y = (o.y ?? g.surface(o.x, o.z)) + s[1] + (up ? .5 : .02), d = { t: 0, n: ++this.n, ...o }; d.b = g.crash.ph.add({ x: o.x, y, z: o.z, hx: s[0], hy: s[1], hz: s[2], m: .4 + s[0] * 8, dens: ['gold', 'key', 'gun'].includes(o.k) ? 5 : .6, e: .2, mu: .7, ry: rnd() * 6, snd: ['gold', 'key', 'gun'].includes(o.k) ? 'metal' : 'soft', keep: 1 }); if (up) { d.b.v.set(o.vx || 0, 1 + rnd() * 1.2, o.vz || 0); d.b.w.set((rnd() - .5) * 9, (rnd() - .5) * 9, (rnd() - .5) * 9); } d.o = this.model(o.k).clone(); g.scene.add(d.o); this.L.push(d); if (this.L.length > 40) this.remove(this.L[0]); return d; }
  remove(d) { const i = this.L.indexOf(d); if (i < 0) return; this.L.splice(i, 1); this.g.scene.remove(d.o); this.g.crash.ph.drop(d.b); }
  // somebody has died: what they had on them
  spill(p) {
    const g = this.g, T = [], mood = p.mood ?? .5, cop = !!p.cop, rich = /doctor|engineer|jewel|owner|business|teacher/i.test(p.trade || ''); T.push(['cash', Math.round((cop ? 300 : 90) + rnd() * rnd() * 1500 * (.5 + mood) * (rich ? 2 : 1))]); if (rnd() < .82) T.push(['phone', 250 + Math.round(rnd() * 9) * 50]); if (cop) T.push(p.held === 'gun' || rnd() < .5 ? ['gun', 4 + Math.floor(rnd() * 5)] : ['bat', 1]); else { if (p.held === 'gun') T.push(['gun', 3 + Math.floor(rnd() * 4)]); else if (p.held === 'bat') T.push(['bat', 1]); if (/^f/.test(p.name) ? rnd() < .4 : rnd() < .08) T.push(['gold', 1500 + Math.round(rnd() * 30) * 100]); if (rnd() < .6) { const N = Object.keys(ITEM).filter(n => ITEM[n][2] < 400 && !ITEM[n][3].gold); T.push(['item', pick(N)]); } if (p.bad && p.robbed) T.push(['goods', 900]); }
    const v = g.fleet.list.find(v => !v.mine && !v.ai && !v.peer && !v.duty && (v.type === 'scooter' || v.type === 'bike') && hyp(v.x - p.x, v.z - p.z) < 9 && !v.rider); if (v && !this.L.some(d => d.veh === v)) T.push(['key', v.vid || v.type, v]); T.forEach(([k, val, v], i) => setTimeout(() => { if (!g.crowd().list.includes(p) && !cop || g.busy?.()) return; const c = g.care().chest(p), a = i / T.length * 6.28 + rnd(), s = .7 + rnd() * .9; this.add({ k, v: val, veh: v, x: c.x + Math.cos(a) * .25, y: c.y - .3, z: c.z + Math.sin(a) * .25, vx: Math.cos(a) * s, vz: Math.sin(a) * s, who: p.who || (cop ? 'the officer' : 'them'), of: 1, mine: 1 }); }, 650 + i * 90));
  }
  // you went down: part of your cash and one thing from the bag stay on the road
  mine() { const g = this.g, S = g.S, P = g.P; const a = Math.min(5000, Math.floor(S.cash * .4)); const T = []; if (a > 20) { S.cash -= a; T.push(['cash', a]); } const B = Object.keys(S.bag || {}); if (B.length) { const n = pick(B); g.inside().give(n, -1); T.push(['item', n]); } T.forEach(([k, v], i) => this.add({ k, v, x: P.x, z: P.z, y: P.y + .5, vx: Math.cos(i * 3) * 1.1, vz: Math.sin(i * 3) * 1.1, who: 'you', mine: 1 })); if (T.length) g.save(); return a; }
  label(d) { const f = this.g.fmt, w = d.who === 'you'; return { cash: `${w ? 'your money' : 'the wallet'}, ${f(d.v)}`, phone: 'the phone', gold: 'the gold chain', item: String(d.v).toLowerCase(), key: 'the vehicle key', gun: `the pistol, ${d.v} rounds`, bat: 'the bat', goods: 'the bag of stolen goods' }[d.k]; }
  near() { const P = this.g.P; let b = null, m = 1.35; for (const d of this.L) { if (d.wait) continue; const r = hyp(d.b.p.x - P.x, d.b.p.z - P.z); if (r < m && Math.abs(d.b.p.y - P.y) < 1.3) { m = r; b = d; } } return b; }
  context() { if (this.g.P.car || this.busy) return null; const d = this.near(); return d ? { t: 'Take ' + this.label(d), f: () => this.reach(d) } : null; }
  reach(d) {
    const g = this.g, P = g.P, h = g.hero(); if (this.busy) return; this.busy = 1; P.v = 0; P.h = Math.atan2(d.b.p.x - P.x, d.b.p.z - P.z); if (!P.swim) { h.once('pick', 1.15, .12); { const o = d.b.p; h.touch = { S: 'Right', t: 0, at: .46, hold: .10, end: .95, to: () => o.isVector3 ? o : { ...o } }; } g.emote('pick', 1.0); } g.audio.burst(700, .8, .05, .2);
    setTimeout(() => { this.busy = 0; if (!this.L.includes(d)) return; if (d.owner) { d.wait = 1; this.out.tk = [(this.sq = (this.sq || Math.floor(rnd() * 1e5)) + 1), d.owner, d.n]; setTimeout(() => { d.wait = 0; }, 2500); return; } this.remove(d); this.own(d); }, 430);
  }
  // it is yours now
  own(d) {
    const g = this.g, S = g.S, f = g.fmt, back = d.who === 'you'; switch (d.k) {
      case 'cash': g.pay(d.v, back ? 'Picked up your money' : 'Taken from ' + d.who); if (!back) S.hot = (S.hot || 0) + d.v; g.toast('+' + f(d.v), back ? 'Your money is back' : 'From the wallet of ' + d.who, 2000); break;
      case 'phone': S.gear.loot += d.v; g.toast('A phone', `Worth about ${f(d.v)} to a dealer`, 2000); break; case 'gold': S.gear.loot += d.v; g.toast('A gold chain', `Worth about ${f(d.v)} to a dealer`, 2200); break; case 'goods': S.gear.loot += d.v; g.toast('Stolen goods', 'A dealer will buy them', 2000); break;
      case 'item': if (ITEM[d.v]) { g.inside().give(d.v, 1); g.toast(d.v, 'In your bag', 1800); } break; case 'gun': S.gear.gun = true; S.gear.ammo += d.v; g.toast('Pistol', `${d.v} rounds. Change weapon with Q`, 2200); break; case 'bat': S.gear.bat = true; g.toast('Bat', 'Change weapon with Q', 1800); break;
      case 'key': { const v = d.veh && g.fleet.list.includes(d.veh) ? d.veh : g.fleet.list.find(v => v.vid === d.v); if (v) { v.mine = 1; v.keyed = 1; g.toast('You have the key', `The ${v.type === 'bike' ? 'bike' : 'scooter'} is yours to ride`, 2200); } break; } }
    g.audio.coin(); g.save(); if (d.of) { if (this.last !== d.who) { this.last = d.who; g.crime().deed('body', null, 16); } }
  }
  step(dt) {
    const g = this.g, P = g.P, px = g.crash.px; for (const d of [...this.L]) { d.t += dt; if (d.t > 300 || !d.b) { this.remove(d); continue; } d.o.position.copy(d.b.p); d.o.quaternion.copy(d.b.q); const r = hyp(d.b.p.x - P.x, d.b.p.z - P.z); d.o.visible = r < 60; if (d.t > 260) d.o.visible = d.o.visible && Math.sin(d.t * 12) > 0; if (r < 18 && rnd() < dt * 2.6) px.puff(d.b.p.x + (rnd() - .5) * .22, d.b.p.y + .05, d.b.p.z + (rnd() - .5) * .22, { k: 6, vy: .30, d: 0, s: .022, gs: -.006, r: 1.5, gr: 1.15, b: .45, a: .8, t: 1.1, glow: 1 }); }
  }
  // ---------- other players
  pack() { const L = this.L.filter(d => d.mine && !d.owner && d.k !== 'key').slice(-12).map(d => [d.n, KINDS.indexOf(d.k), d.v, +d.b.p.x.toFixed(1), +d.b.p.z.toFixed(1), d.who === 'you' ? 0 : 1]); return L.length || this.out.tk || this.out.gv ? { l: L, tk: this.out.tk, gv: this.out.gv } : 0; }
  peer(id, name, w) {
    const me = this.g.me(), had = this.L.filter(d => d.owner === id), o = this.seen.get(id) || this.seen.set(id, {}).get(id), keep = new Set(); w = w && typeof w === 'object' ? w : {};
    for (const e of (Array.isArray(w.l) ? w.l : []).slice(0, 12)) { if (!Array.isArray(e) || !Number.isInteger(e[0]) || !KINDS[e[1]]) continue; const k = KINDS[e[1]], v = k === 'item' ? ITEM[e[2]] ? e[2] : null : num(e[2], 0, k === 'cash' ? 5000 : k === 'gun' ? 12 : 4500); if (v == null) continue; keep.add(e[0]); if (had.some(d => d.n === e[0])) continue; const d = this.add({ k, v, x: num(e[3], -400, 400), z: num(e[4], -450, 450), who: e[5] ? 'them' : name, of: e[5] ? 1 : 0, owner: id }, 0); d.n = e[0]; }
    for (const d of had) if (!keep.has(d.n) && !d.wait) this.remove(d);
    // they reach for something I look after
    if (Array.isArray(w.tk) && w.tk[0] !== o.tk) { o.tk = w.tk[0]; if (w.tk[1] === me) { const d = this.L.find(d => d.n === w.tk[2] && d.mine && !d.owner); if (d) { this.remove(d); this.out.gv = [(this.sg = (this.sg || Math.floor(rnd() * 1e5)) + 1), id, d.n]; if (d.who === 'you') this.g.toast(`${name} took your ${d.k === 'cash' ? 'money' : 'things'}`, '', 2400); } } }
    // they hand over what I reached for
    if (Array.isArray(w.gv) && w.gv[0] !== o.gv) { o.gv = w.gv[0]; if (w.gv[1] === me) { const d = this.L.find(d => d.owner === id && d.n === w.gv[2]); if (d) { this.remove(d); this.own(d); } } }
  }
  left(id) { for (const d of this.L.filter(d => d.owner === id)) this.remove(d); this.seen.delete(id); }
}
