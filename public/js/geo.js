import { clamp, hash, kmBetween } from './util.js';
export class Kerala {
  constructor(d) { this.d = d; this.towns = d.towns.map(t => ({ name: t[0], ml: t[1], lat: t[2], lon: t[3], kind: t[4], district: t[5] })); this.box = [74.8, 8.22, 77.48, 12.85]; }
  inRing(r, x, y) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }
  district(lat, lon) { for (const k in this.d.districts) if (this.d.districts[k].r.some(r => this.inRing(r, lon, lat))) return k; return null; }
  span(lat) { const X = []; for (const r of this.d.state) for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i]; if ((a[1] > lat) !== (b[1] > lat)) X.push(a[0] + (lat - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } return X.length ? [Math.min(...X), Math.max(...X)] : [lat, lat]; }
  nearest(lat, lon) { let b, bd = 1e9; for (const t of this.towns) { const d = kmBetween(lat, lon, t.lat, t.lon); if (d < bd) { bd = d; b = t; } } return { t: b, km: bd }; }
  // the town ahead when you drive off the end of the road
  toward(lat, lon, north, not) { let b = null, bs = 1e9; for (const t of this.towns) { const dy = (t.lat - lat) * (north ? 1 : -1), dx = Math.abs(t.lon - lon) * .98; if (dy < .012 || t.name === not) continue; const d = Math.hypot(dx, dy); if (dx > dy * 2.2) continue; const s = d * (1 + dx / dy * .5); if (s < bs) { bs = s; b = t; } }
    if (!b) for (const t of this.towns) if (t.name !== not && Math.abs(t.lat - lat) < .012 && Math.abs(t.lon - lon) < .3) b = t; return b; }
  place(lat, lon, t) {
    const dist = t?.district ?? this.district(lat, lon); if (!dist) return null; const [w, e] = this.span(lat), coast = (lon - w) * 111 * Math.cos(lat * .01745), f = (lon - w) / (e - w || 1); let kind = t?.kind; const near = this.nearest(lat, lon);
    if (!kind) kind = coast < 2.5 ? 'coast' : dist === 'Alappuzha' || (dist === 'Kottayam' && lon < 76.47) || (dist === 'Ernakulam' && coast < 14) || (dist === 'Kollam' && coast < 8) ? 'backwater' : dist === 'Idukki' || dist === 'Wayanad' || f > .8 ? 'hills' : near.km < 3 && near.t.kind === 'city' ? 'city' : 'midland';
    const n = t?.name, p = { name: n ?? 'Near ' + near.t.name, ml: t?.ml ?? near.t.ml, lat, lon, district: dist, dml: this.d.districts[dist].ml, kind, seed: hash((n ?? '') + lat.toFixed(3) + lon.toFixed(3)) };
    p.biome = kind === 'coast' || kind === 'backwater' ? kind : kind; p.sea = kind === 'coast' || ['Kozhikode', 'Kollam', 'Kannur'].includes(n); p.lake = kind === 'backwater' || n === 'Kochi'; const a = this.toward(lat, lon, true, n), b = this.toward(lat, lon, false, n); p.next = { n: a, s: b }; p.ahead = a && [a.name, a.ml]; p.behind = b && [b.name, b.ml]; return p;
  }
}
export const KIND = { coast: 'Beach and fishing coast', backwater: 'Backwaters and canals', city: 'City centre', midland: 'Midland town and paddy', hills: 'Western Ghats and tea' };
// Official Google Maps URL: opens the real panorama for these coordinates
export const streetViewUrl = (lat, lon, h) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lon.toFixed(6)}&heading=${Math.round(h)}`;
export class MapView {
  constructor(cv, K, onPick) {
    this.c = cv; this.K = K; this.z = 1; this.x = 76.15; this.y = 10.53; this.sel = null; const P = new Map(); let moved = 0, pd = 0;
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.offsetX, e.offsetY]); moved = 0; pd = 0; };
    cv.onpointermove = e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.offsetX - p[0], dy = e.offsetY - p[1]; if (P.size === 1) { this.x -= dx / this.s / .985; this.y += dy / this.s; moved += Math.abs(dx) + Math.abs(dy); } P.set(e.pointerId, [e.offsetX, e.offsetY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) this.zoom(d / pd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pd = d; moved = 99; } this.draw(); };
    cv.onpointerup = cv.onpointercancel = e => { P.delete(e.pointerId); if (e.type === 'pointerup' && moved < 8 && !P.size) { const [lon, lat] = this.inv(e.offsetX, e.offsetY); let hit = null, hd = 26; for (const t of K.towns) { const [a, b] = this.pt(t.lon, t.lat), d = Math.hypot(a - e.offsetX, b - e.offsetY); if (d < hd) { hd = d; hit = t; } } onPick(hit ? K.place(hit.lat, hit.lon, hit) : K.place(lat, lon)); } };
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0015), e.offsetX, e.offsetY); this.draw(); }, { passive: false }); new ResizeObserver(() => this.draw()).observe(cv);
  }
  zoom(k, px, py) { const [a, b] = this.inv(px, py); this.z = clamp(this.z * k, 1, 14); this.fit(); const [c, d] = this.inv(px, py); this.x += a - c; this.y += b - d; }
  fit() { const h = this.c.clientHeight, w = this.c.clientWidth; this.s = Math.min(h / 4.85, w / 2.85) * this.z; this.x = clamp(this.x, 74.7, 77.6); this.y = clamp(this.y, 8.1, 12.9); }
  pt(lon, lat) { return [this.c.clientWidth / 2 + (lon - this.x) * .985 * this.s, this.c.clientHeight / 2 - (lat - this.y) * this.s]; }
  inv(px, py) { return [this.x + (px - this.c.clientWidth / 2) / this.s / .985, this.y - (py - this.c.clientHeight / 2) / this.s]; }
  draw() {
    const c = this.c, w = c.clientWidth, h = c.clientHeight; if (!w) return; const D = Math.min(devicePixelRatio || 1, 2); if (c.width !== w * D | 0 || c.height !== h * D | 0) { c.width = w * D; c.height = h * D; } const g = c.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); this.fit(); g.fillStyle = '#0d3b46'; g.fillRect(0, 0, w, h); const path = r => { g.beginPath(); r.forEach((p, i) => { const q = this.pt(...p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.closePath(); };
    g.strokeStyle = '#ffffff10'; g.lineWidth = 1; for (let l = 8; l <= 13; l += .5) { const [, y] = this.pt(75, l); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } const C = ['#4c8a4f', '#5f9a55', '#3f7d53', '#6fa35a', '#55925d']; let i = 0; for (const r of this.K.d.state) { path(r); g.strokeStyle = '#f0dfae'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(); }
    for (const k in this.K.d.districts) { const q = this.K.d.districts[k], hill = k === 'Idukki' || k === 'Wayanad'; for (const r of q.r) { path(r); g.fillStyle = hill ? '#2f6a4c' : C[i % C.length]; g.fill(); g.strokeStyle = '#0c2f2ecc'; g.lineWidth = 1.2; g.stroke(); } i++; }
    g.lineCap = 'round'; for (const [col, lw] of [['#5b3c17', 5], ['#ffc526', 2.6]]) { g.strokeStyle = col; g.lineWidth = lw; for (const r of this.K.d.roads) { g.beginPath(); r.forEach((p, i) => { const q = this.pt(...p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke(); } }
    const boxes = []; const label = (s, x, y, px, col, must) => { g.font = `700 ${px}px "TC Sign",sans-serif`; const tw = g.measureText(s).width, L = x > w * .62 ? -tw - 9 : 9, b = [x + L - 2, y - px * .6, x + L + tw + 2, y + px * .55]; if (!must && boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) return; boxes.push(b); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#06211fcc'; g.strokeText(s, x + L, y); g.fillStyle = col; g.fillText(s, x + L, y); };
    const order = [...this.K.towns].sort((a, b) => (b.kind === 'city') - (a.kind === 'city')); if (this.me) { const [x, y] = this.pt(this.me.lon, this.me.lat); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = '#e5342b'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
    for (const t of order) { const [x, y] = this.pt(t.lon, t.lat); if (x < -80 || y < -20 || x > w + 80 || y > h + 20) continue; const s = this.sel && this.sel.name === t.name; g.fillStyle = s ? '#ffc526' : '#fff'; g.strokeStyle = '#06211f'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, t.kind === 'city' ? 5.5 : 4, 0, 7); if (!(this.me && this.me.name === t.name)) { g.fill(); g.stroke(); } } for (const t of order) { const [x, y] = this.pt(t.lon, t.lat); if (x < -80 || y < -20 || x > w + 80 || y > h + 20) continue; const s = this.sel && this.sel.name === t.name; label(t.name, x, y, t.kind === 'city' ? 19 : 16, s ? '#ffc526' : '#fff', s); } if (this.sel && this.sel.name.startsWith('Near')) { const [x, y] = this.pt(this.sel.lon, this.sel.lat); g.strokeStyle = '#ffc526'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke(); }
  }
}
