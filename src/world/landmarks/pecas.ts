/** Peças arquitetônicas coloniais/fortes para marcos. Tudo desenha num `Kit`.
 *  CONVENÇÃO de fachada: plano da parede em z=0, frente olhando para +z, x centrado, y = base. Posicione com k.at({p, r:[0,yaw,0]}).
 *  plantaLocal(info) -> Pt[]                       planta real em coordenadas locais do grupo
 *  paredes(pts, (len, i, at) => ...)               uma chamada por aresta; at = Xf no meio dela (+z local = para fora)
 *  aoLongo(pts, passo, (at, i) => ...)             pontos a cada `passo` m no contorno (janelas em planta curva)
 *  contorno(k, pts, y, alt, sal, cor)              cornija/rodapé seguindo a planta;  segsDe(pts) -> segs de colisão
 *  janela(k, {x,y,z?,w?,h?,arco?,cor?,vidro?,sacada?})   porta(k, {x,y,z?,w?,h?,arco?,cor?,madeira?})
 *  pilastra(k, x, y, h, {w?,z?,cor?})              cornija(k, w, y, {x?,z?,alt?,sal?,cor?})
 *  frontao(k, {x?,y,z?,w,h,cor?,trim?,tipo?:'volutas'|'triangular',cruz?})
 *  torreSineira(k, {x,z,y,w,h,yaw?,cor?,trim?,topo?:'bulbo'|'cupula'|'piramide',azulejo?})  (h = corpo até o topo do sino; cúpula soma ~w)
 *  balaustrada(k, x0,z0, x1,z1, y, {h?,cor?})      escadaria(k, {x?,z?,yaw?,y0,y1,w,prof,cor?})  sobe de z=prof (y0) a z=0 (y1)
 *  telhado(k, w, d, h, {x?,y?,z?,yaw?,tipo?:'quatro'|'duas',beiral?,cor?})  cumeeira em x, telha em relevo
 *  telhadoCone(k, r, h, {x?,y?,z?,a0?,a1?,cor?})   a = ângulo (x=sin a, z=cos a)
 *  muralha(k, pts, {h,esp?,talude?,y?,base?,canhoneiras?,fechada?,centro?,cor?})   guarita(k,x,y,z)   canhao(k,x,y,z,yaw)
 *  runas(k,x,y,z,n?,yaw?)  rachadura(k,x,y,z,h?,yaw?)  relogio(k,x,y,z,r,yaw?) + ponteiros(r) -> {obj,update(t)}
 *  bandeira(w,h) -> {obj,update(t)} (bandeira da Bahia; obj.position = topo do mastro) */
import * as THREE from 'three';
import { Kit, PAL, arch, type Xf } from '../kit';
import type { LandmarkInfo } from '../../core/types';

export type Pt = [number, number];
export const TRIM = '#f6f1e3', VIDRO = '#24384f';
type C = THREE.ColorRepresentation;

export const plantaLocal = (i: LandmarkInfo): Pt[] => { const c = Math.cos(i.ang), s = Math.sin(i.ang); return i.poly.map(([x, z]) => { const dx = x - i.x, dz = z - i.z; return [dx * c + dz * s, -dx * s + dz * c] as Pt; }); };
const sentido = (p: Pt[]) => (p.reduce((a, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * z; }, 0) > 0 ? 1 : -1);
export function paredes(pts: Pt[], f: (len: number, i: number, at: Xf) => void) {
  const s = sentido(pts);
  pts.forEach(([x, z], i) => { const [u, v] = pts[(i + 1) % pts.length], dx = u - x, dz = v - z, len = Math.hypot(dx, dz); if (len > 0.1) f(len, i, { p: [(x + u) / 2, 0, (z + v) / 2], r: [0, Math.atan2(dz * s, -dx * s), 0] }); });
}
export function aoLongo(pts: Pt[], passo: number, f: (at: Xf, i: number) => void) {
  const s = sentido(pts), L = pts.map(([x, z], i) => Math.hypot(pts[(i + 1) % pts.length][0] - x, pts[(i + 1) % pts.length][1] - z));
  const tot = L.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(tot / passo));
  for (let k = 0; k < n; k++) {
    let d = ((k + 0.5) / n) * tot, i = 0; while (d > L[i]) d -= L[i++];
    const [x, z] = pts[i], [u, v] = pts[(i + 1) % pts.length], t = d / L[i];
    f({ p: [x + (u - x) * t, 0, z + (v - z) * t], r: [0, Math.atan2((v - z) * s, -(u - x) * s), 0] }, k);
  }
}
export function contorno(k: Kit, pts: Pt[], y: number, alt: number, sal: number, cor: C = TRIM) {
  paredes(pts, (len, _i, at) => k.at(at, () => k.box(len + sal * 1.6, alt, sal * 2, cor, [0, y, 0])));
}
export const segsDe = (p: Pt[]) => p.flatMap(([x, z], i) => [x, z, p[(i + 1) % p.length][0], p[(i + 1) % p.length][1]]);

