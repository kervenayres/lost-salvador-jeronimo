/** Material unico do jogo: cor por vertice + atributo `mat` (rugosidade, metal, emissao, balanco ao vento).
 *  `cut` = recorte: abre um buraco pontilhado no que fica entre a camera e o jogador. */
import * as THREE from 'three';
import { ambiente } from './ambiente';
export const U = {
  uTime: { value: 0 }, uHero: { value: new THREE.Vector3() }, uCutR: { value: 5.2 }, uCam: { value: new THREE.Vector3() }, uWind: { value: 1 },
  uCorrupt: { value: 0 }, // 0..1 corrupcao do caos na zona atual (tinge o mundo)
};
export const CUT_PARS = /* glsl */ `
uniform vec3 uHero; uniform vec3 uCam; uniform float uCutR; varying vec3 vWPos;
float cutBayer(vec2 p){ vec2 q=mod(floor(p),4.); float a=mod(q.x,2.)*2.+mod(q.y,2.)*3.-4.*mod(q.x,2.)*mod(q.y,2.); vec2 h=floor(q/2.); float b=h.x*2.+h.y*3.-4.*h.x*h.y; return (a*4.+b+.5)/16.; }
void cutout(){ if(vWPos.y<uHero.y+.9) return; vec3 d=uHero+vec3(0.,1.,0.)-uCam; float L=length(d); d/=L; vec3 v=vWPos-uCam; float t=dot(v,d); if(t>L-.4) return; float r=length(v-d*t); float R=uCutR*(.35+.65*clamp(t/L,0.,1.)); float k=smoothstep(R*.72,R,r); if(k<cutBayer(gl_FragCoord.xy)) discard; }`;
export function patch(m: THREE.Material, o: { cut?: boolean; vmat?: boolean; sway?: boolean } = {}) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r); Object.assign(s.uniforms, U);
    if (o.vmat) s.vertexShader = 'attribute vec4 mat; varying vec4 vMat;\n' + s.vertexShader;
    s.vertexShader = 'varying vec3 vWPos; uniform float uTime; uniform float uWind;\n' + s.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vmat ? 'vMat=mat;' : ''}\n${o.sway && o.vmat ? `{ vec3 wp0=(modelMatrix*${'vec4(0.,0.,0.,1.)'}).xyz;
#ifdef USE_INSTANCING
 wp0=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
#endif
 float ph=uTime*1.6+wp0.x*.13+wp0.z*.17; transformed.xz+=mat.w*uWind*vec2(sin(ph+position.y*.35),cos(ph*.83+position.x))*.16; }` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
 wq=instanceMatrix*wq;
#endif
 vWPos=(modelMatrix*wq).xyz; }`);
    s.fragmentShader = (o.cut ? CUT_PARS : 'varying vec3 vWPos;') + '\nuniform float uTime;\n' + (o.vmat ? 'varying vec4 vMat;\n' : '') + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${o.cut ? 'cutout();' : ''}`);
    if (o.vmat) s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*vMat.z*4.;');
  };
  m.customProgramCacheKey = () => JSON.stringify(o) + (m.userData.key ?? ''); return m;
}
const mk = (o: Parameters<typeof patch>[1], p: THREE.MeshStandardMaterialParameters = {}) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, ...p }), o) as THREE.MeshStandardMaterial;
/** cenario estatico (marcos, objetos): recorta na frente do jogador */
export const matWorld = mk({ cut: true, vmat: true });
/** vegetacao: balanca com `mat.w` e recorta */
export const matPlant = mk({ cut: true, vmat: true, sway: true }, { side: THREE.DoubleSide });
/** personagens, armas, objetos pequenos: nunca recorta */
export const matActor = mk({ vmat: true }, { envMap: ambiente(), envMapIntensity: 0.28 });
