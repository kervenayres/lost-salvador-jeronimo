/** Barra: Farol (Forte de Santo Antônio), Edifício Oceania, fortes de Santa Maria e São Diogo. */
import * as THREE from 'three';
import { Kit, PAL } from '../kit';
import type { LandmarkBuilder } from '../../core/types';
import { Pt, TRIM, VIDRO, aoLongo, contorno, segsDe, janela, porta, telhado, balaustrada, runas, rachadura } from './pecas';
import { forte } from './orla_comum';

export const landmarks: Record<string, LandmarkBuilder> = {
  farol_barra(info, height) {
    // estrela irregular em torno da planta real; portão em +z (terra)
    const pts: Pt[] = [[-27, 22], [-9, 16], [6, 23], [14, 6], [27, -3], [25, -17], [13, -22], [-3, -13], [-24, -16], [-19, 2]];
    const FX = -10, FZ = 3;
    const res = forte(info, height, {
      pts, h: 4.6, esp: 2.2, talude: 1.6, porta: [0, 1], guaritas: 5, canhoes: 5, casa: [5, 2, 13, 9, -0.55], flag: [18, -12], cor: '#f1e8d0',
      extra(k, y, group) {
        // casa anexa do museu
        k.at({ p: [-4, y, -7], r: [0, 0.3, 0] }, () => { k.box(9, 2.8, 5, '#f5efdd'); for (const x of [-3, 0, 3]) janela(k, { x, y: 0.7, z: 2.5, w: 0.9, h: 1.5, cor: '#3f6f9c' }); telhado(k, 9, 5, 1.6, { y: 2.95, tipo: 'duas', beiral: 0.35 }); });
        // base octogonal e torre listrada (22 m)
        k.at({ p: [FX, y, FZ] }, () => {
          k.cyl(4.6, 4.4, 1, '#d9d0bb', [0, 0, 0], { seg: 8 }); k.cyl(4, 3.8, 2.4, '#f4efe2', [0, 1, 0], { seg: 8, flat: true }); k.cyl(4.35, 4.35, 0.35, TRIM, [0, 3.4, 0], { seg: 8 });
          porta(k, { x: 0, y: 0, z: 4, w: 1.5, h: 2.7 });
          const y1 = 3.75, H = 15, r0 = 3.4, r1 = 2.2, N = 6, raio = (h: number) => r0 + (r1 - r0) * (h / H);
          for (let i = 0; i < N; i++) { const h = (H / N) * i; k.cyl(raio(h), raio(h + H / N), H / N, i % 2 ? '#f7f4ea' : '#1d1e24', [0, y1 + h, 0], { seg: 24, rough: 0.6 }); }
          for (const [h, a] of [[3.6, 0], [8.6, 1.6], [8.6, -1.6], [13.6, 0]]) k.at({ r: [0, a, 0] }, () => janela(k, { x: 0, y: y1 + h - 0.6, z: raio(h) - 0.05, w: 0.6, h: 1.1 }));
          const t = y1 + H; // 18.75
          k.cyl(2.2, 3, 0.5, TRIM, [0, t - 0.1, 0], { seg: 24 }); k.cyl(3, 3, 0.25, '#2a2d33', [0, t + 0.4, 0], { seg: 24 });
          for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; k.box(0.09, 0.9, 0.09, PAL.ferro, [Math.sin(a) * 2.85, t + 0.65, Math.cos(a) * 2.85], { metal: 0.6 }); }
          k.geo(new THREE.TorusGeometry(2.85, 0.08, 4, 24), PAL.ferro, { p: [0, t + 1.55, 0], r: [Math.PI / 2, 0, 0] }, { metal: 0.6 });
          k.cyl(1.7, 1.7, 0.5, '#f7f4ea', [0, t + 0.65, 0], { seg: 12 });
          k.cyl(1.45, 1.45, 1.9, '#ffe9a0', [0, t + 1.15, 0], { seg: 12, glow: 0.55, rough: 0.2 });
          for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.box(0.1, 1.9, 0.1, PAL.ferro, [Math.sin(a) * 1.5, t + 1.15, Math.cos(a) * 1.5], { metal: 0.7 }); }
          k.cyl(1.95, 1.95, 0.2, '#23252c', [0, t + 3.05, 0], { seg: 16 }); k.lathe([[1.8, 0], [1.55, 0.6], [1, 1.05], [0.35, 1.3], [0.2, 1.6], [0, 1.65]], '#b8332c', [0, t + 3.25, 0], { seg: 16, rough: 0.35, metal: 0.3 });
          k.box(0.08, 1.5, 0.08, PAL.ouro, [0, t + 4.8, 0], { metal: 0.9 }); k.sphere(0.2, PAL.ouro, [0, t + 5.2, 0], { seg: 8, metal: 0.9 });
          runas(k, 0, 1.6, 3.95, 3, Math.PI / 2); rachadura(k, 3.9, 0.3, 0, 3, Math.PI / 2);
        });
        // facho giratório
        const feixe = new THREE.Group(); feixe.position.set(FX, y + 3.75 + 15 + 2.1, FZ);
        const mat = new THREE.MeshBasicMaterial({ color: '#ffe6a8', transparent: true, opacity: 0.13, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
        for (const s of [0, Math.PI]) { const g = new THREE.ConeGeometry(3, 40, 16, 8, true); g.translate(0, -20, 0); const gp = g.attributes.position, cl: number[] = []; for (let i = 0; i < gp.count; i++) { const v = Math.max(0, 1 + gp.getY(i) / 40) ** 1.6; cl.push(v, v, v); } g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, mat); m.rotation.y = s; m.castShadow = false; feixe.add(m); }
        group.add(feixe);
        return (t: number) => { feixe.rotation.y = t * 0.55; };
      },
    });
    return res;
  },

  forte_santa_maria(info, height) {
    return forte(info, height, { h: 3.6, esp: 1.8, talude: 1, porta: [-1, 0], guaritas: 3, canhoes: 5, casa: [-4, 0, 7, 8], cor: '#f4efe0' });
  },
  forte_sao_diogo(info, height) {
    return forte(info, height, { h: 3.8, esp: 1.8, talude: 1.2, porta: [0.5, 0.86], guaritas: 3, canhoes: 6, casa: [-14, 3, 14, 9, 0.35], cor: '#f4efe0',
      extra(k, y) { k.at({ p: [10, y, -4], r: [0, -1.1, 0] }, () => { k.box(9, 3, 7, '#f5efdd'); for (const x of [-3, 0, 3]) janela(k, { x, y: 0.8, z: 3.5, w: 0.9, h: 1.5 }); telhado(k, 9, 7, 2, { y: 3.15 }); }); } });
  },

  edificio_oceania(info, height) {
    const k = new Kit(), group = new THREE.Group();
    const y0 = Math.max(height(0, 15), height(0, 0)), base = Math.min(height(-17, 15), height(17, -15), height(0, 0)) - 1.5;
    // planta com cantos curvos generosos voltados para o mar (+z)
    const plan = (d: number): Pt[] => {
      const W = 17.2 + d, D = 14.9 + d, R = 11 + d, p: Pt[] = [[-W, -D], [W, -D]];
      for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; p.push([W - R + Math.cos(a) * R, D - R + Math.sin(a) * R]); }
      for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + (i / 8) * Math.PI / 2; p.push([-W + R + Math.cos(a) * R, D - R + Math.sin(a) * R]); }
      return p;
    };
    const P = plan(0), creme = '#f0e2bd', faixa = '#b9663f', AF = 3.1;
    k.prism(P, y0 + 4.6 - base, '#8f8675', base);
    aoLongo(P, 3.6, (at, i) => k.at(at, () => { k.box(2.7, 3, 0.12, i % 4 ? VIDRO : '#ffcf7a', [0, y0 + 0.2, 0.04], { rough: 0.2, glow: i % 4 ? 0 : 0.3 }); k.box(0.45, 4.2, 0.4, '#d8cdb2', [1.75, y0, 0.1]); }));
    contorno(k, plan(0.9), y0 + 3.7, 0.35, 0.5, TRIM);
    const y1 = y0 + 4.6, N = 10;
    k.prism(P, N * AF, creme, y1);
    for (let f = 0; f < N; f++) {
      const y = y1 + f * AF;
      contorno(k, P, y - 0.1, 0.5, 0.38, f % 3 === 0 ? faixa : TRIM);
      aoLongo(P, 3.1, (at, i) => k.at(at, () => { k.box(1.9, 1.75, 0.1, (i + f * 3) % 11 ? VIDRO : '#ffd58a', [0, y + 0.8, 0.02], { rough: 0.2, metal: 0.3, glow: (i + f * 3) % 11 ? 0 : 0.35 }); k.box(2.2, 0.14, 0.34, TRIM, [0, y + 0.68, 0.1]); k.box(0.07, 1.75, 0.06, TRIM, [0, y + 0.8, 0.09]); }));
    }
    const top = y1 + N * AF;
    contorno(k, P, top - 0.2, 0.6, 0.8, TRIM); contorno(k, plan(-0.3), top + 0.4, 1, 0.22, creme);
    // pilastras verticais art déco no meio da fachada
    for (const x of [-4.4, -1.5, 1.5, 4.4]) { k.box(0.55, N * AF + 3.4 - Math.abs(x) * 0.5, 0.6, faixa, [x, y1, 15.05]); k.box(0.8, 0.5, 0.85, TRIM, [x, y1 + N * AF + 3.4 - Math.abs(x) * 0.5, 15.05]); }
    // terraço e cobertura escalonada
    k.prism(plan(-0.6), 0.2, '#c9a884', top);
    k.prism(plan(-5), 3.4, creme, top + 0.2); contorno(k, plan(-5), top + 3.4, 0.4, 0.5, TRIM);
    aoLongo(plan(-5), 3.2, (at) => k.at(at, () => janela(k, { x: 0, y: top + 0.9, w: 1.2, h: 2 })));
    k.box(11, 3, 9, creme, [0, top + 3.6, -3]); k.box(12, 0.4, 10, faixa, [0, top + 6.6, -3]); k.box(5, 1.8, 5, creme, [0, top + 7, -3]); k.cyl(0.2, 0.08, 6, PAL.ferro, [0, top + 8.8, -3]);
    for (const [x, z] of [[-11, -10], [11, -10]]) { k.cyl(2, 2, 2.2, '#8f8675', [x, top + 0.2, z], { seg: 12 }); k.cyl(2.3, 0.1, 0.8, '#7a6f60', [x, top + 2.4, z], { seg: 12 }); }
    balaustrada(k, -16, -14.3, 16, -14.3, top + 0.4);
    // marquise e entrada
    k.box(12, 0.45, 3, faixa, [0, y0 + 3.9, 16]); porta(k, { x: 0, y: y0, z: 15.1, w: 3.2, h: 3.6, arco: false }); runas(k, 0, y0 + 4.2, 17.55, 4);
    group.add(k.mesh());
    return { group, segs: segsDe(plan(0.2)) };
  },
};
