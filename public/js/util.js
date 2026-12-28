import * as THREE from 'three';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const fmt = n => '₹' + Math.round(n).toLocaleString('en-IN');
export const kmBetween = (a, b, c, d) => { const r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.hypot(x, y) * 6371; };
// smooth value noise for terrain
export function noise2(seed) {
  const r = mulberry(seed), g = Float32Array.from({ length: 4096 }, r);
  const at = (x, y) => g[(x * 73 + y * 1031 & 4095)];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v) * 2 - 1; };
}
// finds the few boxes near a point instead of walking through all of them; boxes added later are picked up by themselves
export function grid(L, S) {
  const m = new Map(); let n = 0; const none = []; const add = b => { for (let i = Math.floor(b.x0 / S); i <= Math.floor(b.x1 / S); i++) for (let j = Math.floor(b.z0 / S); j <= Math.floor(b.z1 / S); j++) { const k = i * 4096 + j; const c = m.get(k); c ? c.push(b) : m.set(k, [b]); } };
  return (x, z, r) => { while (n < L.length) add(L[n++]); if (!r) return m.get(Math.floor(x / S) * 4096 + Math.floor(z / S)) || none; const a = Math.floor((x - r) / S), b = Math.floor((x + r) / S), c = Math.floor((z - r) / S), d = Math.floor((z + r) / S); if (a === b && c === d) return m.get(a * 4096 + c) || none; const o = new Set(); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (const e of m.get(i * 4096 + j) || none) o.add(e); return o; };
}
// uniforms shared by every material
export const U = {
  uDet: { value: 1 }, uCs: { value: new THREE.Vector4() }, uCsT: { value: null }, uCube: { value: null }, uCubeK: { value: 0 }, uRip: { value: new THREE.Vector4() }, uRipT: { value: null },
  uTime: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) },
  uSunCol: { value: new THREE.Color(1, 1, 1) }, uNoise: { value: null }, uMicro: { value: null }, uGrime: { value: null }, uWaterN: { value: null },
  uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflOn: { value: 0 }, uFogC: { value: new THREE.Color() }, uFogD: { value: 0.002 }, uWind: { value: 1 },
  uCau: { value: new THREE.Vector4(-999, 0, 0, 0) }, uCloud: { value: 0.3 }, uSkyTop: { value: new THREE.Color() }, uSoil: { value: new THREE.Vector3(1, 1, 1) }, uMoss: { value: .5 },
};
// aerial perspective: fog glows towards the sun
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  float fogF = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  vec3 fogCol = fogColor;
  #if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
    float sunG = pow( max( dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ), 0.0 ), 10.0 );
    fogCol += directionalLights[ 0 ].color * sunG * 0.026;
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogCol, fogF );
#endif`;
