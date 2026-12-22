/** Base das igrejas e conventos do Centro Histórico.
 *  Tudo é descrito no "quadro da igreja" (u, v): a fachada olha para +v. `frente` diz para que eixo local do marco +v aponta. */
import * as THREE from 'three';
import { Kit, PAL, arch } from '../kit';
import type { LandmarkBuilder, LandmarkInfo, LandmarkResult } from '../../core/types';
import { TRIM, Pt, plantaLocal, paredes, contorno, segsDe, janela, porta, pilastra, cornija, frontao, torreSineira, balaustrada, escadaria, telhado, runas, rachadura } from './pecas';

export type Frente = 'px' | 'nx' | 'pz' | 'nz';
export type Ret = [number, number, number, number]; // u0,u1,v0,v1
export interface Ctx { k: Kit; y0: number; ym: number; hF: (u: number, v: number) => number; segs: number[]; circles: number[]; uc: number; vf: number; W: number; H: number }
export interface Op {
  frente: Frente; uc?: number; vf: number; W: number; H: number; prof: number; cor: string; trim?: string; corNave?: string;
  torres?: { n: 1 | 2; w: number; h: number; topo: 'bulbo' | 'cupula' | 'piramide'; azulejo?: boolean; lado?: 1 | -1; cor?: string };
  frontao?: { h: number; w?: number; tipo?: 'volutas' | 'triangular'; cor?: string };
  portas?: number; adro?: number; degraus?: number;
  /** volumes baixos (planta em u,v); padrão = planta real */
  corpo?: Pt[][]; Hb?: number; telhados?: Ret[];
  extra?: (c: Ctx) => void;
}

export const ret = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