export function janela(k: Kit, o: { x: number; y: number; z?: number; w?: number; h?: number; arco?: boolean; cor?: C; vidro?: C; sacada?: boolean }) {
  const { x, y, z = 0, w = 1.3, h = 2.2, arco = true, cor = TRIM, vidro = VIDRO } = o, m = 0.22;
  k.at({ p: [x, y, z] }, () => {
    const q: Pt[] = arco ? arch(w, h, 6) : [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
    const f: Pt[] = arco ? arch(w + m * 2, h + m, 6) : [[-w / 2 - m, 0], [w / 2 + m, 0], [w / 2 + m, h + m], [-w / 2 - m, h + m]];
    k.extrude(f, 0.16, cor, { p: [0, 0, 0.08] }, { holes: [q] });
    k.extrude(q, 0.04, vidro, { p: [0, 0, 0.03] }, { rough: 0.25, metal: 0.3 });
    k.box(0.07, h - (arco ? 0.1 : 0), 0.04, cor, [0, 0, 0.07]); k.box(w, 0.07, 0.04, cor, [0, h * 0.55, 0.07]);
    k.box(w + 0.7, 0.16, 0.36, cor, [0, -0.16, 0.14]); // peitoril
    if (!arco) k.box(w + 0.8, 0.2, 0.34, cor, [0, h + m, 0.14]); else k.box(0.26, 0.4, 0.26, cor, [0, h - 0.06, 0.14]); // verga / fecho
    if (o.sacada) { k.box(w + 1, 0.18, 0.9, PAL.lioz, [0, -0.3, 0.45]); for (let i = 0; i <= 6; i++) k.box(0.07, 0.85, 0.07, PAL.ferro, [-(w + 0.9) / 2 + ((w + 0.9) * i) / 6, -0.12, 0.83], { metal: 0.6, rough: 0.4 }); k.box(w + 1, 0.1, 0.12, PAL.ferro, [0, 0.73, 0.83], { metal: 0.6 }); }
  });
}
export function porta(k: Kit, o: { x: number; y: number; z?: number; w?: number; h?: number; arco?: boolean; cor?: C; madeira?: C }) {
  const { x, y, z = 0, w = 2.2, h = 3.6, arco = true, cor = TRIM, madeira = PAL.madeira } = o, m = 0.34;
  k.at({ p: [x, y, z] }, () => {
    const q: Pt[] = arco ? arch(w, h, 7) : [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
    k.extrude(arco ? arch(w + m * 2, h + m, 7) : [[-w / 2 - m, 0], [w / 2 + m, 0], [w / 2 + m, h + m], [-w / 2 - m, h + m]], 0.26, cor, { p: [0, 0, 0.13] }, { holes: [q] });
    k.extrude(q, 0.08, madeira, { p: [0, 0, 0.05] });
    const ph = (arco ? h - w / 2 : h) - 0.3;
    for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) k.box(w * 0.34, ph / 3 - 0.18, 0.08, '#744a2c', [sx * w * 0.24, 0.2 + (j * ph) / 3, 0.1]); // almofadas
    k.box(0.08, h - 0.1, 0.1, '#3d2617', [0, 0, 0.1]); for (const sx of [-0.18, 0.18]) k.sphere(0.07, PAL.ouro, [sx, h * 0.4, 0.2], { seg: 6, metal: 0.8, rough: 0.3 });
    k.box(0.34, 0.55, 0.36, cor, [0, h - 0.05, 0.18]);
  });
}
export function pilastra(k: Kit, x: number, y: number, h: number, o: { w?: number; z?: number; cor?: C } = {}) {
  const { w = 0.7, z = 0, cor = TRIM } = o;
  k.box(w * 1.35, 0.5, 0.42, cor, [x, y, z + 0.06]); k.box(w, h - 0.9, 0.3, cor, [x, y + 0.5, z + 0.05]); k.box(w * 1.2, 0.18, 0.38, cor, [x, y + h - 0.4, z + 0.06]); k.box(w * 1.45, 0.22, 0.46, cor, [x, y + h - 0.22, z + 0.07]);
}
export function cornija(k: Kit, w: number, y: number, o: { x?: number; z?: number; alt?: number; sal?: number; cor?: C } = {}) {
  const { x = 0, z = 0, alt = 0.5, sal = 0.45, cor = TRIM } = o;
  k.box(w + sal * 0.6, alt * 0.45, sal * 1.3, cor, [x, y, z]); k.box(w + sal * 2, alt * 0.55, sal * 2, cor, [x, y + alt * 0.45, z]);
}
const voluta = (k: Kit, x: number, y: number, r: number, cor: C) => { k.geo(new THREE.TorusGeometry(r, r * 0.3, 5, 10, Math.PI * 1.7), cor, { p: [x, y, 0.12] }); k.sphere(r * 0.34, cor, [x, y, 0.14], { seg: 6 }); };
export function frontao(k: Kit, o: { x?: number; y: number; z?: number; w: number; h: number; cor?: C; trim?: C; tipo?: 'volutas' | 'triangular'; cruz?: boolean }) {
  const { x = 0, y, z = 0, w, h, cor = PAL.creme, trim = TRIM, tipo = 'volutas', cruz } = o, a = w / 2;
  k.at({ p: [x, y, z] }, () => {
    const meio: Pt[] = tipo === 'triangular' ? [[-a, 0], [a, 0], [0, h]] : [[-a, 0], [a, 0], [a * 0.86, h * 0.14], [a * 0.55, h * 0.24], [a * 0.42, h * 0.52], [a * 0.3, h * 0.66], [a * 0.3, h * 0.8], [a * 0.16, h * 0.94], [0, h], [-a * 0.16, h * 0.94], [-a * 0.3, h * 0.8], [-a * 0.3, h * 0.66], [-a * 0.42, h * 0.52], [-a * 0.55, h * 0.24], [-a * 0.86, h * 0.14]];
    k.extrude(meio, 0.6, cor, { p: [0, 0, -0.2] });
    for (let i = 1; i < meio.length; i++) { const p = meio[i], q = meio[(i + 1) % meio.length]; const dx = q[0] - p[0], dy = q[1] - p[1]; k.box(Math.hypot(dx, dy) + 0.12, 0.22, 0.85, trim, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.11, -0.15], {}, [0, 0, Math.atan2(dy, dx)]); }
    cornija(k, w, -0.3, { alt: 0.45, sal: 0.4, cor: trim });
    if (tipo === 'volutas') for (const s of [-1, 1]) { voluta(k, s * a * 0.74, h * 0.2 + 0.2, h * 0.1, trim); voluta(k, s * a * 0.36, h * 0.68, h * 0.07, trim); k.lathe([[0.3, 0], [0.16, 0.3], [0.34, 0.7], [0.1, 1.1], [0, 1.4]], trim, [s * (a - 0.2), 0.1, 0], { seg: 8 }); }
    k.geo(new THREE.TorusGeometry(h * 0.13, h * 0.035, 5, 14), trim, { p: [0, h * 0.38, 0.14] }); k.geo(new THREE.CircleGeometry(h * 0.12, 14), VIDRO, { p: [0, h * 0.38, 0.13] }, { rough: 0.2 });
    if (cruz) { k.box(0.6, 0.4, 0.5, trim, [0, h - 0.1, -0.15]); k.box(0.16, 1.5, 0.16, PAL.ferro, [0, h + 0.3, -0.15], { metal: 0.6 }); k.box(0.8, 0.16, 0.16, PAL.ferro, [0, h + 1.2, -0.15], { metal: 0.6 }); }
  });
}
export function torreSineira(k: Kit, o: { x: number; z: number; y: number; w: number; h: number; yaw?: number; cor?: C; trim?: C; topo?: 'bulbo' | 'cupula' | 'piramide'; azulejo?: boolean }) {
  const { x, z, y, w, h, yaw = 0, cor = PAL.creme, trim = TRIM, topo = 'bulbo', azulejo = true } = o, a = w / 2, sino = w * 1.05, corpo = h - sino;
  k.at({ p: [x, y, z], r: [0, yaw, 0] }, () => {
    k.box(w, corpo, w, cor, [0, 0, 0], { ao: 0.18 });
    for (let f = 0; f < 4; f++) k.at({ r: [0, (f * Math.PI) / 2, 0] }, () => {
      for (const s of [-1, 1]) { pilastra(k, s * (a - 0.3), 0, corpo, { w: 0.55, z: a, cor: trim }); pilastra(k, s * (a - 0.3), corpo + 0.4, sino - 0.4, { w: 0.5, z: a, cor: trim }); }
      cornija(k, w, corpo * 0.5, { z: a - 0.2, alt: 0.35, sal: 0.3, cor: trim }); cornija(k, w, corpo, { z: a - 0.25, alt: 0.55, sal: 0.45, cor: trim }); cornija(k, w, h, { z: a - 0.25, alt: 0.55, sal: 0.5, cor: trim });
      janela(k, { x: 0, y: corpo * 0.64, z: a, w: w * 0.24, h: w * 0.42 });
      const v = w * 0.38; k.extrude(arch(v + 0.44, sino * 0.72 + 0.22), 0.2, trim, { p: [0, corpo + 0.7, a + 0.08] }, { holes: [arch(v, sino * 0.72)] }); k.extrude(arch(v, sino * 0.72), 0.04, '#17161f', { p: [0, corpo + 0.7, a + 0.02] });
      k.lathe([[v * 0.34, 0], [v * 0.24, v * 0.14], [v * 0.18, v * 0.45], [0.02, v * 0.55]], '#b8903c', [0, corpo + 0.7 + sino * 0.26, a + 0.12], { seg: 8, metal: 0.8, rough: 0.35 });
    });
    const yt = h + 0.55;
    k.box(w * 0.86, 0.5, w * 0.86, cor, [0, yt, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.lathe([[0.32, 0], [0.18, 0.25], [0.3, 0.6], [0.12, 1], [0, 1.5]], trim, [sx * (a - 0.15), yt, sz * (a - 0.15)], { seg: 8 });
    const az = azulejo ? '#2f67b0' : '#d8cdb2';
    if (topo === 'piramide') k.cyl(a * 0.95, 0.05, w * 1.1, az, [0, yt + 0.5, 0], { seg: 4, rough: 0.25, flat: true }, [0, Math.PI / 4, 0]);
    else {
      const p: Pt[] = topo === 'bulbo' ? [[0.72, 0], [0.86, 0.18], [0.92, 0.38], [0.8, 0.6], [0.46, 0.78], [0.22, 0.92], [0.14, 1.1], [0.02, 1.22]] : [[0.84, 0], [0.82, 0.25], [0.68, 0.5], [0.44, 0.68], [0.18, 0.78], [0.1, 0.92], [0.02, 0.98]];
      k.lathe(p.map(([r, v]) => [r * a, v * w] as Pt), az, [0, yt + 0.45, 0], { seg: 16, rough: 0.22, metal: 0.15 });
      for (let i = 0; i < 8; i++) k.at({ p: [0, yt + 0.45, 0], r: [0, (i * Math.PI) / 4, 0] }, () => { for (let j = 0; j < 5; j++) { const [r0, v0] = p[j], [r1, v1] = p[j + 1], dr = (r1 - r0) * a, dv = (v1 - v0) * w; k.box(0.11, Math.hypot(dr, dv), 0.11, TRIM, [0, v0 * w, r0 * a + 0.02], {}, [Math.atan2(dr, dv), 0, 0]); } });
    }
    const tp = yt + 0.45 + w * (topo === 'bulbo' ? 1.2 : topo === 'cupula' ? 0.97 : 1.12);
    k.sphere(0.22, PAL.ouro, [0, tp, 0], { seg: 8, metal: 0.9, rough: 0.25 }); k.box(0.1, 1.1, 0.1, PAL.ouro, [0, tp, 0], { metal: 0.9, rough: 0.3 }); k.box(0.55, 0.1, 0.1, PAL.ouro, [0, tp + 0.72, 0], { metal: 0.9, rough: 0.3 });
  });
}
export function balaustrada(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, o: { h?: number; cor?: C } = {}) {
  const { h = 1, cor = TRIM } = o, dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / 0.55));
  k.at({ p: [(x0 + x1) / 2, y, (z0 + z1) / 2], r: [0, -Math.atan2(dz, dx), 0] }, () => {
    k.box(len, 0.14, 0.34, cor); k.box(len + 0.1, 0.16, 0.4, cor, [0, h - 0.16, 0]);
    for (let i = 0; i <= n; i++) { const x = -len / 2 + (len * i) / n; if (i % 6 === 0 || i === n) k.box(0.34, h + 0.1, 0.34, cor, [x, 0, 0]); else k.lathe([[0.07, 0], [0.14, h * 0.2], [0.05, h * 0.55], [0.09, h * 0.72]], cor, [x, 0.12, 0], { seg: 5 }); }
  });
}
export function escadaria(k: Kit, o: { x?: number; z?: number; yaw?: number; y0: number; y1: number; w: number; prof: number; cor?: C }) {
  const { x = 0, z = 0, yaw = 0, y0, y1, w, prof, cor = PAL.lioz } = o, n = Math.max(2, Math.min(40, Math.round((y1 - y0) / 0.3)));
  k.at({ p: [x, 0, z], r: [0, yaw, 0] }, () => { for (let i = 0; i < n; i++) { const top = y1 - ((y1 - y0) * i) / n; k.box(w, top - y0 + 0.6, prof / n + 0.04, i % 2 ? cor : '#c9c1ae', [0, y0 - 0.6, (prof * (i + 0.5)) / n]); } });
}
export function telhado(k: Kit, w: number, d: number, h: number, o: { x?: number; y?: number; z?: number; yaw?: number; tipo?: 'quatro' | 'duas'; beiral?: number; cor?: C } = {}) {
  const { x = 0, y = 0, z = 0, yaw = 0, tipo = 'quatro', beiral = 0.5, cor = PAL.telha } = o, W = w + beiral * 2, D = d + beiral * 2;
  k.at({ p: [x, y, z], r: [0, yaw, 0] }, () => {
    k.box(W, 0.14, D, '#e8dcc0', [0, -0.14, 0]); // beiral caiado
    if (tipo === 'duas') k.gable(W, D, h, cor, [0, 0, 0]); else k.hip(W, D, h, cor);
    const rk = tipo === 'duas' ? W / 2 : Math.max(0, W / 2 - D / 2); // meia cumeeira
    const faces: [number, number, number, number][] = [[0, W / 2, D / 2, rk], [Math.PI, W / 2, D / 2, rk]]; // [yaw, meia base, avanço, meio topo]
    if (tipo === 'quatro') faces.push([Math.PI / 2, D / 2, W / 2 - rk, Math.max(0, D / 2 - W / 2)], [-Math.PI / 2, D / 2, W / 2 - rk, Math.max(0, D / 2 - W / 2)]);
    for (const [r, b, av, t] of faces) k.at({ r: [0, r, 0] }, () => {
      const off = r === 0 || r === Math.PI ? D / 2 : W / 2, inc = Math.atan2(h, av), L = Math.hypot(h, av), nc = Math.round((b * 2) / 0.85), nf = Math.round(L / 1.3);
      for (let i = 0; i <= nc; i++) { const u = -b + (2 * b * i) / nc, fr = Math.abs(u) <= t ? 1 : (b - Math.abs(u)) / (b - t || 1); if (fr < 0.08) continue; k.box(0.24, 0.13, L * fr, i % 3 ? '#c4643a' : '#a34a27', [u, (h * fr) / 2 - 0.02, off - (av * fr) / 2], {}, [inc, 0, 0]); }
      for (let i = 0; i < nf; i++) { const fr = i / nf; k.box((b - (b - t) * fr) * 2, 0.1, 0.16, '#8f3f22', [0, h * fr, off - av * fr + 0.02], {}, [inc, 0, 0]); }
      if (t < b - 0.1) { const du = b - t; for (const s of [-1, 1]) { const len = Math.hypot(du, h, av); const g = new THREE.BoxGeometry(0.34, 0.24, len); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-s * du, h, -av).normalize()); g.applyQuaternion(q); k.geo(g, '#d47a4a', { p: [(s * (b + t)) / 2, h / 2, off - av / 2] }); } }
    });
    if (rk > 0.2) k.box(rk * 2 + 0.3, 0.3, 0.4, '#d47a4a', [0, h - 0.08, 0]);
  });
}
export function telhadoCone(k: Kit, r: number, h: number, o: { x?: number; y?: number; z?: number; a0?: number; a1?: number; cor?: C } = {}) {
  const { x = 0, y = 0, z = 0, a0 = 0, a1 = Math.PI * 2, cor = PAL.telha } = o, n = Math.max(6, Math.round(((a1 - a0) * r) / 0.9)), L = Math.hypot(r, h), inc = Math.atan2(h, r);
  k.at({ p: [x, y, z] }, () => {
    k.geo(new THREE.ConeGeometry(r, h, n, 1, false, a0, a1 - a0), cor, { p: [0, h / 2, 0] }, { flat: true });
    for (let i = 0; i <= n; i++) k.at({ r: [0, a0 + ((a1 - a0) * i) / n, 0] }, () => k.box(0.24, 0.13, L * 0.93, i % 3 ? '#c4643a' : '#a34a27', [0, h * 0.465 - 0.02, r * 0.535], {}, [inc, 0, 0]));
    for (let j = 1; j < L / 1.4; j++) { const f = j / (L / 1.4); k.geo(new THREE.TorusGeometry(r * (1 - f), 0.07, 3, n, a1 - a0), '#8f3f22', { p: [0, h * f, 0], r: [Math.PI / 2, 0, Math.PI / 2 - a0] }, {}); }
  });
}
export function canhao(k: Kit, x: number, y: number, z: number, yaw: number) {
  k.at({ p: [x, y, z], r: [0, yaw, 0] }, () => {
    k.box(0.9, 0.35, 1.5, '#6b4526', [0, 0.2, -0.1]); for (const s of [-0.55, 0.55]) for (const q of [-0.6, 0.45]) k.cyl(0.3, 0.3, 0.16, '#3a2718', [s + 0.08, 0.3, q], { seg: 10 }, [0, 0, Math.PI / 2]);
    k.cyl(0.3, 0.19, 2.3, '#24272e', [0, 0.82, -0.85], { seg: 10, metal: 0.75, rough: 0.38 }, [Math.PI / 2, 0, 0]);
    for (const q of [-0.8, 0.1, 1.38]) k.geo(new THREE.TorusGeometry(q > 1 ? 0.2 : 0.3, 0.05, 4, 10), '#3b3f48', { p: [0, 0.82, q] }, { metal: 0.8, rough: 0.35 });
    k.sphere(0.17, '#24272e', [0, 0.82, -0.92], { seg: 8, metal: 0.75, rough: 0.4 }); k.geo(new THREE.CircleGeometry(0.11, 8), '#050506', { p: [0, 0.82, 1.46] });
  });
}
export function guarita(k: Kit, x: number, y: number, z: number, cor: C = '#d8cfb8') {
  k.lathe([[0, -1.6], [0.35, -1], [0.95, -0.2], [1.1, 0], [0.9, 0.1], [0.9, 2.2], [1.15, 2.35], [1.1, 2.5], [0.85, 2.6], [0.55, 3.1], [0.15, 3.4], [0, 3.45]], cor, [x, y, z], { seg: 10 });
  for (let i = 0; i < 4; i++) k.at({ p: [x, y + 1, z], r: [0, (i * Math.PI) / 2 + Math.PI / 4, 0] }, () => k.box(0.22, 0.7, 0.1, '#14131a', [0, 0, 0.9]));
  k.sphere(0.2, cor, [x, y + 3.6, z], { seg: 8 });
}
export function muralha(k: Kit, pts: Pt[], o: { h: number; esp?: number; talude?: number; y?: number; base?: number; canhoneiras?: number; fechada?: boolean; centro?: Pt; cor?: C }) {
  const { h, esp = 3, talude = 1.2, y = 0, base = y - 1, canhoneiras = 6, fechada = true, cor = PAL.pedra } = o;
  const cen: Pt = o.centro ?? [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
  const n = fechada ? pts.length : pts.length - 1; let resto = canhoneiras / 2;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz); if (len < 0.3) continue;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; let nx = dz / len, nz = -dx / len; if (nx * (mx - cen[0]) + nz * (mz - cen[1]) < 0) { nx = -nx; nz = -nz; }
    k.at({ p: [mx, 0, mz], r: [0, Math.atan2(-nz, nx), 0] }, () => { // x = para fora, z = ao longo
      k.extrude([[-esp / 2, base], [esp / 2 + talude, base], [esp / 2, y + h * 0.82], [esp / 2, y + h], [-esp / 2, y + h]], len + 0.35, cor, {}, { rough: 0.95 });
      k.box(0.5, 0.34, len + 0.5, '#cfc5ad', [esp / 2 + 0.05, y + h * 0.8, 0]); // cordão
      for (let j = 0; j < 4; j++) { const f = (j + 0.5) / 4, yy = base + (y + h * 0.8 - base) * f, xx = esp / 2 + talude * (1 - (yy - base) / (y + h * 0.82 - base)); for (let q = -len / 2 + 0.8 + (j % 2); q < len / 2 - 0.6; q += 2.1) k.box(0.14, 0.5, 1.2, (j + Math.round(q)) % 3 ? '#93886f' : '#b6ab92', [xx - 0.02, yy, q]); }
      const m = Math.max(1, Math.round(len / canhoneiras)), vao = len / m; // parapeito com canhoneiras entre os merlões
      for (let j = 0; j <= m; j++) { const c = -len / 2 + j * vao, a = Math.max(-len / 2, c - (vao - 1.5) / 2), b = Math.min(len / 2, c + (vao - 1.5) / 2); if (b - a > 0.2) { k.box(1.1, 1.05, b - a, '#d8cfb8', [esp / 2 - 0.55, y + h, (a + b) / 2]); k.box(1.3, 0.18, b - a + 0.1, '#e9e2d0', [esp / 2 - 0.55, y + h + 1.05, (a + b) / 2]); } }
    });
    resto += len;
  }
}
export function runas(k: Kit, x: number, y: number, z: number, n = 4, yaw = 0) {
  k.at({ p: [x, y, z], r: [0, yaw, 0] }, () => { for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 0.7, o = { glow: 0.55 }; k.box(0.07, 0.55, 0.05, PAL.runa, [u, 0, 0], o); k.box(0.3, 0.07, 0.05, PAL.runa, [u + 0.1, 0.12 + (i % 3) * 0.14, 0], o, [0, 0, i % 2 ? 0.6 : -0.6]); k.box(0.22, 0.06, 0.05, PAL.runa, [u - 0.08, 0.34 - (i % 2) * 0.2, 0], o, [0, 0, i % 2 ? -0.7 : 0.5]); } });
}
export function rachadura(k: Kit, x: number, y: number, z: number, h = 3, yaw = 0) {
  k.at({ p: [x, y, z], r: [0, yaw, 0] }, () => { let u = 0; for (let i = 0; i < 6; i++) { const v = u + (i % 2 ? -0.3 : 0.35) * (1 + (i % 3) * 0.2), dy = h / 6; k.box(0.11 - i * 0.012, Math.hypot(v - u, dy), 0.05, PAL.caos, [u, i * dy, 0], { glow: 0.5 }, [0, 0, -Math.atan2(v - u, dy)]); if (i % 2) k.box(0.04, 0.5, 0.04, PAL.caos, [u, i * dy, 0], { glow: 0.45 }, [0, 0, 1]); u = v; } });
}
export function relogio(k: Kit, x: number, y: number, z: number, r: number, yaw = 0) {
  k.at({ p: [x, y, z], r: [0, yaw, 0] }, () => {
    k.geo(new THREE.CircleGeometry(r, 20), '#fbf6e6', { p: [0, 0, 0.05] }, { glow: 0.12 }); k.geo(new THREE.TorusGeometry(r, r * 0.13, 6, 20), PAL.ouro, { p: [0, 0, 0.07] }, { metal: 0.8, rough: 0.3 });
    for (let i = 0; i < 12; i++) k.at({ p: [0, 0, 0.08], r: [0, 0, (i * Math.PI) / 6] }, () => k.box(r * 0.07, r * (i % 3 ? 0.12 : 0.22), 0.02, PAL.ferro, [0, r * 0.68, 0]));
  });
}
export function ponteiros(r: number) {
  const obj = new THREE.Group(), m = (len: number, w: number) => { const k = new Kit(); k.box(w, len, 0.04, '#1b1c22', [0, -len * 0.12, 0]); const g = k.mesh(undefined, false); obj.add(g); return g; };
  const hora = m(r * 0.6, r * 0.11), min = m(r * 0.88, r * 0.07); min.position.z = 0.05;
  return { obj, update(t: number) { min.rotation.z = -t * 0.1; hora.rotation.z = -2.2 - t * 0.0083; } };
}
export function bandeira(w: number, h: number) {
  const k = new Kit(), nx = 10, c = w / nx;
  for (let i = 0; i < nx; i++) for (let j = 0; j < 4; j++) { const canto = i < 4 && j > 1; k.box(c + 0.02, h / 4, 0.05, canto ? '#1f4fa8' : j % 2 ? '#f3efe4' : '#c22f2f', [c * (i + 0.5), -h + (j * h) / 4, 0]); }
  k.extrude([[-w * 0.11, 0], [w * 0.11, 0], [0, h * 0.34]], 0.09, '#f3efe4', { p: [w * 0.2, -h * 0.42, 0] });
  const obj = k.mesh(undefined, false), pos = obj.geometry.attributes.position as THREE.BufferAttribute, base = Float32Array.from(pos.array as Float32Array); obj.frustumCulled = false;
  return { obj, update(t: number) { for (let i = 0; i < pos.count; i++) { const x = base[i * 3]; pos.setZ(i, base[i * 3 + 2] + Math.sin(x * 1.7 - t * 4.5) * 0.3 * (x / w)); } pos.needsUpdate = true; } };
}
