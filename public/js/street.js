// Real streets: a real photograph becomes the place. Its horizon, ground, walls and front objects are measured (photos/photos.json),
// so people, vehicles and players stand in it at the right size, behind the right things, with shadows from the photo's own sun.
import * as THREE from 'three';
import { clamp, lerp, damp, kmBetween } from './util.js';
const RAD = Math.PI / 180;
export const commonsPage = f => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(f.replace(/ /g, '_'));
export class Photos {
  constructor() { this.list = []; }
  async load() { const r = await fetch('photos/photos.json'); if (!r.ok) throw Error('photos'); this.list = await r.json(); for (const p of this.list) p.url = `photos/${p.id}.webp`; }
  get(id) { return this.list.find(p => p.id === id); }
  near(lat, lon, f = () => true) { let b = null, d = 1e9; for (const p of this.list) if (f(p)) { const k = kmBetween(lat, lon, p.lat, p.lon); if (k < d) { d = k; b = p; } } return b && { p: b, km: d }; }
  forTown(t) { const a = this.list.find(p => p.town === t.name); if (a) return a; const n = this.near(t.lat, t.lon); return n && n.km < 14 ? n.p : null; }
}
const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
// the photo as a place the rest of the game understands: same fields as a built town
export function photoTown(ph, place, tex) {
  const w = ph.walk, cx = w.cx ?? ph.w / 2, f = 1.5 * cx, hy = w.hy, ch = w.ch, group = new THREE.Group();
  const G = (u, v) => { const z = -f * ch / Math.max(v - hy, 3); return [(u - cx) * -z / f, z]; }, px = (x, z, y = 0) => { const d = Math.max(-z, .2); return [cx + x * f / d, hy + (ch - y) * f / d]; };
  const wall = u => { const c = w.c; if (u <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (u < c[i][0]) { const a = c[i - 1], b = c[i]; return lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0] || 1)); } return c.at(-1)[1]; };
  const ok = (x, z) => { if (z > -.5) return false; const [u, v] = px(x, z); return u > 14 && u < ph.w - 14 && v < ph.h - 5 && v > Math.max(wall(u) + 2, w.lim ?? 0) && !w.b.some(b => inside(u, v, b)); };
  // shadows land on the photographed ground
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(240, 170).rotateX(-Math.PI / 2).translate(0, 0, -84), new THREE.ShadowMaterial({ opacity: lerp(.62, .16, w.wx[0]), fog: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); sh.receiveShadow = true; sh.renderOrder = -1; group.add(sh);
  // poles, railings, parked cars and signs that really stand in front
  const cut = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, fog: false }); for (const [row, P] of w.o) { const d = row > 9000 ? .5 : f * ch / Math.max(row - hy, 3); const s = new THREE.Shape(P.map(([u, v]) => new THREE.Vector2((u - cx) * d / f, ch - (v - hy) * d / f))), m = new THREE.Mesh(new THREE.ShapeGeometry(s), cut); m.position.z = -d; m.renderOrder = -10; m.frustumCulled = false; group.add(m); }
  const walks = w.p.map(([a, b, c, d]) => ({ a: G(a, b), b: G(c, d) }));
  const lanes = w.l.map(L => { const P = L.map(([u, v]) => G(u, v)), ext = (a, b, v) => { if (v - hy < 30) return a; const dx = a[0] - b[0], dz = a[1] - b[1], l = Math.hypot(dx, dz) || 1; return [a[0] + dx / l * 9, a[1] + dz / l * 9]; }; const q = [ext(P[0], P[1], L[0][1]), ...P, ext(P.at(-1), P.at(-2), L.at(-1)[1])]; const c = new THREE.CatmullRomCurve3(q.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); return { pts: c.getSpacedPoints(60).map(p => [p.x, p.z]), open: 1, poly: 1, v: 6.2 }; });
  const [az, el] = w.sun, sun = new THREE.Vector3(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD));
  const T = { group, photo: ph, tex, boxes: [], shops: [], homes: [], lamps: [], parking: [], floors: [], minis: [], roads: [], seats: [], anims: [], walks, lanes, biome: place.biome, waterY: -999, town: place, half: 1e7, sun, wx: { cloud: w.wx[0], rain: w.wx[1], fog: w.wx[2] }, surface: () => 0, tris: 0, px, G, ok, f, cx, hy, ch };
  { const [x, z] = G(...w.s); T.spawn = [x, z, Math.PI * .92]; T.safe = [x, z]; }
  // keep someone on the ground that is open in the photo, sliding along edges
  T.clip = o => { const s = T.safe; if (!ok(o.x, o.z)) { if (ok(o.x, s[1])) o.z = s[1]; else if (ok(s[0], o.z)) o.x = s[0]; else { o.x = s[0]; o.z = s[1]; } } T.safe = [o.x, o.z]; };
  T.dispose = () => { group.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); sh.material.dispose(); cut.dispose(); tex.dispose(); };
  return T;
}
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
// draws the photo, then the game's people and vehicles over it
export class StreetView {
  constructor(r, post) {
    this.r = r; this.post = post; this.pan = new THREE.Vector2(); this.c = new THREE.Vector2(); this.z = 1;
    this.m = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, p: { value: null }, win: { value: new THREE.Vector4(0, 0, 1, 1) }, ex: { value: 1 }, time: { value: 0 }, sat: { value: 1 } }, fragmentShader: `varying vec2 v;uniform sampler2D t,p;uniform vec4 win;uniform float ex,time,sat;
      vec3 aces(vec3 x){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=I*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(O*x,0.,1.);}
      void main(){vec3 ph=texture2D(p,win.xy+v*win.zw).rgb;vec4 c=texture2D(t,v);float a=clamp(c.a,0.,1.);vec3 h=a>.002?c.rgb/a:vec3(0.);h=aces(h*ex*1.12);float l=dot(h,vec3(.2126,.7152,.0722));h=mix(vec3(l),h,sat)*.985+.008;
       vec3 o=ph*(1.-a)+h*a;o=mix(o*12.92,1.055*pow(max(o,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,o));float g=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(o+g*.016*a,1.);}` });
  }
  look(dx, dy) { this.pan.x -= dx * .9; this.pan.y -= dy * .9; this.hold = 1.6; }
  // the part of the photo on screen follows the player, and drags with the mouse or finger
  aim(T, P, W, H, dt, moving, snap) {
    const ph = T.photo, s = Math.max(W / ph.w, H / ph.h) * this.z, vw = W / s, vh = H / s; const [u, v] = T.px(P.x, P.z), tall = 1.75 * (v - T.hy) / T.ch; this.hold = Math.max(0, (this.hold || 0) - dt); if (moving && !this.hold) this.pan.multiplyScalar(Math.exp(-2.2 * dt));
    this.pan.x = clamp(this.pan.x, -ph.w, ph.w); this.pan.y = clamp(this.pan.y, -ph.h, ph.h); const cl = (c, half, full) => half * 2 >= full ? full / 2 : clamp(c, half, full - half); let tx = u + this.pan.x / s, ty = v - tall * .5 - vh * .10 + this.pan.y / s; const X = cl(tx, vw / 2, ph.w), Y = cl(ty, vh / 2, ph.h); if (this.hold) { this.pan.x += (X - tx) * s; this.pan.y += (Y - ty) * s; }
    const k = this.hold ? 14 : 3.2; this.c.set(snap ? X : damp(this.c.x, X, k, dt), snap ? Y : damp(this.c.y, Y, k, dt)); this.win = [cl(this.c.x, vw / 2, ph.w) - vw / 2, cl(this.c.y, vh / 2, ph.h) - vh / 2, vw, vh];
  }
  lens(T, cam) { const [x, y, w, h] = this.win, n = .15, k = n / T.f; cam.position.set(0, T.ch, 0); cam.rotation.set(0, 0, 0); cam.scale.set(1, 1, 1); cam.updateMatrixWorld(); cam.projectionMatrix.makePerspective((x - T.cx) * k, (x + w - T.cx) * k, (T.hy - y) * k, (T.hy - y - h) * k, n, 500, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
  draw(T, scene, cam, sky, time) {
    const r = this.r, ph = T.photo, [x, y, w, h] = this.win; r.setClearColor(0, 0); r.setRenderTarget(this.post.main); r.clear(); r.render(scene, cam); r.setClearColor(0, 1); const u = this.m.uniforms; u.t.value = this.post.main.texture; u.p.value = T.tex; u.win.value.set(x / ph.w, 1 - (y + h) / ph.h, w / ph.w, h / ph.h); u.ex.value = sky.exposure * (ph.walk.ex ?? 1); u.sat.value = ph.walk.sat ?? .96; u.time.value = time % 10; this.post.pass(this.m, null);
  }
}
