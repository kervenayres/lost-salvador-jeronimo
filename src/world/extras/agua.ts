/** Mar da Baia (nivel 0, segue o jogador ate o horizonte) e lagos (nivel proprio). Um quadrilatero/poligono por agua: tudo acontece no shader. */
import * as THREE from 'three';
import type { World, Extra } from '../world';
import type { Stage } from '../../render/stage';
import { patch } from '../../render/materials';
import { groundShared, glc } from '../groundMaterial';
import { BIG_LAKE } from '../gen/terrain';
import { alturaCrua, caisPeso, linhaCais } from '../gen/cais';

/** textura da cidade inteira na grade do relevo (8 m): R = altura do chao, G = distancia ate a costa (so no mar) */
function seaMap(w: World) {
  const m = w.city.buf.meta, gw: number = m.gw, gh: number = m.gh, H = new Int16Array(w.city.buf.ter, 0, gw * gh), n = gw * gh, c: number = m.cell; let D = new Float32Array(n); const q = c * Math.SQRT2;
  for (let k = 0; k < n; k++) D[k] = H[k] < 0 ? 400 : 0;
  for (let j = 1, k; j < gh; j++) for (let i = 1; i < gw - 1; i++) { k = j * gw + i; if (D[k]) D[k] = Math.min(D[k], D[k - 1] + c, D[k - gw] + c, D[k - gw - 1] + q, D[k - gw + 1] + q); }
  for (let j = gh - 2, k; j >= 0; j--) for (let i = gw - 2; i > 0; i--) { k = j * gw + i; if (D[k]) D[k] = Math.min(D[k], D[k + 1] + c, D[k + gw] + c, D[k + gw + 1] + q, D[k + gw - 1] + q); }
  for (let r = 0; r < 2; r++) { const B = D.slice(); for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) { const k = j * gw + i; if (D[k] < 90) B[k] = (D[k] * 4 + (D[k - 1] + D[k + 1] + D[k - gw] + D[k + gw]) * 2 + D[k - gw - 1] + D[k - gw + 1] + D[k + gw - 1] + D[k + gw + 1]) / 16; } D = B; }
  // encostado no muro de cais a agua e funda (a grade ainda tem a rampa original)