/** painel de azulejo azul e branco */
export function azulejos(k: Kit, x: number, y: number, z: number, w: number, h: number) {
  k.box(w + 0.3, h + 0.3, 0.08, '#c9a84e', [x, y - 0.15, z]); k.box(w, h, 0.1, '#eef1f2', [x, y, z + 0.02], { rough: 0.25 });
  const nx = Math.max(1, Math.round(w / 0.55)), ny = Math.max(1, Math.round(h / 0.55)), a = w / nx, b = h / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) k.box(a * 0.5, b * 0.5, 0.04, (i + j) % 2 ? '#2a5fae' : '#5b93cf', [x - w / 2 + a * (i + 0.5), y + b * (j + 0.25), z + 0.07], { rough: 0.2 }, (i + j) % 2 ? [0, 0, 0] : [0, 0, Math.PI / 4]);
}
/** cúpula sobre tambor, com nervuras, lanterna e cruz; base em y */
export function cupula(k: Kit, x: number, y: number, z: number, r: number, o: { cor?: string; tambor?: string; nerv?: string; colunas?: boolean } = {}) {
  const { cor = '#c4643a', tambor = '#efe8d6', nerv = TRIM, colunas = true } = o, ht = r * 0.75;
  k.at({ p: [x, y, z] }, () => {
    k.box(r * 2.3, 0.6, r * 2.3, tambor);
    k.cyl(r, r, ht, tambor, [0, 0.6, 0], { seg: 24 });
    for (let i = 0; i < 8; i++) k.at({ r: [0, (i * Math.PI) / 4, 0] }, () => { janela(k, { x: 0, y: 1, z: r - 0.05, w: r * 0.22, h: ht * 0.62 }); if (colunas) k.at({ r: [0, Math.PI / 8, 0] }, () => { k.cyl(r * 0.055, r * 0.045, ht, TRIM, [0, 0.6, r * 1.04], { seg: 8 }); k.box(r * 0.17, 0.25, r * 0.17, TRIM, [0, 0.6 + ht, r * 1.04]); }); });
    const b = 0.6 + ht;
    k.cyl(r * 1.14, r * 1.14, 0.45, TRIM, [0, b, 0], { seg: 24 });
    const p: Pt[] = [[1, 0], [0.98, 0.26], [0.86, 0.55], [0.64, 0.8], [0.38, 0.96], [0.16, 1.02]];
    k.lathe(p.map(([a, v]) => [a * r, v * r] as Pt), cor, [0, b + 0.45, 0], { seg: 24, rough: 0.4, metal: 0.15 });
    for (let i = 0; i < 12; i++) k.at({ p: [0, b + 0.45, 0], r: [0, (i * Math.PI) / 6, 0] }, () => { for (let j = 0; j < 5; j++) { const [a0, v0] = p[j], [a1, v1] = p[j + 1], dr = (a1 - a0) * r, dv = (v1 - v0) * r; k.box(r * 0.045, Math.hypot(dr, dv), r * 0.05, nerv, [0, v0 * r, a0 * r + 0.02], {}, [Math.atan2(dr, dv), 0, 0]); } });
    const t = b + 0.45 + r;
    k.cyl(r * 0.22, r * 0.22, r * 0.4, tambor, [0, t, 0], { seg: 10 }); for (let i = 0; i < 6; i++) k.at({ p: [0, t, 0], r: [0, (i * Math.PI) / 3, 0] }, () => k.box(r * 0.08, r * 0.26, 0.08, '#20263a', [0, r * 0.07, r * 0.22]));
    k.sphere(r * 0.26, cor, [0, t + r * 0.4, 0], { seg: 12, s: [1, 0.75, 1] });
    k.sphere(r * 0.08, PAL.ouro, [0, t + r * 0.66, 0], { seg: 8, metal: 0.9, rough: 0.25 }); k.box(0.16, r * 0.4, 0.16, PAL.ouro, [0, t + r * 0.66, 0], { metal: 0.9 }); k.box(r * 0.2, 0.16, 0.16, PAL.ouro, [0, t + r * 0.92, 0], { metal: 0.9 });
  });
}
/** claustro: quatro alas em volta de um pátio ajardinado, com arcadas e telhado em anel. y0 = piso, H = beiral */
export function claustro(c: Ctx, fora: Ret, patio: Ret, H: number, cor = '#f1ebdc') {
  const { k, y0, ym } = c, [a, b, d, e] = fora, [p, q, r, s] = patio;
  for (const [u0, u1, v0, v1] of [[a, b, d, r], [a, b, s, e], [a, p, r, s], [q, b, r, s]] as Ret[]) {
    const w = u1 - u0, l = v1 - v0, um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
    k.box(w, y0 - ym, l, '#b7ac95', [um, ym, vm], { ao: 0.3 }); k.box(w, H, l, cor, [um, y0, vm], { ao: 0.1 });
    if (w >= l) telhado(k, w, l, Math.min(3, l * 0.28), { x: um, y: y0 + H + 0.15, z: vm, beiral: 0.3 }); else telhado(k, l, w, Math.min(3, w * 0.28), { x: um, y: y0 + H + 0.15, z: vm, yaw: Math.PI / 2, beiral: 0.3 });
  }
  paredes(ret(a, b, d, e), (len, _i, at) => k.at(at, () => { const n = Math.floor(len / 8); for (let i = 0; i < n; i++) { const x = -len / 2 + (len / n) * (i + 0.5); janela(k, { x, y: y0 + 1.2, w: 1.2, h: 2, arco: false }); janela(k, { x, y: y0 + H * 0.56, w: 1.2, h: 2.2, arco: false, cor: PAL.lioz }); } cornija(k, len, y0 + H - 0.35, { alt: 0.4, sal: 0.35 }); }));
  // pátio: jardim em cruz, chafariz e arcadas
  const w = q - p, l = s - r, um = (p + q) / 2, vm = (r + s) / 2;
  k.box(w, 0.25, l, '#cfc6ae', [um, y0, vm]);
  for (const i of [-1, 1]) for (const j of [-1, 1]) { k.box(w / 2 - 2.4, 0.4, l / 2 - 2.4, '#4f8a43', [um + i * (w / 4 + 0.3), y0, vm + j * (l / 4 + 0.3)], { jitter: 0.1 }); k.sphere(1.1, '#3f7a3a', [um + i * (w / 4 + 0.3), y0 + 1.2, vm + j * (l / 4 + 0.3)], { seg: 8, sway: 0.1 }); }
  k.cyl(2, 2, 0.8, PAL.lioz, [um, y0, vm], { seg: 12 }); k.cyl(1.6, 1.6, 0.82, '#3f9fc4', [um, y0, vm], { seg: 12, rough: 0.15 }); k.lathe([[0.4, 0], [0.18, 1], [0.8, 1.3], [0.15, 1.5], [0.1, 2.1], [0, 2.2]], PAL.lioz, [um, y0 + 0.4, vm], { seg: 8 });
  paredes(patio.length ? ret(p, q, r, s) : [], (len, _i, at) => k.at({ p: at.p, r: [0, at.r![1] + Math.PI, 0] }, () => {
    const n = Math.max(1, Math.floor(len / 4)), v = len / n;
    for (let i = 0; i < n; i++) { const x = -len / 2 + v * (i + 0.5); k.extrude(arch(v - 0.8, 3.6), 0.08, '#3a3044', { p: [x, y0 + 0.2, 0.04] }); k.extrude(arch(v - 0.3, 3.85), 0.3, PAL.lioz, { p: [x, y0 + 0.2, 0.1] }, { holes: [arch(v - 0.8, 3.6)] }); janela(k, { x, y: y0 + 5, w: 1, h: 1.7, arco: false }); }
  }));
}
/** cruz alta de pedra (cruzeiro) sobre degraus, base em y */
export function cruzeiro(k: Kit, x: number, y: number, z: number, h = 9) {
  for (let i = 0; i < 4; i++) k.box(5.4 - i * 1.1, 0.34, 5.4 - i * 1.1, i % 2 ? PAL.lioz : '#c9c1ae', [x, y + i * 0.34, z]);
  k.box(1.3, 1.7, 1.3, PAL.lioz, [x, y + 1.36, z]); k.box(1.7, 0.3, 1.7, TRIM, [x, y + 3.06, z]);
  k.cyl(0.42, 0.3, h - 4, TRIM, [x, y + 3.36, z], { seg: 8 }); k.box(0.9, 0.35, 0.9, TRIM, [x, y + h - 0.7, z]);
  k.box(0.34, 2.4, 0.34, PAL.lioz, [x, y + h - 0.35, z]); k.box(1.7, 0.34, 0.34, PAL.lioz, [x, y + h + 0.9, z]);
}

