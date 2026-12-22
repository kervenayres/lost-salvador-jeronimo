/** Esqueleto + malha com pele (1 draw call por personagem) + animacao por poses em codigo.
 *
 *  const b = new RigBuilder(HUMAN(1.8));                    // ossos padrao de humanoide, altura em metros
 *  b.part('chest', k => k.box(.4,.3,.25,'#a33',[0,0,0]));   // pecas em coordenadas LOCAIS do osso (origem na junta; membros descem em -y)
 *  b.soft(['upLegL','loLegL'], k => ...)                    // peca em coordenadas do MODELO, pesos suaves entre os ossos citados
 *  const model = b.build({ anims: { ...HUMAN_ANIMS, golpe: {...} }, weapon: ['handR',[0,-.1,.9]] });
 *
 *  Frente do modelo = +z. Direita do personagem = -x (olhando para +z), como no three.js/glTF.
 */
import * as THREE from 'three';
import type { ActorModel, PlayOpts } from '../core/types';
import { Kit } from '../world/kit';
import { ambiente } from '../render/ambiente';
import { pronto, temPronto, type Pele } from './heroes/pronto';
import { clamp, damp, ease, TAU } from '../core/math';

export type V3 = [number, number, number];
export interface BoneDef { name: string; parent: string | null; pos: V3 } // pos relativo ao pai
/** Pose = rotacao (rad, XYZ) e deslocamento extra por osso */
export type Pose = Record<string, { r?: V3; p?: V3; s?: number }>;
/** quadros-chave em tempo normalizado 0..1: { 0: pose, .35: pose, 1: pose }. Ossos ausentes num quadro sao interpolados entre os vizinhos que os citam. */
export interface KeyClip { keys: Record<number, Pose>; dur: number; loop?: boolean; ease?: keyof typeof ease; /** curva que atravessa os quadros sem parar em cada um (golpes dos herois) */ flui?: boolean; /** true = so tronco/bracos; pernas seguem a locomocao */ upper?: boolean }
/** ou funcao: preenche a pose diretamente */
export interface FnClip { fn: (t: number, p: PoseOut, s: { speed: number; f: number; r: number; time: number }) => void; dur: number; loop?: boolean; upper?: boolean }
export type Clip = KeyClip | FnClip;
export class PoseOut { r: Float32Array; p: Float32Array; s: Float32Array; constructor(private ix: Record<string, number>, n: number) { this.r = new Float32Array(n * 3); this.p = new Float32Array(n * 3); this.s = new Float32Array(n).fill(1); }
  clear() { this.r.fill(0); this.p.fill(0); this.s.fill(1); }
  rot(b: string, x: number, y = 0, z = 0) { const i = this.ix[b]; if (i === undefined) return this; this.r[i * 3] += x; this.r[i * 3 + 1] += y; this.r[i * 3 + 2] += z; return this; }
  pos(b: string, x: number, y = 0, z = 0) { const i = this.ix[b]; if (i === undefined) return this; this.p[i * 3] += x; this.p[i * 3 + 1] += y; this.p[i * 3 + 2] += z; return this; }
  scale(b: string, s: number) { const i = this.ix[b]; if (i !== undefined) this.s[i] *= s; return this; }
}
/** humanoide: hips, spine, chest, neck, head, shoL/R, upArmL/R, loArmL/R, handL/R, upLegL/R, loLegL/R, footL/R, cape. h = altura total */
export function HUMAN(h = 1.8, o: { shoulder?: number; hip?: number; legs?: number } = {}): BoneDef[] {
  const u = h / 1.8, sh = (o.shoulder ?? 0.2) * u, hp = (o.hip ?? 0.1) * u, L = (o.legs ?? 1) * u; const b: BoneDef[] = [
    { name: 'hips', parent: null, pos: [0, 0.95 * L, 0] }, { name: 'spine', parent: 'hips', pos: [0, 0.12 * u, 0] }, { name: 'chest', parent: 'spine', pos: [0, 0.18 * u, 0] }, { name: 'neck', parent: 'chest', pos: [0, 0.24 * u, 0] }, { name: 'head', parent: 'neck', pos: [0, 0.09 * u, 0] }, { name: 'cape', parent: 'chest', pos: [0, 0.18 * u, -0.14 * u] }, { name: 'cape2', parent: 'cape', pos: [0, -0.5 * u, 0] }];
  for (const [s, q] of [['L', 1], ['R', -1]] as const) b.push({ name: 'sho' + s, parent: 'chest', pos: [q * 0.06 * u, 0.18 * u, 0] }, { name: 'upArm' + s, parent: 'sho' + s, pos: [q * (sh - 0.06 * u), 0, 0] }, { name: 'loArm' + s, parent: 'upArm' + s, pos: [0, -0.29 * u, 0] }, { name: 'hand' + s, parent: 'loArm' + s, pos: [0, -0.26 * u, 0] }, { name: 'upLeg' + s, parent: 'hips', pos: [q * hp, -0.03 * u, 0] }, { name: 'loLeg' + s, parent: 'upLeg' + s, pos: [0, -0.44 * L, 0] }, { name: 'foot' + s, parent: 'loLeg' + s, pos: [0, -0.42 * L, 0] });
  return b;
}
const LEGS = /^(hips|upLeg|loLeg|foot)/;
export interface BuildOpts { anims: Record<string, Clip>; idle?: string; walk?: string; run?: string; runSpeed?: number; height?: number; weapon?: [string, V3]; material?: THREE.Material; /** malha e material prontos (herois do Blender) */ pele?: Pele | null; scale?: number; anchors?: Record<string, [string, V3]>; /** chamado todo quadro depois da pose, para efeitos procedurais */ post?: (bones: Record<string, THREE.Bone>, t: number, dt: number) => void }

