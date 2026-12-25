// Cheats. Hidden: nothing in the game mentions them. They work only from a real keyboard, by typing the word while playing. The first kind
// stays on until it is typed again; the second kind happens once.
export const CHEATS = {
  money: ['Unlimited money', 'Your cash never runs out', 'LOTTERY'], health: ['Unlimited health', 'Nothing can hurt you', 'IRONBODY'], energy: ['Never hungry or tired', 'Food and energy stay full', 'ONASADYA'],
  wanted: ['Police ignore you', 'You are never wanted', 'INVISIBLE'], fuel: ['Unlimited fuel', 'The tank never empties', 'OILWELL'], car: ['Unbreakable vehicles', 'No dents, no fires', 'STEELCAR'], ammo: ['Unlimited bullets', 'With a pistol in your hand', 'BULLETRAIN'],
  run: ['Super speed', 'You run three times as fast', 'LIGHTNING'], jump: ['Super jump', 'Over a compound wall, easily', 'BOUNCY'], hit: ['Super punch', 'One hit is enough', 'IRONFIST'], turbo: ['Turbo engine', 'Every vehicle is far quicker', 'OVERDRIVE']
};
const ONCE = { heal: ['Heal now', 'ASPIRIN'], clear: ['Clear wanted level', 'INNOCENT'], fix: ['Repair this vehicle', 'WORKSHOP'], suv: ['Bring an SUV', 'BIGWHEELS'], bike: ['Bring a bike', 'LONERIDER'], saloon: ['Bring a car', 'SUNDAYDRIVE'], day: ['Make it day', 'SUNRISE'], night: ['Make it night', 'LIGHTSOUT'], sun: ['Clear the sky', 'BLUESKY'], rain: ['Bring the monsoon', 'IDAVAPATHI'], real: ['Real time and weather', 'ORDINARYDAY'], mark: ['Go to the marker', 'BLINK'], miss: ['Unlock every mission', 'OPENBOOK'] };
export class Cheats {
  constructor(g) { this.g = g; g.S.cheat ||= {}; }
  get c() { return this.g.S.cheat; }
  get any() { return Object.keys(CHEATS).some(k => this.c[k]); }
  set(k, on) { const g = this.g, S = g.S, c = this.c; if (!!c[k] === on) return; c[k] = on ? 1 : 0; if (k === 'money') { if (on) c.was = S.cash; else { S.cash = Math.min(S.cash, c.was ?? S.cash); delete c.was; } } g.toast(CHEATS[k][0], on ? 'On' : 'Off', 1600); g.audio.tone(on ? 880 : 440, .1, .06); if (on) g.audio.tone(1320, .14, .05, .1); g.save(); }
  step(dt) {
    const c = this.c, g = this.g, S = g.S, L = g.crime(), P = g.P; if (!L) return; if (c.money && S.cash < 999999) S.cash = 999999; if (c.health && !L.held) { L.hp = 100; P.up = Math.max(P.up || 0, 0); } if (c.energy) S.hunger = S.energy = 100; if (c.wanted && (L.lv || L.heat) && !L.held) L.free(); if (c.ammo && S.gear.gun) S.gear.ammo = 99; const v = P.car; if (v) { if (c.fuel) v.fuel = 100; if (c.car) { v.dmg = 0; v.fire = 0; v.dead = 0; } } P.cr = c.run ? 3 : 1; P.cj = c.jump ? 2.1 : 1; P.ch = c.hit ? 12 : 1; P.ct = c.turbo ? 1.65 : 1;
  }
  once(k) {
    const g = this.g, L = g.crime(), P = g.P, S = g.S, v = P.car; if (k === 'heal') { L.hp = 100; S.hunger = S.energy = 100; } if (k === 'clear') L.free(); if (k === 'fix') { if (!v) return g.toast('Get into a vehicle first', '', 1800); g.repair(v); v.fuel = 100; }
    if (['suv', 'bike', 'saloon'].includes(k)) { if (g.T().photo || g.T().jail || g.indoors()) return g.toast('Go outside first', '', 1800); const r = g.roadside(P.x + Math.sin(P.h) * 5, P.z + Math.cos(P.h) * 5), n = g.fleet.add(k, r.x, r.z, r.h, { parked: 1, mine: 1, must: 1 }); if (!n) return g.toast('No room for another one', '', 1800); n.y = g.surface(n.x, n.z); n.fuel = 100; }
    if (k === 'day' || k === 'night') S.hour = k === 'day' ? 9 : 21; if (k === 'sun') { S.wx = 'clear'; g.weather(); } if (k === 'rain') { S.wx = 'rain'; g.weather(); } if (k === 'real') { S.hour = null; S.wx = 'live'; g.weather(); }
    if (k === 'mark') { const m = g.G.mark || (g.G.job && (() => { const q = (g.G.job.stage ? g.G.job.b : g.G.job.a)?.p; return q && { x: q[0], z: q[2] }; })()); if (!m) return g.toast('Set a marker first', 'Tap a place on the map or in an app', 2200); const o = v || P; o.x = P.x = m.x; o.z = P.z = m.z; o.y = P.y = g.surface(m.x, m.z); if (v) v.v = 0; } if (k === 'miss') { S.mis ||= { done: [] }; S.mis.all = 1; } g.toast(ONCE[k][0], 'Done', 1500); g.audio.tone(988, .12, .06); g.save();
  }
  get codes() { return this._c ||= [...Object.entries(CHEATS).map(([k, x]) => [x[2], () => this.set(k, !this.c[k])]), ...Object.entries(ONCE).map(([k, x]) => [x[1], () => this.once(k)]), ['BEHONEST', () => { for (const k in CHEATS) this.set(k, false); }]]; }
  // answers true when the letter belongs to a code being typed, so that it does not also open the map or throw a punch
  key(e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^Key[A-Z]$/.test(e.code || '') || !e.isTrusted && !this.test) return false; const t = performance.now(); if (t - (this.at || 0) > 2500) this.buf = ''; this.at = t; this.buf = ((this.buf || '') + e.code[3]).slice(-14);
    for (const [c, f] of this.codes) if (this.buf.endsWith(c)) { this.buf = ''; f(); return true; } for (let n = Math.min(this.buf.length, 13); n >= 2; n--) { const q = this.buf.slice(-n); if (!/^[WASD]+$/.test(q) && this.codes.some(x => x[0].startsWith(q))) return true; } return false;
  }
}
