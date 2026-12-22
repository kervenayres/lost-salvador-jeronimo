import * as THREE from 'three';
import { Kit, PAL, arch } from '../kit';
import type { LandmarkBuilder } from '../../core/types';
import { plantaLocal, segsDe, runas, rachadura, cornija } from './pecas';

const CREME = '#eee4cb', BRANCO = '#f8f4e8', SOMBRA = '#cdbf9f', VID = '#2b4c6b', FER = '#3a3f49';
export const landmarks: Record<string, LandmarkBuilder> = {
  elevador_lacerda(info, height) {
    const k = new Kit(), group = new THREE.Group();
    // eixo da passarela: da torre até a Praça Tomé de Souza, na Cidade Alta
    const px = -7.4, pz = -87.8, L = Math.hypot(px, pz), yaw = Math.atan2(-px, -pz), dir = [px / L, pz / L];
    const alto = height(px, pz), deck = alto > 20 ? alto + 8 : 62, topo = Math.max(72, deck + 9);
    const fin = (x: number, z: number, y0: number, h: number, w = 1.1) => { k.box(w, h, w, BRANCO, [x, y0, z]); k.box(w * 0.7, 0.9, w * 0.7, BRANCO, [x, y0 + h, z]); k.box(w * 0.35, 0.9, w * 0.35, SOMBRA, [x, y0 + h + 0.9, z]); };
    /** faixa vertical envidraçada com moldura e travessas */
    const faixa = (x: number, z: number, y0: number, h: number, w: number) => {
      k.box(w, h, 0.12, VID, [x, y0, z], { rough: 0.18, metal: 0.4 });
      for (let y = y0; y <= y0 + h; y += 3.2) k.box(w + 0.1, 0.18, 0.22, BRANCO, [x, y, z]);
      for (const s of [-1, 0, 1]) k.box(s ? 0.3 : 0.1, h, s ? 0.4 : 0.22, BRANCO, [x + (s * w) / 2, y0, z]);
    };
    // ---- torre da frente
    k.box(9.6, 6.5, 9, SOMBRA, [0, -1, 0], { ao: 0.3 }); cornija(k, 9.6, 5.5, { z: 4.3, sal: 0.55, alt: 0.7 });
    k.box(10, 0.45, 2.4, BRANCO, [0, 4.3, 5.2]); // marquise
    for (const s of [-1, 0, 1]) { k.extrude(arch(2.2, 3.7), 0.15, '#1b2430', { p: [s * 2.8, 0, 4.55] }, { glow: s ? 0 : 0.05 }); k.extrude(arch(2.7, 3.95), 0.25, BRANCO, { p: [s * 2.8, 0, 4.6] }, { holes: [arch(2.2, 3.7)] }); }
    k.box(7.6, deck - 5.5, 7, CREME, [0, 5.5, 0], { ao: 0.12 });
    for (let f = 0; f < 4; f++) k.at({ r: [0, (f * Math.PI) / 2, 0] }, () => { const a = f % 2 ? 3.8 : 3.5, b = f % 2 ? 3.5 : 3.8; faixa(0, a + 0.02, 8, deck - 14, 2.3); for (const s of [-1, 1]) { k.box(0.8, deck - 3.5, 0.55, BRANCO, [s * (b - 0.5), 5.5, a]); k.box(0.32, deck - 9, 0.3, SOMBRA, [s * 1.85, 8, a]); } k.box(2.8, 1.4, 0.4, BRANCO, [0, deck - 5.6, a]); k.box(1.7, 0.7, 0.55, BRANCO, [0, deck - 4.4, a]); });
    for (let y = 20; y < deck - 8; y += 14) k.box(8.1, 0.5, 7.5, BRANCO, [0, y, 0]);
    // cabeça art déco, avançada para a baía
    k.box(9, 1, 10.4, BRANCO, [0, deck - 2.4, 0.9]); k.box(8.4, topo - deck - 2.4, 9.6, CREME, [0, deck - 1.4, 0.9]);
    for (let x = -3; x <= 3; x += 1.5) { faixa(x, 5.75, deck + 0.3, 4.4, 0.85); for (const s of [-1, 1]) k.at({ r: [0, (s * Math.PI) / 2, 0] }, () => k.box(0.85, 4.4, 0.12, VID, [-s * (x + 0.9), deck + 0.3, 4.22], { rough: 0.2, metal: 0.4 })); }
    for (const x of [-3.75, -2.25, -0.75, 0.75, 2.25, 3.75]) k.box(0.34, topo - deck - 1.6, 0.4, BRANCO, [x, deck - 1.4, 5.75]);
    const t0 = topo - 3.8; k.box(9.2, 0.8, 10.6, BRANCO, [0, t0, 0.9]); k.box(7.2, 1.7, 8.2, CREME, [0, t0 + 0.8, 0.9]); k.box(7.6, 0.4, 8.6, BRANCO, [0, t0 + 2.5, 0.9]); k.box(4.8, 1.2, 5.4, CREME, [0, t0 + 2.9, 0.9]); k.box(5.2, 0.35, 5.8, BRANCO, [0, t0 + 4.1, 0.9]);
    for (const x of [-4.1, 4.1]) for (const z of [-3.9, 5.7]) fin(x, z, deck - 1.4, topo - deck - 0.6);
    for (const x of [-2.6, 0, 2.6]) k.box(0.45, 2.8, 0.5, BRANCO, [x, t0 + 0.8, 5.1]);
    k.cyl(0.14, 0.05, 6, FER, [0, t0 + 4.4, 0.9], { metal: 0.7 }); k.sphere(0.35, PAL.runa, [0, t0 + 10.5, 0.9], { seg: 8, glow: 0.8 });
    runas(k, 0, 5.75, 5.0, 7); runas(k, 0, deck - 1.25, 5.75, 9); rachadura(k, -2.9, 6, 3.56, 9); rachadura(k, 3.86, 1, 1.5, 4.5, Math.PI / 2);
    // ---- passarela e torre de trás (no eixo da praça)
    k.at({ r: [0, yaw, 0] }, () => { // -z local = rumo à praça
      const ini = 3.6, comp = L - ini, zc = -(ini + comp / 2);
      k.box(6, 0.7, comp, SOMBRA, [0, deck - 1.2, zc]); k.box(5.4, 3.9, comp, CREME, [0, deck - 0.5, zc]);
      k.box(6.3, 0.45, comp, BRANCO, [0, deck - 0.6, zc]); k.box(6.3, 0.55, comp, BRANCO, [0, deck + 3.4, zc]); k.box(4.4, 0.6, comp, SOMBRA, [0, deck + 3.95, zc]); k.box(1.4, 0.4, comp, BRANCO, [0, deck + 4.55, zc]);
      for (let d = ini + 1.5; d < L - 4; d += 2.4) for (const s of [-1, 1]) { k.box(0.1, 2.1, 1.5, VID, [s * 2.72, deck + 0.6, -d], { rough: 0.2, metal: 0.4 }); k.box(0.3, 3.9, 0.45, BRANCO, [s * 2.75, deck - 0.5, -d - 1.2]); k.box(0.16, 0.14, 1.7, BRANCO, [s * 2.76, deck + 1.7, -d]); }
      for (let d = 12; d < L - 8; d += 9) { for (const s of [-1, 1]) k.box(0.1, 0.12, 2.4, PAL.runa, [s * 3.02, deck - 1, -d], { glow: 0.5 }); k.box(5.6, 0.5, 0.8, BRANCO, [0, deck + 4.4, -d]); }
      // pilar de trás: fica junto à encosta
      const d2 = 30, g2 = height(dir[0] * d2, dir[1] * d2);
      const g3 = g2 + 7; k.box(6.4, deck - g3, 5.6, CREME, [0, g3, -d2]); k.box(7, 0.6, 6.2, BRANCO, [0, g3 - 0.3, -d2]); // vão para a Ladeira da Montanha
      for (const s of [-1, 1]) for (const t of [-1, 1]) { k.box(0.9, deck - g3, 0.9, BRANCO, [s * 3, g3, -d2 + t * 2.6]); k.box(1.2, g3 - g2 + 5, 1.2, CREME, [s * 2.8, g2 - 5, -d2 + t * 2.5], { ao: 0.4 }); fin(s * 3, -d2 + t * 2.6, deck, 6, 0.9); }
      for (let f = 0; f < 4; f++) k.at({ p: [0, 0, -d2], r: [0, (f * Math.PI) / 2, 0] }, () => faixa(0, (f % 2 ? 3.2 : 2.8) + 0.03, g3 + 2, Math.max(4, deck - g3 - 5), 1.8));
      k.box(7.4, 0.7, 6.6, BRANCO, [0, deck - 1.9, -d2]);
      // estação superior na Praça Tomé de Souza
      const base = height(px, pz) - 6;
      const vao = Math.max(...[-4, 0, 4].map((z) => height((-L + z) * Math.sin(yaw), (-L + z) * Math.cos(yaw)))) + 6.2; // a ladeira passa por baixo
      k.box(13, deck + 4.6 - vao, 9, CREME, [0, vao, -L]); k.box(13.5, 0.7, 9.4, BRANCO, [0, vao - 0.35, -L]); k.box(13.8, 0.8, 9.8, BRANCO, [0, deck + 4.6, -L]); k.box(8, 1.8, 7, CREME, [0, deck + 5.4, -L]); k.box(8.6, 0.4, 7.6, BRANCO, [0, deck + 7.2, -L]);
      for (const x of [-6.3, -3.2, 3.2, 6.3]) for (const z of [-4.5, 4.5]) { k.box(0.7, deck + 6 - vao, 0.5, BRANCO, [x, vao, -L + z]); k.box(1.3, vao - base, 1.3, CREME, [x, base, -L + z * 0.88], { ao: 0.4 }); }
      k.at({ p: [0, alto, -L - 4.55], r: [0, Math.PI, 0] }, () => { for (const x of [-4.6, 0, 4.6]) { k.extrude(arch(2.6, 4.4), 0.15, '#16202c', { p: [x, 0, 0] }); k.extrude(arch(3.1, 4.65), 0.3, BRANCO, { p: [x, 0, 0.05] }, { holes: [arch(2.6, 4.4)] }); } k.box(12, 0.4, 2, BRANCO, [0, 5.1, 0.8]); runas(k, 0, 5.7, 0.2, 8); });
    });
    group.add(k.mesh());
    // cabines acesas subindo e descendo na frente
    const cab = (x: number) => { const c = new Kit(); c.box(1.05, 2.8, 0.7, '#ffcf73', [0, 0, 0], { glow: 0.45 }); c.box(1.2, 0.25, 0.85, FER, [0, -0.25, 0]); c.box(1.2, 0.25, 0.85, FER, [0, 2.8, 0]); c.box(0.1, 2.8, 0.75, FER, [0, 0, 0]); const m = c.mesh(); m.position.set(x, 8, 3.9); group.add(m); return m; };
    const a = cab(-0.6), b = cab(0.6);
    const poly = plantaLocal(info), c = Math.cos(yaw), s = Math.sin(yaw), W = (x: number, z: number): [number, number] => [x * c + z * s, -x * s + z * c];
    const segs = segsDe(poly);
    // vão livre: a Ladeira da Montanha passa por baixo da passarela, só os pilares barram
    const circles = [-6.3, -3.2, 3.2, 6.3].flatMap((x) => [-L - 4, -L + 4].flatMap((z) => [...W(x, z), 0.85])).concat([-2.8, 2.8].flatMap((x) => [-32.5, -27.5].flatMap((z) => [...W(x, z), 0.75])));
    return { group, segs, circles, update(t) { const f = 0.5 - 0.5 * Math.cos(t * 0.22); a.position.y = 8 + f * (deck - 17); b.position.y = 8 + (1 - f) * (deck - 17); } };
  },
};
