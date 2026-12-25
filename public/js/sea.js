// The sea. Six Gerstner waves carry the surface forwards and back as well as up and down; the Jacobian of that movement says where the water
// is being squeezed together, and that is where it breaks into foam. Light is taken out of the water by depth, red first (Beer and Lambert).
// The same sums are done here for whatever floats, so a boat sits on the water you see.
import * as THREE from 'three';
import { U, clamp } from './util.js';
// direction, length and height in metres, how sharp
const W = [[.12, 46, .34, 3.2], [-.30, 31, .21, 3.2], [.52, 19, .115, 3], [-.62, 12.5, .066, 2.8], [.95, 8, .036, 2.6], [-1.15, 5.2, .019, 2.4]].map(([a, L, h, q]) => { const k = 2 * Math.PI / L; return { x: Math.cos(a), z: Math.sin(a), k, w: Math.sqrt(9.8 * k), h, q }; });
export const state = { amp: 1 };
const S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, O = { y: 0, nx: 0, nz: 0 };
// height and slope of the water at a place; d is how deep it is there
export function swell(x, z, d, open, t = U.uTime.value) {
  const A = state.amp * (open ? 1 : .11) * S(.2, open ? 3 : 1.2, d); let px = x, pz = z, y = 0, sx = 0, sz = 0; for (let i = 0; i < 3; i++) { let dx = 0, dz = 0; y = sx = sz = 0; for (const w of W) { const a = w.k * (w.x * px + w.z * pz) - w.w * t, s = Math.sin(a), c = Math.cos(a); y += w.h * A * s; dx += w.x * w.q * w.h * A * c; dz += w.z * w.q * w.h * A * c; sx += w.x * w.k * w.h * A * c; sz += w.z * w.k * w.h * A * c; } if (i < 2) { px = x - dx; pz = z - dz; } }
  if (open) y += S(3, .6, d) * S(0, .4, d) * Math.pow(.5 + .5 * Math.sin(x * .32 - t * 1.05 + Math.sin(z * .035) * 2.2), 4) * .55; O.y = y; O.nx = -sx; O.nz = -sz; return O;
}
const G = `const int NW=6;const vec4 GW[6]=vec4[6](${W.map(w => `vec4(${w.x.toFixed(5)},${w.z.toFixed(5)},${w.k.toFixed(5)},${w.w.toFixed(5)})`).join(',')});const vec2 GH[6]=vec2[6](${W.map(w => `vec2(${w.h.toFixed(4)},${w.q.toFixed(3)})`).join(',')});
vec3 gerstner(vec2 p,float A,float t){vec3 d=vec3(0.);for(int i=0;i<NW;i++){float a=GW[i].z*dot(GW[i].xy,p)-GW[i].w*t;float h=GH[i].x*A;d.y+=h*sin(a);d.xz+=GW[i].xy*(GH[i].y*h*cos(a));}return d;}
// x,y: slope. z: the Jacobian, 1 where the water lies easy, near 0 where it folds over itself
vec3 slope(vec2 p,float A,float t,float far){float xx=0.,zz=0.,xz=0.;vec2 s=vec2(0.);for(int i=0;i<NW;i++){float k=GW[i].z,a=k*dot(GW[i].xy,p)-GW[i].w*t,f=smoothstep(k*260.,k*90.,far*k*k*3.);float h=GH[i].x*A;s+=GW[i].xy*(k*h*cos(a));float q=GH[i].y*h*k*sin(a);xx-=q*GW[i].x*GW[i].x;zz-=q*GW[i].y*GW[i].y;xz-=q*GW[i].x*GW[i].y;}return vec3(s,(1.+xx)*(1.+zz)-xz*xz);}`;
// rect: x0, x1, z0, z1 of the water; dep(x, z): depth of the bed under the surface; box: the part worth measuring
export function seaMesh(kind, y, rect, box, dep, level) {
  const n = [96, 128, 160, 200][level], h = new Uint16Array(n * n), [bx0, bx1, bz0, bz1] = box; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = THREE.DataUtils.toHalfFloat(clamp(dep(bx0 + (bx1 - bx0) * (i + .5) / n, bz0 + (bz1 - bz0) * (j + .5) / n), -9, 40)); const tex = new THREE.DataTexture(h, n, n, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  // rings round the eye: half a metre apart at your feet, wide at the horizon
  const A = [72, 112, 160, 220][level], K = [46, 64, 88, 120][level], v = [0, 0, 0], ix = [], R0 = .7, R1 = 3400; for (let r = 0; r < K; r++) { const R = R0 * Math.exp(Math.log(R1 / R0) * Math.pow(r / (K - 1), .82)); for (let i = 0; i < A; i++) { const a = (i + (r % 2) * .5) / A * 6.2831853; v.push(Math.cos(a) * R, 0, Math.sin(a) * R); } } for (let i = 0; i < A; i++) ix.push(0, 1 + (i + 1) % A, 1 + i); for (let r = 0; r < K - 1; r++) for (let i = 0; i < A; i++) { const a = 1 + r * A + i, b = 1 + r * A + (i + 1) % A, c = a + A, d = b + A; if (r % 2) ix.push(a, b, d, a, d, c); else ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, material(kind, tex, rect, box)); m.position.y = y; m.frustumCulled = false; m.userData.dep = tex; g.addEventListener('dispose', () => { tex.dispose(); m.material.dispose(); }); return m;
}
function material(kind, tex, rect, box) {
  const sea = kind === 'sea' ? 1 : 0; return new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { ...U, sea: { value: sea }, uDep: { value: tex }, uRect: { value: new THREE.Vector4(...rect) }, uBox: { value: new THREE.Vector4(...box) }, uAmp: U.uSwell ||= { value: 1 } },
    vertexShader: `varying vec3 vW;varying vec2 vP;varying float vF,vA;uniform float uTime,sea,uAmp;uniform sampler2D uDep;uniform vec4 uBox;${G}
    void main(){vec2 p=position.xz+cameraPosition.xz;vP=p;float dep=texture2D(uDep,(p-uBox.xz)/(uBox.yw-uBox.xz)).r;float A=uAmp*mix(.11,1.,sea)*smoothstep(.2,mix(1.2,3.,sea),dep)*smoothstep(2600.,500.,length(position.xz));vA=A;vec3 d=gerstner(p,A,uTime);vec3 q=vec3(p.x+d.x,d.y,p.y+d.z);float sh=sea*smoothstep(3.,.6,dep)*smoothstep(.0,.4,dep);q.y+=sh*pow(.5+.5*sin(p.x*.32-uTime*1.05+sin(p.y*.035)*2.2),4.)*.55;vec4 w=vec4(q.x,q.y+modelMatrix[3].y,q.z,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vF=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: /* glsl */`varying vec3 vW;varying vec2 vP;varying float vF,vA;uniform sampler2D uWaterN,uRefl,uNoise,uDep,uRipT;uniform mat4 uReflM;uniform vec3 uSun,uSunCol,uFogC,uSkyTop;uniform float uTime,sea,uReflOn,uNight,uFogD,uRain;uniform vec4 uRip,uRect,uBox;${G}
    void main(){if(vP.x<uRect.x||vP.x>uRect.y||vP.y<uRect.z||vP.y>uRect.w)discard;vec2 p=vW.xz;float t=uTime,dist=vF;float vD=texture2D(uDep,(p-uBox.xz)/(uBox.yw-uBox.xz)).r;if(vD<-1.5)discard;
      if(!gl_FrontFacing&&cameraPosition.y<vW.y){vec3 q=texture2D(uWaterN,p*.11+t*vec2(.016,.01)).rgb-.5+(texture2D(uWaterN,p.yx*.31-t*vec2(.02,.015)).rgb-.5)*.6;vec3 D=normalize(vW-cameraPosition);float w=smoothstep(.52,.80,D.y+(q.x+q.y)*.30);vec3 c=mix(vec3(.010,.085,.10),vec3(.05,.24,.25),smoothstep(0.,.6,D.y+q.x*.3))*(uFogC*1.4+.25);c=mix(c,uSkyTop*.9+uSunCol*.16,w*.85);c+=uSunCol*pow(max(dot(normalize(D+vec3(q.x,0.,q.y)*.35),uSun),0.),60.)*.5;float g=1.-exp(-vF*vF*.004);gl_FragColor=vec4(mix(c,uFogC,g),1.);return;}
      vec3 a=texture2D(uWaterN,p*.045+t*vec2(.012,.006)).rgb-.5,b=texture2D(uWaterN,p.yx*.11-t*vec2(.016,.010)).rgb-.5,c=texture2D(uWaterN,p*.41+t*vec2(.03,-.02)).rgb-.5;vec2 nn=a.xy*1.1+b.xy*.8+c.xy*(.35+uRain*.8);float amp=mix(.16,.30,sea);
      if(uRip.z>0.){vec2 u=(p-uRip.xy)/uRip.z+.5;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float e=1./200.;nn-=vec2(texture2D(uRipT,u+vec2(e,0.)).r-texture2D(uRipT,u-vec2(e,0.)).r,texture2D(uRipT,u+vec2(0.,e)).r-texture2D(uRipT,u-vec2(0.,e)).r)*uRip.w*22.;}}
      vec3 gw=slope(vP,vA,t,dist);vec3 N=normalize(vec3(nn.x*amp-gw.x,1.,nn.y*amp-gw.y));vec3 V=normalize(cameraPosition-vW);if(dot(N,V)<.02)N=normalize(N+V*(.04-dot(N,V)));float nv=max(dot(N,V),0.),F=.02+.98*pow(1.-nv,5.);vec3 rc=mix(uFogC,uSkyTop,.45);
      if(uReflOn>.5){vec4 q=uReflM*vec4(vW.x,.03,vW.z,1.);vec2 uv=q.xy/q.w+N.xz*mix(.05,.10,sea);rc=mix(rc,textureLod(uRefl,uv,mix(.6,1.8,sea)).rgb,mix(1.,.8,sea));}
      // how far the light has come through water to reach the eye from the bed, and what is left of each colour
      float cr=sqrt(1.-(1.-V.y*V.y)*.5653),path=max(vD+(vW.y-0.)*.0,0.)*(1.+1./max(cr,.35));vec3 sig=mix(vec3(.95,.46,.62),vec3(.42,.085,.055),sea),T=exp(-sig*path);vec3 amb=uFogC*.9+uSkyTop*.5,sunl=uSunCol*max(uSun.y,0.);
      vec3 scat=mix(vec3(.030,.052,.026),vec3(.007,.056,.074),sea)*(amb+sunl*.20);vec3 bed=mix(vec3(.10,.085,.05),vec3(.42,.34,.22),sea)*(amb*.55+sunl*.20);float cau=texture2D(uWaterN,p*.21+t*.03).r*texture2D(uWaterN,p*.23-t*.027).g*4.;bed*=mix(1.,.6+.75*cau,exp(-vD*.7)*.6);
      vec3 body=scat*(1.-T)+bed*T;
      // light shining through the back of a crest
      float thin=smoothstep(.10,.75,vW.y+.62)*vA;body+=sea*vec3(.02,.20,.17)*uSunCol*.20*thin*pow(max(dot(-V,uSun)*.5+.5,0.),3.);
      vec3 col=mix(body,rc,clamp(F,0.,1.));vec3 H=normalize(V+uSun);float rough=mix(420.,mix(240.,90.,smoothstep(20.,400.,dist)),sea);col+=uSunCol*pow(max(dot(N,H),0.),rough)*mix(1.2,1.,sea)*step(0.,uSun.y);
      float n=texture2D(uNoise,p*.09+t*.01).r*.6+texture2D(uNoise,p*.31).r*.4,n2=texture2D(uNoise,p*.021-t*.004).g;float foam=0.;
      if(sea>.5){float w=sin(p.x*.32-t*1.05+sin(p.y*.035)*2.2);float line=smoothstep(.55,1.,w)*smoothstep(3.4,.5,vD);float edge=smoothstep(.55,.0,vD+.18*sin(t*.8+p.y*.05));foam=line*smoothstep(.45,.66,n)*1.1+edge*smoothstep(.36,.58,n);
        float J=gw.z;foam+=smoothstep(.80,.45,J)*smoothstep(.40,.62,n+(.62-J)*.5)*smoothstep(1500.,300.,dist)*1.2;foam+=smoothstep(.95,.72,J)*smoothstep(.56,.70,n)*smoothstep(.45,.7,n2)*.5*smoothstep(700.,120.,dist);}
      else foam=smoothstep(.16,.0,vD)*smoothstep(.5,.66,n)*.5;foam=clamp(foam,0.,1.);col=mix(col,amb*.9+sunl*.20,foam*.9);
      // where the water is thin, the real bed shows through; deeper down the sums above stand for it
      float al=mix(1.-dot(T,vec3(.34,.33,.33))*mix(.75,.92,sea),1.,smoothstep(mix(.5,1.,sea),mix(1.4,3.2,sea),vD));al=max(max(al,F*.9),foam*.9)*smoothstep(-.02,.10,vD+max(vW.y+.6,0.)*.3);float ff=1.-exp(-uFogD*uFogD*dist*dist);col=mix(col,uFogC,ff);gl_FragColor=vec4(col,clamp(al,0.,1.));}` });
}