export function igrejaBarroca(info: LandmarkInfo, height: (x: number, z: number) => number, o: Op): LandmarkResult {
  const k = new Kit(), group = new THREE.Group();
  const yaw = { pz: 0, px: Math.PI / 2, nz: Math.PI, nx: -Math.PI / 2 }[o.frente];
  const paraF = ([x, z]: Pt): Pt => (o.frente === 'pz' ? [x, z] : o.frente === 'px' ? [-z, x] : o.frente === 'nx' ? [z, -x] : [-x, -z]);
  const deF = (u: number, v: number): Pt => (o.frente === 'pz' ? [u, v] : o.frente === 'px' ? [v, -u] : o.frente === 'nx' ? [-v, u] : [-u, -v]);
  const hF = (u: number, v: number) => height(...deF(u, v));
  const { vf, W, H, prof, cor, uc = 0, trim = TRIM, portas = 3, adro = 2 } = o;
  const planta = plantaLocal(info).map(paraF), corpo = o.corpo ?? [planta], Hb = o.Hb ?? H * 0.68;
  const hs = planta.map(([u, v]) => hF(u, v)), y0 = Math.max(hF(uc, vf + 1), hF(0, 0)) + 0.25, ym = Math.min(y0, ...hs, hF(uc, vf + adro + 2)) - 1.5;
  const segs: number[] = segsDe(plantaLocal(info)), circles: number[] = [];
  const segF = (pts: Pt[]) => segs.push(...segsDe(pts.map(([u, v]) => deF(u, v))));
  const T = o.torres, tw = T?.w ?? 0, Wn = W - (T?.n === 2 ? tw * 1.5 : 2.5);
  k.at({ r: [0, yaw, 0] }, () => {
    // volumes baixos sobre a planta
    for (const pts of corpo) {
      k.prism(pts, y0 - ym, '#b7ac95', ym, { ao: 0.3 }); k.prism(pts, Hb, o.corNave ?? '#f1ebdc', y0, { ao: 0.12 }); k.prism(pts, 0.12, '#b98d6c', y0 + Hb);
      contorno(k, pts, y0, 1, 0.22, PAL.lioz); contorno(k, pts, y0 + Hb - 0.35, 0.5, 0.4, trim);
      paredes(pts, (len, _i, at) => {
        const [mu, , mv] = at.p!; if (mv > vf - 2 && Math.abs(mu - uc) < W / 2 + 1) return;
        k.at(at, () => { const n = Math.floor(len / 5.2); for (let i = 0; i < n; i++) { const x = -len / 2 + (len / n) * (i + 0.5); janela(k, { x, y: y0 + 1.3, w: 1.1, h: 2.1, cor: trim, arco: false }); if (Hb > 7) janela(k, { x, y: y0 + Hb * 0.55, w: 1.2, h: 2.1, arco: false, cor: PAL.lioz }); } for (const s of [-1, 1]) pilastra(k, s * (len / 2 - 0.4), y0, Hb - 0.3, { w: 0.6, cor: PAL.lioz }); });
      });
    }
    for (const [u0, u1, v0, v1] of o.telhados ?? []) {
      const w = u1 - u0, l = v1 - v0; if (w >= l) telhado(k, w, l, Math.min(3.6, l * 0.22), { x: (u0 + u1) / 2, y: y0 + Hb + 0.3, z: (v0 + v1) / 2, beiral: -0.1 }); else telhado(k, l, w, Math.min(3.6, w * 0.22), { x: (u0 + u1) / 2, y: y0 + Hb + 0.3, z: (v0 + v1) / 2, yaw: Math.PI / 2, beiral: -0.1 });
    }
    // nave com telhado de telha
    const vn = vf - 0.8, vb = vf - prof;
    k.box(Wn, H - 1, prof, o.corNave ?? cor, [uc, y0, (vn + vb) / 2]);
    telhado(k, prof, Wn, Math.min(5, Wn * 0.28), { x: uc, y: y0 + H - 0.85, z: (vn + vb) / 2, yaw: Math.PI / 2, tipo: 'duas', beiral: 0.55 });
    for (const s of [-1, 1]) k.at({ p: [uc + (s * Wn) / 2, 0, (vn + vb) / 2], r: [0, (s * Math.PI) / 2, 0] }, () => { cornija(k, prof, y0 + H - 1.4, { alt: 0.45, sal: 0.35, cor: trim }); for (let x = -prof / 2 + 2.6; x < prof / 2 - 2; x += 4.2) janela(k, { x, y: y0 + H - 3.8, w: 1, h: 1.9, cor: trim }); });
    k.at({ p: [uc, y0 + H - 1, vb + 0.2] }, () => k.box(0.2, 1.4, 0.2, PAL.ferro, [0, Math.min(5, Wn * 0.28), 0], { metal: 0.6 }));
    // fachada
    k.at({ p: [uc, y0, vf] }, () => {
      const Wf = T?.n === 2 ? W - tw * 2 + 0.4 : W, ux = T?.n === 1 ? -(T.lado ?? 1) * (tw / 2) : 0, wm = T?.n === 1 ? W - tw : Wf;
      k.box(wm, H, 1.4, cor, [ux, 0, -0.5], { ao: 0.12 });
      cornija(k, wm, H * 0.46, { x: ux, z: 0.1, alt: 0.45, sal: 0.35, cor: trim }); cornija(k, wm, H - 0.3, { x: ux, z: 0, alt: 0.7, sal: 0.6, cor: trim });
      const vao = (wm - 1.4) / portas;
      for (let i = 0; i < portas; i++) {
        const x = ux + (i - (portas - 1) / 2) * vao, meio = portas % 2 === 1 && i === (portas - 1) / 2, pw = Math.min(vao * 0.6, meio ? 2.8 : 2.1);
        porta(k, { x, y: 0.1, z: 0.2, w: pw, h: H * (meio ? 0.37 : 0.31), cor: PAL.lioz, madeira: '#4a3020' });
        janela(k, { x, y: H * 0.58, z: 0.2, w: Math.min(1.6, vao * 0.48), h: H * 0.27, cor: trim });
      }
      for (let i = 0; i <= portas; i++) { const x = ux + (i - portas / 2) * vao; pilastra(k, x, 0, H - 0.3, { w: 0.6, z: 0.2, cor: PAL.lioz }); }
      const F = o.frontao; if (F) frontao(k, { x: ux, y: H + 0.65, z: -0.1, w: F.w ?? wm, h: F.h, cor: F.cor ?? cor, trim, tipo: F.tipo, cruz: true });
    });
    if (T) for (const s of T.n === 2 ? [-1, 1] : [T.lado ?? 1]) {
      const u = uc + s * (W / 2 - tw / 2), v = vf - tw / 2 + 0.45;
      torreSineira(k, { x: u, z: v, y: y0, w: tw, h: T.h, cor: T.cor ?? cor, trim, topo: T.topo, azulejo: T.azulejo });
      porta(k, { x: u, y: y0 + 0.1, z: v + tw / 2 + 0.05, w: tw * 0.34, h: 3, cor: PAL.lioz });
      k.box(tw + 0.1, y0 - ym, tw + 0.1, '#b7ac95', [u, ym, v]);
      segF(ret(u - tw / 2, u + tw / 2, v - tw / 2, v + tw / 2));
    }
    // adro e escadaria
    const yb = hF(uc, vf + adro + 1.5), dy = y0 - yb, pe = o.degraus ?? Math.max(1.2, dy * 1.25), wa = W + 1.5;
    k.box(wa, y0 - ym, adro, '#d3cab4', [uc, ym, vf + adro / 2]);
    for (let i = 0; i < wa / 1.6 - 1; i++) k.box(0.7, 0.04, adro - 0.4, i % 2 ? '#6d665a' : '#eee8d8', [uc - wa / 2 + 1.2 + i * 1.6, y0 + 0.01, vf + adro / 2]);
    escadaria(k, { x: uc, z: vf + adro, y0: Math.min(yb, y0 - 0.3), y1: y0, w: dy > 2 ? W * 0.75 : wa, prof: pe });
    if (dy > 0.9) {
      segF(ret(uc - wa / 2, uc + wa / 2, vf, vf + adro + pe));
      for (const s of [-1, 1]) balaustrada(k, uc + (s * wa) / 2, vf + 0.6, uc + (s * wa) / 2, vf + adro, y0);
      if (dy > 2) for (const s of [-1, 1]) { balaustrada(k, uc + s * W * 0.39, vf + adro, uc + (s * wa) / 2, vf + adro, y0); const n = 6; for (let i = 0; i < n; i++) { const top = y0 - (dy * i) / n + 0.9; k.box(0.7, top - ym, pe / n + 0.05, i % 2 ? PAL.lioz : TRIM, [uc + s * (W * 0.375 + 0.35), ym, vf + adro + (pe * (i + 0.5)) / n]); } }
    }
    o.extra?.({ k, y0, ym, hF: hF, segs, circles, uc, vf, W, H });
  });
  group.add(k.mesh());
  return { group, segs, circles };
}

export const igreja = (op: Op): LandmarkBuilder => (info, height) => igrejaBarroca(info, height, op);
/** toques discretos do Caos e das runas, relativos à fachada */
export const caos = (c: Ctx, u: number, y = 0.5, h = 4) => rachadura(c.k, c.uc + u, c.y0 + y, c.vf + 0.45, h);
export const selo = (c: Ctx, u: number, y: number, n = 3, v = 0.75) => runas(c.k, c.uc + u, c.y0 + y, c.vf + v, n);