const geoCache = new Map<string, THREE.BufferGeometry>();
export class RigBuilder {
  private kits: { k: Kit; w: (x: number, y: number, z: number) => [number, number, number, number]; m: THREE.Matrix4 }[] = []; private ix: Record<string, number> = {}; private world: THREE.Vector3[] = [];
  constructor(public bones: BoneDef[], /** se informado, a geometria e reaproveitada entre instancias (mobs iguais) */ private cacheKey?: string) { bones.forEach((b, i) => { this.ix[b.name] = i; this.world.push(new THREE.Vector3(...b.pos).add(b.parent ? this.world[this.ix[b.parent]] : new THREE.Vector3())); }); }
  bone(name: string, parent: string | null, pos: V3) { const b = { name, parent, pos }; this.ix[name] = this.bones.length; this.bones.push(b); this.world.push(new THREE.Vector3(...pos).add(parent ? this.world[this.ix[parent]] : new THREE.Vector3())); return this; }
  /** posicao da junta em repouso, no espaco do modelo */
  at(name: string): THREE.Vector3 { return this.world[this.ix[name]].clone(); }
  get cached() { return !!this.cacheKey && (geoCache.has(this.cacheKey) || temPronto(this.cacheKey)); }
  /** peca rigida presa a um osso (coordenadas locais do osso) */
  part(bone: string, f: (k: Kit) => void) { if (this.cached) return this; const k = new Kit(), i = this.ix[bone]; if (i === undefined) throw new Error('osso inexistente: ' + bone); f(k); const o = this.world[i]; this.kits.push({ k, w: () => [i, i, 1, 0], m: new THREE.Matrix4().makeTranslation(o.x, o.y, o.z) }); return this; }
  /** peca nas coordenadas do modelo com pesos suaves entre 2+ ossos em cadeia (transicao na junta, raio `blend`) */
  soft(chain: string[], f: (k: Kit) => void, blend = 0.08) { if (this.cached) return this; const k = new Kit(); f(k); const ids = chain.map((c) => this.ix[c]), js = ids.map((i) => this.world[i]);
    this.kits.push({ k, m: new THREE.Matrix4(), w: (x, y, z) => { let a = 0, t = 0; const v = new THREE.Vector3(x, y, z); for (let i = 1; i < ids.length; i++) { const d = js[i].clone().sub(js[i - 1]).normalize(), s = v.clone().sub(js[i]).dot(d); const q = clamp(0.5 + s / (2 * blend)); if (q > 0) { a = i - 1; t = q; if (q < 1) break; } } return [ids[a], ids[Math.min(a + 1, ids.length - 1)], 1 - t, t]; } }); return this; }
  geometry(): THREE.BufferGeometry {
    if (this.cached) return geoCache.get(this.cacheKey!)!; const P: number[] = [], N: number[] = [], C: number[] = [], M: number[] = [], SI: number[] = [], SW: number[] = [], I: number[] = [], partes: [number, number][] = [], v = new THREE.Vector3();
    for (const { k, w, m } of this.kits) { const g = k.geometry(), p = g.attributes.position, n = g.attributes.normal, o = P.length / 3; for (const [a, b] of k.marcas) partes.push([a + o, b + I.length]); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p as any, i).applyMatrix4(m); P.push(v.x, v.y, v.z); N.push(n.getX(i), n.getY(i), n.getZ(i)); const [a, b, x, y] = w(v.x, v.y, v.z); SI.push(a, b, 0, 0); SW.push(x, y, 0, 0); } C.push(...(g.attributes.color.array as any)); M.push(...(g.attributes.mat.array as any)); const ii = g.index!.array; for (let i = 0; i < ii.length; i++) I.push(ii[i] + o); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('mat', new THREE.Float32BufferAttribute(M, 4)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I); g.userData.partes = partes; if (this.cacheKey) geoCache.set(this.cacheKey, g); return g;
  }
  build(o: BuildOpts): RigModel { if (!o.pele && !o.material && this.cacheKey) o = { ...o, pele: pronto(this.cacheKey) }; const m = new RigModel(this.bones, this.ix, o.pele?.geo ?? this.geometry(), o, !!o.pele || !!this.cacheKey); m.chave = this.cacheKey ?? ''; return m; }
}

