/** Ajudas dos marcos da orla / fortes (grupo 3). */
import * as THREE from 'three';
import { Kit, PAL, arch } from '../kit';
import { matPlant } from '../../render/materials';
import type { LandmarkBuilder, LandmarkInfo, LandmarkResult } from '../../core/types';
import { Pt, TRIM, paredes, contorno, segsDe, muralha, guarita, canhao, janela, porta, telhado, runas, rachadura, bandeira, plantaLocal } from './pecas';

export const landmarks: Record<string, LandmarkBuilder> = {};

export const centro = (p: Pt[]): Pt => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
export const encolhe = (p: Pt[], d: number): Pt[] => { const c = centro(p); return p.map(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]) || 1, f = Math.max(0.2, (l - d) / l); return [c[0] + (x - c[0]) * f, c[1] + (z - c[1]) * f]; }); };
export function faixaAltura(p: Pt[], height: (x: number, z: number) => number) {
  const c = centro(p), s = [c, ...p, ...p.map(([x, z]) => [(x + c[0]) / 2, (z + c[1]) / 2] as Pt)].map(([x, z]) => height(x, z));
  return { min: Math.min(...s), max: Math.max(...s) };
}
/** palmeira-imperial; tronco no kit `k`, copa no kit `folhas` (balança) */
export function palmeira(k: Kit, folhas: Kit, x: number, y: number, z: number, h = 13) {
  k.lathe([[0.55, -1], [0.42, 1], [0.5, h * 0.35], [0.3, h * 0.82], [0.26, h * 0.84]], '#b9b2a0', [x, y, z], { seg: 8 });
  k.cyl(0.27, 0.2, h * 0.16, '#5f8f3a', [x, y + h * 0.83, z], { seg: 8 });
  for (let i = 0; i < 11; i++) folhas.at({ p: [x, y + h, z], r: [0, i * 0.571 + x, 0] }, () => {
    let px = 0, py = 0; const sobe = 0.75 - (i % 3) * 0.3;
    for (let j = 0; j < 5; j++) { const a = sobe - j * 0.38, dx = Math.cos(a) * 1.15, dy = Math.sin(a) * 1.15; folhas.box(1.25, 0.06, 1.15 - j * 0.2, j % 2 ? '#3f8a3c' : '#57a046', [px + dx / 2, py + dy / 2, 0], { sway: 0.08 + j * 0.06 }, [0, 0, a]); px += dx; py += dy; }
  });
}
export const malhaPlanta = (k: Kit) => k.mesh(matPlant, false);

/** aresta mais voltada para a direção local `dir` */
export function ladoDe(p: Pt[], dir: Pt) {
  let best = { score: -1e9, x: 0, z: 0, yaw: 0, len: 0 };
  paredes(p, (len, _i, at) => { const yaw = at.r![1], s = (Math.sin(yaw) * dir[0] + Math.cos(yaw) * dir[1]) * 20 + Math.min(len, 16); if (s > best.score) best = { score: s, x: at.p![0], z: at.p![2], yaw, len }; });
  return best;
}

