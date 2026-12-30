/**
 * EyeMaterial: a wet eye with depth. The view ray is bent at the cornea and carried down to the iris plane, so the iris shifts under the surface as you move.
 * Iris fibres, the collarette ring, the dark limbal edge and the veins of the white are all computed. (EyeMaterial.tsl.ts is the node version.)
 */
import * as THREE from 'three';
export interface EyeParams { iris?: THREE.ColorRepresentation; /** 0 pinpoint .. 1 wide open */ pupil?: number; seed?: number; irisSize?: number; redness?: number }
export interface EyeUniforms { [k: string]: THREE.IUniform; uIris: THREE.IUniform<THREE.Color>; uPupil: THREE.IUniform<number>; uEyeSeed: THREE.IUniform<number>; uIrisR: THREE.IUniform<number>; uRedEye: THREE.IUniform<number>; uEyeOn: THREE.IUniform<number> }
export const eyeUniforms = (p: EyeParams = {}): EyeUniforms => ({ uIris: { value: new THREE.Color(p.iris ?? '#3a2010') }, uPupil: { value: p.pupil ?? .4 }, uEyeSeed: { value: p.seed ?? 0 }, uIrisR: { value: p.irisSize ?? .41 }, uRedEye: { value: p.redness ?? .25 }, uEyeOn: { value: 1 } });
/** How wide a pupil is for the light it sees and what the person feels. Closing is quick, opening is slow. */
export class Pupil { value = .4; update(dt: number, light: number, arousal = 0): number { const want = THREE.MathUtils.clamp(.82 - .62 * Math.pow(THREE.MathUtils.clamp(light, 0, 1), .4) + arousal * .22, .12, .95); this.value += (want - this.value) * (1 - Math.exp(-dt * (want < this.value ? 5 : 1.1))); return this.value; } }
export const eyeChunks = {
  /** needs objectNormal/transformed stages of three; vEv = direction from the eye to the camera, in the eye's own axes */
  vertexPars: /* glsl */`varying vec3 vEv;`,
  /** after <skinning_vertex> (skinMatrix parts exist) */
  vertexMain: /* glsl */`vEv=vec3(0.,0.,1.);if(aRegion.z>.5){mat4 em=modelViewMatrix;
#ifdef USE_SKINNING
em=modelViewMatrix*bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix;
#endif
vec3 ev=transpose(mat3(em))*-(modelViewMatrix*vec4(transformed,1.)).xyz;vEv=vec3(dot(ev,EYE_X),dot(ev,EYE_Y),dot(ev,EYE_Z));}`,
  axes: (x = 'vec3(1.,0.,0.)', y = 'vec3(0.,1.,0.)', z = 'vec3(0.,0.,1.)') => `#define EYE_X ${x}\n#define EYE_Y ${y}\n#define EYE_Z ${z}\n`,
  pars: /* glsl */`
varying vec3 vEv;uniform vec3 uIris;uniform float uPupil,uEyeSeed,uIrisR,uRedEye,uEyeOn;
float eyH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float eyN(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,per),b=mod(i.x+1.,per);return mix(mix(eyH(vec2(a,i.y)),eyH(vec2(b,i.y)),f.x),mix(eyH(vec2(a,i.y+1.)),eyH(vec2(b,i.y+1.)),f.x),f.y);}
vec3 eyShade(vec3 p,vec3 v,out float wet){p=normalize(p);v=normalize(v);float R=uIrisR,zi=sqrt(1.-R*R)-.10;vec2 q=p.xy;wet=0.;
 if(p.z>0.&&length(p.xy)<R*1.12){vec3 cn=normalize(p+vec3(p.xy*.55,0.)),r=refract(-v,cn,.752);if(r.z<-.05)q=p.xy+r.xy*(p.z-zi)/-r.z;wet=1.;}
 float d=length(q)/R,an=atan(q.y,q.x)/6.28318+.5,pr=mix(.18,.66,uPupil);vec3 w=vec3(.80,.77,.73);
 {float n=eyN(vec2(an*24.,length(p.xy)*3.+uEyeSeed),24.),l=1.-smoothstep(.0,.05,abs(eyN(vec2(an*36.+n*1.6,length(p.xy)*4.+uEyeSeed*3.),36.)-.5));w=mix(w,vec3(.72,.24,.18),l*smoothstep(.55,1.,length(p.xy))*uRedEye*.55);w*=mix(vec3(1.),vec3(.92,.72,.66),smoothstep(.72,1.,abs(p.x))*.6);w*=mix(.55,1.,smoothstep(.62,.12,p.y))*.92;}
 if(p.z<=0.||d>1.18)return w;
 float t=clamp((d-pr)/(1.-pr),0.,1.),u=an+.004*sin(t*9.+uEyeSeed);float f1=eyN(vec2(u*150.,t*2.2+uEyeSeed),150.),f2=eyN(vec2(u*64.+7.,t*1.4+uEyeSeed*2.),64.),f3=eyN(vec2(u*20.,t*4.),20.),cr=.30+.05*(eyN(vec2(u*30.,3.),30.)-.5);
 float fib=.42+.75*f1*f1+.45*f2;vec3 c=uIris*fib;c=mix(c,c*vec3(1.75,1.35,.95)+vec3(.02,.010,.002),smoothstep(cr+.06,cr-.10,t));c*=1.+.75*(1.-smoothstep(.0,.05,abs(t-cr)))*(.4+.8*f2);c*=1.-.45*smoothstep(.62,.85,f3)*smoothstep(.35,.6,t);c*=mix(1.,.16,smoothstep(.76,1.02,d));
 c=mix(vec3(.0035,.003,.003),c,smoothstep(pr-.012,pr+.035,d));c*=mix(.6,1.,smoothstep(.62,.12,p.y));return mix(c,w,smoothstep(.97,1.13,d));}`,
  /** albedo; `mask` 1 on the eyeball */
  albedo: (mask: string) => /* glsl */`{ float em=${mask};if(em>.5&&uEyeOn>.5){float wt;diffuseColor.rgb=eyShade(vSk.yzw,vEv,wt);} }`,
  /** after lights_fragment_end: the cornea is a mirror over the iris, and the lens throws a soft pool of light on the far side of the iris */
  light: (mask: string) => /* glsl */`
#if NUM_DIR_LIGHTS > 0
if(${mask}>.5&&uEyeOn>.5){vec3 vd=normalize(vViewPosition),ld=directionalLights[0].direction,h=normalize(ld+vd);float s=pow(clamp(dot(normal,h),0.,1.),900.);reflectedLight.directSpecular+=directionalLights[0].color*s*1.4;}
#endif`
};
/** A complete material for a separate eyeball mesh whose geometry has aSk/aRegion (see SkinBake) */
export function createEyeMaterial(p: THREE.MeshPhysicalMaterialParameters & EyeParams = {}): THREE.MeshPhysicalMaterial & { eye: EyeUniforms } {
  const { iris, pupil, seed, irisSize, redness, ...rest } = p, u = eyeUniforms({ iris, pupil, seed, irisSize, redness }), m = new THREE.MeshPhysicalMaterial({ roughness: .35, clearcoat: 1, clearcoatRoughness: .03, ior: 1.376, ...rest }) as THREE.MeshPhysicalMaterial & { eye: EyeUniforms }; m.eye = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); const c = eyeChunks; s.vertexShader = c.axes() + s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSk;attribute vec3 aRegion;varying vec4 vSk;' + c.vertexPars).replace('#include <project_vertex>', 'vSk=aSk;' + c.vertexMain + '\n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSk;' + c.pars).replace('#include <color_fragment>', '#include <color_fragment>\n' + c.albedo('1.')).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + c.light('1.')); };
  m.customProgramCacheKey = () => 'tc-eye'; return m;
}
export async function createEyeFor(renderer: { isWebGPURenderer?: boolean }, p: Parameters<typeof createEyeMaterial>[0] = {}): Promise<THREE.Material> { return renderer.isWebGPURenderer ? (await import('./EyeMaterial.tsl')).createEyeNodeMaterial(p) : createEyeMaterial(p); }