/** acabamento dos bonecos montados em codigo: manchas, grao e desgaste (metal riscado, resto como couro) e sombra de contato por altura e inclinacao. x = aspereza, y = relevo, w = tom */
const DETALHE = `varying vec4 vMat; varying vec3 vBP; varying vec3 vBN; uniform vec3 uFlash; uniform vec3 uRim;
float dh(vec3 p){ p=fract(p*.3183+vec3(.1,.17,.13)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float dn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec4 detalhe(vec3 p,float me){ float a=dn(p*5.),b=dn(p*19.+7.),c=dn(p*vec3(70.,mix(70.,16.,me),70.)),h=b*.75+c*.25; float ao=mix(.62,1.,smoothstep(-1.,.35,normalize(vBN).y))*mix(.72,1.,smoothstep(0.,.55,p.y)); return vec4((a-.5)*.5+(c-.5)*.8,h,0.,ao*(.70+.36*a+.22*b+.1*c)); }\n`;
const rigMat = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMap: ambiente(), envMapIntensity: 0.28 }); const u = { uFlash: { value: new THREE.Color(0, 0, 0) }, uRim: { value: new THREE.Color('#8fb4ff') } }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'attribute vec4 mat; varying vec4 vMat; varying vec3 vBP; varying vec3 vBN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=mat; vBP=position; vBN=normal;'); s.fragmentShader = DETALHE + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMat.x+dt.x*.34,.12,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.); totalEmissiveRadiance+=vColor.rgb*vMat.z*4.+uFlash+uRim*rim*.34*(.3+.7*smoothstep(-.3,.6,normal.y));').replace('#include <color_fragment>', '#include <color_fragment>\nvec4 dt=detalhe(vBP,vMat.y); diffuseColor.rgb*=dt.w;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float k=.32*(1.-smoothstep(.003,.014,fwidth(vBP.y)+fwidth(vBP.x))); vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition); float hx=dFdx(dt.y),hy=dFdy(dt.y); vec3 r1=cross(sy,normal),r2=cross(normal,sx); float d=dot(sx,r1); vec3 g=sign(d)*(hx*r1+hy*r2)*.012; normal=normalize(abs(d)*normal-g*k); }'); }; m.customProgramCacheKey = () => 'rig'; return { m, u }; };

