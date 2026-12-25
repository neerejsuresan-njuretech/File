// Displacement mapping. The height of every stone, brick and crack is worked out from its normal map (the slopes are summed back into a
// surface with a Fourier transform), and close surfaces are then traced through that height so that edges overlap and shift as you move.
import * as THREE from 'three';
function fft(re, im, n, s, o) { // in place, one line of n values starting at o with step s
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const a = o + i * s, c = o + j * s; let t = re[a]; re[a] = re[c]; re[c] = t; t = im[a]; im[a] = im[c]; im[c] = t; } }
  for (let l = 2; l <= n; l <<= 1) { const w = -2 * Math.PI / l, cw = Math.cos(w), sw = Math.sin(w), h = l >> 1; for (let i = 0; i < n; i += l) { let c = 1, d = 0; for (let k = 0; k < h; k++) { const a = o + (i + k) * s, b = a + h * s, x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; const t = c * cw - d * sw; d = c * sw + d * cw; c = t; } } }
}
const fft2 = (re, im, n) => { for (let y = 0; y < n; y++) fft(re, im, n, 1, y * n); for (let x = 0; x < n; x++) fft(re, im, n, n, x); };
export function heights(tex, n = 256) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); try { g.drawImage(tex.image, 0, 0, n, n); } catch { return null; } const d = g.getImageData(0, 0, n, n).data, N = n * n, pr = new Float32Array(N), pi = new Float32Array(N), qr = new Float32Array(N), qi = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = d[i * 4] / 127.5 - 1, y = d[i * 4 + 1] / 127.5 - 1, z = Math.max(.25, d[i * 4 + 2] / 127.5 - 1); pr[i] = -x / z; qr[i] = y / z; } // image rows run downwards
  fft2(pr, pi, n); fft2(qr, qi, n); const hr = new Float32Array(N), hi = new Float32Array(N); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x < n / 2 ? x : x - n), v = (y < n / 2 ? y : y - n), k = u * u + v * v, i = y * n + x; if (!k) continue; const f = k < 5 ? .25 : 1; hr[i] = (u * pi[i] + v * qi[i]) / k * f; hi[i] = -(u * pr[i] + v * qr[i]) / k * f; }
  for (let i = 0; i < N; i++) hi[i] = -hi[i]; fft2(hr, hi, n); const s = Float32Array.from(hr).sort(), lo = s[Math.floor(N * .01)], hh = s[Math.floor(N * .985)], o = new Uint8Array(N); for (let i = 0; i < N; i++) o[i] = Math.max(0, Math.min(255, (hr[i] - lo) / (hh - lo || 1) * 255));
  // rows upside down, the way pictures are uploaded
  const f = new Uint8Array(N); for (let y = 0; y < n; y++) f.set(o.subarray(y * n, y * n + n), (n - 1 - y) * n); const t = new THREE.DataTexture(tex.flipY ? f : o, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
// depth in metres, size = metres covered by one repeat of the texture
export function relief(m, tex, depth, size, level) {
  if (level < 1) return; const h = heights(tex, level > 1 ? 256 : 128); if (!h) return; const n = [0, 7, 12, 18][level], far = [0, 9, 14, 20][level], f = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m), k0 = key ? key() : ''; m.customProgramCacheKey = () => k0 + 'relief' + depth;
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r); s.uniforms.uHgt = { value: h }; s.fragmentShader = s.fragmentShader.replace('void main() {', 'float rsh = 1.;\nvoid main() {').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= rsh; reflectedLight.directSpecular *= rsh;'); const put = (a, b) => { s.fragmentShader = s.fragmentShader.replace(a, () => b); };
    put('#include <map_fragment>', `
     float rfd = length( vViewPosition ), rk = smoothstep( ${far}., ${(far * .35).toFixed(1)}, rfd ), rh = 1.; rsh = 1.; vec2 rUv = vMapUv;
     { vec3 a1 = dFdx( vW ), a2 = dFdy( vW ); vec2 u1 = dFdx( vMapUv ), u2 = dFdy( vMapUv ); if( rk > .01 && uDet > .8 ) {
       vec3 N = normalize( vWN ), p2 = cross( a2, N ), p1 = cross( N, a1 ), T = p2 * u1.x + p1 * u2.x, B = p2 * u1.y + p1 * u2.y; float iv = inversesqrt( max( max( dot( T, T ), dot( B, B ) ), 1e-20 ) ); vec3 V = normalize( cameraPosition - vW ); float vz = max( abs( dot( N, V ) ), .16 ), lod = clamp( log2( rfd * .3 ), 0., 4. );
       vec2 full = - vec2( dot( T, V ), dot( B, V ) ) * iv / vz * ${(depth / size).toFixed(6)} * rk, st = full / ${n}.; float z = 0., dz = 1. / ${n}., h0 = 1. - textureLod( uHgt, rUv, lod ).r, hp = h0;
       for( int i = 0; i < ${n}; i ++ ) { if( z >= h0 ) break; hp = h0; rUv += st; z += dz; h0 = 1. - textureLod( uHgt, rUv, lod ).r; }
       if( z > 0. ) { float a = h0 - z, b = hp - z + dz; rUv -= st * clamp( a / ( a - b + 1e-5 ), 0., 1. ); } rh = mix( 1., textureLod( uHgt, rUv, lod ).r, rk );
       ${level > 1 ? `vec3 Ls = uSun; float lz = dot( N, Ls ); if( lz > .05 && uSun.y > .03 ) { vec2 sl = vec2( dot( T, Ls ), dot( B, Ls ) ) * iv / max( lz, .22 ) * ${(depth / size).toFixed(6)} * rk; float h1 = textureLod( uHgt, rUv, lod ).r, oc = 0.; for( int i = 1; i <= 5; i ++ ) { float q = float( i ) / 5.; oc = max( oc, ( textureLod( uHgt, rUv + sl * q * ( 1. - h1 ), lod ).r - h1 - q * ( 1. - h1 ) ) * ( 1.3 - q ) ); } rsh = 1. - clamp( oc * 5., 0., .75 ) * rk; }` : ''} } }
     #define vMapUv rUv
     #include <map_fragment>
     diffuseColor.rgb *= mix( .62, 1.06, smoothstep( 0., .7, rh ) );
     #undef vMapUv
    `);
    put('#include <normal_fragment_maps>', '#define vNormalMapUv rUv\n#include <normal_fragment_maps>\n#undef vNormalMapUv'); put('#include <common>', '#include <common>\nuniform sampler2D uHgt;');
  }; m.needsUpdate = true;
}
