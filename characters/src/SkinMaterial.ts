/**
 * SkinMaterial: living skin for WebGLRenderer. (SkinMaterial.tsl.ts is the same skin as a node material for WebGPURenderer.)
 * It is written as pieces of GLSL so that it can be worn by a stock MeshPhysicalMaterial (createSkinMaterial) or added to a shader a game already has (skinChunks).
 *   melanin       one number, 0..1, drives colour, gloss and the colour of scattered light. The base texture is never swapped.
 *   dual lobe     a tight oil lobe over a broad skin lobe
 *   translucency  ears, nostrils and fingers glow red against the light, by baked thickness
 *   veins, prints fade in only near the camera; past uSkinFar the whole block is skipped by one branch
 */
import * as THREE from 'three';
export interface SkinParams { melanin?: number; /** melanin already painted into the base texture */ baseMelanin?: number; detail?: number; veins?: number; translucency?: number; oil?: number; blood?: number }
export interface SkinUniforms { [k: string]: THREE.IUniform; uMelanin: THREE.IUniform<number>; uMelBase: THREE.IUniform<number>; uSkinDetail: THREE.IUniform<number>; uVeins: THREE.IUniform<number>; uTrans: THREE.IUniform<number>; uOil: THREE.IUniform<number>; uBlood: THREE.IUniform<number> }
export const skinUniforms = (p: SkinParams = {}): SkinUniforms => ({ uMelanin: { value: p.melanin ?? .5 }, uMelBase: { value: p.baseMelanin ?? .5 }, uSkinDetail: { value: p.detail ?? 1 }, uVeins: { value: p.veins ?? 1 }, uTrans: { value: p.translucency ?? 1 }, uOil: { value: p.oil ?? 1 }, uBlood: { value: p.blood ?? .5 } });

/** Beer-Lambert absorption of eumelanin, red to blue. The same numbers are used by the node version. */
export const SIGMA = [1.45, 2.25, 3.1] as const;
/** What a melanin value does, for menus and tests: multiplier on the base colour, roughness offset, scatter tint. */
export function melaninResponse(m: number, base = .5) { const d = m - base; return { albedo: SIGMA.map(s => Math.exp(-d * s)) as [number, number, number], roughness: -.05 * d, scatter: [1, .34 - .16 * m, .20 - .13 * m] as [number, number, number], glow: 1 - .62 * m }; }