export class RigModel implements ActorModel {
  chave = ''; /** posicao dos ossos em repouso, para tools/criaturas */ base0: Record<string, V3> = {};
  root = new THREE.Group(); body = new THREE.Group(); mesh: THREE.SkinnedMesh; bones: Record<string, THREE.Bone> = {}; height: number; uniforms: { uFlash: { value: THREE.Color }; uRim: { value: THREE.Color } }; material: THREE.MeshStandardMaterial;
  private list: THREE.Bone[] = []; private base: Float32Array; private A: PoseOut; private B: PoseOut; private L: PoseOut; private upper: boolean[]; private speed = 0; private sp = 0; private f = 1; private r = 0; private phase = 0; private time = Math.random() * 9;
  private cur: { c: Clip; t: number; dur: number; loop: boolean; hold: boolean; w: number; fade: number; out: boolean; name: string } | null = null; private prev: { r: Float32Array; p: Float32Array } | null = null; private prevW = 0; private fl = 0; private flD = 1; private flC = new THREE.Color();
  constructor(defs: BoneDef[], ix: Record<string, number>, geo: THREE.BufferGeometry, private o: BuildOpts, private shared: boolean) {
    this.height = o.height ?? 1.8; const n = defs.length; this.base = new Float32Array(n * 3); this.A = new PoseOut(ix, n); this.B = new PoseOut(ix, n); this.L = new PoseOut(ix, n); this.upper = defs.map((d) => !LEGS.test(d.name));
    defs.forEach((d, i) => { const b = new THREE.Bone(); b.name = d.name; b.position.set(...d.pos); this.base.set(d.pos, i * 3); this.base0[d.name] = d.pos; this.list.push(b); this.bones[d.name] = b; if (d.parent) this.bones[d.parent].add(b); });
    const { m, u } = o.pele ?? rigMat(); this.material = (o.material as any) ?? m; this.uniforms = u; this.mesh = new THREE.SkinnedMesh(geo, this.material); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; for (const b of this.list) if (!b.parent) this.mesh.add(b); this.mesh.bind(new THREE.Skeleton(this.list)); this.body.add(this.mesh); if (o.scale) this.body.scale.setScalar(o.scale); this.root.add(this.body); this.update(0);
  }
  setMove(speed: number, f = 1, r = 0) { this.speed = speed; this.f = f; this.r = r; }
  has(name: string) { return name in this.o.anims; }
  play(name: string, p: PlayOpts = {}) { const c = this.o.anims[name]; if (!c) return; this.prev = { r: this.A.r.slice(), p: this.A.p.slice() }; this.prevW = this.cur ? this.cur.w : 0; this.cur = { c, t: 0, dur: p.dur ?? c.dur, loop: p.loop ?? c.loop ?? false, hold: !!p.hold, w: this.prevW, fade: p.fade ?? 0.08, out: false, name }; this.blend = 0; }
  private blend = 1;
  get playing() { return this.cur && !this.cur.out ? this.cur.name : ''; }
  stop(fade = 0.15) { if (this.cur) { this.cur.out = true; this.cur.fade = fade; } }
  flash(color: number, dur: number) { this.flC.set(color); this.fl = this.flD = dur; }
  private evalClip(c: Clip, t: number, out: PoseOut) {
    if ('fn' in c) return c.fn(t, out, { speed: this.sp, f: this.f, r: this.r, time: this.time });
    let K = (c as any)._k as { t: number; p: Pose }[]; if (!K) { K = Object.entries(c.keys).map(([k, p]) => ({ t: +k, p })).sort((a, b) => a.t - b.t); (c as any)._k = K; const names = new Set(K.flatMap((k) => Object.keys(k.p))); (c as any)._n = [...names]; }
    if (c.flui) return this.evalFlui(c, K, t, out);
    const E = ease[c.ease ?? 'inOut']; for (const b of (c as any)._n as string[]) { let i0 = -1, i1 = -1; for (let i = 0; i < K.length; i++) if (K[i].p[b]) { if (K[i].t <= t) i0 = i; else { i1 = i; break; } } const p0 = i0 >= 0 ? K[i0] : null, p1 = i1 >= 0 ? K[i1] : null, a = p0 ?? p1!, z = p1 ?? p0!, k = p0 && p1 ? E((t - p0.t) / (p1.t - p0.t)) : 0; const ar = a.p[b].r, zr = z.p[b].r, ap = a.p[b].p, zp = z.p[b].p; if (ar || zr) { const q = ar ?? [0, 0, 0], w = zr ?? [0, 0, 0]; out.rot(b, q[0] + (w[0] - q[0]) * k, q[1] + (w[1] - q[1]) * k, q[2] + (w[2] - q[2]) * k); } if (ap || zp) { const q = ap ?? [0, 0, 0], w = zp ?? [0, 0, 0]; out.pos(b, q[0] + (w[0] - q[0]) * k, q[1] + (w[1] - q[1]) * k, q[2] + (w[2] - q[2]) * k); } if (a.p[b].s !== undefined || z.p[b].s !== undefined) { const q = a.p[b].s ?? 1, w = z.p[b].s ?? 1; out.scale(b, q + (w - q) * k); } }
  }
  /** Hermite monotona no tempo real de cada quadro: sem soquinho entre poses e sem passar do ponto */
  private evalFlui(c: KeyClip, K: { t: number; p: Pose }[], t: number, out: PoseOut) {
    type Pista = { b: string; q: 'r' | 'p'; T: number[]; V: V3[]; M: V3[] }; let P = (c as any)._f as Pista[];
    if (!P) {
      P = (c as any)._f = []; for (const b of (c as any)._n as string[]) for (const q of ['r', 'p'] as const) {
        const L = K.filter((k) => k.p[b]?.[q]); if (!L.length) continue; const T = L.map((k) => k.t), V = L.map((k) => k.p[b][q]!), M = V.map(() => [0, 0, 0] as V3);
        for (let i = 1; i < L.length - 1; i++) for (let j = 0; j < 3; j++) { const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], d0 = (V[i][j] - V[i - 1][j]) / h0, d1 = (V[i + 1][j] - V[i][j]) / h1; if (d0 * d1 > 0) { const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; M[i][j] = (w0 + w1) / (w0 / d0 + w1 / d1); } }
        P.push({ b, q, T, V, M });
      }
    }
    for (const { b, q, T, V, M } of P) {
      let i = 0; while (i < T.length - 1 && T[i + 1] <= t) i++; let x: number, y: number, z: number;
      if (i >= T.length - 1 || t <= T[0]) [x, y, z] = V[t <= T[0] ? 0 : T.length - 1];
      else { const h = T[i + 1] - T[i], k = (t - T[i]) / h, k2 = k * k, k3 = k2 * k, a = 2 * k3 - 3 * k2 + 1, m = (k3 - 2 * k2 + k) * h, n = (k3 - k2) * h, f = (j: number) => a * V[i][j] + m * M[i][j] + (1 - a) * V[i + 1][j] + n * M[i + 1][j]; x = f(0); y = f(1); z = f(2); }
      if (q === 'r') out.rot(b, x, y, z); else out.pos(b, x, y, z);
    }
  }
  update(dt: number) {
    this.time += dt; this.sp = damp(this.sp, this.speed, 12, dt); const o = this.o.anims, L = this.L, A = this.A, rs = this.o.runSpeed ?? 6; L.clear();
    // locomocao: parado -> andar -> correr
    const idle = o[this.o.idle ?? 'idle'], walk = o[this.o.walk ?? 'walk'], run = o[this.o.run ?? 'run'] ?? walk, wm = clamp(this.sp / (rs * 0.35)), rm = clamp((this.sp - rs * 0.35) / (rs * 0.5)); this.phase = (this.phase + (dt * (0.7 + this.sp * 0.22)) / 1.0) % 1; const n = this.list.length, B = this.B;
    const add = (c: Clip | undefined, t: number, w: number) => { if (!c || w <= 0.001) return; B.clear(); this.evalClip(c, t, B); for (let i = 0; i < n * 3; i++) { L.r[i] += B.r[i] * w; L.p[i] += B.p[i] * w; } for (let i = 0; i < n; i++) L.s[i] += (B.s[i] - 1) * w; };
    add(idle, (this.time / (idle?.dur ?? 1)) % 1, 1 - wm); add(walk, this.phase, wm * (1 - rm)); add(run, this.phase, wm * rm); A.clear(); A.r.set(L.r); A.p.set(L.p); A.s.set(L.s);
    const c = this.cur; if (c) { c.t += dt; let t = c.t / c.dur; if (c.loop) t %= 1; else if (t >= 1) { t = 1; if (!c.hold) c.out = true; } c.w = c.out ? c.w - dt / Math.max(0.01, c.fade || 0.12) : Math.min(1, c.w + dt / Math.max(0.01, c.fade)); this.blend = Math.min(1, this.blend + dt / Math.max(0.01, c.fade));
      if (c.w <= 0) this.cur = null; else { B.clear(); this.evalClip(c.c, t, B); const up = c.c.upper && this.sp > 0.4; for (let i = 0; i < n; i++) { const w = up && !this.upper[i] ? 0 : c.w; for (let q = i * 3; q < i * 3 + 3; q++) { let r = B.r[q], p = B.p[q]; if (this.prev && this.blend < 1 && this.prevW > 0) { r = this.prev.r[q] + (r - this.prev.r[q]) * this.blend; p = this.prev.p[q] + (p - this.prev.p[q]) * this.blend; } A.r[q] += (r - A.r[q]) * w; A.p[q] += (p - A.p[q]) * w; } A.s[i] += (B.s[i] - A.s[i]) * w; } } }
    for (let i = 0; i < n; i++) { const b = this.list[i]; b.rotation.set(A.r[i * 3], A.r[i * 3 + 1], A.r[i * 3 + 2]); b.position.set(this.base[i * 3] + A.p[i * 3], this.base[i * 3 + 1] + A.p[i * 3 + 1], this.base[i * 3 + 2] + A.p[i * 3 + 2]); b.scale.setScalar(Math.max(0.001, A.s[i])); }
    this.o.post?.(this.bones, this.time, dt); if (this.fl > 0) { this.fl -= dt; this.uniforms.uFlash.value.copy(this.flC).multiplyScalar(clamp(this.fl / this.flD) * 0.9); } else this.uniforms.uFlash.value.setRGB(0, 0, 0);
  }
  anchor(name: string, out: THREE.Vector3) { const w = this.o.anchors?.[name] ?? (name === 'weapon' ? this.o.weapon : undefined); this.root.updateWorldMatrix(true, false); if (name === 'feet') return out.setFromMatrixPosition(this.root.matrixWorld); const b = this.bones[w ? w[0] : name] ?? this.bones.chest ?? this.list[0]; b.updateWorldMatrix(true, false); return out.set(...((w ? w[1] : [0, 0, 0]) as V3)).applyMatrix4(b.matrixWorld); }
  dispose() { this.root.removeFromParent(); this.mesh.skeleton.dispose(); this.material.dispose(); if (!this.shared) this.mesh.geometry.dispose(); }
}

