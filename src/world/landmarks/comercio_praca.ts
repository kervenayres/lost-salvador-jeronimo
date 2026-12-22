import * as THREE from 'three';
import { Kit, PAL, arch } from '../kit';
import type { LandmarkBuilder } from '../../core/types';
import { TRIM, Pt, plantaLocal, paredes, contorno, janela, porta, pilastra, cornija, frontao, balaustrada, escadaria, telhado, runas, rachadura, relogio, ponteiros, bandeira } from './pecas';

const BR = '#f3eee0', COBRE = '#5f9c8c';
/** estátua estilizada: figura alada de manto com tocha rúnica */
const estatua = (k: Kit, x: number, y: number, z: number, s = 1) => k.at({ p: [x, y, z], s }, () => {
  k.box(0.9, 0.5, 0.9, TRIM); k.lathe([[0.42, 0], [0.3, 0.6], [0.18, 1.3], [0.26, 1.6], [0.08, 1.8]], '#cfd4c4', [0, 0.5, 0], { seg: 8 }); k.sphere(0.2, '#cfd4c4', [0, 2.45, 0], { seg: 8 });
  for (const d of [-1, 1]) k.box(0.1, 1.1, 0.45, '#cfd4c4', [d * 0.36, 1.3, -0.12], {}, [0, 0, -d * 0.45]);
  k.box(0.09, 0.9, 0.09, PAL.ouro, [0.34, 1.9, 0.1], { metal: 0.8 }); k.sphere(0.13, PAL.runa, [0.34, 2.9, 0.1], { seg: 6, glow: 0.7 });
});
export const landmarks: Record<string, LandmarkBuilder> = {
  palacio_rio_branco(info, height) {
    const k = new Kit(), group = new THREE.Group(), pts = plantaLocal(info);
    const y0 = height(0, -19), H = 13.5, ym = Math.min(height(-20, 19), height(0, 19), y0) - 1; // fachada -z = praça
    k.prism(pts, y0 - ym, '#bfb6a2', ym, { ao: 0.35 }); k.prism(pts, H, BR, y0, { ao: 0.1 });
    contorno(k, pts, y0, 1.2, 0.3, PAL.lioz); contorno(k, pts, y0 + 6.2, 0.5, 0.45); contorno(k, pts, y0 + H - 0.6, 0.45, 0.45); contorno(k, pts, y0 + H - 0.1, 0.4, 0.85);
    paredes(pts, (len, _i, at) => k.at(at, () => {
      const n = Math.floor(len / 3.6); if (!n) return; const w = len / n;
      for (let i = 0; i <= n; i++) pilastra(k, -len / 2 + i * w * 0.985 + 0.3, y0 + 6.6, H - 7.2, { w: 0.55 });
      for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * w; janela(k, { x, y: y0 + 1.8, w: 1.5, h: 3.4 }); janela(k, { x, y: y0 + 7.4, w: 1.5, h: 3.8, arco: i % 2 === 0, sacada: true }); if (ym < y0 - 4) janela(k, { x, y: y0 - 3.6, w: 1.1, h: 2 }); for (let j = 0; j < 3; j++) k.box(w - 0.1, 0.12, 0.14, '#ded6c2', [x - 0, y0 + 2.2 + j * 1.3, -0.02]); }
      balaustrada(k, -len / 2, -0.35, len / 2, -0.35, y0 + H + 0.25);
    }));
    // coberturas
    telhado(k, 36, 7.4, 2.4, { x: 0, y: y0 + H + 0.2, z: -13.2, beiral: 0 }); telhado(k, 22, 17.5, 3, { x: -9.4, y: y0 + H + 0.2, z: 1, yaw: Math.PI / 2, beiral: -0.6 }); telhado(k, 7, 8, 1.8, { x: 5, y: y0 + H + 0.2, z: 12.4, beiral: 0 });
    for (const [x, z] of [[-19.3, -18], [19.3, -18], [-19.3, 18], [19.3, -8.5], [-9, -18.2], [9, -18.2]] as Pt[]) estatua(k, x, y0 + H + 0.35, z, 1.15);
    // corpo central da fachada
    k.at({ p: [0, y0, -18.6], r: [0, Math.PI, 0] }, () => {
      k.box(14, H + 1.2, 1.4, BR, [0, 0, 0.4]);
      for (const x of [-4.4, 0, 4.4]) { porta(k, { x, y: 0.4, z: 1.1, w: 2.6, h: 5 }); janela(k, { x, y: 7.5, z: 1.1, w: 2.2, h: 4.4, sacada: true }); }
      for (const x of [-6.6, -5.9, -2.2, 2.2, 5.9, 6.6]) { k.cyl(0.33, 0.28, 5.6, TRIM, [x, 6.8, 1.7], { seg: 10 }); k.box(0.85, 0.3, 0.85, TRIM, [x, 12.3, 1.7]); k.box(0.7, 6.4, 0.5, PAL.lioz, [x, 0, 1.2]); }
      k.box(14.6, 0.4, 2.4, PAL.lioz, [0, 6.3, 1.2]); cornija(k, 14.4, 12.6, { z: 1.2, alt: 0.9, sal: 0.9 });
      frontao(k, { y: H + 1.8, z: 1.2, w: 11, h: 3.8, cor: BR }); for (const x of [-6.4, 6.4]) estatua(k, x, H + 1.5, 1.4, 1.3);
      escadaria(k, { z: 1.1, y0: Math.min(0, height(0, -23) - y0) - 0.1, y1: 0.45, w: 15, prof: 2.6 });
      runas(k, 0, 6.35, 2.45, 8); rachadura(k, -5.2, 0.4, 1.15, 5.5);
    });
    // grande cúpula
    const cx = 0, cz = -11.5, b = y0 + H + 0.6;
    k.box(13, 3, 12, BR, [cx, b, cz]); contorno(k, [[-6.5, -17.5], [6.5, -17.5], [6.5, -5.5], [-6.5, -5.5]], b + 2.8, 0.45, 0.45);
    k.cyl(5.4, 5.4, 4.6, BR, [cx, b + 3, cz], { seg: 20 });
    for (let i = 0; i < 12; i++) k.at({ p: [cx, b + 3.3, cz], r: [0, (i * Math.PI) / 6, 0] }, () => { janela(k, { x: 0, y: 0.5, z: 5.3, w: 1.1, h: 2.8 }); k.at({ r: [0, Math.PI / 12, 0] }, () => { k.cyl(0.24, 0.2, 3.9, TRIM, [0, 0, 5.7], { seg: 8 }); k.box(0.6, 0.3, 0.6, TRIM, [0, 3.9, 5.7]); }); });
    k.cyl(6.2, 6.2, 0.6, TRIM, [cx, b + 7.5, cz], { seg: 24 });
    const perfil: Pt[] = [[5.6, 0], [5.45, 1.4], [4.8, 3], [3.6, 4.4], [2, 5.4], [1, 5.75]];
    k.lathe(perfil, COBRE, [cx, b + 8.1, cz], { seg: 24, metal: 0.45, rough: 0.35 });
    for (let i = 0; i < 12; i++) k.at({ p: [cx, b + 8.1, cz], r: [0, (i * Math.PI) / 6, 0] }, () => { for (let j = 0; j < 5; j++) { const [r0, v0] = perfil[j], [r1, v1] = perfil[j + 1]; k.box(0.22, Math.hypot(r1 - r0, v1 - v0), 0.18, PAL.ouro, [0, v0, r0 + 0.02], { metal: 0.85, rough: 0.3 }, [Math.atan2(r1 - r0, v1 - v0), 0, 0]); } });
    k.cyl(1.3, 1.3, 2, BR, [cx, b + 13.7, cz], { seg: 10 }); for (let i = 0; i < 6; i++) k.at({ p: [cx, b + 14, cz], r: [0, i * 1.047, 0] }, () => k.box(0.45, 1.3, 0.12, PAL.runa, [0, 0, 1.28], { glow: 0.3 }));
    k.sphere(1.45, COBRE, [cx, b + 15.7, cz], { seg: 12, s: [1, 0.75, 1], metal: 0.45, rough: 0.35 }); estatua(k, cx, b + 16.5, cz, 1.1);
    group.add(k.mesh());
    const m = new Kit(); m.cyl(0.12, 0.07, 5, PAL.ferro); const mm = m.mesh(); mm.position.set(-14, y0 + H + 2, -13.2); const f = bandeira(3.2, 2); f.obj.position.set(-14, y0 + H + 7, -13.2); group.add(mm, f.obj);
    return { group, segs: 'poly', update(t) { f.update(t); } };
  },

  camara_municipal(info, height) {
    // fachada principal = +x (Praça Tomé de Souza)
    const k = new Kit(), group = new THREE.Group(), pts = plantaLocal(info), y0 = Math.max(height(24, 0), height(0, 0)), H = 11, ym = Math.min(0, height(0, 17), height(-24, -10)) - 1.5;
    const X = 24.2, G = 3.6; // galeria da arcada
    k.prism(pts, y0 - ym, PAL.pedra, ym, { ao: 0.3 });
    const corpo: Pt[] = [[-23.7, 16.7], [-24.3, -10], [X - G, -16.1], [X - G, 16.7]];
    k.prism(corpo, H, BR, y0, { ao: 0.1 });
    k.box(G, H - 5.4, 33.4, BR, [X - G / 2, y0 + 5.4, 0]); k.box(G, 0.12, 33.4, '#8d8371', [X - G / 2, y0, 0]);
    contorno(k, pts, y0 + 5.4, 0.5, 0.45); contorno(k, pts, y0 + H - 0.4, 0.45, 0.5); contorno(k, pts, y0 + H, 0.35, 0.85);
    paredes(corpo, (len, _i, at) => { if (at.p![0] > 15 && len > 30) return; k.at(at, () => { const n = Math.floor(len / 3.9); if (!n) return; for (let i = 0; i < n; i++) { const x = -len / 2 + (len / n) * (i + 0.5); janela(k, { x, y: y0 + 1.3, w: 1.4, h: 2.6 }); janela(k, { x, y: y0 + 6.6, w: 1.5, h: 2.9, arco: false, cor: PAL.lioz }); } for (const s of [-1, 1]) pilastra(k, s * (len / 2 - 0.45), y0, H, { w: 0.8, cor: PAL.lioz }); }); });
    // arcada e janelas da frente
    k.at({ p: [X, y0, 0], r: [0, Math.PI / 2, 0] }, () => {
      const n = 9, vao = 33.4 / n;
      for (let i = 0; i < n; i++) {
        const x = -16.7 + vao * (i + 0.5), a = vao - 0.9, r = a / 2;
        const curva: Pt[] = []; for (let j = 0; j <= 8; j++) { const t = (j / 8) * Math.PI; curva.push([-Math.cos(t) * r, 4.7 - r + Math.sin(t) * r]); }
        k.extrude([[-vao / 2, 0], [-r, 0], ...curva, [r, 0], [vao / 2, 0], [vao / 2, 5.45], [-vao / 2, 5.45]], 0.8, BR, { p: [x, 0, -0.4] });
        for (let j = 0; j < 8; j++) { const p = curva[j], q = curva[j + 1]; k.box(Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.1, 0.24, 0.3, PAL.lioz, [x + (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.12, 0.05], {}, [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])]); }
        k.box(vao - a + 0.2, 0.3, 1.1, PAL.lioz, [x - vao / 2, 2.9, -0.4]); k.box(vao - a + 0.1, 0.6, 1.1, PAL.lioz, [x - vao / 2, 0, -0.4]);
        porta(k, { x, y: 0, z: -G - 0.02, w: 1.7, h: 3.6, cor: PAL.lioz, madeira: '#2f5d4a' });
        janela(k, { x, y: 6.4, w: 1.6, h: 3.1, arco: false, cor: PAL.lioz, sacada: true });
      }
      cornija(k, 33.4, 5.3, { z: 0, alt: 0.55, sal: 0.55 }); runas(k, -9.3, 4.8, 0.14, 2); runas(k, 9.3, 4.8, 0.14, 2); rachadura(k, 14.9, 6, 0.06, 4.5);
    });
    telhado(k, 33, 43.6, 4.6, { x: -0.6, y: y0 + H + 0.35, z: 0, yaw: Math.PI / 2, beiral: -0.6 });
    // torre do relógio, no meio da fachada
    const tx = X - 3.2, yb = y0 + H;
    k.box(6, 7, 7, BR, [tx, yb, 0]); contorno(k, [[tx - 3, -3.5], [tx + 3, -3.5], [tx + 3, 3.5], [tx - 3, 3.5]], yb + 6.6, 0.55, 0.55);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(0.6, 6.6, 0.6, PAL.lioz, [tx + s * 2.95, yb, t * 3.45]);
    for (const [px, pz, yaw] of [[tx + 3.05, 0, Math.PI / 2], [tx, 3.55, 0], [tx, -3.55, Math.PI]] as const) { relogio(k, px, yb + 4.1, pz, 1.7, yaw); }
    k.box(4.4, 4, 4.8, BR, [tx, yb + 7.1, 0]);
    for (let f = 0; f < 4; f++) k.at({ p: [tx, yb + 7.5, 0], r: [0, (f * Math.PI) / 2, 0] }, () => { const d = f % 2 ? 2.22 : 2.42; k.extrude(arch(1.6, 2.7), 0.1, '#17161f', { p: [0, 0, d] }); k.extrude(arch(2.1, 2.95), 0.25, PAL.lioz, { p: [0, 0, d + 0.02] }, { holes: [arch(1.6, 2.7)] }); k.lathe([[0.5, 0], [0.35, 0.3], [0.26, 0.9], [0, 1]], '#b8903c', [0, 1, d + 0.15], { seg: 8, metal: 0.8, rough: 0.35 }); });
    contorno(k, [[tx - 2.2, -2.4], [tx + 2.2, -2.4], [tx + 2.2, 2.4], [tx - 2.2, 2.4]], yb + 11, 0.5, 0.45);
    k.lathe([[2.5, 0], [2.6, 0.7], [2.1, 1.8], [1.1, 2.5], [0.4, 3], [0.15, 3.8], [0, 3.9]], '#2f67b0', [tx, yb + 11.5, 0], { seg: 12, rough: 0.25 });
    k.sphere(0.3, PAL.ouro, [tx, yb + 15.6, 0], { seg: 8, metal: 0.9, rough: 0.25 }); k.box(0.1, 1.4, 0.1, PAL.ouro, [tx, yb + 15.6, 0], { metal: 0.9 }); k.box(0.7, 0.45, 0.08, PAL.ouro, [tx + 0.4, yb + 16.5, 0], { metal: 0.9 });
    escadaria(k, { x: X + 0.1, z: 0, yaw: Math.PI / 2, y0: Math.min(y0, height(X + 3, 0)) - 0.1, y1: y0 + 0.1, w: 33, prof: 1.4 });
    group.add(k.mesh());
    const pont = ponteiros(1.7); pont.obj.position.set(tx + 3.2, yb + 4.1, 0); pont.obj.rotation.y = Math.PI / 2; group.add(pont.obj);
    const sul = ponteiros(1.7); sul.obj.position.set(tx, yb + 4.1, 3.7); group.add(sul.obj);
    const fl = [-9, 9].map((z) => { const m = new Kit(); m.cyl(0.1, 0.06, 5, PAL.ferro); const mm = m.mesh(); mm.position.set(X - 0.5, yb, z); const f = bandeira(2.6, 1.6); f.obj.position.set(X - 0.5, yb + 5, z); group.add(mm, f.obj); return f; });
    return { group, segs: 'poly', update(t) { pont.update(t); sul.update(t); fl.forEach((f, i) => f.update(t + i)); } };
  },
};