export interface FortOpt {
  pts?: Pt[]; h: number; esp?: number; talude?: number; porta: Pt; guaritas?: number; casa?: [number, number, number, number, number?]; piso?: number; cor?: string; parede?: string;
  extra?(k: Kit, y0: number, group: THREE.Group, folhas: Kit): void | ((t: number) => void); flag?: Pt; canhoes?: number;
}
export function forte(info: LandmarkInfo, height: (x: number, z: number) => number, o: FortOpt): LandmarkResult {
  const k = new Kit(), f = new Kit(), group = new THREE.Group(), pts = o.pts ?? plantaLocal(info), cor = o.cor ?? '#eee6d2', esp = o.esp ?? 2.2, c = centro(pts);
  const alt = faixaAltura(pts, height), y0 = Math.min(alt.max, alt.min + 4), base = alt.min - 2, top = y0 + o.h, piso = y0 + o.h * (o.piso ?? 1);
  muralha(k, pts, { h: o.h, esp, talude: o.talude ?? 1.3, y: y0, base, canhoneiras: 5, cor, centro: c });
  // terrapleno e piso
  const dentro = encolhe(pts, esp * 0.9);
  k.prism(dentro, piso - base, '#b9ad92', base);
  for (let i = 1; i <= 3; i++) contorno(k, encolhe(pts, esp + i * 2.4), piso + 0.01, 0.04, 0.13, i % 2 ? '#8f8570' : '#e2dac4');
  // cunhais de pedra nas pontas
  pts.forEach(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]) || 1, ux = (x - c[0]) / l, uz = (z - c[1]) / l; for (let y = base, i = 0; y < top - 0.1; y += 0.62, i++) { const s = 1 + Math.max(0, (top - y) / (top - base)) * (o.talude ?? 1.3) * 0.8; k.box(i % 2 ? 1.15 : 0.8, 0.56, i % 2 ? 0.8 : 1.15, i % 3 ? '#a89c84' : '#bdb29a', [x + ux * (s - 1), y, z + uz * (s - 1)], {}, [0, Math.atan2(ux, uz), 0]); } });
  // guaritas nas pontas mais salientes
  const ord = [...pts].sort((a, b) => Math.hypot(b[0] - c[0], b[1] - c[1]) - Math.hypot(a[0] - c[0], a[1] - c[1])), usadas: Pt[] = [];
  for (const p of ord) { if (usadas.length >= (o.guaritas ?? 4)) break; if (usadas.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 9)) continue; usadas.push(p); guarita(k, p[0], top + 0.2, p[1], '#f3eddc'); k.sphere(0.45, PAL.telha, [p[0], top + 3.45, p[1]], { seg: 8 }); }
  // canhões apontando para fora
  let n = 0; paredes(pts, (len, i, at) => { if (len < 7 || i % 2 || n >= (o.canhoes ?? 6)) return; n++; const yaw = at.r![1]; canhao(k, at.p![0] - Math.sin(yaw) * (esp * 0.5 + 1), piso, at.p![2] - Math.cos(yaw) * (esp * 0.5 + 1), yaw); });
  // portão
  const l = ladoDe(pts, o.porta);
  k.at({ p: [l.x, 0, l.z], r: [0, l.yaw, 0] }, () => {
    const g = height(l.x + Math.sin(l.yaw) * 2.5, l.z + Math.cos(l.yaw) * 2.5), z = (o.talude ?? 1.3) + esp / 2;
    k.box(6, top + 1 - base, 1.6, '#d8cdb2', [0, base, z - 0.7]); k.box(6.5, 0.4, 2, TRIM, [0, top + 1, z - 0.7]);
    k.extrude([[-2.6, 0], [2.6, 0], [0, 1.7]], 0.7, TRIM, { p: [0, top + 1.35, z - 0.2] }); k.sphere(0.34, PAL.runa, [0, top + 1.95, z + 0.2], { seg: 8, glow: 0.45 });
    porta(k, { x: 0, y: g, z: z + 0.1, w: 2.6, h: Math.min(4, top - g - 0.3), cor: '#c9bea4' });
    for (const s of [-1, 1]) { k.box(0.7, top + 1 - base, 0.5, '#bdb29a', [s * 2.7, base, z]); k.box(0.22, 0.6, 0.22, '#ffb347', [s * 2, g + 2.6, z + 0.35], { glow: 0.8 }); }
  });
  // casa do comando
  if (o.casa) { const [x, z, w, d, r = 0] = o.casa; k.at({ p: [x, piso, z], r: [0, r, 0] }, () => {
    k.box(w, 3.6, d, '#f5efdd', [0, 0, 0], { ao: 0.15 }); k.box(w + 0.2, 0.4, d + 0.2, PAL.ocre, [0, 0, 0]);
    for (const [yaw, len, off] of [[0, w, d / 2], [Math.PI, w, d / 2], [Math.PI / 2, d, w / 2], [-Math.PI / 2, d, w / 2]] as const) k.at({ r: [0, yaw, 0] }, () => { const m = Math.max(1, Math.floor(len / 2.6)); for (let i = 0; i < m; i++) janela(k, { x: -len / 2 + (len / m) * (i + 0.5), y: 1, z: off, w: 0.9, h: 1.6, cor: '#3f6f9c' }); });
    telhado(k, w, d, Math.min(w, d) * 0.3, { y: 3.75, beiral: 0.5 });
  }); }
  let up: ((t: number) => void) | void; up = o.extra?.(k, piso, group, f);
  const fl = o.flag ?? [usadas[0][0] * 0.55 + c[0] * 0.45, usadas[0][1] * 0.55 + c[1] * 0.45];
  k.cyl(0.14, 0.08, 7, PAL.ferro, [fl[0], piso, fl[1]], { metal: 0.6 });
  const b = bandeira(2.8, 1.8); b.obj.position.set(fl[0], piso + 7, fl[1]);
  group.add(k.mesh(), b.obj); if (f.verts) group.add(malhaPlanta(f));
  return { group, segs: segsDe(encolhe(pts, -(o.talude ?? 1.3) * 0.8)), update(t) { b.update(t); up?.(t); } };
}
export { arch, runas, rachadura };
