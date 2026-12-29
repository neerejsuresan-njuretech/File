// Recorded human movement and what makes it sit in the world: walks that suit the person, feet that stay where they were put,
// small steps when somebody turns on the spot, hands that go to the thing itself, blows that push a body the way they came from.
// Recordings: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), BVH conversion by Bruce Hahne.
import * as THREE from 'three';
import { clamp, damp, angDiff, hash } from './util.js';
const V3 = THREE.Vector3, hyp = Math.hypot, rnd = Math.random;
export const SPEED = { walk: 1.39, run: 3.42 }; // metres a second each recording really covers
const CALL = { walk: 1.28, run: 3.7 }; // what the rest of the game takes them to be
const UPPER = /^(calls|drinks|grief|cold|eats|joyful|yawn)$/, LEGS = /^(Hips|LeftUpLeg|LeftLeg|LeftFoot|LeftToeBase|RightUpLeg|RightLeg|RightFoot|RightToeBase)\./; // these people stood in an odd stance: their legs are taken from somebody at rest
export function addRecorded(cast, J) {
  const raw = {}, B = J.bones.length; for (const n in J.clips) { const c = J.clips[n], b = atob(c.q), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); raw[n] = { ...c, q: new Int16Array(u.buffer) }; if (c.v) SPEED[n] = c.v; }
  for (const k in cast.src) { const S = cast.src[k]; let hip = .9; S.scene.traverse(o => { if (o.isBone && o.name === 'Hips') hip = o.position.y; }); const m = hip / J.hip;
    for (const n in raw) { let made = null; Object.defineProperty(S.clips, n, { enumerable: false, configurable: true, get: () => { if (made) return made; const c = raw[n], T = Float32Array.from({ length: c.n }, (_, i) => i / c.fps), tr = J.bones.map((b, j) => { const v = new Float32Array(c.n * 4); for (let i = 0; i < c.n; i++) for (let a = 0; a < 4; a++) v[i * 4 + a] = c.q[(i * B + j) * 4 + a] / 32767; return new THREE.QuaternionKeyframeTrack(b + '.quaternion', T, v); }); const mean = a => { let s = 0; for (let i = a; i < c.p.length; i += 3) s += c.p[i]; return s / c.n; }, cx = c.v ? 0 : mean(0), cz = c.v ? 0 : mean(2); tr.push(new THREE.VectorKeyframeTrack('Hips.position', T, c.p.map((v, i) => (v - (i % 3 === 0 ? cx : i % 3 === 2 ? cz : 0)) * m))); if (UPPER.test(n)) { const I = S.clips.i_her && k[0] === 'f' ? S.clips.i_her : S.clips.i_hip || S.clips.idle; for (const t of tr) if (LEGS.test(t.name)) { const u = I.tracks.find(u => u.name === t.name), w = u.values.slice(0, u.getValueSize()), z = t.getValueSize(); for (let i = 0; i < t.values.length; i++) t.values[i] = w[i % z]; } } return made = new THREE.AnimationClip(n, -1, tr); } }); } }
  cast.recorded = 1;
}
// ---------- which recording suits this person now
const MOOD = { sad: 'w_sad', hurt: 'w_hurt', afraid: 'w_scared', shy: 'w_shy', proud: 'w_proud', happy: 'w_happy', love: 'w_happy', tired: 'w_easy', angry: 'w_firm' };
export const MANNER = (p, age, trait) => p.name[0] === 'f' ? (hash(p.id + 'gait') % 3 ? 'w_her' : 'w_her2') : age > 50 ? 'w_old' : { restless: 'w_quick', dreamy: 'w_easy', proud: 'w_firm', suspicious: 'w_look', curious: 'w_normal', careful: 'w_shy', practical: 'w_firm', talkative: 'w_happy' }[trait] || ['w_normal', 'walk', 'w_firm'][hash(p.id + 'gait') % 3];
const STAND = { m: ['idle', 'i_bus', 'i_hip', 'i_bus2'], f: ['idle', 'i_her', 'i_hip'] }, SAY = ['say1', 'say2', 'say3', 'talk'], SWAP = { laugh: ['guffaw', 'guffaw2'], cry: ['grief'], cheer: ['joyful'], eat: ['eats'] };
// name of the clip to play in place of k, and how fast
export function wear(p, k, speed) {
  const has = n => p.act[n]; if (k === 'walk') { const v = speed * CALL.walk, L = [MOOD[p.fk], p.manner, 'walk']; for (const n of L) { if (!n || !has(n)) continue; const r = v / SPEED[n]; if (n === 'walk' || r > .62 && r < 1.6) return [n, r]; } return [k, speed]; } if (k === 'run') return [k, speed * CALL.run / SPEED.run];
  if (k === 'idle') { const now = p.mixer.time; if (p.held || p.phone_) return ['idle', speed]; if (!p.std || p.clip0 !== 'idle' && now - (p.std.t || 0) > 5 || now > p.std.till) { const L = STAND[p.name[0] === 'f' ? 'f' : 'm'].filter(has); p.std = { n: p.std ? L[Math.floor(rnd() * L.length)] : L[hash((p.id || p.name) + 'std') % L.length], t: now, till: now + 16 + rnd() * 26 }; } return [p.std.n || 'idle', speed * (.9 + (hash(p.id || 'x') % 20) / 100)]; }
  if (k === 'talk') { if (p.clip0 !== 'talk' || !p.tk) { const L = SAY.filter(has); p.tk = L[Math.floor(rnd() * L.length)]; } return [p.fk === 'angry' && has('row1') ? (hash(p.id + 'row') % 2 ? 'row1' : 'row2') : p.tk || k, speed]; }
  const L = SWAP[k]; if (L) { const n = L[hash((p.id || p.name) + k) % L.length]; if (has(n)) return [n, speed]; } return [k, speed];
}
// ---------- when each foot carries weight in a recording: worked out once per recording
const TAB = new Map(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), UP = new V3(0, 1, 0);
function table(p, r) {
  const c = p.cur?.getClip(); if (!c) return null; if (TAB.has(c.name)) return TAB.get(c.name); if (table.at === p.mixer.time) return null; table.at = p.mixer.time; const root = table.cast.clone(p.name), mx = new THREE.AnimationMixer(root), B = {}; root.traverse(o => { if (o.isBone) B[o.name] = o; }); const a = mx.clipAction(c); a.play(); const N = clamp(Math.ceil(c.duration * 24), 8, 110), h = c.duration / N, F = [[], []], P = new V3();
  for (let i = 0; i < N; i++) { mx.setTime(i * h); root.updateMatrixWorld(true); ['Left', 'Right'].forEach((S, s) => { const an = P.setFromMatrixPosition(B[S + 'Foot'].matrixWorld).clone(), to = B[S + 'ToeBase'] ? P.setFromMatrixPosition(B[S + 'ToeBase'].matrixWorld).clone() : an; F[s].push([an, to]); }); }
  const lo = [1, 0].map(k => Math.min(...F[0].concat(F[1]).map(f => f[k ? 0 : 1].y))); /* lowest ankle, lowest toe */ const nm = c.name.toLowerCase().split(/[ (]/)[0], v = SPEED[nm] ?? SPEED[nm.replace(/^.*_(walk|run)$/, '$1')] ?? 0, T = { n: N, h, c: [new Uint8Array(N), new Uint8Array(N)], v, start: 0 };
  T.est = (() => { const L = []; for (const s of [0, 1]) for (let i = 0; i < N; i++) { const [a0, t0] = F[s][i], [a1, t1] = F[s][(i + 1) % N], [b0, u0] = F[s][(i - 1 + N) % N]; if (t0.y - lo[1] < .02) L.push(-(t1.z - u0.z) / (2 * h)); } return L.sort((a, b) => a - b)[L.length >> 1]; })();
  for (const s of [0, 1]) for (let i = 0; i < N; i++) { const [a0, t0] = F[s][i], [a1, t1] = F[s][(i + 1) % N], [b0, u0] = F[s][(i - 1 + N) % N], heel = a0.y - lo[0], toe = t0.y - lo[1], va = hyp(a1.x - b0.x, (a1.z - b0.z) + 2 * h * v) / (2 * h), vt = hyp(t1.x - u0.x, (t1.z - u0.z) + 2 * h * v) / (2 * h); const c = (heel < .035 && va < .55 + v * (v > 2.5 ? .5 : .25) ? 1 : 0) | (toe < .03 && vt < .55 + v * (v > 2.5 ? .5 : .25) ? 2 : 0); T.c[s][i] = c === 3 && v && a1.y - b0.y > .003 ? 2 : c; } /* once the heel comes up the ball of the foot is what stays */
  { const L = T.c[0]; for (let i = 0; i < N; i++) if (L[i] && !L[(i - 1 + N) % N]) { T.start = i / N; break; } } mx.uncacheRoot(root); TAB.set(c.name, T); return T;
}
export const setCast = c => { table.cast = c; }, strike = n => TAB.get(n)?.start;
export const contactAt = (p, r) => { const T = table(p, r), a = p.cur; if (!T || !a) return null; const i = Math.min(T.n - 1, Math.floor((a.time % a.getClip().duration) / T.h)); return [T.c[0][Math.max(0, i)], T.c[1][Math.max(0, i)], T.v]; };
// ---------- feet. `leg(S, goal)` bends hip and knee so the ankle reaches the goal; `at(o)` gives a joint's place
const fa = new V3(), ft = new V3();
export function plant(p, r, o, dt, g, h, tools) {
  const C = contactAt(p, r), { up, at, leg, spin } = tools, R = p.root.position, still = !C || C[2] < .2, S1 = new V3(Math.sin(h), 0, Math.cos(h)), out = []; const F = o.feet ||= [0, 1].map(() => ({ x: 0, z: 0, on: 0, lx: 0, lz: 0, ly: 0, st: 0 })); if (!C) { for (const f of F) { f.on = 0; f.x = damp(f.x, 0, 9, dt); f.z = damp(f.z, 0, 9, dt); } return; }
  let drop = 0; const kids = ['Left', 'Right'].map((S, s) => { for (const n of ['UpLeg', 'Leg', 'Foot']) up(r[S + n]); const toe = r[S + 'ToeBase']; if (toe) up(toe); return { S, a: at(r[S + 'Foot'], new V3()), t: toe ? at(toe, new V3()) : at(r[S + 'Foot'], new V3()) }; });
  for (const s of [0, 1]) {
    const f = F[s], k = kids[s], c = C[s], O = F[1 - s]; let ref = c & 1 ? 1 : c & 2 ? 2 : 0; const q = ref === 2 ? k.t : k.a; let lift = 0;
    if (f.st > 0) { // a small step to where the body now wants the foot
      f.st -= dt / .30; const u = clamp(1 - f.st), w = u * u * (3 - 2 * u); f.x = f.sx * (1 - w); f.z = f.sz * (1 - w); f.y = f.sy * (1 - w); lift = Math.sin(u * Math.PI) * .065; f.on = 0; if (f.st <= 0) f.st = 0;
    } else if (ref) {
      if (f.on !== ref) { f.on = ref; f.lx = q.x + f.x; f.lz = q.z + f.z; f.lh = h - (f.y || 0); } const ex = f.lx - q.x, ez = f.lz - q.z, e = hyp(ex, ez), ty = angDiff(h, f.lh); f.x = ex; f.z = ez; f.y = ty;
      if (e > 1.2) { f.x = f.z = f.y = 0; f.on = 0; } else if (still ? (e > .10 || Math.abs(ty) > .42) && !(O.st > 0) : e > (C[2] > 2.5 ? .34 : .20)) { if (still) { f.st = 1; f.sx = ex; f.sz = ez; f.sy = ty; } else { f.x *= .20 / e; f.z *= .20 / e; f.lx = q.x + f.x; f.lz = q.z + f.z; } }
    } else { f.on = 0; const d = Math.exp(-dt * 11); f.x *= d; f.z *= d; f.y = (f.y || 0) * d; }
    const gx = k.a.x + f.x, gz = k.a.z + f.z, sole = clamp(1 - (k.a.y - R.y - .10) * 5), G = clamp(g.surface(gx, gz, R.y + .3) - R.y, -.24, .24) * sole; f.g = damp(f.g || 0, G, 18, dt); fa.set(gx, k.a.y + f.g + lift, gz); out.push(fa.clone()); drop = Math.min(drop, f.g);
    const hipP = at(r[k.S + 'UpLeg'], ft), len = o.leg ||= at(r.LeftUpLeg, new V3()).distanceTo(at(r.LeftLeg, new V3())) + at(r.LeftLeg, new V3()).distanceTo(at(r.LeftFoot, new V3())), d = hipP.distanceTo(fa); if (d > len - .006) drop = Math.min(drop, -Math.min(.14, d - len + .006));
  }
  o.lo = damp(o.lo || 0, drop, 14, dt); const move = Math.abs(o.lo) > .004 || F.some(f => Math.abs(f.x) + Math.abs(f.z) + Math.abs(f.g || 0) > .004 || f.st > 0 || Math.abs(f.y || 0) > .02); if (!move) return; r.Hips.position.y += o.lo; up(r.Hips); kids.forEach((k, s) => { up(r[k.S + 'UpLeg']); leg(k.S, out[s], S1, F[s].y || 0); });
}
// ---------- a hand (or foot) that goes to the thing itself: p.touch = { S, to: () => Vector3, t, at, end, leg }
export function touch(p, r, dt, h, tools) { const T = p.touch; if (!T) return; T.t += dt; if (T.t < 0) return; if (T.t > T.end) { p.touch = null; return; } const w = T.t < T.at ? clamp(T.t / T.at) ** 1.6 : clamp(1 - (T.t - T.at - (T.hold || .06)) / Math.max(.05, T.end - T.at - (T.hold || .06))), k = w * w * (3 - 2 * w), G0 = T.to(), G = G0 && G0.isVector3 ? G0 : G0 && new V3(G0.x, G0.y, G0.z); if (!G || k < .01) return; tools.arm(T.S, G, k * (T.k ?? 1), h, T.leg); }
// ---------- a blow: the part that was hit goes first, the rest follows, then it comes back
export function jolt(p, r, dt, tools) { const J = p.jolt; if (!J) return; J.t += dt; const e = Math.exp(-J.t * 6.5) * Math.sin(Math.min(1, J.t * 9) * Math.PI * .5) * J.k; if (J.t > .9) { p.jolt = null; return; } const ax = new V3(J.z, 0, -J.x), tw = J.side * e * .7; for (const [b, k] of J.low ? [['Spine', -.45], ['Spine2', -.25], ['Neck', .3]] : [['Spine', .16], ['Spine2', .30], ['Neck', .42], ['Head', .5]]) { tools.up(r[b]); tools.spinBy(r[b], ax, e * k); tools.spinBy(r[b], UP, tw * Math.abs(k)); } }
export const struck = (p, from, k, low) => { if (!p || !from) return; const x = (p.x ?? 0) - (from.x ?? 0), z = (p.z ?? 0) - (from.z ?? 0), l = hyp(x, z) || 1; p.jolt = { x: x / l, z: z / l, k, low, side: rnd() < .5 ? -1 : 1, t: 0 }; };
export const TABS = TAB;
