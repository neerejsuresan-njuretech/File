import * as THREE from 'three';
import { mulberry } from './util.js';
const EN = '"TC Sign","Barlow Condensed","Arial Narrow",sans-serif', ML = '"TC Malayalam","Noto Sans Malayalam","Manjari","Nirmala UI",sans-serif';
export const SHOPS = [
  ['Karthika Stores', 'കാർത്തിക സ്റ്റോഴ്സ്', 0, '#0b6b3a', '#fff', 'stores'], ['Kairali Medicals', 'കൈരളി മെഡിക്കൽസ്', 1, '#ffffff', '#c3161c', 'medical'], ['Vastrathalam', 'Apparel boutique', 2, '#5a1236', '#f3d9a2', 'textile'], ['Malabar Bakery', 'മലബാർ ബേക്കറി', 3, '#c8211c', '#ffe9b0', 'bakery'],
  ['Smart Mobiles', 'സ്മാർട്ട് മൊബൈൽസ്', 4, '#0a3f8f', '#ffffff', 'mobile'], ['Periyar Hardware', 'പെരിയാർ ഹാർഡ്‌വെയർ', 5, '#e3a20c', '#1b1b1b', 'hardware'], ['Naadan Vegetables', 'നാടൻ പച്ചക്കറി', 6, '#2f7d22', '#fdfbe8', 'veg'], ['Priya Tailoring', 'പ്രിയ തയ്യൽക്കട', 2, '#e9e4d6', '#6d1a5b', 'tailor'],
  ['Hotel Nila', 'ഹോട്ടൽ നിള', 3, '#8d1f12', '#ffd76a', 'hotel'], ['Deepam Books', 'ദീപം ബുക്സ്', 7, '#123c5a', '#f7f2de', 'books'], ['Swarnam Jewellers', 'സ്വർണ്ണം ജ്വല്ലേഴ്സ്', 4, '#3b0d16', '#eec75c', 'jewel'], ['Style Beauty Parlour', 'ബ്യൂട്ടി പാർലർ', 1, '#d44d85', '#fff', 'salon'],
  ['DoZo', 'Do more with Dozo', 5, '#f6f3e8', '#12804a', 'dozo'], ['B+ Energies', 'Hybrid two-wheelers', 5, '#0f1a14', '#7fe05a', 'bikes'], ['Nila Studio', 'നിള സ്റ്റുഡിയോ', 4, '#222b3a', '#ffcf3a', 'studio'], ['Ayur Vaidyasala', 'ആയുർവേദം', 1, '#1d5a35', '#f4e7b8', 'ayur'],
  ['Friends Cool Bar', 'കൂൾ ബാർ', 3, '#f2c318', '#8b1410', 'coolbar'], ['Anjali Fancy', 'അഞ്ജലി ഫാൻസി', 7, '#7a2a91', '#fff', 'fancy'], ['Royal Footwear', 'റോയൽ ഫുട്‌വെയർ', 7, '#1a1a1a', '#f3f3f3', 'footwear'], ['Kerala Supermarket', 'സൂപ്പർ മാർക്കറ്റ്', 0, '#d9441e', '#fff', 'stores'],
  ['Thalassery Biriyani House', 'തലശ്ശേരി ബിരിയാണി', 3, '#7a1f12', '#ffd98a', 'hotel'],
  ['Kadal Fish Stall', 'കടൽ മീൻകട', 6, '#0f5f8a', '#ffffff', 'fish'],
  ['Lucky Lottery Centre', 'ലോട്ടറി', 7, '#c41e4a', '#ffe54a', 'lottery'],
  ['Speed Auto Works', 'ഓട്ടോ വർക്ക്ഷോപ്പ്', 5, '#22262b', '#ffb01f', 'garage'],
  ['Kasavu Handlooms', 'കസവ് കൈത്തറി', 2, '#f4ead0', '#8a5a12', 'textile'],
  ['Click Internet Cafe', 'ഇന്റർനെറ്റ് കഫേ', 4, '#143a6b', '#9fe0ff', 'cyber'],
  ['Mulla Flowers', 'മുല്ലപ്പൂക്കട', 6, '#f3e6ee', '#a01f5c', 'flowers'],
  ['Kozhikodan Halwa', 'കോഴിക്കോടൻ ഹൽവ', 3, '#e0761a', '#fff6dc', 'bakery'],
  ['Fresh Milk Booth', 'പാൽ ബൂത്ത്', 3, '#1c62b0', '#ffffff', 'milk'],
  ['Iron Fitness Gym', 'ജിം', 5, '#15171a', '#f04a2a', 'gym'],
  ['Clear Vision Opticals', 'ഒപ്റ്റിക്കൽസ്', 4, '#ffffff', '#0d6f7c', 'optics'],
  ['Match Point Sports', 'സ്പോർട്സ്', 7, '#0c7a4b', '#ffffff', 'sports'],
  ['Little Star Toys', 'കളിപ്പാട്ടക്കട', 7, '#f2b81c', '#4a2a8f', 'toys'],
  ['Thattukada', 'തട്ടുകട', 3, '#1d5c3a', '#ffe08a', 'hotel'],
  ['Safar Travels', 'സഫർ ട്രാവൽസ്', 7, '#0f7f86', '#ffffff', 'travel'],
  ['Ruchi Pathram Vessels', 'പാത്രക്കട', 5, '#4a4f55', '#ffffff', 'vessels'],
  ['Dr Mini Dental Care', 'ദന്താശുപത്രി', 1, '#e9f5f7', '#14657a', 'clinic'],
  ['Udaya Electronics', 'ഇലക്ട്രോണിക്സ്', 4, '#9c1420', '#ffffff', 'electronics'],
  ['Haritha Seeds', 'വിത്തും വളവും', 6, '#2c6b25', '#f7f3c8', 'seeds'],
  ['Pet Paradise', 'പെറ്റ് ഷോപ്പ്', 6, '#5a3b8f', '#ffe9a0', 'pets'],
  ['Kairali Bank', 'കൈരളി ബാങ്ക്', 7, '#0a4a7a', '#ffd23c', 'bank'],
  ['Janasevana Kendram', 'ജനസേവന കേന്ദ്രം', 7, '#f0efe8', '#0b5a2e', 'seva'],
  ['Malabar Men’s Salon', 'സലൂൺ', 1, '#1f1f24', '#e8c36a', 'salon'],
];
const canvasTex = (c, an) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
const fit = (g, s, w, px, f) => { let p = px; do { g.font = `700 ${p}px ${f}`; p -= 2; } while (g.measureText(s).width > w && p > 10); };
function grain(g, x, y, w, h, r, a = .1) { for (let i = 0; i < w * h / 420; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * a})`; g.fillRect(x + r() * w, y + r() * h, r() * 5, r() * 14); } }
export function signAtlas(rnd, an, SH = 2048) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = SH; const g = c.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, 2048, 2048); let n = 0;
  const slot = (w, h) => { const i = n++; const x = i % 4 * 512, y = Math.floor(i / 4) * 128; return { x, y, w: 512, h: 128, uv: [x / 2048, 1 - (y + 128) / SH, (x + 512) / 2048, 1 - y / SH] }; };
  const list = SHOPS.map((s, i) => { const q = slot(); const [en, ml, , bg, fg] = s; g.save(); g.beginPath(); g.rect(q.x, q.y, 512, 128); g.clip(); const gd = g.createLinearGradient(0, q.y, 0, q.y + 128); gd.addColorStop(0, bg); gd.addColorStop(1, bg); g.fillStyle = gd; g.fillRect(q.x, q.y, 512, 128);
    g.globalAlpha = .13; g.fillStyle = i % 2 ? '#000' : '#fff'; if (i % 3 === 0) { g.beginPath(); g.moveTo(q.x, q.y + 128); g.lineTo(q.x + 230, q.y); g.lineTo(q.x + 360, q.y); g.lineTo(q.x + 120, q.y + 128); g.fill(); } else if (i % 3 === 1) { g.beginPath(); g.ellipse(q.x + 450, q.y + 120, 170, 110, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = 4; if (i % 4 !== 2) g.strokeRect(q.x + 7, q.y + 7, 498, 114); g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 5; g.shadowOffsetY = 3; g.fillStyle = fg; fit(g, en, 460, 66, EN); g.fillText(en, q.x + 256, q.y + 47); g.shadowBlur = 0; g.shadowOffsetY = 1; const latin = /^[\x00-\x7f]*$/.test(ml); fit(g, ml, 420, latin ? 32 : 34, latin ? EN : ML); g.fillText(ml, q.x + 256, q.y + 97); g.shadowColor = 'transparent'; grain(g, q.x, q.y, 512, 128, rnd, .09); g.restore(); return q.uv; });
  const extra = (draw) => { const q = slot(); g.save(); g.translate(q.x, q.y); g.beginPath(); g.rect(0, 0, 512, 128); g.clip(); draw(g); g.restore(); return q.uv; };
  const named = (en, ml, bg, fg) => extra(g => { g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(9, 9, 494, 110); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, ml, 450, 50, ML); g.fillText(ml, 256, 44); fit(g, en, 440, 42, EN); g.fillText(en, 256, 92); grain(g, 0, 0, 512, 128, rnd, .07); });
  return { list, named, extra, tex: () => canvasTex(c, an) };
}
export function shelfAtlas(an) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'), r = mulberry(5); const hues = ['#d8322a', '#f0b41c', '#1f6fb8', '#2f9a4a', '#f2efe6', '#e8752a', '#7a3a9a', '#f6d8b0', '#1b1b22', '#c9dbe6'];
  const pick = a => a[Math.floor(r() * a.length)];
  for (let k = 0; k < 8; k++) { const X = k % 4 * 512, Y = Math.floor(k / 4) * 512; g.save(); g.translate(X, Y); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); g.fillStyle = ['#c9c2b2', '#e4e8e8', '#d8cdbb', '#e0c9a0', '#dfe4ea', '#8f8a80', '#7b6a50', '#cfc4b0'][k]; g.fillRect(0, 0, 512, 512); const rows = k === 6 ? 4 : k === 2 ? 6 : 7, H = 512 / rows;
    for (let y = 0; y < rows; y++) { const b = (y + 1) * H - 8; let x = 6; g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, y * H, 512, H * .5); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y * H, 512, H);
      while (x < 504) { let w, h, col = pick(hues); if (k === 0) { w = 14 + r() * 22; h = H * (.45 + r() * .4); } else if (k === 1) { w = 10 + r() * 16; h = H * (.35 + r() * .35); col = pick(['#fff', '#dfeaf2', '#e6553f', '#2f7ec2', '#4bae6a', '#f5e6c0']); } else if (k === 2) { w = 44 + r() * 26; h = H * .74; } else if (k === 3) { w = 34 + r() * 12; h = H * .72; col = pick(['#c98a3a', '#e6c26a', '#a9571e', '#f0dca8', '#b8402a', '#7a3b12']); } else if (k === 4) { w = 24 + r() * 10; h = H * .66; col = pick(['#1b1f28', '#28323f', '#e9edf2', '#394b66']); } else if (k === 5) { w = 18 + r() * 40; h = H * (.4 + r() * .45); col = pick(['#5c6168', '#9b9a94', '#b7542a', '#2c4f7a', '#d9b13a', '#3b3b3b']); } else if (k === 6) { w = 60 + r() * 50; h = H * .5; col = pick(['#4f8a2a', '#c8371f', '#e2832a', '#7a2a4a', '#d9c23a', '#6d8f3a', '#8a5a2a']); } else { w = 9 + r() * 12; h = H * (.55 + r() * .3); }
        const y0 = b - h; if (k === 6) { g.fillStyle = '#5a4326'; g.fillRect(x - 2, b - h * .55, w, h * .6); for (let i = 0; i < w * 1.3; i++) { const px = x + r() * (w - 8) + 3, py = y0 + h * .1 + r() * h * .45; g.fillStyle = col; g.globalAlpha = .7 + r() * .3; g.beginPath(); g.arc(px, py, 4 + r() * 4, 0, 7); g.fill(); g.globalAlpha = .35; g.fillStyle = '#fff'; g.beginPath(); g.arc(px - 1.5, py - 2, 1.5, 0, 7); g.fill(); g.globalAlpha = 1; } }
        else { const gd = g.createLinearGradient(x, 0, x + w, 0); g.fillStyle = col; g.fillRect(x, y0, w - 2, h); gd.addColorStop(0, 'rgba(255,255,255,.28)'); gd.addColorStop(.4, 'rgba(255,255,255,0)'); gd.addColorStop(1, 'rgba(0,0,0,.38)'); g.fillStyle = gd; g.fillRect(x, y0, w - 2, h);
          if (k === 2) for (let i = 1; i < 6; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.18)'; g.fillRect(x, y0 + h * i / 6, w - 2, 2.5); } else if (k === 3) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 3, y0, 4, h); g.fillStyle = '#a33'; g.fillRect(x - 1, y0 - 5, w, 7); } else { g.fillStyle = pick(['#fff', '#fbe9a0', '#111', '#d33']); g.globalAlpha = .75; g.fillRect(x + 2, y0 + h * .3, w - 6, h * .26); g.globalAlpha = 1; } } x += w + r() * 3; }
      g.fillStyle = k === 1 || k === 4 ? '#f4f6f7' : '#6a5136'; g.fillRect(0, b, 512, 8); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, b + 6, 512, 3); } g.restore(); }
  return { tex: canvasTex(c, an), uv: k => [k % 4 / 4, 1 - (Math.floor(k / 4) + 1) / 2, (k % 4 + 1) / 4, 1 - Math.floor(k / 4) / 2] };
}
// big hoardings and direction gantries
export function boardAtlas(town, ahead, behind, an) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 2048; const g = c.getContext('2d'), r = mulberry(11); const uv = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048]; const out = {};
  const ad = (k, x, y, draw) => { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 1024, 512); g.clip(); draw(); grain(g, 0, 0, 1024, 512, r, .05); g.restore(); out[k] = uv(x, y, 1024, 512); };
  const T = (s, x, y, px, f, col, al = 'left', w = 940) => { g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; fit(g, s, w, px, f); g.fillText(s, x, y); };
  ad('dozo', 0, 0, () => { g.fillStyle = '#f6f3e8'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#12804a'; g.beginPath(); g.ellipse(930, 470, 520, 400, -.3, 0, 7); g.fill(); T('DoZo', 60, 170, 230, EN, '#12804a'); T('Do more with Dozo', 66, 320, 74, EN, '#1c3a2a'); T('Rentals and gig work across Kerala', 66, 400, 44, EN, '#3a5a48', 'left', 560); g.strokeStyle = '#f6f3e8'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.arc(815, 300, 90, .6, 5.4); g.stroke(); g.beginPath(); g.moveTo(815, 300); g.lineTo(880, 235); g.stroke(); });
  ad('vastra', 1024, 0, () => { const q = g.createLinearGradient(0, 0, 1024, 512); q.addColorStop(0, '#5a1236'); q.addColorStop(1, '#2c0a20'); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 14; i++) { g.fillStyle = ['#c79a3b', '#8e1f4a', '#e8d6a0', '#a83255'][i % 4]; g.globalAlpha = .9; g.beginPath(); g.moveTo(640 + i * 30, 0); g.bezierCurveTo(600 + i * 34, 180, 760 + i * 22, 330, 640 + i * 34, 512); g.lineTo(662 + i * 34, 512); g.bezierCurveTo(782 + i * 22, 330, 622 + i * 34, 180, 662 + i * 30, 0); g.fill(); } g.globalAlpha = 1; T('Vastrathalam', 60, 200, 130, EN, '#f3d9a2', 'left', 560); T('Apparel boutique', 64, 310, 60, EN, '#fff', 'left', 520); });
  ad('bplus', 0, 512, () => { g.fillStyle = '#0f1a14'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#7fe05a'; g.fillRect(0, 440, 1024, 72); T('B+ Energies', 60, 160, 170, EN, '#fff'); T('Hybrid two-wheelers', 64, 290, 76, EN, '#7fe05a'); T('Charge at home. Ride all week.', 64, 476, 46, EN, '#0f1a14'); g.strokeStyle = '#7fe05a'; g.lineWidth = 16; for (const x of [720, 930]) { g.beginPath(); g.arc(x, 370, 52, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(720, 370); g.lineTo(790, 370); g.lineTo(850, 290); g.lineTo(900, 290); g.lineTo(930, 370); g.stroke(); });
  ad('city', 1024, 512, () => { const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#f6a93b'); q.addColorStop(.6, '#e8633a'); q.addColorStop(1, '#0d4a52'); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#fff2c4'; g.beginPath(); g.arc(780, 250, 95, 0, 7); g.fill(); g.fillStyle = '#0d3b42'; g.fillRect(0, 360, 1024, 160); for (const [x, h] of [[640, 250], [900, 300], [980, 210]]) { g.lineWidth = 12; g.strokeStyle = '#0d3b42'; g.beginPath(); g.moveTo(x, 400); g.quadraticCurveTo(x + 14, 300, x + 6, 400 - h); g.stroke(); for (let i = 0; i < 9; i++) { g.lineWidth = 7; g.beginPath(); g.moveTo(x + 6, 400 - h); const a = i / 9 * 6.28; g.quadraticCurveTo(x + 6 + Math.cos(a) * 60, 400 - h + Math.sin(a) * 30 - 30, x + 6 + Math.cos(a) * 95, 400 - h + Math.sin(a) * 40 + 35); g.stroke(); } } T(town[1], 60, 130, 110, ML, '#fff', 'left', 600); T('Welcome to ' + town[0], 62, 250, 74, EN, '#fff', 'left', 580); });
  const dir = (k, y, t) => { g.save(); g.translate(0, y); g.fillStyle = '#0c6a3c'; g.fillRect(0, 0, 1024, 340); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.roundRect(14, 14, 996, 312, 26); g.stroke(); T(t ? t[1] : 'കേരളം', 210, 112, 104, ML, '#fff', 'left', 760); T(t ? t[0] : 'Kerala', 212, 236, 104, EN, '#fff', 'left', 760); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(110, 60); g.lineTo(175, 150); g.lineTo(130, 150); g.lineTo(130, 290); g.lineTo(90, 290); g.lineTo(90, 150); g.lineTo(45, 150); g.fill(); g.restore(); out[k] = uv(0, y, 1024, 340); };
  dir('north', 1040, ahead); dir('south', 1400, behind);
  g.fillStyle = '#f2c318'; g.fillRect(1024, 1040, 512, 256); g.strokeStyle = '#111'; g.lineWidth = 10; g.strokeRect(1036, 1052, 488, 232); T(town[1], 1280, 1125, 76, ML, '#111', 'center', 440); T(town[0].toUpperCase(), 1280, 1220, 74, EN, '#111', 'center', 440); out.place = uv(1024, 1040, 512, 256);
  g.fillStyle = '#123f8f'; g.fillRect(1536, 1040, 512, 256); T('BUS STOP', 1792, 1120, 100, EN, '#fff', 'center', 440); T('ബസ് സ്റ്റോപ്പ്', 1792, 1225, 74, ML, '#fff', 'center', 440); out.bus = uv(1536, 1040, 512, 256);
  // menu board for the tea shop
  g.fillStyle = '#1c2a22'; g.fillRect(1024, 1310, 512, 512); g.strokeStyle = '#8a5f33'; g.lineWidth = 18; g.strokeRect(1033, 1319, 494, 494); T('ചായക്കട', 1280, 1375, 58, ML, '#ffe9a8', 'center', 420);[['ചായ  Tea', '12'], ['കാപ്പി  Coffee', '15'], ['പഴംപൊരി  Banana fry', '12'], ['പരിപ്പുവട  Dal vada', '10'], ['പുട്ട് കടല  Puttu kadala', '55'], ['പൊറോട്ട കറി  Porotta curry', '60']].forEach(([a, b], i) => { T(a, 1066, 1450 + i * 57, 32, ML, '#f4f1e4', 'left', 350); T('₹' + b, 1492, 1450 + i * 57, 38, EN, '#ffd76a', 'right', 100); }); out.menu = uv(1024, 1310, 512, 512);
  // peeling poster strip
  for (let i = 0; i < 8; i++) { const x = 1536 + i % 4 * 128, y = 1310 + Math.floor(i / 4) * 180; g.fillStyle = ['#e9d8a6', '#c4342b', '#2a6f97', '#e8e8e0', '#d98f2b', '#3d7f4f', '#efe3c8', '#742f63'][i]; g.fillRect(x, y, 124, 176); g.fillStyle = i % 2 ? '#fff' : '#222'; g.globalAlpha = .8; for (let k = 0; k < 6; k++) g.fillRect(x + 12, y + 90 + k * 13, 40 + r() * 60, 6); g.fillRect(x + 14, y + 16, 96, 56); g.globalAlpha = 1; } grain(g, 1536, 1310, 512, 360, r, .25); out.poster = uv(1536, 1310, 512, 360);
  return { uv: out, tex: canvasTex(c, an) };
}
