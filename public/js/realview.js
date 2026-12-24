// Real view: real street photos shown from the player's own spot, facing the same way as the game camera.
// Photos come from Mapillary (CC BY-SA, credit shown on screen) or from a photo the player opens from their device.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { clamp } from './util.js';
const RAD = Math.PI / 180, GRAPH = 'https://graph.mapillary.com/images', FIELDS = 'id,is_pano,camera_type,computed_geometry,geometry,computed_compass_angle,compass_angle,captured_at,creator,thumb_2048_url,thumb_original_url,width,height';
const dist = (a, b) => Math.hypot((b.lat - a.lat) * 111320, (b.lon - a.lon) * 111320 * Math.cos(a.lat * RAD)), bearing = (a, b) => (Math.atan2((b.lon - a.lon) * Math.cos(a.lat * RAD), b.lat - a.lat) / RAD + 360) % 360, turn = (a, b) => Math.abs(((b - a) % 360 + 540) % 360 - 180);
export const mapillaryMap = (lat, lon) => `https://www.mapillary.com/app/?lat=${lat.toFixed(5)}&lng=${lon.toFixed(5)}&z=17`;
export class RealView {
  constructor(renderer, level) {
    this.r = renderer; this.max = Math.min(renderer.capabilities.maxTextureSize, [4096, 4096, 8192, 8192][level]); this.on = false; this.split = 0; this.cur = null; this.list = []; this.busy = false; this.cool = 0;
    this.u = { t: { value: null }, c: { value: 0 }, flat_: { value: 0 }, fov: { value: new THREE.Vector2(.64, .48) } }; this.scene = new THREE.Scene();
    const m = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthTest: false, depthWrite: false, transparent: true, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform sampler2D t;uniform float c,flat_;uniform vec2 fov;void main(){vec3 r=normalize(d);float h=atan(r.x,-r.z)-c;vec2 uv;float a=1.;
       if(flat_<.5){uv=vec2(fract(.5+h/6.2831853),.5+asin(clamp(r.y,-1.,1.))/3.1415927);}
       else{float k=length(r.xz);vec3 l=vec3(k*sin(h),r.y,k*cos(h));if(l.z<.05)discard;vec2 p=l.xy/l.z/fov;uv=p*.5+.5;vec2 e=1.-abs(p);a=smoothstep(0.,.025,min(e.x,e.y));if(a<=0.)discard;}
       gl_FragColor=vec4(texture2D(t,uv).rgb,a);}` })); m.frustumCulled = false; this.scene.add(m);
  }
  get ready() { return !!CONFIG.mapillaryToken; }
  async search(p) {
    const k = .0035, q = new URLSearchParams({ access_token: CONFIG.mapillaryToken, fields: FIELDS, limit: '150', bbox: [p.lon - k, p.lat - k, p.lon + k, p.lat + k].map(x => x.toFixed(6)).join() }); const r = await fetch(`${GRAPH}?${q}`), j = await r.json().catch(() => ({})); if (!r.ok) throw Error(r.status === 401 || r.status === 403 || j?.error?.code === 190 ? 'Mapillary did not accept the access token in js/config.js.' : 'Mapillary could not answer just now. Try again in a minute.');
    this.list = (Array.isArray(j.data) ? j.data : []).map(d => { const g = (d.computed_geometry || d.geometry)?.coordinates; return g && { id: String(d.id), lat: +g[1], lon: +g[0], dir: +(d.computed_compass_angle ?? d.compass_angle ?? 0), pano: !!d.is_pano, w: +d.width || 4, h: +d.height || 3, by: d.creator?.username, at: d.captured_at, small: d.thumb_2048_url, big: d.thumb_original_url }; }).filter(d => d && Number.isFinite(d.lat) && Number.isFinite(d.lon) && /^https:/.test(d.small || d.big || '')); this.at = p; return this.list;
  }
  // open the closest photo, preferring full 360 degree ones
  async near(p) { await this.search(p); const s = [...this.list].sort((a, b) => (dist(p, a) + (a.pano ? 0 : 120)) - (dist(p, b) + (b.pano ? 0 : 120)))[0]; if (!s) return null; await this.show(s); return s; }
  // openly licensed photos taken near here, from Wikimedia Commons (no key needed; the page must be allowed to reach it)
  async commons(p) {
    const q = new URLSearchParams({ action: 'query', generator: 'geosearch', ggscoord: `${p.lat.toFixed(5)}|${p.lon.toFixed(5)}`, ggsradius: '10000', ggslimit: '60', ggsnamespace: '6', prop: 'imageinfo|coordinates', colimit: 'max', iiprop: 'url|size|mime|extmetadata', iiextmetadatafilter: 'LicenseShortName|Artist', iiurlwidth: '1280', format: 'json', formatversion: '2', origin: '*' }); const r = await fetch('https://commons.wikimedia.org/w/api.php?' + q); if (!r.ok) return []; const j = await r.json(), plain = h => (new DOMParser().parseFromString(String(h ?? ''), 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    this.near_ = (j.query?.pages || []).map(g => { const i = g.imageinfo?.[0], c = g.coordinates?.[0], m = i?.extmetadata || {}, lic = plain(m.LicenseShortName?.value); if (!i || !c || i.mime !== 'image/jpeg' || !/^(CC0|CC BY|Public domain)/i.test(lic) || i.width < 900 || !/^https:\/\/[a-z.]*wikimedia\.org\//.test(i.thumburl || '') || !/^https:\/\/commons\.wikimedia\.org\//.test(i.descriptionurl || '')) return null; const a = i.width / i.height; if (a < .9 || a > 2.4) return null; return { id: 'c' + g.pageid, commons: true, pano: false, title: plain(g.title.replace(/^File:/, '').replace(/\.\w+$/, '').replace(/_/g, ' ')), by: plain(m.Artist?.value), lic, page: i.descriptionurl, thumb: i.thumburl, small: i.thumburl, w: i.width, h: i.height, km: dist(p, { lat: c.lat, lon: c.lon }) / 1000 }; }).filter(Boolean).sort((a, b) => a.km - b.km).slice(0, 14); return this.near_;
  }
  // walk to the next photo in the direction you are looking
  async walk(dir) {
    if (this.busy || !this.cur?.lat) return false; const go = () => this.list.filter(o => o.id !== this.cur.id && o.pano === this.cur.pano).map(o => ({ o, d: dist(this.cur, o), t: turn(dir, bearing(this.cur, o)) })).filter(x => x.d > 3 && x.d < 90 && x.t < 48).sort((a, b) => a.d * (1 + a.t / 30) - b.d * (1 + b.t / 30))[0]?.o;
    if (this.at && dist(this.at, this.cur) > 230) await this.search(this.cur).catch(() => { }); const n = go(); if (!n) return false; await this.show(n); return true;
  }
  image(src) { return new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(Error('That photo did not load.')); i.src = src; }); }
  put(img) { let s = img; if (img.width > this.max || img.height > this.max) { const k = this.max / Math.max(img.width, img.height), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); s = c; } const t = new THREE.Texture(s); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; this.u.t.value?.dispose(); this.u.t.value = t; }
  async show(s) {
    this.busy = true; const id = this.want = s.id; try { const img = await this.image(s.small || s.big); if (this.want !== id) return; this.put(img); this.cur = s; this.on = true; this.u.c.value = s.dir * RAD; this.u.flat_.value = s.pano ? 0 : 1; const w = .72; this.u.fov.value.set(w, w * s.h / s.w); this.onchange?.(s); if (s.big && s.big !== s.small) this.image(s.big).then(b => { if (this.want === id && this.on) this.put(b); }).catch(() => { }); } finally { this.busy = false; }
  }
  async file(f, dir) { const url = URL.createObjectURL(f); try { const i = await this.image(url), pano = Math.abs(i.width / i.height - 2) < .12; await this.show({ id: 'own' + Date.now(), own: true, small: url, dir, pano, w: i.width, h: i.height, by: null }); } finally { setTimeout(() => URL.revokeObjectURL(url), 4000); } }
  close() { this.on = false; this.split = 0; this.want = null; this.u.t.value?.dispose(); this.u.t.value = null; this.cur = null; this.onchange?.(null); }
  draw(cam) { if (!this.on || !this.u.t.value) return; const r = this.r, w = r.domElement.width, h = r.domElement.height, x = Math.round(w * clamp(this.split)); r.setRenderTarget(null); const ac = r.autoClear; r.autoClear = false; r.setScissorTest(true); r.setScissor(x, 0, w - x, h); r.setViewport(0, 0, w, h); r.render(this.scene, cam); r.setScissorTest(false); r.setScissor(0, 0, w, h); r.autoClear = ac; }
}
