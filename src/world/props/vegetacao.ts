/** Arvores, palmeiras e mato. Copas = nucleo escuro + cartoes com cachos de folhas de um atlas gerado em codigo (o mesmo atlas recorta a sombra).
 *  Palmas e bananeiras sao recortadas em shader (atributo `luv`). */
import * as THREE from 'three';
import { Kit, type MatOpt } from '../kit';
import { patch } from '../../render/materials';
import { rng } from '../../core/math';
import type { PropDef } from './index';

// ---------- atlas 4 x 3 de cachos. rgb = sombreado da folha, a = distancia ate a borda (0,5 = borda)
const CEL = 256, COLS = 4, ROWS = 3, WHITE: [number, number] = [3.5 / COLS, 2.5 / ROWS];
/** tipos: manga = lanceolada pendente em cacho · larga = amendoeira (mais larga na ponta) · miuda = arbustos */
const TIPO = { manga: [0, 1, 2, 3, 4], larga: [5, 6, 7], miuda: [8, 9, 10] } as const;
function atlas() {
  const W = CEL * COLS, H = CEL * ROWS, d = new Uint8Array(W * H * 4); for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = 150; d[i + 3] = 0; }
  const tabelas: Record<number, Float32Array> = {}; // largura da folha ao longo do comprimento
  const folha = (cx: number, cy: number, x: number, y: number, a: number, L: number, w: number, curva: number, tom: number, ponta: number) => {
    const perfil = (tabelas[ponta] ??= Float32Array.from({ length: 257 }, (_, i) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(i / 256, ponta))), 0.8)));
    const ca = Math.cos(a), sa = Math.sin(a), R = L + 6; const i0 = Math.max(2, Math.floor(x - R)), i1 = Math.min(CEL - 3, Math.ceil(x + R)), j0 = Math.max(2, Math.floor(y - R)), j1 = Math.min(CEL - 3, Math.ceil(y + R));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = i - x, dy = j - y, q = (dx * ca + dy * sa) / L; if (q < -0.06 || q > 1.06) continue; const u = q < 0 ? 0 : q > 1 ? 1 : q, r = -dx * sa + dy * ca - curva * L * u * u, hw = w * perfil[(u * 256) | 0], sd = Math.min(hw - Math.abs(r), (1.02 - q) * L * 0.5), A = Math.min(1, Math.max(0, 0.5 + sd / 7)), o = ((cy * CEL + j) * W + cx * CEL + i) * 4;
      if (A < 0.5) { if (A * 255 > d[o + 3]) d[o + 3] = A * 255; continue; }
      const nerv = Math.max(0, 1 - Math.abs(r) / 1.6) * (1 - u * 0.7), v = tom * (r > 0 ? 1.06 : 0.9) * (0.66 + 0.4 * u) * (0.72 + 0.28 * Math.min(1, sd / 3.5)) + nerv * 0.16; d[o] = Math.min(255, v * 210 * (1 + 0.1 * u)); d[o + 1] = Math.min(255, v * 210); d[o + 2] = Math.min(255, v * 200 * (1 - 0.12 * u)); d[o + 3] = Math.max(d[o + 3], A * 255);
    }
  };
  const cel = (id: number) => [id % COLS, (id / COLS) | 0] as const;
  for (const id of TIPO.manga) { const r = rng(300 + id), [cx, cy] = cel(id); // y do atlas = 0 embaixo do cartao; folhas pendem para baixo
    const P: number[][] = []; for (let k = 0; k < 9; k++) P.push([40 + ((k * 0.618 + r() * 0.12) % 1) * 176, 232 - Math.floor(k / 3) * 58 - r() * 22]); P.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of P) { const n = 8, g = (r() - 0.5) * 0.5; const F: number[] = []; for (let i = 0; i < n; i++) F.push(((i * 3) % n) / (n - 1) - 0.5); for (const f of F) folha(cx, cy, x, y, -Math.PI / 2 + g + f * 2.5 + (r() - 0.5) * 0.25, 74 + r() * 26, 7.5 + r() * 2.2, f * 0.22 + (r() - 0.5) * 0.12, 0.66 + r() * 0.36, 0.82); } }
  for (const id of TIPO.larga) { const r = rng(500 + id), [cx, cy] = cel(id); for (let k = 0; k < 26; k++) { const l = Math.floor(k / 5.2), x = 28 + ((k * 0.618 + r() * 0.1) % 1) * 200, y = 82 + l * 38 + r() * 14; folha(cx, cy, x, y, -Math.PI / 2 + ((x - 128) / 128) * 0.75 + (r() - 0.5) * 0.7, 62 + r() * 16, 16 + r() * 4, (r() - 0.5) * 0.2, 0.62 + r() * 0.42, 1.55); } }
  for (const id of TIPO.miuda) { const r = rng(700 + id), [cx, cy] = cel(id); for (let k = 0; k < 58; k++) { const x = 20 + ((k * 0.618 + r() * 0.1) % 1) * 216, y = 46 + Math.floor(k / 6) * 20 + r() * 14; folha(cx, cy, x, y, -Math.PI / 2 + ((x - 128) / 128) * 0.8 + (r() - 0.5) * 1.3, 36 + r() * 12, 9 + r() * 2.5, (r() - 0.5) * 0.2, 0.62 + r() * 0.42, 1); } }
  for (let j = 0; j < CEL; j++) d.fill(255, ((2 * CEL + j) * W + 3 * CEL) * 4, ((2 * CEL + j) * W + 4 * CEL) * 4);
  const t = new THREE.DataTexture(d as any, W, H, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, map: atlas(), alphaTest: 0.5 });
