// Driving by the controls: a key, a start button, gears, a parking brake, indicators, doors and a route computer. Each vehicle you sit in keeps
// its own settings in v.dr. In the easy way the vehicle looks after all of this by itself; buses ask you to do it, and the strip says what is next.
import * as THREE from 'three';
import { SPEC } from './actors.js';
import { led } from './bus.js';
const $ = id => document.getElementById(id), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), PI = Math.PI;
const CP = new THREE.Vector3(), TOP = { 1: 6.2, 2: 11.5, 3: 18 };
export const GEARS = ['1', '2', '3', 'D', 'N', 'R'];
export class Controls {
  constructor(g) {
    this.g = g; this.t = 0; this.last = null; this.msg = 0; this.group = new THREE.Group(); g.scene.add(this.group); this.leaf = null; this.brd = null;
    const d = this.dock = $('dock'), s = this.strip = $('drs'); d.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); this.do(b.dataset.k); }); s.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.next(); });
  }
  get mode() { return this.g.S.drv || 'bus'; }
  has(v) { const s = v && SPEC[v.type]; return !!s && !s.fly && v.type !== 'mbt' && !v.air; }
  bus(v) { return v?.type === 'bus' || v?.type === 'coach'; }
  strict(v) { return this.has(v) && !v.dr?.easy && (this.mode === 'all' || this.mode === 'bus' && this.bus(v)); }
  // called as you sit down: a standing vehicle is cold, one that was already moving is running
  enter(v, cold) {
    if (!this.has(v)) return; const st = this.strict(v), old = v.dr; if (!st || !cold) { v.dr = { ...(old || {}), key: 2, gear: 'D', pb: 0, ind: 0, d: [0, 0], line: old?.line || (cold ? null : 1), dest: old?.dest }; v.off = 0; }
    else { v.dr = { line: null, ...(old || {}), key: 0, gear: 'N', pb: 1, ind: 0, d: this.bus(v) ? [1, 0] : [0, 0] }; v.off = 1; if (this.bus(v)) this.g.seat(); }
    this.last = v; this.k = ''; return st && cold;
  }
  leave(v) { const o = v.dr; if (!o) return; if (this.strict(v)) { o.key = 0; v.off = 1; o.gear = 'N'; } o.pb = 1; o.ind = 0; if (this.bus(v)) o.d = [1, 0]; }
  // what stands between you and the road
  todo(v = this.g.P.car) {
    if (!this.strict(v) || !v.dr) return null; const o = v.dr, still = Math.abs(v.v) < .6, stop = this.bus(v) && this.g.atStop() && still; if (o.key < 1) return ['key', 'Turn the key']; if (v.off) return ['start', 'Start the engine']; if (this.bus(v) && !o.line) return ['route', 'Set the route'];
    if (stop) return o.d[0] || o.d[1] ? ['wait', 'Passengers are getting on'] : ['door1', 'Open the front door']; if (o.d[0] || o.d[1]) return ['shut', 'Close the doors']; if (o.pb) return ['park', 'Release the parking brake']; if (o.gear === 'N') return ['gD', 'Choose gear D']; return null;
  }
  next() { const v = this.g.P.car, n = this.todo(v); if (!n || n[0] === 'wait') return; const go = () => { if (this.g.P.car !== v) return; if (n[0] === 'route') { const c = this.g.cockpit(); if (c?.on() && c.o?.rc) return c.zoom(true); this.route(v, this.lines()[0]); } else this.do(n[0]); }; const c = this.g.cockpit(); if (c?.on() && c.glance(n[0])) setTimeout(go, 330); else go(); }
  say(a, b = '') { this.g.toast(a, b, 1200); }
  click(f = 1500) { this.g.audio.tone?.(f, .02, .03); this.g.audio.burst?.(2600, 3, .02, .05); this.g.buzz(9); }
  do(k) {
    const g = this.g, v = g.P.car; if (!this.has(v)) return; const o = v.dr || (this.enter(v, 0), v.dr), still = Math.abs(v.v) < .8, st = this.strict(v); if (!o) return; o.touched = 1;
    if (k === 'next') return this.next(); if (k === 'route') return g.cockpit()?.on() ? g.cockpit().zoom(true) : this.route(v, this.lines()[0]);
    this.click(k === 'key' ? 900 : 1500); g.cockpit()?.touch(k === 'doors' ? o.d[0] || o.d[1] ? 'shut' : 'door1' : k);
    if (k === 'key') { if (o.key) { if (!still) return this.say('Stop first'); o.key = 0; v.off = 1; this.say('Key off'); } else { o.key = 1; g.audio.tone?.(1250, .28, .025); this.say('Key on'); } }
    else if (k === 'start' || k === 'engine') { if (st && !o.key) return this.say('Turn the key first'); if (!v.off) { if (!still) return this.say('Stop first'); v.off = 1; this.say('Engine off'); } else { if (st && o.gear !== 'N') return this.say('Choose N to start'); v.off = 0; o.key = 2; g.audio.ignite?.(v.type); this.say('Engine on'); } }
    else if (k[0] === 'g' && k.length === 2) { const q = k[1]; if (q === 'R' && v.v > 1 || q !== 'R' && q !== 'N' && v.v < -1) return this.say('Stop first'); if (st && v.off && q !== 'N') return this.say('Start the engine first'); o.gear = q; if (!st && q !== 'N') o.pb = 0; this.say(q === 'R' ? 'Reverse' : q === 'N' ? 'Neutral' : 'Gear ' + q); }
    else if (k === 'park') { o.pb = o.pb ? 0 : 1; g.audio.burst?.(o.pb ? 500 : 1800, .8, .28, .08); this.say(o.pb ? 'Parking brake on' : 'Parking brake off'); }
    else if (k === 'indl' || k === 'indr') { const s = k === 'indl' ? 1 : 2; o.ind = o.ind === s ? 0 : s; o.arm = 0; }
    else if (k === 'hazard') { v.hz = !v.hz; this.say(v.hz ? 'Hazard lights on' : 'Hazard lights off'); } else if (k === 'lights') { v.lamp = v.lamp ? 0 : 1; this.say(v.lamp ? 'Headlights on' : 'Headlights automatic'); }
    else if (k === 'doors') return this.do(o.d[0] || o.d[1] ? 'shut' : 'door1');
    else if (k === 'door1' || k === 'door2' || k === 'door3' || k === 'shut') { if (!this.bus(v)) return; if (!still && k !== 'shut') return this.say('Stop first'); const q = [...o.d]; if (k === 'shut') q[0] = q[1] = 0; else if (k === 'door3') q[0] = q[1] = 1; else { const i = k === 'door1' ? 0 : 1; q[i] = q[i] ? 0 : 1; } if (q[0] !== o.d[0] || q[1] !== o.d[1]) { g.audio.burst?.(1400, .6, .5, .09); setTimeout(() => g.audio.door?.('car'), 520); } o.d = q; this.say(q[0] && q[1] ? 'Both doors open' : q[0] ? 'Front door open' : q[1] ? 'Rear door open' : 'Doors closed'); }
  }
  // the pedals after the gearbox has had its say
  pedals(v, inp, spec) {
    if (!this.has(v)) return { inp, spec }; const o = v.dr; if (!o) return { inp, spec }; const st = this.strict(v); let { x, y } = inp, hand = inp.hand, s = spec; this.x = x;
    if (!st && !o.touched) return { inp, spec };
    if (y > .15 && !st) { o.pb = 0; if (o.d[0] || o.d[1]) this.do('shut'); }
    const open = o.d[0] || o.d[1], slow = Math.abs(v.v) < .5; if (st && y > .35 && !v.off && (o.gear === 'N' || o.pb || open || o.key < 2)) this.nag(v); if (st && v.off && y > .35) this.nag(v);
    if (o.pb || open && st) { if (y > 0) y = 0; if (slow) { v.v = 0; y = 0; } hand = true; }
    else if (o.gear === 'N') { if (y > 0) y = 0; else if (slow) { y = 0; hand = true; } }
    else if (o.gear === 'R') { if (y > 0) y = v.v > .5 ? -1 : -y; else if (y < 0) { y = v.v < -.2 ? 1 : 0; if (Math.abs(v.v) < .5) hand = true; } }
    else { if (y < 0 && v.v < .5 && st) { y = 0; hand = true; } const m = TOP[o.gear]; if (m) s = { ...spec, top: Math.min(spec.top, m), acc: spec.acc * (o.gear === '1' ? 1.2 : 1.05) }; }
    return { inp: { ...inp, y, hand }, spec: s };
  }
  nag(v) { if (this.t < this.msg) return; this.msg = this.t + 2.4; const n = this.todo(v); if (n) { this.strip.classList.remove('nag'); void this.strip.offsetWidth; this.strip.classList.add('nag'); this.click(500); } }
  // the services this depot runs: the places the town's own buses go to, each with a number
  lines() { const g = this.g, key = g.town(); if (this.lk === key && this.ls.length) return this.ls; const L = [], seen = new Set(); for (const b of g.buses()?.list || []) { const n = b.to?.[0]; if (!n || seen.has(n)) continue; seen.add(n); L.push([n, b.to[1] || n, b.via || '']); } for (const n of ['Bus Stand', 'Railway Station', 'Medical College', 'Beach Road', 'Civil Station', 'Depot']) if (L.length < 6 && !seen.has(n)) L.push([n, g.ml(n), '']); this.lk = key; return this.ls = L.slice(0, 6).map((e, i) => ({ no: String(101 + i * 7), to: e[0], ml: e[1], via: e[2] })); }
  route(v, l) { if (!v?.dr || !l) return; v.dr.line = l.no; v.dr.dest = l; v.dr.rk = (v.dr.rk || 0) + 1; this.g.audio.tone?.(1760, .09, .04); this.g.toast(l.no + ' ' + l.to, 'The board outside shows it now', 1800); }
  key(c) { const m = { Digit1: 'g1', Digit2: 'g2', Digit3: 'g3', Digit4: 'gD', Digit5: 'gN', Digit6: 'gR', KeyY: 'next', KeyI: 'park', KeyU: 'start', KeyO: 'doors', KeyL: 'lights', Comma: 'indl', Period: 'indr' }[c]; const v = this.g.P.car; if (!m || !this.has(v) || m === 'doors' && !this.bus(v)) return false; if (m === 'start' && this.strict(v) && !v.dr?.key) this.do('key'); else this.do(m); return true; }
  step(dt) {
    this.t += dt; const g = this.g, v = g.P.car, o = v?.dr, on = this.has(v) && !!o; if (on) {
      if (o.ind) { const s = o.ind === 1 ? -1 : 1, x = this.x || 0; if (x * s > .3) o.arm = 1; else if (o.arm && x * s < .06) { o.ind = 0; o.arm = 0; } } const bl = (o.ind || v.hz) && this.t * 1.5 % 1 < .5; v.sig = bl ? v.hz ? 3 : o.ind : 0; if (!!bl !== !!this.bl) { this.bl = bl; if (g.C.fp) g.audio.tone?.(bl ? 900 : 700, .012, .012); }
    }
    this.ui(v, o, on); this.shell(dt); this.blink(on ? v : null);
  }
  ui(v, o, on) {
    const g = this.g, n = on ? this.todo(v) : null, st = on && this.strict(v), show = on && !g.hush(), k = [show, n?.[0], st, o?.gear, o?.pb, o?.ind, v?.hz, v?.lamp, o?.d + '', v?.off, v?.type, g.touch()].join(); if (k === this.k) return; this.k = k; this.dock.hidden = !show; this.strip.hidden = !show || !n; document.body.classList.toggle('drv', show); if (!show) return; const bus = this.bus(v), t = g.touch(), hint = { key: 'U', start: 'U', gD: '4', park: 'I', shut: 'O', door1: 'O' };
    if (n) { this.strip.innerHTML = `<b>${n[1]}</b>${n[0] === 'wait' ? '' : `<kbd>${t ? 'Tap' : 'Y'}</kbd>`}`; }
    const B = (k, l, lit, a, c = '') => `<button data-k="${k}" class="${lit ? 'on ' : ''}${n?.[0] === k ? 'nx ' : ''}${c}" aria-label="${a}" title="${a}">${l}</button>`; this.dock.innerHTML = B('gR', 'R', o.gear === 'R', 'Reverse') + B('gN', 'N', o.gear === 'N', 'Neutral') + B('gD', 'D', !['R', 'N'].includes(o.gear), 'Drive') + B('indl', '◀', o.ind === 1 || v.hz, 'Left indicator', 'g') + B('hazard', '△', v.hz, 'Hazard lights', 'r') + B('indr', '▶', o.ind === 2 || v.hz, 'Right indicator', 'g') + B('park', '(P)', o.pb, 'Parking brake', 'r') + B(st && !o.key ? 'key' : 'start', '⏻', !v.off, 'Engine', 'g') + (bus ? B('doors', '▯▯', o.d[0] || o.d[1], 'Doors', 'y') : B('lights', '☀', v.lamp, 'Headlights'));
  }
  // an amber glow at the corners while an indicator is lit
  blink(v) {
    if (!v?.sig) { if (this.am) this.am.visible = false; return; } let A = this.am; if (!A) { A = this.am = new THREE.Group(); const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff3c0'); r.addColorStop(.14, '#ffb020'); r.addColorStop(.4, '#ff780050'); r.addColorStop(1, '#ff600000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.2, 2, 1.8) }); for (let i = 0; i < 4; i++) A.add(new THREE.Sprite(m)); this.g.scene.add(A); }
    A.visible = !this.g.C.fp; A.position.set(v.x, v.y, v.z); A.rotation.set(v.pitch || 0, v.h, v.roll || 0, 'YXZ'); const two = v.type === 'bike' || v.type === 'scooter', big = v.W > 2.1, y = big ? .95 : v.type === 'suv' || v.type === 'jeep' || v.type === 'van' ? .92 : .74; A.children.forEach((s, i) => { const e = i & 1 ? 1 : -1, f = i & 2 ? 1 : -1; s.visible = !!(v.sig & (e > 0 ? 1 : 2)); s.scale.setScalar(big ? .55 : two ? .26 : .42); s.position.set(e * (v.W / 2 - (two ? .02 : big ? .14 : f > 0 ? .20 : .14)), y, f * (v.L / 2 + (two ? -.12 : big ? .03 : f > 0 ? -.26 : .0))); const q = CP.copy(this.g.cam.position); A.updateMatrixWorld(); A.worldToLocal(q).sub(s.position); s.position.addScaledVector(q.normalize(), .32); });
  }
  // door leaves and the lit board on the bus you drive
  shell(dt) {
    const v = this.last, g = this.g; if (!v || v.type !== 'bus' || !g.fleet.list.includes(v)) { this.group.visible = false; return; } this.group.visible = true; this.leaf ||= doors(this.group); const G = this.group; G.position.set(v.x, v.y, v.z); G.rotation.set(v.pitch || 0, v.h, v.roll || 0, 'YXZ'); const o = v.dr || { d: [1, 0] }; this.leaf.forEach((L, i) => { L.k += (((o.d[i] ? 1 : 0) - L.k)) * Math.min(1, dt * 4.5); L.a.rotation.y = L.k * 1.5; L.b.rotation.y = -L.k * 3.0; });
    const l = o.dest; if (l && this.lk2 !== l.no + l.to) { this.lk2 = l.no + l.to; if (this.brd) { this.brd.removeFromParent(); this.brd.material.map.dispose(); this.brd.material.dispose(); } this.brd = led(l); this.group.add(this.brd); } if (this.brd) { this.brd.visible = !!l; this.brd.material.emissiveIntensity = v.off && !o.key ? .05 : 1.1; }
  }
}
// two glazed leaves to a doorway; the second folds back against the first
function doors(G) {
  const fr = new THREE.MeshStandardMaterial({ color: '#2b2f33', roughness: .5, metalness: .5 }), gl = new THREE.MeshStandardMaterial({ color: '#0d1417', roughness: .08, metalness: .2, transparent: true, opacity: .42, envMapIntensity: 1.2 }), box = (p, w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = m === fr; p.add(q); };
  return [[3.98, 4.80], [-4.75, -3.95]].map(([a, b]) => { const w = (b - a) / 2, mk = () => { const q = new THREE.Group(); for (const [y, h] of [[.60, .10], [1.18, .06], [2.27, .08]]) box(q, .035, h, w - .01, 0, y, -w / 2, fr); for (const z of [-.025, -w + .025]) box(q, .035, 1.76, .045, 0, 1.43, z, fr); box(q, .02, .5, w - .06, 0, .9, -w / 2, fr); box(q, .008, 1.06, w - .06, 0, 1.72, -w / 2, gl); box(q, .03, .5, .02, -.03, 1.35, -w + .06, fr); return q; }; const A = mk(), B = mk(), r = new THREE.Group(); r.position.set(1.215, 0, b); r.add(A); B.position.z = -w; A.add(B); G.add(r); return { a: r, b: B, k: 0 }; });
}