export const skinChunks = {
  vertexPars: /* glsl */`attribute vec4 aSk;attribute vec3 aRegion;varying vec4 vSk;varying vec3 vRg;`,
  vertexMain: /* glsl */`vSk=aSk;vRg=aRegion;`,
  pars: /* glsl */`
varying vec4 vSk;varying vec3 vRg;uniform float uMelanin,uMelBase,uSkinDetail,uVeins,uTrans,uOil,uBlood;
float skH=0.,skOil=0.,skThick=.09;
float skHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float skNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(skHash(i),skHash(i+vec2(1,0)),f.x),mix(skHash(i+vec2(0,1)),skHash(i+vec2(1,1)),f.x),f.y);}
vec3 skMelanin(float m,float b){return exp(-(m-b)*vec3(1.45,2.25,3.1));}
// veins: thin bright lines where two layers of noise cross their middle value, running along the limb
float skVein(vec2 p){vec2 w=vec2(skNoise(p*1.3+7.),skNoise(p*1.3+19.))-.5;p+=w*.9;float a=1.-smoothstep(.0,.075,abs(skNoise(p)-.5)),b=1.-smoothstep(.0,.045,abs(skNoise(p*1.9+31.)-.5));return max(a,b*.55);}
// friction ridges on the finger pads: loops half a millimetre apart. c: hand coordinates
float skPrint(vec3 c,out float k){float tip=smoothstep(.80,.86,c.x)*smoothstep(.05,.45,c.z);k=tip;if(tip<=0.)return 0.;float f=c.y*2.15;vec2 q=vec2((fract(f)-.5)*.017,(c.x-.925)*.175);float a=length(q*vec2(1.,.62)+vec2(.0008*sin(q.y*900.),.0022));float ph=a*12566.+skNoise(q*700.+floor(f)*9.)*2.4;k*=1.-smoothstep(1.1,2.6,fwidth(ph));return sin(ph);}
// the three long lines of the palm and the folds of the finger joints
float skCrease(vec3 c){float pm=smoothstep(.1,.5,c.z);if(pm<=0.)return 0.;vec2 p=c.xy;p+=.03*(vec2(skNoise(p*9.),skNoise(p*9.+5.))-.5);float l=0.;l=max(l,1.-smoothstep(.0,.012,abs(p.x-(.47-.05*p.y-.05*p.y*p.y))));l=max(l,1.-smoothstep(.0,.012,abs(p.x-(.38-.02*p.y+.09*max(0.,-p.y)))));l=max(l,(1.-smoothstep(.0,.03,abs(length(p-vec2(.10,.95))-.62)))*step(p.x,.46));for(int i=0;i<2;i++)l=max(l,.8*(1.-smoothstep(.0,.010,abs(p.x-(i==0?.655:.80)))));return l*pm*.6;}
vec3 skBump(vec3 N,vec3 P,float h,float s){vec3 a=dFdx(P),b=dFdy(P);float x=dFdx(h),y=dFdy(h);vec3 r1=cross(b,N),r2=cross(N,a);float d=dot(a,r1);return normalize(abs(d)*N-sign(d)*(x*r1+y*r2)*s);}`,
  /** after the base colour is known. mask: GLSL expression, 1 on bare skin */
  albedo: (mask: string, dist = 'length(vViewPosition)') => /* glsl */`
{ float skM=${mask};if(skM>.01){float dc=${dist};skThick=vSk.x;vec3 k=skMelanin(uMelanin,uMelBase);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*k,skM);
 float palm=vRg.x*smoothstep(-.1,.6,vSk.w);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(1.),vec3(1.55,1.30,1.22),clamp(uMelanin*1.3-.2,0.,1.)),palm*skM*.75);
 float red=vRg.x*(smoothstep(.86,.97,vSk.y)*.55+(1.-smoothstep(.03,.07,abs(vSk.y-.5)))*smoothstep(.2,-.4,vSk.w)*.30);diffuseColor.rgb*=mix(vec3(1.),vec3(1.10,.86,.84),red*uBlood*skM);
 float nr=uSkinDetail*smoothstep(2.6,.7,dc)*skM;if(nr>.01){float bk=vRg.x*smoothstep(.25,-.35,vSk.w)*smoothstep(.02,.16,vSk.y)*smoothstep(.62,.44,vSk.y),v=0.;if(bk>.01)v=skVein(vec2(vSk.z*2.6,vSk.y*3.4))*bk;float fa=vRg.y*(1.-vRg.x);if(fa>.01)v=max(v,skVein(vec2(vSk.z*46.,vSk.y*11.)+3.)*fa*.7);v*=uVeins*nr*(1.-.72*uMelanin);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.90,.84),v*.55);skH+=v*.00035;
  float cl=uSkinDetail*smoothstep(1.7,.45,dc)*vRg.x*skM;if(cl>.01){float kp,r=skPrint(vSk.yzw,kp),c=skCrease(vSk.yzw);skH+=r*kp*.000035*cl-c*.0005*cl;diffuseColor.rgb*=1.-c*.20*cl-kp*(.5-.5*r)*.07*cl;skOil+=kp*.10*cl;} } } }`,
  /** after the normal maps; P = view position */
  normal: (P = '-vViewPosition') => /* glsl */`if(skH!=0.)normal=skBump(normal,${P},skH,1.);`,
  roughness: (mask: string) => /* glsl */`{ float skM=${mask};roughnessFactor=clamp(roughnessFactor-(.05*(uMelanin-.5)+skOil)*skM,.2,1.); }`,
  /** after #include <lights_fragment_end>. Adds the oil lobe and light coming through from behind, for every directional light */
  light: (mask: string) => /* glsl */`
#if NUM_DIR_LIGHTS > 0
{ float skM=${mask};if(skM>.01){vec3 vd=normalize(vViewPosition),sc=vec3(1.,.34-.16*uMelanin,.20-.13*uMelanin),T=exp(-max(skThick-.002,0.)*vec3(62.,210.,330.));float nv=clamp(dot(normal,vd),.02,1.);
 for(int i=0;i<1;i++){vec3 ld=directionalLights[i].direction,lc=directionalLights[i].color;float nl=dot(normal,ld);vec3 h=normalize(ld+vd);float nh=clamp(dot(normal,h),0.,1.),vh=clamp(dot(vd,h),0.,1.),a=mix(.075,.12,uMelanin),a2=a*a,dn=nh*nh*(a2-1.)+1.,D=a2/(3.14159*dn*dn),F=.028+.972*pow(1.-vh,5.),n1=clamp(nl,0.,1.),V=.25/mix(max(n1*nv,.02),1.,.25);
  float seen=clamp(dot(reflectedLight.directDiffuse,vec3(1.))/(dot(BRDF_Lambert(diffuseColor.rgb)*lc,vec3(1.))*max(n1,.05)+1e-4),0.,1.);reflectedLight.directSpecular+=lc*min(D*F*V,3.)*n1*seen*uOil*skM*(.22+skOil);
  float back=clamp(-nl*.75+.25,0.,1.),look=pow(clamp(dot(vd,-normalize(ld+normal*.35)),0.,1.),3.)+.22;reflectedLight.directDiffuse+=skM*uTrans*(1.-.62*uMelanin)*lc*T*sc*vec3(1.,.42,.30)*back*look*.13;} } }
#endif`
};

/** A complete material: MeshPhysicalMaterial with the skin chunks fitted. `mask` picks the skin when one atlas also holds clothes. */
export function createSkinMaterial(params: THREE.MeshPhysicalMaterialParameters & SkinParams & { mask?: string } = {}): THREE.MeshPhysicalMaterial & { skin: SkinUniforms } {
  const { melanin, baseMelanin, detail, veins, translucency, oil, blood, mask = '(1.-vRg.z)', ...rest } = params, u = skinUniforms({ melanin, baseMelanin, detail, veins, translucency, oil, blood }), m = new THREE.MeshPhysicalMaterial({ roughness: .52, specularIntensity: .7, ...rest }) as THREE.MeshPhysicalMaterial & { skin: SkinUniforms };
  m.skin = u; m.onBeforeCompile = s => { Object.assign(s.uniforms, u); const c = skinChunks, f = (a: string, b: string) => { s.fragmentShader = s.fragmentShader.replace(a, b); }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + c.vertexPars).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + c.vertexMain); f('#include <common>', '#include <common>\n' + c.pars); f('#include <color_fragment>', '#include <color_fragment>\n' + c.albedo(mask)); f('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + c.roughness(mask)); f('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + c.normal()); f('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + c.light(mask)); };
  m.customProgramCacheKey = () => 'tc-skin|' + mask; return m;
}
/** Picks the right version for the renderer. The node version is only downloaded when a WebGPURenderer is in use. */
export async function createSkinFor(renderer: { isWebGPURenderer?: boolean }, params: Parameters<typeof createSkinMaterial>[0] = {}): Promise<THREE.Material> { return renderer.isWebGPURenderer ? (await import('./SkinMaterial.tsl')).createSkinNodeMaterial(params) : createSkinMaterial(params); }