const crua = alturaCrua(w.city), fundo = (k: number) => { const h = H[k] / 50; if (h > 2 || h < -4) return h; const x = w.city.x0 + (k % gw) * c, z = w.city.z0 + ((k / gw) | 0) * c, p = caisPeso(x, z); return p > 0 && linhaCais(crua, x, z) < 0 ? h + (-4 - h) * p : h; };
  const T = new Uint16Array(n * 2), hf = THREE.DataUtils.toHalfFloat; for (let k = 0; k < n; k++) { T[k * 2] = hf(fundo(k)); T[k * 2 + 1] = hf(D[k]); }
  const t = new THREE.DataTexture(T, gw, gh, THREE.RGFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { t, grid: new THREE.Vector4(w.city.x0, w.city.z0, c * gw, c * gh), half: c / 2 };
}
const shared = { uSky: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSunD: { value: new THREE.Vector3(0, 1, 0) } };
const PARS = /* glsl */ `
uniform sampler2D uSea,uNz,uNn; uniform vec4 uGrid; uniform vec3 uLvl; uniform vec3 uSky,uSunC,uSunD,uHero; uniform float uCorrupt;
void agua(vec2 p,out vec3 C,out float A,out float R,out vec2 T,out vec3 E){
  float t=uTime,lk=uLvl.y; vec2 s=texture2D(uSea,(p-uGrid.xy+uLvl.z)/uGrid.zw).rg; float dep=uLvl.x-s.r,sd=s.g,dist=length(cameraPosition-vWPos); vec2 pr=mat2(.8,-.6,.6,.8)*p;
  vec4 n1=texture2D(uNz,p*.021+t*vec2(.004,.006)),n2=texture2D(uNz,pr*.09-t*vec2(.012,.005)),n3=texture2D(uNz,p*.31+t*vec2(.02,-.013));
  vec2 g1=texture2D(uNn,p*.013+t*vec2(.005,.008)).xy*2.-1.,g2=texture2D(uNn,p*.041-t*vec2(.013,.007)).xy*2.-1.,g3=texture2D(uNn,p.yx*.12+t*vec2(.022,.017)).yx*2.-1.;
  float far=smoothstep(30.,140.,dist); T=(g1*.34+g2*.30+g3*.24*(1.-far))*mix(1.,.55,lk)*mix(1.,.5,far);
  float sw=sin(sd*.42+t*.8+n1.r*7.)*(1.-lk)*smoothstep(70.,8.,sd);
  float z=max(dep+(n1.g-.5)*.5*smoothstep(.3,1.5,dep),0.);
  vec3 sea=mix(${glc('#5fd6c4')},${glc('#1aa3ad')},smoothstep(.1,1.5,z)); sea=mix(sea,${glc('#0f6f97')},smoothstep(1.3,3.2,z)); sea=mix(sea,${glc('#0a3f73')},smoothstep(2.8,5.6,z));
  vec3 lag=mix(${glc('#6fa06a')},${glc('#1f6a5c')},smoothstep(.1,.8,z)); lag=mix(lag,${glc('#12474a')},smoothstep(.7,1.6,z)); C=mix(sea,lag,lk);
  C*=.80+.34*n1.r+.10*sw; C=mix(C,C*1.35+vec3(.0,.02,.02),smoothstep(.55,.8,n2.g)*.3);
  A=clamp(.26+.80*(1.-exp(-z*mix(1.15,2.2,lk))),0.,.97);
  // causticas no raso
  vec2 cw=(n3.rg-.5)*.12; float ca=min(texture2D(uNz,p*.17+cw+t*.012).b,texture2D(uNz,pr*.19-cw-t*.014).b); ca=pow(1.-smoothstep(.0,.42,ca),2.); E=uSunC*vec3(.55,1.,.85)*ca*.10*smoothstep(.05,.5,z)*smoothstep(2.6,.6,z)*mix(1.,.4,lk)*(1.-far);
  // espuma: renda na orla + ondas que correm para a praia
  float net=1.-smoothstep(.05,.5,min(texture2D(uNz,p*.23+cw*2.).b,texture2D(uNz,pr*.41+cw).b)), blot=n3.r*.6+n2.r*.4;
  float swash=.10+.10*sin(t*.9+n1.r*9.+sd*.1), edge=smoothstep(.30,.05,dep-swash+(blot-.5)*.35);
  float w=fract(sd/10.5+t*.085+(n1.r-.5)*1.5+(n2.g-.5)*.22), cr=smoothstep(.62,.95,w)*smoothstep(1.,.965,w)*smoothstep(27.,9.,sd)*smoothstep(.5,3.,sd)*smoothstep(.36,.56,n1.g);
  float fo=edge*(.45+.75*net); fo=max(fo,cr*smoothstep(.25,.75,net*.6+blot*.6+smoothstep(.90,.97,w)*.5)); fo=max(fo,smoothstep(.80,.93,n1.r*.6+n2.r*.5)*net*.55*smoothstep(20.,60.,sd)); fo*=mix(1.,.35,lk);
  // ondulacao em volta do heroi dentro d'agua
  float r=length(p-uHero.xz),in_=step(uHero.y,uLvl.x-.04)*step(uLvl.x-3.,uHero.y); fo=max(fo,in_*smoothstep(2.6,.5,r)*smoothstep(.55,.95,sin(r*7.-t*6.+n3.r*2.))*.7);
  fo=clamp(fo,0.,1.); C=mix(C,vec3(.80,.86,.84),fo); A=mix(A,.95,fo*.9); A*=smoothstep(.0,.06,dep-mix(.13,.03,lk)*clamp(n3.g*1.5-.35+.35*sin(t*.9+n1.r*9.),0.,1.)); R=mix(.13,.85,fo); T*=1.-.6*fo; E*=1.-fo;
  // ceu refletido e trilha de sol (azimute puxado para o lado da camera para o brilho sempre aparecer)
  vec3 N=normalize(vec3(T.x,1.,T.y)),V=normalize(cameraPosition-vWPos); float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.); E+=uSky*(fr*.8+.05*smoothstep(-.15,.35,T.y))*(1.-fo);
  vec3 L=normalize(mix(reflect(-V,vec3(0,1,0)),normalize(uSunD),.30)),H=normalize(L+V); float gl=pow(max(dot(normalize(vec3(T.x*1.5,1.,T.y*1.5)),H),0.),420.)*smoothstep(.42,.7,n3.g*.6+n2.g*.4); E+=uSunC*gl*mix(1.5,.6,lk)*(1.-fo);
  // Caos na agua
  float mk=smoothstep(.62,.85,n1.r*.6+n1.g*.5)*uCorrupt; C=mix(C,C*vec3(.75,.45,1.3),mk*.8); E+=vec3(.30,.09,.85)*mk*net*net*.55*(1.-fo);
}`;
export function install(w: World, stage: Stage): Extra {
  const map = seaMap(w);
  const mat = (lvl: number, lake: number) => { const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: lake > 0, depthFunc: lake ? THREE.LessDepth : THREE.LessEqualDepth });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, shared, { uSea: { value: map.t }, uGrid: { value: map.grid }, uLvl: { value: new THREE.Vector3(lvl, lake, map.half) }, uNz: { value: groundShared.noise }, uNn: { value: groundShared.nrm } });
      s.fragmentShader = PARS + "\n" + s.fragmentShader.replace('#include <color_fragment>', 'vec3 gC,gE; float gR,gA; vec2 gT; agua(vWPos.xz,gC,gA,gR,gT,gE); if(gA<.01) discard; diffuseColor=vec4(gC,gA);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(normal+(viewMatrix*vec4(gT.x,0.,gT.y,0.)).xyz);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=gE;'); };
    m.userData.key = 'agua'; return patch(m); };
  const add = (g: THREE.BufferGeometry, m: THREE.Material, y: number, name: string) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.receiveShadow = true; o.renderOrder = -1; o.name = name; stage.scene.add(o); return o; };
  const sea = add(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), mat(0, 0), 0, 'mar'); sea.frustumCulled = false;
  for (const l of w.city.lakes) {
    // contorno folgado: a margem real e a intersecao com o relevo (que tem borda elevada)
    const p = l.pts, n = p.length / 2, V: THREE.Vector2[] = []; let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } if (Math.abs(area) / 2 <= BIG_LAKE) continue; const sg = area > 0 ? 6 : -6;
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, ux = p[b * 2] - p[a * 2], uz = p[b * 2 + 1] - p[a * 2 + 1], L = Math.hypot(ux, uz) || 1; V.push(new THREE.Vector2(p[i * 2] + (uz / L) * sg, p[i * 2 + 1] - (ux / L) * sg)); }
    const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), N = new Float32Array(n * 3); V.forEach((v, i) => { P[i * 3] = v.x; P[i * 3 + 2] = v.y; N[i * 3 + 1] = 1; }); const F = THREE.ShapeUtils.triangulateShape(V, []), I: number[] = [];
    for (const [a, b, c] of F) { const k = (V[b].x - V[a].x) * (V[c].y - V[a].y) - (V[b].y - V[a].y) * (V[c].x - V[a].x); k > 0 ? I.push(a, c, b) : I.push(a, b, c); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); add(g, mat(l.level, 1), l.level, 'lago');
  }
  return { update(x, z) { sea.position.set(Math.round(x), 0, Math.round(z)); shared.uSky.value.copy(stage.hemi.color).multiplyScalar(stage.hemi.intensity * 0.45); shared.uSunC.value.copy(stage.sun.color).multiplyScalar(stage.sun.intensity * 0.5); shared.uSunD.value.set(...stage.atmos.dir); } };
}
