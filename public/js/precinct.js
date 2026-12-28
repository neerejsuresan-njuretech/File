// The police, as people and things that are really there: a station in every town with officers on duty, jeeps and a van standing in its yard,
// a jeep out on patrol in the traffic, and every one of them can be stolen, siren and all.
import * as THREE from 'three';
import { clamp, angDiff, hash } from './util.js';
const hyp = Math.hypot, NAME = { suv: 'police jeep', van: 'police van' };
export class Precinct {
  constructor(g) { this.g = g; this.units = []; this.men = []; this.loud = 0; this.t = 0; this.wail = false; g.S.keysP = 0; }
  get T() { return this.g.T(); }
  clear() { const c = this.g.crime(); for (const u of this.units) c.scrap(u); this.units = []; this.dismiss(); this.wail = false; this.loud = 0; this.theft = null; this.keys = 0; }
  dismiss() { for (const m of this.men) { this.g.scene.remove(m.root); m.mesh.material.dispose(); m.mesh.skeleton.dispose(); } this.men = []; }
  // the yard fills up when a town opens; the same vehicles for everybody
  open(T, traffic) {
    this.clear(); this.town = T; if (T.photo || T.jail) return; const g = this.g, c = g.crime(); (T.precinct?.slots || []).forEach(([x, z, h, t], i) => this.park(x, z, h, t, 'pol' + i)); this.beat(T, traffic);
  }
  park(x, z, h, t, vid) { const g = this.g, j = g.crime().car(t, 'cop', x, z, h, '#f1f3f3', true, 1); if (!j) return null; Object.assign(j.v, { rider: null, parked: 1, vid, y: g.surface(x, z), fuel: 85 }); j.st = 'yard'; j.home = [x, z, h, t, vid]; this.units.push(j); return j; }
  // one vehicle in the traffic is a police jeep on its rounds
  beat(T, tr) {
    if (!tr?.cars.length) return; const L = tr.cars, i = L.findIndex(v => v.type === 'suv'), k = i >= 0 ? i : L.findIndex(v => ['saloon', 'van', 'auto'].includes(v.type)); if (k < 0) return; const o = L[k]; this.g.fleet.remove(o); L.splice(k, 1); const j = this.g.crime().car('suv', 'cop', o.x, o.z, o.h, '#f1f3f3', true, 1); if (!j) return; Object.assign(j.v, { ai: 1, taken: 0, path: o.path, s: o.s, v: o.v, stuck: 0, off: o.off, vid: o.vid, y: o.y }); j.st = 'beat'; L.push(j.v); this.units.push(j);
  }
  unit(v) { return this.units.find(u => u.v === v) || this.g.crime().jeeps.find(j => j.v === v && j.kind === 'cop') || null; }
  // ---------- taking one
  context(v) {
    if (!v || v.duty !== 'cop' || !this.g.crime().ok || this.g.crime().held) return null; const n = NAME[v.type] || 'police vehicle'; if (v.rider && Math.abs(v.v) < 2.5) return { t: 'Pull the officer out', f: () => this.jack(v) }; if (!v.rider && Math.abs(v.v) < 1.5) return { t: (this.keys && this.unit(v)?.home ? 'Drive off in the ' : 'Steal the ') + n, f: () => this.g.board(v) }; return null;
  }
  // board() calls this instead of the ordinary theft
  stolen(v, forced) {
    const g = this.g, c = g.crime(), j = this.unit(v); if (!j) return; const i = c.jeeps.indexOf(j); if (i >= 0) c.jeeps.splice(i, 1); if (!this.units.includes(j)) this.units.push(j); const w = g.watch(); if (w?.jeep === j) { w.jeep = null; w.stop = null; } const quiet = this.keys && j.home && !forced; j.st = 'mine'; j.load = 0; j.job = null; Object.assign(v, { duty: null, police: 1, hot: 1, ai: 0, rider: null, siren: 0 }); this.wail = false;
    const near = [...c.cops, ...this.men, ...(w?.men || [])].some(m => m.st !== 'down' && hyp(m.x - g.P.x, m.z - g.P.z) < 26 && c.see(m, g.P)); this.keys = 0; if (forced || near && !quiet) c.deed('copcar', null, 40); else { this.theft = { t: quiet ? 60 : 16, v }; g.toast(quiet ? 'You used their own keys' : 'Nobody saw. Not yet', 'The control room will miss it soon', 2600); }
    if (!j.searched) { j.searched = 1; const S = g.S.gear; if (!S.bat && hash(v.vid || 'x') % 2) S.bat = true; if (S.gun) S.ammo = (S.ammo || 0) + 12; g.toast('Under the seat', S.gun ? '12 rounds of ammunition' : 'A riot stick and a torch', 2200); } g.save();
  }
  jack(v) {
    const g = this.g, c = g.crime(), P = g.P, s = v.W / 2 + .8, sd = Math.sign((P.x - v.x) * Math.cos(v.h) - (P.z - v.z) * Math.sin(v.h)) || 1; const tr = g.traffic(), k = tr.cars.indexOf(v); if (k >= 0) tr.cars.splice(k, 1); const o = c.cop(v.x + Math.cos(v.h) * s * sd, v.z - Math.sin(v.h) * s * sd); o.st = 'hit'; o.stT = 1.6; o.angry = 1; o.once('hit', 1, .08); g.say(o, 'പോലീസ് വണ്ടിയാടാ അത്!|That is a police vehicle!', 2.4); v.v = 0; v.rider = null; this.forced = 1; g.audio.thud(5); g.board(v);
  }
  toggle() { const v = this.g.P.car; if (!v?.police) return; this.wail = v.siren = v.siren ? 0 : 1; this.g.audio.tone(this.wail ? 880 : 440, .12, .06); if (this.wail) this.g.toast('Siren on', 'Traffic will move over', 1500); }
  option() { const v = this.g.P.car; return v?.police ? { t: v.siren ? 'Siren off' : 'Siren on', f: () => this.toggle() } : null; }
  // everything with its siren going, for the traffic to make room for
  sirens() { const c = this.g.crime(), L = []; for (const j of c.jeeps) if (j.kind !== 'gang' && j.st === 'go' && j.v.rider) L.push(j.v); for (const u of this.units) if (u.v.siren && u.v === this.g.P.car) L.push(u.v); return L; }
  // the control room sends whatever is standing in the yard, if that is near enough, or the jeep on its rounds
  send(P, load) {
    const g = this.g, c = g.crime(), tr = g.traffic(); let b = null, bd = 260; for (const u of this.units) { if (!['yard', 'beat'].includes(u.st) || u.v.wreck || u.v.dmg > 80) continue; const d = hyp(u.v.x - P.x, u.v.z - P.z); if (d < bd) { bd = d; b = u; } } if (!b) return null; const v = b.v, k = tr.cars.indexOf(v); if (k >= 0) tr.cars.splice(k, 1); this.units.splice(this.units.indexOf(b), 1); Object.assign(v, { ai: 0, parked: 0, taken: 1, rider: 'drive', stuck: 0 }); Object.assign(b, { st: 'go', t: 0, load, path: null, stuck: 0, idle: 0 }); b.back = b.home; c.jeeps.push(b); return b;
  }
  // ---------- officers on duty at the station
  duty(r) { const g = this.g, c = g.crime(), n = [2, 3, 4, 4][g.level]; for (const [x, z, h, clip, y] of (this.town.precinct.posts || []).slice(0, n)) { const m = c.cop(x, z, y, this.men); c.hold(m, null); m.h = h; m.home = [x, z, h]; m.idle = clip; } }
  desk() {
    const g = this.g, S = g.S, c = g.crime(), f = (S.fines || []).filter(f => !f.paid), sum = f.reduce((a, q) => a + q.a, 0), o = this.men.find(m => !m.st), w = S.wanted; g.sheet(`<div class="who"><h2>${g.esc(o?.who || 'Duty officer')}</h2><b>${g.esc(this.town.precinct.name)}</b></div><p style="margin:6px 0">${w ? 'എവിടെയോ കണ്ട മുഖം... I have seen that face somewhere.' : 'എന്താ വേണ്ടത്? What can we do for you?'}</p>${sum ? `<button class="b w" data-q="pay">Pay your fines, ${g.fmt(sum)}</button>` : ''}${w || c.deeds.length || c.lv ? '<button class="b w" data-q="up">Give yourself up</button>' : ''}<button class="b g w" data-q="ask">Ask what is going on in town</button><button class="b g w" data-q="x">Leave</button>`, ev => { const q = ev.target.closest('button')?.dataset.q; if (!q) return; if (q === 'x') return g.sheet(); if (q === 'pay') { g.watch().pay('all'); return this.desk(); } if (q === 'up') { g.sheet(); if (!c.deeds.length) c.deeds.push({ k: w ? 'poster' : 'resist', t: g.t() }); g.S.wanted = null; return c.arrest(); } g.sheet(); const L = c.reports.filter(r => !r.told).length; if (o) g.say(o, L ? 'പരാതി ഒന്നു രണ്ടെണ്ണം കിട്ടിയിട്ടുണ്ട്. നോക്കുന്നുണ്ട്.|A complaint or two has come in. We are looking into it.' : 'ഇന്ന് ശാന്തമാണ്. അങ്ങനെ തന്നെ ഇരിക്കട്ടെ.|Quiet today. Let us keep it that way.', 3.4); });
  }
  takeKeys() { const g = this.g; if (this.keys) return g.toast('You have the keys', 'The jeep is outside', 1600); const seen = this.men.some(m => !m.st && hyp(m.x - g.P.x, m.z - g.P.z) < 9 && Math.abs(angDiff(m.h, Math.atan2(g.P.x - m.x, g.P.z - m.z))) < 1.1 && g.crime().see(m, g.P)); this.keys = 1; g.audio.tone(2100, .08, .05); g.toast('Jeep keys', seen ? 'An officer saw you!' : 'Nobody looked up. Go!', 2200); if (seen) g.crime().tell({ k: 'keys', told: false }, true); }
  locker() { const g = this.g, S = g.S; if (S.lockAt && Date.now() - S.lockAt < 9e5) return g.toast('The locker is empty', '', 1500); S.lockAt = Date.now(); const n = 3000 + Math.floor(Math.random() * 60) * 100; g.audio.thud(6); g.shake(.05); g.pay(n, 'Police evidence locker'); S.hot += n; S.gear.gun = true; S.gear.ammo = (S.gear.ammo || 0) + 24; g.toast(g.fmt(n) + ' and a pistol', 'The alarm is ringing!', 2800); g.crime().tell({ k: 'armoury', told: false }, true); g.save(); }
  // ---------- every frame
  step(dt) {
    const g = this.g, P = g.P, c = g.crime(), T = this.T, fl = g.fleet.list; this.loud = 0; if (T !== this.town || !c.ok) return;
    for (const u of [...this.units]) { const v = u.v; if (!fl.includes(v)) { c.scrap(u); this.units.splice(this.units.indexOf(u), 1); if (this.theft?.v === v) this.theft = null; continue; } const d = hyp(v.x - P.x, v.z - P.z), on = !!v.siren && v === P.car; if (v.siren && v !== P.car) v.siren = 0; c.lights(u, on, g.t()); u.kit.visible = d < 160 && !(v === P.car && g.fp?.()); if (on) this.loud = 1; if (u.st !== 'mine' && v.mine) this.stolen(v); }
    if (this.theft && (this.theft.t -= dt) <= 0) { this.theft = null; c.tell({ k: 'copcar', told: false }, false); }
    // the officers
    const p = T.precinct; if (p) { const d = hyp(p.p[0] - P.x, p.p[2] - P.z); if (d < 55 && !this.men.length && !c.lv && !(this.rest > g.t())) this.duty(); else if (d > 80 && this.men.length) this.dismiss(); }
    for (const m of [...this.men]) { m.mixer.update(dt); const d = hyp(m.x - P.x, m.z - P.z); m.vis = m.root.visible = d < 70; if (m.st || c.lv && d < 40) { this.men.splice(this.men.indexOf(m), 1); m.beat = 0; m.st ||= null; c.cops.push(m); c.hold(m, c.lv > 2 ? 'gun' : 'lathi'); this.rest = g.t() + 90; continue; } const to = d < 3.4 && !P.car ? Math.atan2(P.x - m.x, P.z - m.z) : m.home[2]; m.h += angDiff(m.h, to) * Math.min(1, dt * 4); m.play(d < 3.4 && !P.car ? 'talk' : m.idle, .3); m.place(); }
    // out of sight, an empty place in the yard is filled again
    if ((this.t -= dt) < 0) { this.t = 20; for (const s of p?.slots || []) if (hyp(s[0] - P.x, s[1] - P.z) > 130 && !c.lv && !fl.some(v => hyp(v.x - s[0], v.z - s[1]) < 5)) { this.park(...s, 'pol' + p.slots.indexOf(s)); break; } }
  }
}
// ---------- the paint: a band and lettering laid on the bodywork itself, following every curve
let tex; const paint = () => tex ||= (() => { const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .32, metalness: .1, transparent: true, alphaTest: .02, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }; return { side: mk(1024, 200, (q, w, h) => { q.fillStyle = '#12336e'; q.fillRect(0, 30, w, h - 74); q.fillStyle = '#c5241c'; q.fillRect(0, h - 38, w, 16); q.fillStyle = '#fff'; q.font = '700 104px "TC Sign",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('POLICE', w * .5, 95, 420); q.font = '600 58px "TC Malayalam","Noto Sans Malayalam",sans-serif'; q.fillText('പോലീസ്', w * .2, 94, 230); q.font = '700 78px "TC Sign",sans-serif'; q.fillText('112', w * .745, 95, 150); }), hood: mk(512, 160, (q, w, h) => { q.fillStyle = '#12336e'; q.font = '700 140px "TC Sign",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('POLICE', w / 2, h / 2 + 6, w - 20); }) }; })();
const shapes = {};
export function livery(kit, type, body, M) {
  const S = shapes[type] ||= (() => { const m = new THREE.Mesh(body, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.updateMatrixWorld(); body.computeBoundingBox(); const B = body.boundingBox, ray = new THREE.Raycaster(), L = M.size[2], H = M.size[1], out = []; ray.layers.enableAll?.();
    const lay = (nu, nv, at, dir, tol) => { const p = [], uv = [], ix = [], id = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, o = at(u, v); ray.set(new THREE.Vector3(...o), new THREE.Vector3(...dir)); const h = ray.intersectObject(m, false)[0]; id.push(h && h.distance < tol ? p.length / 3 : -1); if (h && h.distance < tol) { p.push(...h.point.clone().addScaledVector(new THREE.Vector3(...dir), -.008).toArray()); uv.push(u, v); } } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, q = [id[a], id[a + 1], id[a + nu + 2], id[a + nu + 1]]; if (q.some(k => k < 0)) continue; const z = q.map(k => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]); if (Math.max(...z.map(a => z.reduce((s, b) => Math.max(s, Math.abs((a[0] - b[0]) * dir[0] + (a[1] - b[1]) * dir[1] + (a[2] - b[2]) * dir[2])), 0))) > .13) continue; ix.push(q[0], q[1], q[2], q[0], q[2], q[3]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const y0 = H * (type === 'van' ? .34 : .36), y1 = H * (type === 'van' ? .52 : .56), z = L * .40; for (const s of [1, -1]) out.push(['side', lay(44, 6, (u, v) => [s * 3, y0 + (y1 - y0) * v, s * (.5 - u) * 2 * z], [-s, 0, 0], 3 - B.max.x + .3)]); if (type === 'suv') out.push(['hood', lay(12, 6, (u, v) => [(u - .5) * 1.05, 4, L * .455 - v * L * .11], [0, -1, 0], 4 - H * .42)]); return out; })();
  const P = paint(); for (const [k, g] of S) { const m = new THREE.Mesh(g, P[k]); m.receiveShadow = true; m.renderOrder = 2; m.userData.keep = 1; kit.add(m); }
}