// ------------------------------------------------------------------ animacoes padrao de humanoide
const S = Math.sin, gait = (amp: number, knee: number, arm: number, lean: number, bob: number, elbow: number): FnClip => ({ dur: 1, loop: true, fn: (t, p, s) => {
  const a = t * TAU, f = Math.abs(s.f) > 0.3 || Math.abs(s.r) < 0.3 ? Math.sign(s.f) || 1 : 0, side = f ? 0 : s.r; // lado = passada lateral
  for (const [q, k] of [['L', 0], ['R', Math.PI]] as const) { const c = S(a + k), kn = Math.max(0, S(a + k + 1.9)); if (f) p.rot('upLeg' + q, -c * amp * f - 0.08); else p.rot('upLeg' + q, -0.1, 0, c * amp * 0.5 * side); p.rot('loLeg' + q, 0.12 + kn * knee).rot('foot' + q, c * 0.3 * amp - kn * 0.2).rot('upArm' + q, c * arm * (f || 0.4), 0, q === 'L' ? 0.14 : -0.14).rot('loArm' + q, -elbow - Math.max(0, -c) * elbow * 0.6); }
  p.pos('hips', 0, Math.abs(S(a)) * bob - bob * 0.6, 0).rot('hips', 0, S(a) * 0.1 * amp, S(a) * 0.03).rot('spine', lean * (f || 0.3)).rot('chest', lean * 0.4, -S(a) * 0.18 * amp).rot('head', -lean * 1.1, S(a) * 0.05).rot('cape', 0.25 + lean * 2.2 + S(a * 2) * 0.05).rot('cape2', 0.12 + S(a * 2 - 0.8) * 0.12);
} });
export const HUMAN_ANIMS: Record<string, Clip> = {
  idle: { dur: 3.2, loop: true, fn: (t, p) => { const b = S(t * TAU); p.pos('hips', 0, -0.015 + b * 0.008).rot('chest', 0.03 + b * 0.025).rot('head', -0.02 - b * 0.02, S(t * TAU + 1) * 0.06).rot('upArmL', 0.06, 0, 0.16 + b * 0.02).rot('upArmR', 0.06, 0, -0.16 - b * 0.02).rot('loArmL', -0.32).rot('loArmR', -0.32).rot('upLegL', -0.06, 0.1, 0.07).rot('upLegR', -0.02, -0.1, -0.07).rot('loLegL', 0.08).rot('loLegR', 0.08).rot('cape', 0.08 + b * 0.02).rot('cape2', 0.04 + S(t * TAU - 1) * 0.04); } },
  walk: gait(0.55, 0.7, 0.4, 0.05, 0.03, 0.3), run: gait(0.95, 1.35, 0.8, 0.2, 0.07, 0.95),
  hit: { dur: 0.3, upper: true, keys: { 0: { chest: { r: [0, 0, 0] }, head: { r: [0, 0, 0] } }, 0.3: { chest: { r: [-0.35, 0.25, 0] }, head: { r: [-0.3, 0, 0.1] }, upArmL: { r: [0.3, 0, 0.6] }, upArmR: { r: [0.3, 0, -0.6] } }, 1: { chest: { r: [0, 0, 0] }, head: { r: [0, 0, 0] } } } },
  die: { dur: 0.9, ease: 'in', keys: { 0: { hips: { r: [0, 0, 0], p: [0, 0, 0] } }, 0.35: { hips: { r: [-0.3, 0, 0], p: [0, -0.25, -0.1] }, loLegL: { r: [1.1, 0, 0] }, loLegR: { r: [0.8, 0, 0] }, chest: { r: [-0.3, 0.2, 0] } }, 1: { hips: { r: [-1.5, 0.15, 0], p: [0, -0.82, -0.5] }, loLegL: { r: [0.4, 0, 0] }, loLegR: { r: [0.15, 0, 0] }, chest: { r: [-0.05, 0.1, 0] }, upArmL: { r: [-0.4, 0, 1.2] }, upArmR: { r: [-0.2, 0, -1.0] }, head: { r: [0.1, 0.5, 0] } } } },
  stun: { dur: 1.2, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('hips', 0, -0.08).rot('spine', 0.25, 0, a * 0.12).rot('head', 0.45, 0, a * 0.25).rot('upArmL', 0.1, 0, 0.25).rot('upArmR', 0.1, 0, -0.25).rot('loLegL', 0.35).rot('loLegR', 0.35).rot('upLegL', -0.25).rot('upLegR', -0.2); } },
  dash: { dur: 0.35, keys: { 0: { hips: { r: [0.2, 0, 0], p: [0, -0.15, 0] } }, 0.3: { hips: { r: [0.65, 0, 0], p: [0, -0.28, 0] }, upLegL: { r: [-1.1, 0, 0] }, loLegL: { r: [1.2, 0, 0] }, upLegR: { r: [0.7, 0, 0] }, loLegR: { r: [0.5, 0, 0] }, upArmL: { r: [0.9, 0, 0.3] }, upArmR: { r: [0.9, 0, -0.3] }, cape: { r: [1.2, 0, 0] } }, 1: { hips: { r: [0.1, 0, 0], p: [0, -0.05, 0] }, upLegL: { r: [-0.2, 0, 0] }, loLegL: { r: [0.3, 0, 0] }, upLegR: { r: [0.1, 0, 0] }, loLegR: { r: [0.2, 0, 0] }, upArmL: { r: [0.1, 0, 0.2] }, upArmR: { r: [0.1, 0, -0.2] }, cape: { r: [0.3, 0, 0] } } } },
};
