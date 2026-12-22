/** Cidade Baixa: Igreja do Bonfim (Colina Sagrada), Monte Serrat (forte e capela). */
import * as THREE from 'three';
import { Kit, PAL, arch } from '../kit';
import type { LandmarkBuilder } from '../../core/types';
import { Pt, TRIM, segsDe, janela, porta, pilastra, cornija, frontao, torreSineira, telhado, balaustrada, escadaria } from './pecas';
import { forte, palmeira, malhaPlanta, faixaAltura } from './orla_comum';

const FITAS = ['#e8334f', '#ffd21f', '#2f8fe0', '#2fb56a', '#ff7ab8', '#ffffff', '#ff8a2a', '#9a5cd6'];
const BRANCO = '#f8f3e4';
/** azulejaria: quadriculado azul/branco no plano z (voltado para +z) */
const azulejos = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number) => { for (let x = x0; x < x1 - 0.3; x += 0.55) for (let y = y0; y < y1 - 0.3; y += 0.55) { k.box(0.5, 0.5, 0.04, '#dfe8ef', [x + 0.28, y, z], { rough: 0.25 }); k.box(0.24, 0.24, 0.04, '#2f67b0', [x + 0.28, y + 0.13, z + 0.015], { rough: 0.25 }, [0, 0, 0]); } };

