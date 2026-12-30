import * as THREE from 'three';
import { U, clamp, lerp, smooth, hash } from './util.js';
const R = Math.PI / 180;
// Sun direction for a real place and moment. World axes: +X east, -Z north, +Y up.
export function sunVector(date, lat, lon, out = new THREE.Vector3()) {
  const d = date.getTime() / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * R, q = 280.459 + .98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24, ha = (gmst * 15 + lon) * R - ra, la = lat * R;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(ha)); // from north, clockwise
  return out.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
}
// --- single scattering atmosphere, on the CPU for light and fog colours
const Re = 6360, Ra = 6420, BR = [5.8e-3, 13.5e-3, 33.1e-3], BM = 5e-3, OZ = [.65e-3, 1.881e-3, .085e-3];
const depth = (h, mu, far) => { const r = Re + h, b = r * mu, D = b * b - r * r + Ra * Ra; let t = -b + Math.sqrt(Math.max(D, 0)); if (far) t = Math.min(t, far); let or = 0, om = 0, oz = 0; const N = 12; for (let i = 0; i < N; i++) { const s = (i + .5) / N * t, hh = Math.max(0, Math.sqrt(r * r + s * s + 2 * r * s * mu) - Re); or += Math.exp(-hh / 8); om += Math.exp(-hh / 1.2); oz += Math.max(0, 1 - Math.abs(hh - 25) / 15); } return [or * t / N, om * t / N, oz * t / N]; };
export function transmit(mu, haze = 1) { const d = depth(0, mu); return BR.map((b, i) => Math.exp(-(b * d[0] + BM * haze * 1.1 * d[1] + OZ[i] * d[2]))); }
const ATM = /* glsl */`
const float Re=6360.,Ra=6420.;const vec3 bR=vec3(5.8e-3,13.5e-3,33.1e-3);const vec3 oz=vec3(.65e-3,1.881e-3,.085e-3);
vec3 dens(float h){return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.));}
vec3 atmo(vec3 d,vec3 s,float haze){float bM=5e-3*haze;d.y=max(d.y,.0);d=normalize(d);vec3 o=vec3(0.,Re+.02,0.);float b=dot(o,d);float t=-b+sqrt(b*b-dot(o,o)+Ra*Ra);const int N=20;float ds=t/float(N);vec3 od=vec3(0.),sr=vec3(0.),sm=vec3(0.);
 for(int i=0;i<N;i++){vec3 p=o+d*ds*(float(i)+.5);float h=length(p)-Re;vec3 q=dens(h);od+=q*ds;float bb=dot(p,s);float disc=bb*bb-dot(p,p)+Re*Re;if(bb<0.&&disc>0.)continue;float tl=-bb+sqrt(bb*bb-dot(p,p)+Ra*Ra);vec3 ol=vec3(0.);for(int j=0;j<6;j++){float hh=length(p+s*tl*(float(j)+.5)/6.)-Re;ol+=dens(max(hh,0.))*tl/6.;}
  vec3 T=exp(-(bR*(od.x+ol.x)+bM*1.1*(od.y+ol.y)+oz*(od.z+ol.z)));sr+=T*q.x*ds;sm+=T*q.y*ds;}
 float c=dot(d,s);float pr=.0597*(1.+c*c),g=.78,pm=.1194*((1.-g*g)*(1.+c*c))/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5));
 vec3 C=22.*(sr*bR*pr+sm*bM*pm)+22.*sr*bR*.020;float w=1.-smoothstep(.02,.35,s.y);return mix(C,vec3(dot(C,vec3(.25,.5,.25)))*vec3(1.02,.97,1.02),.34*w);}`;
