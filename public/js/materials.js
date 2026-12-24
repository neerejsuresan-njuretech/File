import * as THREE from 'three';
import { adMaterials } from './ads.js';
import { busPaint } from './bus.js';
import { relief } from './relief.js';
import { U } from './util.js';
import { finish } from './fx.js';
const TL = new THREE.TextureLoader();
export const tex = {};
const srgb = ['asphalt', 'paver', 'soil', 'grass', 'sand', 'roof', 'laterite', 'bark', 'hedge', 'plaster', 'concrete', 'brick', 'tile', 'floor', 'wood'];
export function textureJobs(aniso) {
  const jobs = []; const add = (key, file, s, rep = true) => jobs.push(async () => { const t = await TL.loadAsync('assets/' + file + '.webp'); if (s) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; tex[key] = t; });
  for (const n of srgb) { add(n + '_c', n + '_c', 1); add(n + '_n', n + '_n', 0); }
  for (const n of ['frond', 'banana', 'leaves', 'tuft']) add(n, n, 1, false);
  for (const n of ['water_n', 'noise', 'grime']) add(n, n, 0); return jobs;
}
const WORLD_V = 'varying vec3 vW;varying vec3 vWN;';
const worldPos = s => s.replace('#include <common>', '#include <common>\n' + WORLD_V).replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
  { vec4 wp4 = vec4( transformed, 1.0 ); vec3 wn = objectNormal;
  #ifdef USE_INSTANCING
    wp4 = instanceMatrix * wp4; wn = mat3( instanceMatrix ) * wn;
  #endif
  vW = ( modelMatrix * wp4 ).xyz; vWN = normalize( mat3( modelMatrix ) * wn ); }`);
const HEAD = `#include <common>
varying vec3 vW;varying vec3 vWN;uniform sampler2D uNoise,uGrime,uRefl,uWaterN;uniform float uTime,uWet,uRain,uNight,uReflOn;uniform vec3 uSun,uSunCol;uniform mat4 uReflM;
//TCDECL
`;
function use(mat, key, edit) {
  mat.onBeforeCompile = s => { for (const k in U) s.uniforms[k] = U[k]; s.vertexShader = worldPos(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD); edit?.(s); finish(s, key, use.level); };
  mat.customProgramCacheKey = () => key; return mat;
}
const rep = (s, a, b) => { if (a === '#include <common>' && s.fragmentShader.includes('//TCDECL')) { a = '//TCDECL'; b = b.slice(17) + '\n//TCDECL'; } s.fragmentShader = s.fragmentShader.replace(a, () => b); };
// Weathering: monsoon streaks under ledges, red-soil splash at the base, damp darkening, wet gloss
const weather = (amt, glow) => s => {
  rep(s, '#include <color_fragment>', `#include <color_fragment>
   { float side = 1. - abs( vWN.y ); float hz = abs( vWN.x ) > abs( vWN.z ) ? vW.z : vW.x;
     vec3 g1 = texture2D( uGrime, vec2( hz * .17, vW.y * .055 ) ).rgb; vec3 g2 = texture2D( uNoise, vec2( hz, vW.y ) * .045 ).rgb;
     float streak = smoothstep( .58, .92, g1.r * .72 + g2.b * .40 ) * side * smoothstep( .2, 2.5, vW.y ); float top = smoothstep( .5, .8, g2.r ) * smoothstep( .6, 1., vWN.y );
     float splash = smoothstep( 1.1, .0, vW.y + g1.g * .5 - .2 ) * side;
     diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .30, .30, .27 ), clamp( streak * .72 + top * .5, 0., .8 ) * float( ${amt} ) );
     diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * .35 + vec3( .13, .066, .034 ), splash * .62 * float( ${amt} ) );
     diffuseColor.rgb *= .90 + .2 * g2.r; diffuseColor.rgb *= 1. - uWet * mix( .18, .42, max( vWN.y, 0. ) ); }`);
  rep(s, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
   roughnessFactor = mix( roughnessFactor, max( .12, roughnessFactor * .42 ), uWet * mix( .35, 1., max( vWN.y, 0. ) ) );`);
  if (glow) rep(s, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ( ${glow} );`);
};
const PRB = (s, n) => s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 _pbr;varying vec3 vP;' + (n || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=_pbr;');
export function makeMaterials(q) {
  use.level = q.level; const S = THREE.MeshStandardMaterial, V = { vertexColors: true }; const M = {};
  const std = (k, size, o = {}, edit = weather(1)) => { const { t = k, ns = 1, ...r } = o; const m = new S({ ...V, map: tex[t + '_c'], normalMap: tex[t + '_n'], roughness: .88, ...r }); m.map = tex[t + '_c'].clone(); m.normalMap = tex[t + '_n'].clone(); m.map.repeat.set(1 / size, 1 / size); m.normalMap.repeat.copy(m.map.repeat); m.normalScale.set(ns, ns); return M[k] = use(m, 'std' + k, edit); };
  std('plaster', 2.6, { ns: 1.4 }, weather(.72)); std('concrete', 3, { ns: 1.1 }); std('brick', 1.8, { ns: 1.2 }); std('laterite', 1.7, { ns: 1.2, roughness: .95 }); std('roof', 1.15, { ns: 1.3, roughness: .82 }, weather(.55));
  std('tile', 2, { roughness: .45 }, weather(.35)); std('wood', 1.6, { roughness: .62 }, weather(.25)); std('paver', 1.5, { ns: .9, roughness: .9 }, weather(.5));
  std('inside', 2.6, { t: 'plaster', ns: .7 }, weather(.12, '.05 + uNight * .34')); std('floorin', 1.6, { t: 'tile', roughness: .4 }, weather(.1, '.03 + uNight * .20'));
  // rooms people can walk into: clean paint, clear display glass and mirrors
  M.room = use(new S({ ...V, roughness: .93, envMapIntensity: .75 }), 'room', s => rep(s, '#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * ( .05 + uNight * .30 );')); M.case = new S({ color: 0xdff0ee, roughness: .05, metalness: 0, transparent: true, opacity: .16, envMapIntensity: 1.6, depthWrite: false }); M.mirror = new S({ color: 0xcfd8da, roughness: .06, metalness: 1, envMapIntensity: 1 });
  M.metal = use(new S({ ...V, roughness: .48, metalness: .25 }), 'metal', weather(.45)); M.plain = use(new S({ ...V, roughness: .72 }), 'plain', weather(.3));
  M.sheet = use(new S({ ...V, roughness: .42, metalness: .35, side: THREE.DoubleSide }), 'sheet', s => { weather(.7)(s); rep(s, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { float a = vUvS.x * 31.4; vec3 t = normalize( dFdx( vW ) * dFdy( vUvS.y ) - dFdy( vW ) * dFdx( vUvS.y ) + 1e-6 ); normal = normalize( normal + ( viewMatrix * vec4( t, 0. ) ).xyz * cos( a ) * .55 * ( 1. - smoothstep( .5, 1.9, fwidth( a ) ) ) ); }`); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUvS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUvS=uv;'); rep(s, '#include <common>', '#include <common>\nvarying vec2 vUvS;'); });
  M.shutter = use(new S({ ...V, roughness: .45, metalness: .5 }), 'shutter', s => { weather(.8)(s); rep(s, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n normal = normalize( normal + ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz * cos( vW.y * 78.5 ) * .7 * exp( -length( vViewPosition ) * .03 ) );`); });
  // window glass: dark and reflective by day, some rooms lit at night (vertex colour r = lit, g/b = tint)
  // behind it there is a real room, worked out from the angle you look at it: back wall, side walls, floor, ceiling light, curtains, a cupboard
  M.glass = use(new S({ ...V, color: 0xffffff, roughness: .05, metalness: 0, envMapIntensity: 1.7 }), 'glass', s => {
    rep(s, '#include <common>', `#include <common>
float gH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); } vec3 gRoom = vec3( 0. ), gBase = vec3( 0. );
void room( float lit ) { vec3 N = normalize( vWN ), V = normalize( vW - cameraPosition ), T = normalize( vec3( N.z, 0., -N.x ) + 1e-5 ); float far = smoothstep( 45., 110., length( vW - cameraPosition ) );
 vec3 R = vec3( 3.7, 3.2, 4.2 ); vec3 q = vec3( dot( vW, T ), vW.y - .12, 0. ); vec2 id = floor( q.xy / R.xy ); float face = floor( dot( vW, N ) * .5 + .5 ); vec2 k = id + face * 17.; float h1 = gH( k ), h2 = gH( k + 3.7 ), h3 = gH( k + 9.1 ); vec3 p = vec3( q.xy - id * R.xy, 0. ), d = vec3( dot( V, T ), V.y, max( -dot( V, N ), .02 ) );
 vec3 e = vec3( d.x > 0. ? R.x : 0., d.y > 0. ? R.y : 0., R.z ), t3 = ( e - p ) / ( d + vec3( 1e-5 ) ); float t = min( t3.x, min( t3.y, t3.z ) ); vec3 h = p + d * t; vec3 wall = mix( vec3( .74, .68, .56 ), mix( vec3( .50, .64, .62 ), vec3( .76, .55, .48 ), h3 ), h2 ); vec3 c; if ( t == t3.z ) { c = wall; float w = step( abs( h.x - R.x * ( .3 + .4 * h1 ) ), .55 ) * step( h.y, 2.05 ); c = mix( c, vec3( .20, .11, .06 ), w * .85 ); float f = step( abs( h.x - R.x * ( .85 - .5 * h1 ) ), .38 ) * step( abs( h.y - 1.75 ), .26 ); c = mix( c, vec3( .16 + .5 * h3, .30, .5 * h2 ), f * .8 ); } else if ( t == t3.y ) { c = d.y > 0. ? vec3( .82, .81, .77 ) : vec3( .30, .22, .17 ) * ( .8 + .4 * step( .5, fract( h.x * 1.6 ) ) ); } else c = wall * .82;
 float tb = 1.7 / d.z; vec3 b = p + d * tb; if ( tb < t && b.y < .85 + .3 * h2 && abs( b.x - R.x * .5 ) < 1.1 ) { c = mix( vec3( .24, .13, .07 ), vec3( .16, .22, .34 ), step( .5, h1 ) ) * ( .7 + .5 * b.y ); h = b; }
 float lamp = 1. / ( 1. + .22 * dot( h - vec3( R.x * .5, R.y - .3, 1.9 ), h - vec3( R.x * .5, R.y - .3, 1.9 ) ) ); vec3 day = c * ( .30 * exp( -h.z * .55 ) + .035 ), nit = c * lamp * 1.5; float g = t == t3.y && d.y > 0. ? smoothstep( .42, .3, length( h.xz - vec2( R.x * .5, 1.9 ) ) ) : 0.; nit += g * 3.;
 float cu = q.x - id.x * R.x, w = mix( .25, 1.45, h3 ); float cur = ( smoothstep( w, w - .05, cu ) + smoothstep( R.x - w, R.x - w + .05, cu ) ) * step( .28, h2 ); vec3 cc = mix( vec3( .72, .62, .46 ), vec3( .45, .52, .50 ), h1 ) * ( .72 + .28 * sin( cu * 34. + sin( vW.y * 1.7 ) * .6 ) ); day = mix( day, cc * .16, min( cur, 1. ) ); nit = mix( nit, cc * .62, min( cur, 1. ) ); day = mix( day, vec3( .035, .04, .045 ), far ); nit = mix( nit, vec3( .42 ) * ( .7 + .6 * h1 ), far ); gBase = day; gRoom = nit; }`);
    rep(s, '#include <color_fragment>', `${use.level > 0 ? 'room( vColor.r );' : 'gBase = vec3( .03, .038, .044 ); gRoom = vec3( .4 );'} diffuseColor.rgb = gBase;`);
    rep(s, '#include <emissivemap_fragment>', `totalEmissiveRadiance += step( .5, vColor.r ) * uNight * mix( vec3( 1.25, .78, .40 ), vec3( .78, .92, 1.08 ), vColor.g ) * gRoom * ( .45 + .75 * vColor.b );`);
  });
  M.shelf = use(new S({ map: null, roughness: .7 }), 'shelf', weather(.05, '.06 + uNight * .85')); M.sign = use(new S({ map: null, roughness: .38, side: THREE.DoubleSide }), 'sign', weather(.22, 'uNight * .95')); M.board = use(new S({ map: null, roughness: .5, side: THREE.DoubleSide }), 'board', weather(.2, 'uNight * .75'));
  M.gold = use(new S({ ...V, color: 0xffb43c, roughness: .24, metalness: 1, envMapIntensity: 1.5 }), 'gold', weather(.12)); M.copper = use(new S({ ...V, color: 0xa4542a, roughness: .42, metalness: .75 }), 'copper', weather(.5)); adMaterials(M, use);
  // lamps and screens indoors shine by day too
  M.glow = use(new S({ ...V, color: 0, emissive: 0xffffff, emissiveIntensity: 1 }), 'glow', s => rep(s, '#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor * ( 4.2 - uNight * 1.6 );'));
  M.lamp = use(new S({ ...V, color: 0, emissive: 0xffffff, emissiveIntensity: 1 }), 'lamp', s => rep(s, '#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor * ( .35 + uNight * 9. );'));
  M.wire = new S({ color: 0x0a0a0a, roughness: .8 });
  // ------- roads with markings, wheel polish, puddles and real mirrored reflections
  const refl = `
   vec3 mirror( float blur, vec2 off ) { vec4 p = uReflM * vec4( vW, 1. ); vec2 uv = p.xy / p.w + off; vec3 c = textureLod( uRefl, uv, blur ).rgb * .34; float st = .006 * blur; c += textureLod( uRefl, uv + vec2( 0., st * 2. ), blur ).rgb * .24; c += textureLod( uRefl, uv + vec2( 0., st * 5. ), blur + .4 ).rgb * .18; c += textureLod( uRefl, uv - vec2( 0., st * 2. ), blur ).rgb * .24; return min( c, vec3( 14. ) ); }
   vec2 ripple( vec2 p ) { vec2 r = vec2( 0. ); for( int k = 0; k < 2; k++ ) { vec2 q = p * ( k == 0 ? 3.1 : 4.7 ) + float( k ) * 7.3; vec2 i = floor( q ), f = fract( q ) - .5; float h = fract( sin( dot( i, vec2( 127.1, 311.7 ) ) ) * 43758.5 ); float t = fract( uTime * 1.3 + h ); vec2 o = f - ( vec2( fract( h * 17. ), fract( h * 31. ) ) - .5 ) * .5; float d = length( o ); r += normalize( o + 1e-4 ) * sin( ( d - t * .5 ) * 46. ) * smoothstep( .09, 0., abs( d - t * .5 ) ) * ( 1. - t ); } return r * uRain; }`;
  const road = (k, o, body) => { const m = new S({ map: tex[o.t + '_c'].clone(), normalMap: tex[o.t + '_n'].clone(), roughness: o.r ?? .92 }); m.map.repeat.set(1 / o.s, 1 / o.s); m.normalMap.repeat.copy(m.map.repeat); m.normalScale.set(o.n ?? 1, o.n ?? 1);
    if (o.vc) m.vertexColors = true; if (o.po) { m.polygonOffset = true; m.polygonOffsetFactor = o.po; m.polygonOffsetUnits = o.po; }
    M[k] = use(m, 'road' + k, s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rd;varying vec4 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rd;');
      rep(s, '#include <common>', '#include <common>\nvarying vec4 vR;' + refl);
      rep(s, '#include <map_fragment>', `#include <map_fragment>\n float pud = 0.; vec3 n1 = texture2D( uNoise, vW.xz * .021 ).rgb, n2 = texture2D( uNoise, vW.zx * .13 ).rgb; ${body}
       pud = clamp( pud, 0., 1. ) * smoothstep( .15, .8, uWet ); diffuseColor.rgb *= mix( 1., .42, uWet ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .020, .018, .015 ), pud * .72 );`);
      rep(s, '#include <roughnessmap_fragment>', `float roughnessFactor = mix( ${o.r ?? .92} - n2.g * .08, .34, uWet ); roughnessFactor = mix( roughnessFactor, .05, pud );`);
      rep(s, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n vec2 rp = uRain > .01 ? ripple( vW.xz ) : vec2( 0. ); vec3 upV = ( viewMatrix * vec4( normalize( vec3( rp.x * .35, 1., rp.y * .35 ) ), 0. ) ).xyz; normal = normalize( mix( normal, upV, clamp( pud * .97 + uWet * .45, 0., .985 ) ) );`);
      rep(s, '#include <opaque_fragment>', `{ vec3 vd = normalize( vViewPosition ); float nv = clamp( dot( vd, ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ), 0., 1. ); float F = .03 + .97 * pow( 1. - nv, 4.2 );
         if( uReflOn > .5 && uWet > .02 ) { vec2 off = ( n2.rg - .5 ) * .018 * ( 1. - pud ) + rp * .012; vec3 mr = mirror( mix( 3.4, .25, pud ), off ); outgoingLight = mix( outgoingLight, mr, clamp( F * mix( .62 * uWet, 1.15, pud ), 0., .93 ) ); } }\n#include <opaque_fragment>`); }); };
  // rd = (metres from centre line, metres along, half width, kind) kind 1 main, 2 lane, 3 junction, 4 zebra
  road('road', { t: 'asphalt', s: 5, n: 1.0, r: .93 }, `
     float ac = abs( vR.x ), hw = vR.z; float wear = smoothstep( .30, .62, n2.r * .62 + texture2D( uGrime, vW.xz * .6 ).b * .42 );
     diffuseColor.rgb *= 1.35 + .75 * n1.r; diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .66, .66, .68 ), smoothstep( .60, .64, n1.b + n1.g * .12 ) * .7 );
     float lane = vR.w < 1.5 ? 1.95 : hw * .42; float tr = exp( -pow( ( abs( ac - lane ) - .78 ) / .30, 2. ) ); if( vR.w < 2.5 ) { diffuseColor.rgb *= 1. - tr * .20; diffuseColor.rgb *= 1. - .16 * exp( -pow( ( ac - lane ) / .28, 2. ) ); }
     float dust = smoothstep( vR.w < 1.5 ? 3.5 : hw - 1.3, hw + .6, ac + n1.r * .9 - .4 ); if( vR.w < 3.5 && vR.w != 3. ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .20, .125, .080 ), dust * .55 );
     float aa = fwidth( vR.x ) + .004, al = fwidth( vR.y ) + .01; float mk = 0.;
     if( vR.w < 1.5 ) { mk = smoothstep( .07 + aa, .07, ac ) * smoothstep( 3. + al, 3., abs( mod( vR.y, 9. ) - 4.5 ) * 2. ); mk = max( mk, smoothstep( .06 + aa, .06, abs( ac - 3.55 ) ) ); }
     else if( vR.w < 2.5 ) mk = smoothstep( .05 + aa, .05, ac ) * step( mod( vR.y, 6. ), 2. ) * .7;
     else if( vR.w > 3.5 ) mk = smoothstep( .26 + aa, .25, abs( mod( vR.x + 40., 1. ) - .5 ) );
     mk *= .30 + .70 * wear; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .62, .61, .57 ), mk * .88 );
     pud = smoothstep( .50, .60, n1.b * .62 + n2.r * .16 + smoothstep( hw - 1.8, hw - .2, ac ) * .15 + tr * .05 + .055 );`);
  // terrain: vertex colour weights r = grass, g = sand, b = tilled green
  road('ground', { t: 'soil', s: 4, n: .6, r: .97, vc: true }, `
     vec3 gc = texture2D( uGrassC, vW.xz / 3.2 ).rgb, sc = texture2D( uSandC, vW.xz / 4. ).rgb; float gw = smoothstep( .28, .62, vColor.r + ( n1.r - .5 ) * .9 + ( n2.r - .5 ) * .35 );
     vec3 so = mix( vec3( dot( diffuseColor.rgb, vec3( .4 ) ) ), diffuseColor.rgb, .74 ) * ( .72 + .5 * n1.b ); gc *= mix( vec3( 1. ), vec3( 1.35, 1.12, .62 ), smoothstep( .45, .8, n1.b ) * .7 ); vec3 far = mix( gc, vec3( .066, .092, .030 ) * ( .7 + n1.r * .7 ), smoothstep( 40., 160., length( vViewPosition ) ) * .7 );
     vec3 c0 = mix( so, far, gw ); c0 = mix( c0, sc * vec3( .66, .62, .56 ) * ( .78 + .34 * n1.r ) * ( 1. - .45 * uCau.z * smoothstep( uCau.x + .42, uCau.x + .1, vW.y ) ), smoothstep( .35, .65, vColor.g + ( n2.r - .5 ) * .2 ) ); c0 = mix( c0, gc * vec3( 1.25, 1.9, .55 ), vColor.b ); diffuseColor.rgb = c0 * 1.25;
     pud = smoothstep( .62, .72, n1.b * .72 + n2.r * .18 ) * ( 1. - gw * .8 ) * step( vColor.g, .3 );`);
  { const m = M.ground, f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.uniforms.uGrassC = { value: tex.grass_c }; s.uniforms.uSandC = { value: tex.sand_c }; rep(s, '#include <common>', '#include <common>\nuniform sampler2D uGrassC,uSandC;'); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', ''); }; }
  // ------- plants: wind, light through leaves
  const leaf = (k, map, o = {}) => { const m = new S({ map, side: THREE.DoubleSide, alphaTest: .42, roughness: o.r ?? .52, vertexColors: !!o.vc, color: o.c ?? 0xffffff, envMapIntensity: o.e ?? .55 }); m.alphaToCoverage = q.msaa > 0;
    use(m, 'leaf' + k + (q.msaa > 0), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;attribute float sway;').replace('#include <begin_vertex>', `#include <begin_vertex>
       { vec3 io = vec3( 0. );\n#ifdef USE_INSTANCING\n io = instanceMatrix[3].xyz;\n#endif\n float ph = io.x * .37 + io.z * .23; float w = sin( uTime * 1.1 + ph ) * .6 + sin( uTime * 2.7 + ph * 2. + position.x ) * .25; transformed.x += w * sway * uWind; transformed.z += cos( uTime * 1.5 + ph ) * sway * .5 * uWind; transformed.y += sin( uTime * 3.4 + position.x * 2. + position.z * 1.7 + ph ) * sway * .28 * uWind; }`);
      rep(s, '#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 1.0 + .7 * texture2D( uNoise, vW.xz * .02 + vW.y * .01 ).r;' + (o.tint || ''));
      rep(s, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, .42, uWet );');
      rep(s, '#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.indirectSpecular *= .3;\n#if NUM_DIR_LIGHTS > 0\n { float bk = max( dot( normalize( vViewPosition ), - directionalLights[ 0 ].direction ), 0. ); float th = max( - dot( normal, directionalLights[ 0 ].direction ), 0. ); reflectedLight.directDiffuse += diffuseColor.rgb * vec3( .95, 1.15, .35 ) * directionalLights[ 0 ].color * ( th * .10 + pow( bk, 3. ) * .10 ) * ${o.tr ?? '1.'}; }\n#endif`); }); return M[k] = m; };
  leaf('frond', tex.frond, { e: .7 }); leaf('bananaL', tex.banana, { r: .4 }); leaf('leaves', tex.leaves, { vc: true, r: .78, e: .5, c: 0xe8ffc8 }); leaf('tuft', tex.tuft, { r: .8, vc: true, e: .6, c: 0xf2ffd0 });
  const hedge = new S({ map: tex.hedge_c.clone(), normalMap: tex.hedge_n.clone(), roughness: .75, vertexColors: true, envMapIntensity: .6, color: 0xf4ffb0 }); hedge.map.repeat.set(.55, .55); hedge.normalMap.repeat.set(.55, .55); hedge.normalScale.set(.7, .7); M.hedge = use(hedge, 'hedge', s => rep(s, '#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= ( 1.1 + 1.3 * texture2D( uNoise, vW.xz * .02 ).r ) * mix( .4, 1.25, smoothstep( .1, .85, vWN.y ) );'));
  std('bark', 1.4, { ns: 1.4 }, weather(.2)); M.coco = use(new S({ color: 0x5d6b22, roughness: .5 }), 'coco');
  // ------- vehicles (instanced): paint, glass, everything else
  const st = 'attribute vec2 aSt;varying vec2 vSt;'; const stv = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + st).replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt=aSt;'); rep(s, '#include <common>', '#include <common>\nvarying vec2 vSt;'); };
  M.paint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .42, metalness: .35, clearcoat: q.level > 0 ? 1 : 0, clearcoatRoughness: .04, envMapIntensity: 1.25 });
  use(M.paint, 'paint' + (q.level > 0), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;'); rep(s, '#include <common>', '#include <common>\nvarying vec3 vL;uniform float uBand;'); s.uniforms.uBand = { value: 0 };
    rep(s, '#include <color_fragment>', `#include <color_fragment>\n { vec3 g = texture2D( uGrime, vL.zy * vec2( .5, .8 ) ).rgb; float d = smoothstep( .75, .15, vL.y + g.g * .35 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .20, .13, .085 ), d * .16 ); dirt = d; }`); rep(s, 'void main() {', 'float dirt = 0.;\nvoid main() {'); rep(s, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, .8, dirt * .5 );'); });
  M.busPaint = M.paint.clone(); use(M.busPaint, 'busPaint2' + (q.level > 0), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;'); rep(s, '#include <common>', '#include <common>\nvarying vec3 vL;'); rep(s, '#include <color_fragment>', busPaint); });
  M.vglass = use(new S({ color: 0x07090b, roughness: .03, metalness: 0, transparent: true, opacity: .62, envMapIntensity: 1.6 }), 'vglass');
  M.misc = use(new S({ vertexColors: true, roughness: 1, metalness: 1 }), 'misc', s => { PRB(s); stv(s); rep(s, '#include <common>', '#include <common>\nvarying vec3 vP;'); rep(s, '#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = pow( diffuseColor.rgb, vec3( 2.2 ) );'); rep(s, '#include <roughnessmap_fragment>', 'float roughnessFactor = max( vP.x, .06 );'); rep(s, '#include <metalnessmap_fragment>', 'float metalnessFactor = vP.y;');
    rep(s, '#include <emissivemap_fragment>', `if( vP.z > .1 ) { vec3 e = vP.z < .37 ? vec3( 1., .90, .70 ) * ( .25 + vSt.x * 14. ) : vP.z < .62 ? vec3( 1., .03, .015 ) * ( .08 + vSt.x * 1.1 + vSt.y * 7. ) : vP.z < .87 ? vec3( 1., .42, .02 ) * .12 : vec3( 1., .45, .06 ) * ( .3 + uNight * 2. ); totalEmissiveRadiance += e; }`); });
  M.wheel = use(new S({ vertexColors: true, roughness: 1, metalness: 1 }), 'wheel', s => { PRB(s); rep(s, '#include <common>', '#include <common>\nvarying vec3 vP;'); rep(s, '#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = pow( diffuseColor.rgb, vec3( 2.2 ) );'); rep(s, '#include <roughnessmap_fragment>', 'float roughnessFactor = max( vP.x, .08 );'); rep(s, '#include <metalnessmap_fragment>', 'float metalnessFactor = vP.y;'); });
  // real depth for stone, brick, tar and earth
  for (const [k, t, d, z] of [['brick', 'brick', .026, 1.8], ['laterite', 'laterite', .04, 1.7], ['paver', 'paver', .026, 1.5], ['roof', 'roof', .036, 1.15], ['road', 'asphalt', .016, 5], ['ground', 'soil', .05, 4], ['concrete', 'concrete', .008, 3], ['bark', 'bark', .03, 1.4], ['hedge', 'hedge', .09, 1.8]]) if (M[k] && tex[t + '_n'] && (q.level > 1 || !['hedge', 'concrete', 'bark'].includes(k))) relief(M[k], tex[t + '_n'], d, z, q.level);
  return M;
}
// people: one atlas per character, clothing can be dyed per person
// People. Colour, folds and gloss come from textures: the second one holds the surface normal (red, green) and roughness (blue).
export function personMaterial(map, msaa, nor = null) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap: nor, roughness: 1, metalness: 0, alphaTest: .4, side: THREE.DoubleSide }); m.alphaToCoverage = msaa > 0; m.userData.dye = { value: new THREE.Color(1, 1, 1) }; m.userData.tone = { value: new THREE.Color(1, 1, 1) }; m.userData.gore = { value: 0 }; m.userData.soak = { value: 0 };
  m.onBeforeCompile = s => { for (const k in U) s.uniforms[k] = U[k]; s.uniforms.dye = m.userData.dye; s.uniforms.tone = m.userData.tone; s.uniforms.gore = m.userData.gore; s.uniforms.soak = m.userData.soak; PRB(s); rep(s, '#include <common>', '#include <common>\nvarying vec3 vP;uniform vec3 dye,tone,uSkyTop;uniform float uWet,uNight,gore,soak;vec3 nTex;');
    rep(s, '#include <map_fragment>', `#include <map_fragment>\n ${nor ? 'nTex = texture2D( normalMap, vNormalMapUv ).xyz;' : ''} { float sk = 1. - step( .3, vP.z ); diffuseColor.rgb *= mix( vec3( 1. ), dye, step( .75, vP.z ) ) * mix( vec3( 1. ), tone${nor ? '' : ' * .80'}, sk ); diffuseColor.rgb *= 1. - soak * mix( .12, .45, 1. - sk ); if( gore > .02 ) { vec2 gp = vMapUv * vec2( 27., 23. ); float gn = .5 + .25 * sin( gp.x + sin( gp.y * 1.7 ) * 1.4 ) + .25 * sin( gp.y * 1.3 + sin( gp.x * 2.1 ) * 1.2 ) + .05 * sin( gp.x * 9. ) * sin( gp.y * 8. ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .15, .011, .008 ), smoothstep( 1. - gore * .3, 1.05 - gore * .3, gn ) * .88 ); } }`); rep(s, '#include <roughnessmap_fragment>', `float roughnessFactor = mix( ${nor ? 'clamp( nTex.b, .3, 1. )' : 'max( vP.x, .1 )'}, mix( .5, .36, soak ), max( uWet * .5 * step( .3, vP.z ), soak * .85 ) );`); rep(s, '#include <metalnessmap_fragment>', 'float metalnessFactor = vP.y * .9;');
    if (nor) rep(s, '#include <normal_fragment_maps>', '{ vec3 mn; mn.xy = ( nTex.xy * 2. - 1. ) * normalScale; mn.z = sqrt( max( 1. - dot( mn.xy, mn.xy ), .05 ) ); normal = normalize( tbn * mn ); }');
    rep(s, '#include <lights_fragment_end>', `#include <lights_fragment_end>\n { float sk = 1. - step( .3, vP.z ); reflectedLight.indirectSpecular *= mix( .7, .45, sk ); \n#if NUM_DIR_LIGHTS > 0\n float nl = dot( normal, directionalLights[ 0 ].direction ); reflectedLight.directDiffuse += sk * diffuseColor.rgb * vec3( 1., .32, .16 ) * directionalLights[ 0 ].color * smoothstep( -.35, .1, nl ) * smoothstep( .45, .0, nl ) * .045; reflectedLight.directSpecular *= mix( 1., .7, sk );
     { vec3 vd = normalize( vViewPosition ), ld = directionalLights[ 0 ].direction; float wr = clamp( ( nl + .45 ) / 1.45, 0., 1. ) - clamp( nl, 0., 1. ); reflectedLight.directDiffuse += sk * diffuseColor.rgb * vec3( .95, .26, .13 ) * directionalLights[ 0 ].color * wr * .10; float bk = pow( clamp( dot( vd, - normalize( ld + normal * .35 ) ), 0., 1. ), 4. ); float thin = pow( 1. - clamp( dot( normal, vd ), 0., 1. ), 2. ); reflectedLight.directDiffuse += sk * vec3( .62, .10, .04 ) * directionalLights[ 0 ].color * bk * thin * .10; float fr = pow( 1. - clamp( dot( normal, vd ), 0., 1. ), 3.5 ); reflectedLight.directDiffuse += fr * pow( clamp( dot( vd, - ld ) * .5 + .5, 0., 1. ), 2.5 ) * directionalLights[ 0 ].color * ( .05 + diffuseColor.rgb * .22 ); reflectedLight.indirectDiffuse += fr * uSkyTop * .55 * ( .15 + diffuseColor.rgb ); }\n#endif\n }`); };
  m.customProgramCacheKey = () => 'person' + (msaa > 0) + !!nor; return m;
}
export function waterMaterial(kind) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, sea: { value: kind === 'sea' ? 1 : 0 }, env: { value: null } }, transparent: true, vertexShader: `attribute float dep;varying vec3 vW;varying float vD,vF;uniform float uTime,sea;void main(){vec3 p=position;vD=dep;float a=sea*smoothstep(.2,3.,dep);p.y+=a*(sin(p.x*.10+uTime*.9+sin(p.z*.02)*2.)*.30+sin(p.x*.23+p.z*.05+uTime*1.3)*.12);float sh=sea*smoothstep(3.,.6,dep)*smoothstep(.0,.4,dep);p.y+=sh*pow(.5+.5*sin(p.x*.32+uTime*1.05+sin(p.z*.035)*2.2),4.)*.55;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vF=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: /* glsl */`varying vec3 vW;varying float vD,vF;uniform sampler2D uWaterN,uRefl,uNoise;uniform mat4 uReflM;uniform vec3 uSun,uSunCol,uFogC,uSkyTop;uniform float uTime,sea,uReflOn,uNight,uFogD,uRain;
    void main(){vec2 p=vW.xz;float t=uTime;if(!gl_FrontFacing&&cameraPosition.y<vW.y){vec3 q=texture2D(uWaterN,p*.11+t*vec2(.016,.01)).rgb-.5+(texture2D(uWaterN,p.yx*.31-t*vec2(.02,.015)).rgb-.5)*.6;vec3 D=normalize(vW-cameraPosition);float w=smoothstep(.52,.80,D.y+(q.x+q.y)*.30);vec3 c=mix(vec3(.010,.085,.10),vec3(.05,.24,.25),smoothstep(0.,.6,D.y+q.x*.3))*(uFogC*1.4+.25);c=mix(c,uSkyTop*.9+uSunCol*.16,w*.85);c+=uSunCol*pow(max(dot(normalize(D+vec3(q.x,0.,q.y)*.35),uSun),0.),60.)*.5;float g=1.-exp(-vF*vF*.004);gl_FragColor=vec4(mix(c,uFogC,g),1.);return;}vec3 a=texture2D(uWaterN,p*.045+t*vec2(.012,.006)).rgb-.5,b=texture2D(uWaterN,p.yx*.11-t*vec2(.016,.010)).rgb-.5,c=texture2D(uWaterN,p*.41+t*vec2(.03,-.02)).rgb-.5;vec2 nn=a.xy*1.1+b.xy*.8+c.xy*(.35+uRain*.8);float amp=mix(.16,.42,sea);float dist=vF;vec3 N=normalize(vec3(nn.x*amp,1.,nn.y*amp));
      vec3 V=normalize(cameraPosition-vW);float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);vec3 rc=mix(uFogC,uSkyTop,.45);
      if(uReflOn>.5){vec4 q=uReflM*vec4(vW.x,.03,vW.z,1.);vec2 uv=q.xy/q.w+N.xz*mix(.05,.09,sea);rc=textureLod(uRefl,uv,mix(.6,1.8,sea)).rgb;}
      float day=clamp(dot(uSunCol,vec3(.12)),0.,1.);vec3 deep=mix(vec3(.018,.040,.030),vec3(.006,.050,.062),sea),shal=mix(vec3(.055,.070,.038),vec3(.07,.19,.17),sea);vec3 amb=uFogC*.9+uSkyTop*.5;vec3 body=mix(shal,deep,smoothstep(0.,mix(1.2,4.,sea),vD))*(amb+uSunCol*.16*max(uSun.y,0.));
      vec3 col=mix(body,rc,clamp(F,0.,1.));vec3 H=normalize(V+uSun);float sp=pow(max(dot(N,H),0.),mix(420.,190.,sea));col+=uSunCol*sp*1.2*step(0.,uSun.y);
      if(sea>.5){float w=sin(p.x*.32+t*1.05+sin(p.y*.035)*2.2);float n=texture2D(uNoise,p*.09+t*.01).r*.6+texture2D(uNoise,p*.31).r*.4;float line=smoothstep(.55,1.,w)*smoothstep(3.4,.5,vD);float edge=smoothstep(.55,.0,vD+.18*sin(t*.8+p.y*.05));float f=clamp(line*smoothstep(.45,.66,n)*1.1+edge*smoothstep(.36,.58,n),0.,1.);col=mix(col,(amb*.9+uSunCol*.20*max(uSun.y,.05)),f*.9);}
      float al=mix(.9,1.,smoothstep(mix(.5,.9,sea),mix(1.6,2.8,sea),vD))*smoothstep(-.02,.12,vD)*mix(mix(.42,.34,sea),1.,smoothstep(.1,mix(1.3,2.2,sea),vD));al=max(al,F*.9);al=max(al,sea*.9*step(.5,dot(col,vec3(.4))));float ff=1.-exp(-uFogD*uFogD*dist*dist);col=mix(col,uFogC,ff);gl_FragColor=vec4(col,max(al,.0));}` });
}