export const landmarks: Record<string, LandmarkBuilder> = {
  igreja_bonfim(info, height) {
    const k = new Kit(), f = new Kit(), group = new THREE.Group();
    const foot: Pt[] = [[-21, -13], [21, -13], [21, 13], [-21, 13]];
    const a = faixaAltura(foot, height), y0 = a.max + 0.5, base = a.min - 2;
    k.box(43, y0 - base, 27, '#cfc4aa', [0, base, 0], { ao: 0.25 });
    // nave e galerias laterais
    const H = 11;
    k.box(34, H, 17, BRANCO, [-4, y0, 0], { ao: 0.1 });
    telhado(k, 34, 17, 4.6, { x: -4.3, y: y0 + H + 0.3, tipo: 'duas', beiral: 0.5 });
    cornija(k, 34, y0 + H - 0.2, { x: -4, z: 8.3 }); cornija(k, 34, y0 + H - 0.2, { x: -4, z: -8.3 });
    for (const s of [-1, 1]) {
      k.box(30, 6, 4.2, BRANCO, [-5.5, y0, s * 10.6]); telhado(k, 30, 4.2, 1.6, { x: -5.5, y: y0 + 6.2, z: s * 10.6, beiral: 0.4 });
      k.at({ p: [-5.5, y0, s * 12.7], r: [0, s > 0 ? 0 : Math.PI, 0] }, () => {
        for (let i = 0; i < 9; i++) { const x = -13.2 + i * 3.3; k.extrude(arch(2.2, 3.9), 0.06, '#2a2632', { p: [x, 0, 0.02] }); k.extrude(arch(2.8, 4.2), 0.3, TRIM, { p: [x, 0, 0.1] }, { holes: [arch(2.2, 3.9)] }); pilastra(k, x + 1.65, 0, 5.8, { w: 0.4, cor: '#e8dcc0' }); }
      });
      k.at({ p: [-4, y0, s * 8.55], r: [0, s > 0 ? 0 : Math.PI, 0] }, () => { for (let i = 0; i < 8; i++) janela(k, { x: -13 + i * 3.7, y: 7.9, w: 1.1, h: 2.1, cor: '#d8b86a' }); });
    }
    // fundos
    k.box(5, H - 2, 13, BRANCO, [-19, y0, 0]); telhado(k, 5, 13, 2.4, { x: -19, y: y0 + H - 1.8 });
    // fachada principal (+x): duas torres e frontão rococó
    for (const s of [-1, 1]) {
      torreSineira(k, { x: 16, z: s * 8.9, y: y0, w: 6.2, h: 19.5, yaw: Math.PI / 2, cor: BRANCO, trim: '#e9d9ab', topo: 'bulbo' });
      k.at({ p: [19.12, y0, s * 8.9], r: [0, Math.PI / 2, 0] }, () => { azulejos(k, -2.2, 2.2, 0.6, 3.4, 0.02); porta(k, { x: 0, y: 0, z: 0.1, w: 1.8, h: 3.6, cor: TRIM, madeira: '#2f5d8a' }); janela(k, { x: 0, y: 5.6, z: 0.05, w: 1.5, h: 2.8, sacada: true, cor: '#d8b86a' }); });
    }
    k.at({ p: [17.6, y0, 0], r: [0, Math.PI / 2, 0] }, () => {
      k.box(11.8, 14, 1.4, BRANCO, [0, 0, -0.4]);
      for (const x of [-5.4, -1.9, 1.9, 5.4]) pilastra(k, x, 0, 13.6, { w: 0.6, z: 0.35, cor: '#e9d9ab' });
      cornija(k, 11.6, 6.3, { z: 0.3, alt: 0.45, sal: 0.45 }); cornija(k, 11.8, 13.6, { z: 0.1, alt: 0.8, sal: 0.8 });
      porta(k, { x: 0, y: 0, z: 0.35, w: 2.6, h: 5.2, madeira: '#2f5d8a' });
      for (const x of [-3.65, 3.65]) { porta(k, { x, y: 0, z: 0.35, w: 1.8, h: 4.2, madeira: '#2f5d8a' }); janela(k, { x, y: 7.8, z: 0.35, w: 1.7, h: 3.4, sacada: true, cor: '#d8b86a' }); }
      janela(k, { x: 0, y: 7.8, z: 0.35, w: 2, h: 3.9, sacada: true, cor: '#d8b86a', vidro: '#5b7fb0' });
      frontao(k, { y: 14.7, z: 0.4, w: 11.8, h: 7.4, cor: BRANCO, trim: '#e9d9ab', cruz: true });
      k.geo(new THREE.TorusGeometry(1.25, 0.14, 5, 20), PAL.ouro, { p: [0, 17.5, 0.55] }, { metal: 0.8, rough: 0.3, glow: 0.15 });
    });
    // adro com gradil coberto de fitas
    const xa = 30, za = 17, fy = y0 - 0.2;
    k.box(xa - 19, fy - base, za * 2, '#d9d0bb', [(xa + 19) / 2, base, 0]);
    for (let x = 20; x < xa; x += 1.6) for (let z = -za + 0.8; z < za; z += 1.6) if ((Math.round(x / 1.6) + Math.round(z / 1.6)) % 2) k.box(1.5, 0.03, 1.5, '#8d877a', [x, fy, z]);
    const gradil = (x0: number, z0: number, x1: number, z1: number, seed: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), yaw = -Math.atan2(z1 - z0, x1 - x0), n = Math.round(len / 0.34);
      for (const g of [k, f]) g.at({ p: [(x0 + x1) / 2, fy, (z0 + z1) / 2], r: [0, yaw, 0] }, () => {
        if (g === k) { k.box(len, 0.12, 0.14, PAL.ferro, [0, 1.55, 0], { metal: 0.6 }); k.box(len, 0.1, 0.12, PAL.ferro, [0, 0.3, 0], { metal: 0.6 }); for (let i = 0; i <= n; i += 2) k.box(0.07, 1.85, 0.07, PAL.ferro, [-len / 2 + (len * i) / n, 0, 0], { metal: 0.6 }); for (let x = -len / 2; x <= len / 2 + 0.01; x += len / Math.max(1, Math.round(len / 4))) { k.box(0.4, 2.1, 0.4, TRIM, [x, 0, 0]); k.sphere(0.24, PAL.ouro, [x, 2.3, 0], { seg: 6, metal: 0.8 }); } return; }
        for (let i = 0; i < len * 5; i++) {
          const x = -len / 2 + i / 5, c = FITAS[(i * 5 + seed) % FITAS.length], alto = i % 3 === 0 ? 0.62 : 1.56, comp = 0.45 + ((i * 7) % 5) * 0.09, lado = i % 2 ? 0.12 : -0.12;
          f.box(0.17, 0.16, 0.2, c, [x, alto - 0.04, 0]);
          for (let j = 0; j < 3; j++) f.box(0.11, comp / 3 + 0.02, 0.025, c, [x + j * 0.03, alto - ((j + 1) * comp) / 3, lado], { sway: 0.05 + j * 0.09 });
        }
      });
    };
    gradil(20, -za, xa, -za, 0); gradil(xa, -za, xa, -5, 3); gradil(xa, 5, xa, za, 5); gradil(20, za, xa, za, 2);
    // portal de entrada com fitas penduradas
    for (const s of [-1, 1]) { k.box(0.8, 3.6, 0.8, TRIM, [xa, fy, s * 5]); k.sphere(0.45, PAL.ouro, [xa, fy + 4, s * 5], { seg: 8, metal: 0.8, rough: 0.3 }); }
    for (let i = 0; i < 46; i++) { const z = -4.6 + i * 0.2, y = fy + 3.5 - Math.sin((i / 45) * Math.PI) * 0.5, c = FITAS[(i * 3) % FITAS.length]; f.box(0.12, 0.12, 0.24, c, [xa, y, z]); for (let j = 0; j < 3; j++) f.box(0.03, 0.28, 0.12, c, [xa, y - (j + 1) * 0.27, z], { sway: 0.06 + j * 0.1 }); }
    escadaria(k, { x: xa, z: 0, yaw: Math.PI / 2, y0: Math.min(fy - 0.6, height(xa + 5, 0)), y1: fy, w: 10, prof: 5 });
    for (const [x, z] of [[33, -12], [33, 12], [33, -21], [33, 21], [20, -21], [20, 21], [6, -20], [6, 20], [-10, -20], [-10, 20]]) palmeira(k, f, x, height(x, z), z, 14);
    // cruzeiro de luz no alto
    k.box(0.14, 2.2, 0.14, PAL.ouro, [-19, y0 + H + 1, 0], { metal: 0.8, glow: 0.2 }); k.box(0.14, 0.14, 1.2, PAL.ouro, [-19, y0 + H + 2.5, 0], { metal: 0.8, glow: 0.2 });
    group.add(k.mesh(), malhaPlanta(f));
    return { group, segs: segsDe([[-21.5, -13.5], [19, -13.5], [19, -17], [30.3, -17], [30.3, -5], [35, -5], [35, 5], [30.3, 5], [30.3, 17], [19, 17], [19, 13.5], [-21.5, 13.5]]) };
  },

  forte_monte_serrat(info, height) {
    // planta hexagonal com torreões nas pontas
    const pts: Pt[] = [[8, 15], [-7, 15], [-15, 1], [-8, -13], [7, -14], [15, 2]];
    const H = 5.2;
    return forte(info, height, { pts, h: H, esp: 2, talude: 1.1, porta: [0, -1], guaritas: 0, canhoes: 6, casa: [0, 0, 11, 9], cor: '#f6f1e2', flag: [-5, 8],
      extra(k, y) {
        for (const [x, z] of pts) {
          k.cyl(3.1, 2.7, H + 9, '#f8f4e8', [x, y - H - 7, z], { seg: 16 }); k.cyl(3, 3, 0.35, '#d8cfb8', [x, y + 0.2, z], { seg: 16 }); k.cyl(3.05, 3.05, 0.3, TRIM, [x, y + 2, z], { seg: 16 });
          for (let i = 0; i < 6; i++) k.at({ p: [x, y + 0.7, z], r: [0, i * 1.047, 0] }, () => k.box(0.35, 0.8, 0.1, '#17161f', [0, 0, 2.72]));
          k.lathe([[2.9, 0], [2.7, 0.6], [2.1, 1.25], [1.1, 1.75], [0.3, 1.95], [0.15, 2.4], [0, 2.45]], '#e9e2cf', [x, y + 2.3, z], { seg: 16 }); k.sphere(0.25, PAL.ouro, [x, y + 4.9, z], { seg: 8, metal: 0.8 });
        }
      } });
  },

  igreja_monte_serrat(info, height) {
    const k = new Kit(), f = new Kit(), group = new THREE.Group();
    const a = faixaAltura([[-16, -10], [16, -10], [16, 11], [-16, 11]], height), y0 = Math.max(height(-17, 3), height(-6, 0)) + 0.2, base = a.min - 1.5;
    k.box(29, y0 - base, 19, '#bdb29a', [0, base, 0], { ao: 0.25 });
    // capela (frente -x)
    k.box(15, 6.4, 10, BRANCO, [-4, y0, 2], { ao: 0.1 }); telhado(k, 15, 10, 3.2, { x: -4, y: y0 + 6.6, z: 2, tipo: 'duas', beiral: 0.45 });
    k.at({ p: [-11.6, y0, 2], r: [0, -Math.PI / 2, 0] }, () => {
      k.box(10.2, 7, 0.5, BRANCO, [0, 0, 0]); azulejos(k, -4.8, 4.8, 0.1, 1.8, 0.27);
      for (const x of [-4.9, 4.9]) pilastra(k, x, 0, 7, { w: 0.55, z: 0.25, cor: '#d8b86a' });
      porta(k, { x: 0, y: 0, z: 0.35, w: 2.2, h: 3.8, madeira: '#2f67b0' }); for (const x of [-2.8, 2.8]) janela(k, { x, y: 3.4, z: 0.25, w: 1.1, h: 1.9, cor: '#d8b86a' });
      frontao(k, { y: 7.3, z: 0.2, w: 10.2, h: 4.2, cor: BRANCO, trim: '#e3cf95', cruz: true });
    });
    for (const s of [-1, 1]) k.at({ p: [-4, y0, 2 + s * 5], r: [0, s > 0 ? 0 : Math.PI, 0] }, () => { azulejos(k, -7.3, 7.3, 0.1, 1.2, 0.03); for (const x of [-4.5, 0, 4.5]) janela(k, { x, y: 2.4, w: 1, h: 1.8, cor: '#3f6f9c' }); });
    torreSineira(k, { x: -8.8, z: -4.9, y: y0, w: 3.6, h: 9.5, yaw: -Math.PI / 2, cor: BRANCO, topo: 'piramide' });
    // mosteiro anexo
    k.box(12, 5.4, 18, '#f3ebd6', [9, y0, 0]); telhado(k, 18, 12, 3, { x: 9, y: y0 + 5.6, z: 0, yaw: Math.PI / 2 });
    for (const [yaw, x, z, len] of [[Math.PI / 2, 15, 0, 18], [0, 9, 9, 12], [Math.PI, 9, -9, 12]] as const) k.at({ p: [x, y0, z], r: [0, yaw, 0] }, () => { for (let u = -len / 2 + 2; u < len / 2 - 1; u += 3.2) janela(k, { x: u, y: 1.6, w: 1.1, h: 2, arco: false, cor: '#3f6f9c' }); });
    balaustrada(k, -14.3, -9, -14.3, -1, y0); balaustrada(k, -14.3, 5, -14.3, 9, y0);
    escadaria(k, { x: -14.4, z: 2, yaw: -Math.PI / 2, y0: Math.min(y0 - 0.5, height(-17, 2)), y1: y0, w: 6, prof: 2 });
    for (const [x, z] of [[-13, -8], [-13, 10]]) palmeira(k, f, x, y0, z, 9);
    group.add(k.mesh(), malhaPlanta(f));
    return { group, segs: segsDe([[-14.5, -9.5], [15.2, -9.5], [15.2, 9.5], [-14.5, 9.5]]) };
  },
};