export class Sky {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene; this.sun = new THREE.Vector3(0, 1, 0);
    // atmosphere table, redrawn only when the sun moves
    this.lut = new THREE.WebGLRenderTarget(256, 128, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
    this.lutU = { s: { value: this.sun }, haze: { value: 1.2 } };
    this.lutMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.lutU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform vec3 s;uniform float haze;${ATM}void main(){float a=v.x*6.2831853,e=v.y*v.y*1.5707963;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));vec3 S=vec3(sqrt(max(0.,1.-s.y*s.y)),s.y,0.);gl_FragColor=vec4(atmo(d,S,haze),1.);}` }));
    this.lutMesh.frustumCulled = false;
    this.lutScene = new THREE.Scene(); this.lutScene.add(this.lutMesh); this.cam = new THREE.OrthographicCamera();
    this.u = { lut: { value: this.lut.texture }, sun: { value: this.sun }, moon: { value: new THREE.Vector3(.4, .7, .5) }, uNoise: U.uNoise, uTime: U.uTime, cloud: U.uCloud, night: U.uNight, sunT: { value: new THREE.Color() }, fog: U.uFogC, gloom: { value: 0 }, disc: { value: 1 }, flash: { value: 0 }, cl: { value: null }, clK: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=(modelMatrix*vec4(position,0.)).xyz;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(d,1.);gl_Position=p.xyww;}', fragmentShader: /* glsl */`
      varying vec3 d;uniform sampler2D lut,uNoise;uniform vec3 sun,moon,sunT,fog;uniform float uTime,cloud,night,gloom,disc,flash,clK;uniform sampler2D cl;
      vec3 look(vec3 r){float a=atan(r.z,r.x)-atan(sun.z,sun.x);float e=asin(clamp(r.y,0.,1.));return texture2D(lut,vec2(a/6.2831853,sqrt(e/1.5707963))).rgb;}
      float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float fbm(vec2 p){vec4 a=texture2D(uNoise,p*.011);vec4 b=texture2D(uNoise,p*.037+.3);vec4 c=texture2D(uNoise,p*.12+.7);vec4 e=texture2D(uNoise,p*.41);return a.b*.50+b.r*.27+c.r*.15+e.g*.08;}
      void main(){vec3 r=normalize(d);vec3 u=vec3(r.x,max(r.y,0.),r.z);vec3 c=look(normalize(u+vec3(0,.001,0)));
        {float g0=dot(c,vec3(.25,.5,.25));c=mix(c,vec3(g0)*vec3(.98,1.02,1.08),.24*(1.-night));}float g=dot(c,vec3(.33));c=mix(c,vec3(g)*vec3(.86,.93,1.),gloom*.8)*(1.-gloom*.35);
        c+=night*mix(vec3(.010,.013,.022),vec3(.0022,.0035,.009),smoothstep(0.,.5,r.y));
        // stars and moon
        if(night>.02&&r.y>0.){vec3 q=floor(r*260.);float h=hs(q);float s=smoothstep(.9975,1.,h)*smoothstep(.55,.1,length(fract(r*260.)-.5));c+=night*(1.-cloud*.9)*s*vec3(.9,.95,1.)*1.6*smoothstep(0.,.3,r.y)*(.6+.4*sin(uTime*3.+h*900.));
          float m=dot(r,normalize(moon));c+=night*disc*(smoothstep(.99990,.99996,m)*vec3(1.6,1.55,1.4)*2.+pow(max(m,0.),900.)*vec3(.12,.13,.16)+pow(max(m,0.),30.)*vec3(.010,.013,.02));}
        float sd=dot(r,normalize(sun));
        if(clK>.5){if(r.y>.0){vec4 q=texture2D(cl,r.xz/(1.+r.y)*.5+.5);float k=smoothstep(.0,.05,r.y);c=mix(c,c*q.a+q.rgb,k);sd=mix(sd,0.,(1.-q.a)*k*.9);}}
        // clouds on a dome layer
        else if(r.y>.005){vec2 p=r.xz/(r.y+.12)*3.2+uTime*vec2(.006,.003);float n=fbm(p*1.25);float cv=mix(.68,.36,cloud);float dn=smoothstep(cv,cv+.15,n);
          vec2 sp=sun.xz/(max(sun.y,.08)+.12)*.05;float n2=fbm(p*1.25+normalize(sun.xz+1e-4)*.42);float lit=clamp(.55+(n-n2)*3.2,0.,1.);
          vec3 amb=look(vec3(0.,1.,0.))*1.5+night*vec3(.008,.010,.016);vec3 hi=sunT*(.62+.9*pow(max(sd,0.),6.))+amb;vec3 lo=amb*1.05+sunT*.22;vec3 cc=mix(lo,hi,lit*(1.-gloom*.75))*(1.-gloom*.45);
          float wisp=smoothstep(.42,.8,texture2D(uNoise,p*vec2(.02,.09)+.2).b)*.22*(1.-cloud);
          cc=mix(cc,vec3(dot(cc,vec3(.30,.55,.15)))*vec3(.95,1.,1.05),gloom*.85);float a=mix(clamp(dn*.94+wisp,0.,1.),1.,gloom*.92)*smoothstep(.005,.14,r.y);c=mix(c,cc,a);sd=mix(sd,0.,a*.85);}
        c+=disc*sunT*(smoothstep(.99994,.99998,sd)*60.+pow(max(sd,0.),1600.)*2.5+pow(max(sd,0.),80.)*.16)*(1.-gloom)*step(-.01,sun.y+.005);
        float hz=1.-smoothstep(-.02,.09,r.y);c=mix(c,fog,hz*.85);if(r.y<0.)c=mix(fog,fog*vec3(.42,.40,.36),smoothstep(0.,-.25,r.y));
        c+=flash*vec3(.5,.55,.7);if(disc<.5)c=mix(vec3(dot(c,vec3(.30,.50,.20))),c,.52);gl_FragColor=vec4(c,1.);}` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.dome.layers.enable(1); scene.add(this.dome);
    this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(this.dome.geometry, mat); this.envDome.frustumCulled = false; this.envScene.add(this.envDome);
    this.pm = new THREE.PMREMGenerator(renderer); this.light = new THREE.DirectionalLight(0xffffff, 1); this.light.layers.enable(1); this.light.castShadow = true; scene.add(this.light, this.light.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x554433, 0); this.hemi.layers.enable(1); scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0xffffff, .002); this.last = new THREE.Vector3(9, 9, 9); this.key = '';
  }
  // weather: {cloud 0..1, rain 0..1, fog 0..1}
  update(date, lat, lon, w, force, fix) {
    if (fix) this.sun.copy(fix); else sunVector(date, lat, lon, this.sun); const alt = Math.asin(this.sun.y) / R; const night = smooth(2, -9, alt); U.uNight.value = Math.max(smooth(4, -5, alt), 0); U.uSun.value.copy(this.sun);
    const gloom = clamp(smooth(.72, 1, w.cloud) * .85 + w.rain * .3); U.uCloud.value = w.cloud; this.u.gloom.value = gloom;
    const haze = 1.9 + w.fog * 5 + w.cloud * .9; const T = transmit(Math.max(this.sun.y, -.02), haze); const vis = smooth(-1.5, 1.5, alt);
    this.u.sunT.value.setRGB(...T.map(x => x * vis)); this.u.moon.value.set(-this.sun.x * .8 + .25, Math.max(.35, -this.sun.y), -this.sun.z * .8 + .2).normalize();
    const day = alt > -3; const L = this.light;
    if (day) { L.color.setRGB(...T); L.intensity = 10.6 * vis * (1 - gloom * .93) * lerp(1, .8, w.cloud); this.dir = this.sun; } else { L.color.setRGB(.55, .68, 1); L.intensity = .62 * smooth(-3, -9, alt) * (1 - gloom * .8); this.dir = this.u.moon.value; }
    U.uSunCol.value.copy(L.color).multiplyScalar(L.intensity);
    const moved = this.last.distanceTo(this.sun) > .004, key = [w.cloud, w.rain, w.fog].map(x => x.toFixed(1)).join();
    if (force || moved || key !== this.key) {
      this.key = key; this.last.copy(this.sun); this.lutU.haze.value = haze; const old = this.r.getRenderTarget(); this.r.setRenderTarget(this.lut); this.r.render(this.lutScene, this.cam); this.r.setRenderTarget(old);
      // horizon colour from the table's formula sampled on the CPU
      const hz = this.horizon(haze, gloom, night, w); this.scene.fog.color.copy(hz); U.uFogC.value.copy(hz);
      this.u.disc.value = 0; const env = this.pm.fromScene(this.envScene, 0, .1, 100); this.u.disc.value = 1; if (this.env) this.env.dispose(); this.env = env; this.scene.environment = env.texture;
    }
    this.scene.fog.density = lerp(.00085, .0021, w.cloud * .6 + w.rain * .4) + w.fog * .0085 + w.rain * .0012; U.uFogD.value = this.scene.fog.density;
    this.scene.environmentIntensity = lerp(1.62, 1.4, gloom); const day1 = 1 - night, k1 = night > .5 ? 0 : (1 - gloom) * day1 * smooth(-2, 14, alt); this.hemi.intensity = night * .34 + k1 * .75; this.hemi.color.setRGB(lerp(1, .42, k1), lerp(1, .52, k1), lerp(1, .68, k1)); this.hemi.groundColor.setRGB(lerp(.091, .46, k1), lerp(.058, .27, k1), lerp(.033, .15, k1)); this.alt = alt; this.night = night; this.gloom = gloom;
    // photographic exposure follows the light level
    this.exposure = lerp(lerp(.86, 1.2, gloom), lerp(3.9, 3.3, gloom), smooth(10, -7, alt)) * lerp(1, 1.02, smooth(35, 5, alt) * (1 - night));
  }
  horizon(haze, gloom, night, w) {
    if (!this.px) { this.hrt = new THREE.WebGLRenderTarget(16, 1, { type: THREE.FloatType, depthBuffer: false }); this.px = new Float32Array(64); this.hM = this.lutMesh.material.clone(); this.hM.uniforms = this.lutU; this.hM.fragmentShader = this.hM.fragmentShader.replace('e=v.y*v.y*1.5707963', 'e=.045'); this.hS = new THREE.Scene(); const m = new THREE.Mesh(this.lutMesh.geometry, this.hM); m.frustumCulled = false; this.hS.add(m); }
    const old = this.r.getRenderTarget(); this.r.setRenderTarget(this.hrt); this.r.render(this.hS, this.cam); let c = [0, 0, 0];
    try { this.r.readRenderTargetPixels(this.hrt, 0, 0, 16, 1, this.px); for (let i = 0; i < 16; i++) for (let k = 0; k < 3; k++) c[k] += Math.min(this.px[i * 4 + k], 3) / 16; } catch { }
    this.r.setRenderTarget(old); if (!(c[0] + c[1] + c[2] > 1e-7)) { const s = clamp(this.sun.y * 3 + .1); c = [.55 * s, .62 * s, .72 * s]; }
    const g = (c[0] + c[1] + c[2]) / 3, d = gloom * .8; return new THREE.Color(...c.map((x, i) => lerp(x, g * [.88, .94, 1][i], d) * (1 - gloom * .3) * .92 + night * [.0085, .010, .016][i]));
  }
  // keep the shadow box around the player, snapped to texels so shadows do not shimmer
  follow(p, half) {
    const L = this.light, c = L.shadow.camera; if (c.right !== half) { c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = 420; c.updateProjectionMatrix(); }
    const t = half * 2 / L.shadow.mapSize.x, d = this.dir, up = Math.abs(d.y) > .99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), x = up.clone().cross(d).normalize(), y = d.clone().cross(x);
    const a = Math.round(p.dot(x) / t) * t, b = Math.round(p.dot(y) / t) * t, e = p.dot(d); L.target.position.set(0, 0, 0).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(d, e); L.position.copy(L.target.position).addScaledVector(d.y < .06 ? new THREE.Vector3(d.x, .06, d.z).normalize() : d, 210);
  }
}
// A typical-season guess, used when live weather cannot be reached
export function seasonal(date, town, biome) {
  const ist = new Date(date.getTime() + 198e5), m = ist.getUTCMonth(), h = ist.getUTCHours(), r = (hash(town + ist.toISOString().slice(0, 10) + (h >> 2)) % 1000) / 1000;
  const wet = [.04, .04, .1, .28, .4, .72, .75, .6, .45, .5, .3, .1][m] * (biome === 'hills' ? 1.25 : 1); const w = { cloud: .32 + .25 * r, rain: 0, fog: 0, temp: Math.round([31, 32, 33, 33, 32, 29, 28, 29, 30, 30, 31, 31][m] - (biome === 'hills' ? 9 : 0) - (h < 7 || h > 19 ? 6 : 0)) };
  if (r < wet * .6) { w.rain = .75; w.cloud = 1; } else if (r < wet * 1.3) w.cloud = .85; if (biome === 'hills') w.fog = h < 8 || h > 17 ? .16 : .03; else if (h > 4 && h < 8 && m > 10 | m < 2) w.fog = .10; return w;
}
