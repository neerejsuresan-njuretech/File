// Shader additions shared by every surface: soft shadows that sharpen where things touch, procedural fine relief and roughness, light at
// grazing angles, moving light under water, and the fog that catches the sun.
import * as THREE from 'three';
// shadow edges widen with the distance between the object and its shadow (blocker search, then a spiral of samples)
export function softShadows(level) {
  const N = [8, 10, 14, 20][level], B = [4, 5, 7, 9][level], C = THREE.ShaderChunk, a = '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', b = '#elif defined( SHADOWMAP_TYPE_VSM )', s = C.shadowmap_pars_fragment, i = s.indexOf(a), j = s.indexOf(b); if (i < 0 || j < 0) return;
  C.shadowmap_pars_fragment = '#ifndef UDET\n#define UDET\nuniform float uDet;\n#endif\n' + s.slice(0, i) + a + `
   { float tx = 1. / shadowMapSize.x, ang = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2831853, zb = 0., nb = 0., z = shadowCoord.z;
     if( uDet < .4 ) { shadow = 0.; for( int i = 0; i < 4; i ++ ) { float t = ang + float( i ) * 1.5708; shadow += texture2DCompare( shadowMap, shadowCoord.xy + vec2( cos( t ), sin( t ) ) * tx * ( .7 + .45 * float( i & 1 ) ), z ); } shadow *= .25; } else {
     for( int i = 0; i < ${B}; i ++ ) { float f = ( float( i ) + .5 ) / ${B}., t = ang + float( i ) * 2.39996; float d = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + vec2( cos( t ), sin( t ) ) * sqrt( f ) * tx * 9. ) ); if( d < z ) { zb += d; nb += 1.; } }
     if( nb > .5 ) { zb /= nb; float r = clamp( ( z - zb ) * 419. * shadowMapSize.x * .000135, 1.1, 10. ) * tx * shadowRadius * .62; shadow = 0.; float bs = r / tx * 1.03e-4;
       for( int i = 0; i < ${N}; i ++ ) { float f = ( float( i ) + .5 ) / ${N}., t = ang + float( i ) * 2.39996; vec2 o = vec2( cos( t ), sin( t ) ) * sqrt( f ); shadow += texture2DCompare( shadowMap, shadowCoord.xy + o * r, z - bs * length( o ) ); } shadow /= ${N}.; } } }
  ` + s.slice(j);
  // beyond the near shadow map the wide one takes over
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );', `
  #ifdef TCCSM
   if( uCs.x > 0. ) { vec2 ce = abs( shadowCoord.xy - .5 ) * 2.; float cm = smoothstep( .84, .97, max( ce.x, ce.y ) ); if( cm > 0. ) { vec3 cc = vec3( shadowCoord.xy * uCs.x + uCs.yz, shadowCoord.z + uCs.w - .0016 ); float cf = 1., ct = 1. / ${[1, 1024, 2048, 2048][level]}.; if( cc.x > 0. && cc.x < 1. && cc.y > 0. && cc.y < 1. && cc.z < 1. ) { cf = 0.; for( int i = 0; i < 4; i ++ ) cf += texture2DCompare( uCsT, cc.xy + ( vec2( float( i & 1 ), float( i >> 1 ) ) - .5 ) * ct * 1.3, cc.z ); cf *= .25; vec2 fe = abs( cc.xy - .5 ) * 2.; cf = mix( cf, 1., smoothstep( .85, 1., max( fe.x, fe.y ) ) ); } shadow = mix( shadow, cf, cm ); } }
  #endif
   return mix( 1.0, shadow, shadowIntensity );`);
}
export const CAUSTIC = `
 float caustic( vec2 p, float t ) { vec2 q = mod( p, 6.2831853 ) - 250., i = q; float c = 1.; for( int n = 0; n < 4; n ++ ) { float s = t * ( 1. - 3.5 / float( n + 1 ) ); i = q + vec2( cos( s - i.x ) + sin( s + i.y ), sin( s - i.y ) + cos( s + i.x ) ); c += 1. / length( vec2( q.x / ( sin( i.x + s ) / .005 ), q.y / ( cos( i.y + s ) / .005 ) ) ); } c = 1.17 - pow( c / 4., 1.4 ); return pow( abs( c ), 8. ); }`;
const FINE = /^std|^plain|^metal|^sheet|^road|^bark|^hedge/, RIM = { person: 1, paint: .26, busPaint: .26, misc: .35 };
// called for every surface after its own edits
export function finish(s, key, level) {
  const F = s.fragmentShader, put = (a, b) => { s.fragmentShader = s.fragmentShader.replace(a, () => b); }; if (!F.includes('#include <lights_fragment_end>')) return;
  put('//TCDECL', `//TCDECL\n#ifndef UDET\n#define UDET\nuniform float uDet;\n#endif\n#define TCCSM\nuniform vec4 uCs;uniform sampler2D uCsT;\nuniform vec4 uCau;uniform vec3 uFogC,uSkyTop;${level > 0 ? CAUSTIC : ''}`);
  if (level > 0 && FINE.test(key)) { // relief finer than the textures, from the noise sheet, fading out with distance
    put('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
     { float fd = length( vViewPosition ), k = smoothstep( ${level > 1 ? '26., 4.' : '14., 3.'}, fd ); if( k > .01 && uDet > .5 ) { vec3 aw = abs( vWN ); vec2 q = aw.y > .6 ? vW.xz : aw.x > aw.z ? vW.zy : vW.xy; float hh = texture2D( uNoise, q * .83 ).r * .55 + texture2D( uNoise, q * 2.9 + .37 ).g * .3${level > 1 ? ' + texture2D( uNoise, q * 9.1 + .71 ).b * .15' : ''}; vec2 dh = vec2( dFdx( hh ), dFdy( hh ) ) * ${/tile|floorin/.test(key) ? '.003' : '.011'} * k; vec3 sx = dFdx( -vViewPosition ), sy = dFdy( -vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float dt = dot( sx, r1 ) * faceDirection; vec3 gr = sign( dt ) * ( dh.x * r1 + dh.y * r2 ); normal = normalize( abs( dt ) * normal - gr ); } }`);
    put('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n if( uDet > .3 ) { vec3 aw = abs( vWN ); vec2 q = aw.y > .6 ? vW.xz : aw.x > aw.z ? vW.zy : vW.xy; roughnessFactor = clamp( roughnessFactor + ( texture2D( uNoise, q * .31 ).g - .5 ) * .34 + ( texture2D( uNoise, q * 1.7 ).r - .5 ) * .16, .05, 1. ); }`);
  }
  const rim = (RIM[key.replace(/true|false|\d/g, '')] ?? .16).toFixed(2);
  put('#include <lights_fragment_end>', `#include <lights_fragment_end>
   { float nv = clamp( dot( normal, normalize( vViewPosition ) ), 0., 1. ), fr = pow( 1. - nv, 4. ); float up = ( vec4( normal, 0. ) * viewMatrix ).y * .5 + .5; reflectedLight.indirectDiffuse += fr * ${rim} * ( uFogC * .5 + uSkyTop * up * .7 ) * ( .35 + diffuseColor.rgb * 1.6 );
   #if NUM_DIR_LIGHTS > 0
     float bk = pow( clamp( dot( normalize( vViewPosition ), - directionalLights[ 0 ].direction ) * .5 + .5, 0., 1. ), 3. ); reflectedLight.directDiffuse += fr * bk * ${rim} * .32 * directionalLights[ 0 ].color * ( .3 + diffuseColor.rgb );
   #endif
   ${level > 0 ? `if( uCau.z > .5 && vW.x < uCau.y && vW.y < uCau.x + 2.4 ) { float dw = uCau.x - vW.y, u = dw > 0. ? smoothstep( 0., .25, dw ) * exp( -dw * .35 ) : uCau.w > .5 ? 0. : smoothstep( 2.4, .1, -dw ) * ( 1. - abs( vWN.y ) ) * .22; float c1 = caustic( vW.xz * 1.5 + vW.y * .5, uTime * .62 ), c2 = caustic( vW.zx * .97 - vW.y * .4 + 3.1, uTime * .5 + 9. ); reflectedLight.directDiffuse += diffuseColor.rgb * uSunCol * max( uSun.y, 0. ) * ( c1 * 1.3 + c2 * .8 ) * u * 2.1; if( dw > 0. ) { reflectedLight.directDiffuse *= exp( -dw * vec3( .9, .22, .16 ) ); reflectedLight.indirectDiffuse *= exp( -dw * vec3( .8, .2, .14 ) ); } }` : ''}
   }`);
}