mat.onBeforeCompile = (s) => {
  s.vertexShader = 'attribute vec2 luv; varying vec2 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=luv;');
  s.fragmentShader = 'varying vec2 vL; float gLeaf=0.;\n' + s.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
{ float ty=floor((vL.x+5.)/10.), x=vL.x-ty*10., y=vL.y; gLeaf=min(ty,1.);
  if(ty>.5&&ty<1.5){ vec2 q=vMapUv*vec2(${CEL * COLS}.,${CEL * ROWS}.); float lod=.5*log2(max(1.,max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q))))); diffuseColor.a*=1.+lod*.28; } // de longe a copa nao fica rala
  else if(ty>1.5&&ty<2.5){ float ax=abs(x), g=fract(y*24.-ax*3.6), w=pow(max(0.,1.-y),.45)*min(1.,.35+y*4.); if(ax>w||(ax>.06&&g>mix(.86,.42,ax/max(w,.01)))) discard; diffuseColor.rgb*=.72+.45*g+.4*smoothstep(.07,.03,ax); }
  else if(ty>2.5){ float ax=abs(x), w=sqrt(max(0.,sin(3.1416*min(1.,y*.93+.05)))); if(ax>w||(ax>.25&&fract(y*7.3+ax*.6)>.93)) discard; diffuseColor.rgb*=.86+.1*sin(y*70.+ax*8.)+.6*smoothstep(.09,.04,ax); } }`)
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(gLeaf>.5) normal=normalize(vNormal);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*diffuseColor.rgb*gLeaf*.5;');
};
mat.userData.key = 'folha2'; export const matFolha = patch(mat, { cut: true, vmat: true, sway: true }) as THREE.MeshStandardMaterial;

/** junta geometria do Kit (tronco) com cartoes de folhas */
class Leafy {
  k = new Kit(); private p: number[] = []; private n: number[] = []; private c: number[] = []; private m: number[] = []; private l: number[] = []; private t: number[] = []; private i: number[] = []; r: () => number;
  constructor(seed: number) { this.r = rng(seed); }
  v(p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color, sw: number, lx: number, ly: number, uv: readonly [number, number] = WHITE) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); this.m.push(0.75, 0, 0, sw); this.l.push(lx, ly); this.t.push(uv[0], uv[1]); return this.p.length / 3 - 1; }
  tri(...a: number[]) { this.i.push(...a); }
  /** massa de folhas: nucleo + cartoes em casca, com os cachos caindo para fora e para baixo */
  blob(x: number, y: number, z: number, r: number, cards: number, lo: string, hi: string, o: { flat?: number; size?: number; tipo?: keyof typeof TIPO; accent?: [string, number] } = {}) {
    const R = this.r, C = new THREE.Vector3(x, y, z), fl = o.flat ?? 0.8, a = new THREE.Color(lo), b = new THREE.Color(hi), g = new THREE.IcosahedronGeometry(r * 0.76, 1), pos = g.attributes.position, T = TIPO[o.tipo ?? 'manga']; for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) * fl);
    const core = a.clone().multiplyScalar(0.6); for (let i = 0; i < pos.count; i += 3) { const q = [0, 1, 2].map((d) => { const v = new THREE.Vector3().fromBufferAttribute(pos, i + d), n = v.clone().normalize(); return this.v(v.add(C), n, core, 0.6, 0, 0); }); this.tri(q[0], q[1], q[2]); }
    for (let i = 0; i < cards; i++) {
      const u = (i + 0.5) / cards, ph = i * 2.39996, cy = 1 - u * 1.45, sr = Math.sqrt(Math.max(0, 1 - cy * cy)), n = new THREE.Vector3(Math.cos(ph) * sr, cy, Math.sin(ph) * sr), P = n.clone().multiplyScalar(r * (0.8 + R() * 0.24)); P.y *= fl; P.add(C);
      const f = n.clone().add(new THREE.Vector3(R() - 0.5, R() * 0.7, R() - 0.5).multiplyScalar(0.8)).normalize(), s = (o.size ?? r * 0.54) * (0.8 + R() * 0.45), up = new THREE.Vector3(-Math.cos(ph) * 0.8 + (R() - 0.5) * 0.9, 0.75, -Math.sin(ph) * 0.8 + (R() - 0.5) * 0.9), w = up.addScaledVector(f, -up.dot(f)).normalize(), t = w.clone().cross(f);
      const col = a.clone().lerp(b, Math.min(1, Math.max(0, cy * 0.5 + 0.35 + (R() - 0.5) * 0.5))); if (o.accent && R() < o.accent[1]) col.lerp(new THREE.Color(o.accent[0]), 0.5); col.multiplyScalar(1.45);
      const id = T[Math.floor(R() * T.length)], cx = id % COLS, cz = (id / COLS) | 0, fx = R() < 0.5 ? -1 : 1, sw = 0.8 + 0.5 * R();
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([e, h]) => this.v(P.clone().addScaledVector(t, e * s).addScaledVector(w, h * s - s * 0.12), n, col, sw, 10, 0, [(cx + 0.5 + e * fx * 0.492) / COLS, (cz + 0.5 + h * 0.492) / ROWS])); this.tri(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
    return this;
  }
  /** folha longa que nasce em (0,y,0): tipo 2 = palma, 3 = bananeira */
  frond(y: number, yaw: number, len: number, wid: number, rise: number, droop: number, col: string, ty: number, x = 0, z = 0, seg = 5) {
    const d = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), s = new THREE.Vector3(d.z, 0, -d.x), c0 = new THREE.Color(col).multiplyScalar(0.82), c1 = new THREE.Color(col).multiplyScalar(1.18); let prev: number[] = [];
    for (let i = 0; i <= seg; i++) { const t = i / seg, h = y + rise * Math.sin(t * 1.9) - droop * t * t, P = d.clone().multiplyScalar(len * (t - 0.12 * droop * t * t * 0.4)).add(new THREE.Vector3(x, h, z)), n = d.clone().multiplyScalar(0.25 + t * 0.35).add(new THREE.Vector3(0, 1, 0)).normalize(), c = c0.clone().lerp(c1, t), sw = 0.3 + t * 1.6, dy = wid * (ty === 2 ? 0.38 : 0.22) * (0.4 + t);
      const q = [this.v(P.clone().addScaledVector(s, -wid).add(new THREE.Vector3(0, -dy, 0)), n.clone().addScaledVector(s, -0.45).normalize(), c, sw, ty * 10 - 1, t), this.v(P, n, c, sw, ty * 10, t), this.v(P.clone().addScaledVector(s, wid).add(new THREE.Vector3(0, -dy, 0)), n.clone().addScaledVector(s, 0.45).normalize(), c, sw, ty * 10 + 1, t)];
      if (i) this.tri(prev[0], prev[1], q[1], prev[0], q[1], q[0], prev[1], prev[2], q[2], prev[1], q[2], q[1]); prev = q; }
    return this;
  }
  build() {
    const g = this.k.geometry(), nk = g.attributes.position.count, cat = (a: string, b: number[], s: number) => { const A = g.attributes[a].array as Float32Array, o = new Float32Array(A.length + b.length); o.set(A); o.set(b, A.length); return new THREE.Float32BufferAttribute(o, s); }, G = new THREE.BufferGeometry();
    G.setAttribute('position', cat('position', this.p, 3)); G.setAttribute('normal', cat('normal', this.n, 3)); G.setAttribute('color', cat('color', this.c, 3)); G.setAttribute('mat', cat('mat', this.m, 4)); const l = new Float32Array(nk * 2 + this.l.length); l.set(this.l, nk * 2); G.setAttribute('luv', new THREE.BufferAttribute(l, 2)); const t = new Float32Array(nk * 2 + this.t.length); for (let i = 0; i < nk; i++) { t[i * 2] = WHITE[0]; t[i * 2 + 1] = WHITE[1]; } t.set(this.t, nk * 2); G.setAttribute('uv', new THREE.BufferAttribute(t, 2)); G.setIndex([...Array.from(g.index!.array), ...this.i.map((v) => v + nk)]); return G;
  }
}
/** tronco por pontos [x,y,z,raio] */
function trunk(k: Kit, pts: number[][], col: string, seg = 7, o: MatOpt = {}) {
  const P: number[] = [], I: number[] = [], C = new THREE.Vector3(); pts.forEach(([x, y, z, r], j) => { for (let i = 0; i <= seg; i++) { const a = (i / seg) * 6.2832, w = 1 + 0.12 * Math.sin(i * 2.6 + j * 1.3); P.push(x + Math.cos(a) * r * w, y, z + Math.sin(a) * r * w); if (j && i) { const q = j * (seg + 1) + i; I.push(q - seg - 2, q - 1, q, q - seg - 2, q, q - seg - 1); } } }); void C;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); k.geo(g, col, {}, { rough: 0.95, ...o });
}
const palmTop = (L: Leafy, x: number, y: number, z: number, n: number, len: number, wid: number, col: string[]) => { for (let i = 0; i < n; i++) { const up = i % 3; L.frond(y, i * 2.39996 + L.r() * 0.3, len * (0.85 + L.r() * 0.25), wid, [0.35, 0.95, 1.6][up], [2.3, 1.7, 1.0][up] * len * 0.3, col[i % col.length], 2, x, z); } };
const mk = (f: () => THREE.BufferGeometry): PropDef => ({ make: f, material: matFolha });
export const props: Record<string, PropDef> = {
  coqueiro: mk(() => { const L = new Leafy(11), pts = [[0, -0.4, 0, 0.36], [0.02, 0.3, 0, 0.24], [0.18, 1.8, 0.02, 0.17], [0.5, 3.4, 0.05, 0.15], [0.95, 5, 0.1, 0.135], [1.45, 6.4, 0.14, 0.12]]; trunk(L.k, pts, '#8d7a62'); for (let i = 1; i < 11; i++) { const t = i / 11, y = 0.3 + t * 6, x = 1.45 * t * t; L.k.cyl(0.19 - t * 0.055, 0.2 - t * 0.055, 0.07, '#6d5c48', [x, y, 0.14 * t], { seg: 6, open: true }); } palmTop(L, 1.45, 6.45, 0.14, 15, 3.1, 0.62, ['#5f9a34', '#74ad3c', '#4a8230', '#86b548']); for (let i = 0; i < 6; i++) L.k.sphere(0.17, i % 2 ? '#8fae3e' : '#b98a3a', [1.45 + Math.cos(i * 1.05) * 0.26, 6.22 - (i % 2) * 0.12, 0.14 + Math.sin(i * 1.05) * 0.26], { seg: 6 }); return L.build(); }),
  palmeira: mk(() => { const L = new Leafy(5); trunk(L.k, [[0, -0.4, 0, 0.5], [0, 0.5, 0, 0.4], [0, 1.6, 0, 0.28], [0, 4.5, 0, 0.34], [0, 7, 0, 0.27], [0, 8.3, 0, 0.22]], '#b7ad9b', 9); for (let i = 0; i < 9; i++) L.k.cyl(0.33 - i * 0.008, 0.34 - i * 0.008, 0.05, '#8c8272', [0, 1.3 + i * 0.78, 0], { seg: 8, open: true }); trunk(L.k, [[0, 8.2, 0, 0.24], [0, 8.8, 0, 0.27], [0, 9.7, 0, 0.13]], '#6f9a3e', 8); palmTop(L, 0, 9.5, 0, 16, 2.9, 0.6, ['#4f8c36', '#66a03a', '#3f7830']); return L.build(); }),
  mangueira: mk(() => { const L = new Leafy(21); trunk(L.k, [[0, -0.5, 0, 0.75], [0, 0.4, 0, 0.5], [0.08, 1.6, 0, 0.42], [0.05, 3, 0.05, 0.4]], '#5f4c3a', 8); for (const [a, l] of [[0.4, 2], [2.3, 1.8], [4.4, 2.1]]) trunk(L.k, [[0.05, 2.5, 0, 0.3], [Math.cos(a) * l * 0.5, 3.6, Math.sin(a) * l * 0.5, 0.2], [Math.cos(a) * l, 4.7, Math.sin(a) * l, 0.1]], '#5f4c3a', 5); const lo = '#1f4a22', hi = '#5f9a34', o = { accent: ['#a8b84a', 0.07] as [string, number] }; L.blob(0, 6.1, 0, 2.5, 44, lo, hi, o); L.blob(2.1, 4.9, 0.6, 1.9, 31, lo, hi, o); L.blob(-1.9, 5.0, 1.0, 1.95, 31, lo, hi, o); L.blob(0.1, 4.8, -2.1, 1.9, 31, lo, hi, o); for (let i = 0; i < 5; i++) L.k.sphere(0.13, i % 2 ? '#e2a032' : '#d2602f', [Math.cos(i * 0.9 + 0.3) * 3, 3.7 + (i % 3) * 0.3, Math.sin(i * 0.9 + 0.3) * 2.6], { seg: 5, s: [1, 1.3, 1] }); return L.build(); }),
  mangueira2: mk(() => { const L = new Leafy(77); trunk(L.k, [[0, -0.5, 0, 0.7], [0, 0.4, 0, 0.46], [-0.12, 1.4, 0.05, 0.4], [-0.3, 2.4, 0.1, 0.36]], '#665240', 8); for (const [a, l] of [[1.2, 2.2], [3.3, 1.9], [5.5, 1.7]]) trunk(L.k, [[-0.25, 2.1, 0.08, 0.28], [Math.cos(a) * l * 0.5 - 0.2, 3.2, Math.sin(a) * l * 0.5, 0.19], [Math.cos(a) * l, 4.3, Math.sin(a) * l, 0.1]], '#665240', 5); const o = { accent: ['#b06a3a', 0.09] as [string, number] }; L.blob(-0.3, 5.5, -0.2, 2.2, 38, '#24502a', '#6fa03a', o); L.blob(1.5, 4.5, 1.7, 1.75, 28, '#24502a', '#7fae3e', o); L.blob(-2.3, 4.4, 0.5, 1.7, 26, '#24502a', '#6fa03a', o); L.blob(0.9, 4.9, -1.9, 1.7, 26, '#24502a', '#7fae3e', o); L.blob(-0.6, 4.0, 2.1, 1.3, 18, '#24502a', '#8ab648', o); return L.build(); }),
  amendoeira: mk(() => { const L = new Leafy(33); trunk(L.k, [[0, -0.4, 0, 0.42], [0, 0.5, 0, 0.27], [0.05, 2.4, 0, 0.21], [0, 4.6, 0, 0.13], [0, 5.9, 0, 0.06]], '#7b6853', 7); const o = { flat: 0.42, size: 0.8, tipo: 'larga' as const, accent: ['#b5702c', 0.06] as [string, number] }; L.blob(0, 3.1, 0, 2.5, 44, '#2f6428', '#86b43e', o); L.blob(0.25, 4.4, 0.1, 1.9, 34, '#2f6428', '#8fbc44', o); L.blob(0, 5.6, 0, 1.2, 22, '#3a7330', '#a2c750', o); return L.build(); }),
  arbusto: mk(() => { const L = new Leafy(41); L.blob(0, 0.45, 0, 0.72, 22, '#25521f', '#79a83c', { size: 0.42, tipo: 'miuda' }); L.blob(0.55, 0.32, 0.2, 0.45, 12, '#25521f', '#86b444', { size: 0.32, tipo: 'miuda' }); return L.build(); }),
  buganvile: mk(() => { const L = new Leafy(43); L.blob(0, 0.6, 0, 0.8, 26, '#2c5a24', '#c42f7e', { size: 0.42, tipo: 'miuda', accent: ['#e858a4', 0.45] }); L.blob(-0.6, 0.4, 0.2, 0.5, 14, '#2c5a24', '#d63f8c', { size: 0.34, tipo: 'miuda', accent: ['#f07cc0', 0.4] }); return L.build(); }),
  bananeira: mk(() => { const L = new Leafy(51); for (const [x, z, h, s] of [[0, 0, 2.5, 1], [0.6, 0.35, 1.7, 0.75], [-0.45, 0.5, 1.3, 0.6]]) { trunk(L.k, [[x, -0.2, z, 0.17 * s], [x, h * 0.6, z, 0.12 * s], [x, h, z, 0.07 * s]], '#9aa052', 6); const n = s > 0.9 ? 8 : 6; for (let i = 0; i < n; i++) L.frond(h, i * 2.4 + x * 5, 1.9 * s * (0.85 + L.r() * 0.3), 0.33 * s, 1.0 * s, 1.5 * s, ['#6fae3c', '#86bf48', '#5a9a34'][i % 3], 3, x, z, 4); } for (let i = 0; i < 6; i++) L.k.sphere(0.09, '#d8c23c', [0.24 + (i % 2) * 0.07, 2.05 - i * 0.07, 0.12 - (i % 3) * 0.07], { seg: 5, s: [1, 1.6, 1] }); return L.build(); }),
  capim: { material: matFolha, shadow: false, make: () => { const L = new Leafy(61), up = new THREE.Vector3(0, 1, 0); for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.05 + L.r() * 0.24, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.3 + L.r() * 0.38, b = 0.14 + L.r() * 0.2, w = 0.035, c = new THREE.Color(['#5f8f34', '#86a842', '#a8b050', '#4c7a2e'][i % 4]), c0 = c.clone().multiplyScalar(0.5), sx = -Math.sin(a) * w, sz = Math.cos(a) * w, V = (p: number[], cc: THREE.Color, s: number) => L.v(new THREE.Vector3(p[0], p[1], p[2]), up, cc, s, 0, 0), p = V([x - sx, 0, z - sz], c0, 0), q = V([x + sx, 0, z + sz], c0, 0), m1 = V([x + Math.cos(a) * b * 0.4 - sx * 0.8, h * 0.62, z + Math.sin(a) * b * 0.4 - sz * 0.8], c, 0.35), m2 = V([x + Math.cos(a) * b * 0.4 + sx * 0.8, h * 0.62, z + Math.sin(a) * b * 0.4 + sz * 0.8], c, 0.35), t = V([x + Math.cos(a) * b, h, z + Math.sin(a) * b], c.clone().multiplyScalar(1.3), 0.7); L.tri(p, q, m2, p, m2, m1, m1, m2, t); } return L.build(); } },
};
