/** Campo Grande / Vitória / Nazaré: Teatro Castro Alves, Fonte Nova, Palácio da Aclamação, Igreja da Vitória. */
import * as THREE from 'three';
import { Kit, PAL } from '../kit';
import type { LandmarkBuilder } from '../../core/types';
import { Pt, TRIM, VIDRO, plantaLocal, segsDe, janela, porta, pilastra, cornija, frontao, torreSineira, telhado, balaustrada, escadaria, runas } from './pecas';
import { faixaAltura, palmeira, malhaPlanta } from './orla_comum';

const quad = (k: Kit, a: number[], b: number[], c: number[], d: number[], cor: string, rough = 0.85) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c], 3)); g.computeVertexNormals(); k.geo(g, cor, {}, { rough });
};

export const landmarks: Record<string, LandmarkBuilder> = {
  teatro_castro_alves(info, height) {
    const k = new Kit(), group = new THREE.Group(), pts = plantaLocal(info);
    const a = faixaAltura(pts, height), y0 = Math.max(height(44, 0), height(30, 0)), base = a.min - 1.5, concreto = '#cdc8bc';
    k.prism(pts, y0 - base + 0.3, '#9d978a', base, { ao: 0.3 });
    // grande volume inclinado (perfil x-y), sobe em balanço em direção à praça
    const perfil: Pt[] = [[-42, 0], [2, 0], [36, 17], [38, 20], [-18, 27], [-42, 19]];
    k.extrude(perfil, 50, concreto, { p: [0, y0 + 3, -3] }, { rough: 0.9 });
    k.box(44, 3, 46, '#8d887d', [-20, y0, -3]);
    // nervuras da cobertura e das faces
    for (let z = -27; z <= 21; z += 4) { for (const [p, q] of [[perfil[3], perfil[4]], [perfil[4], perfil[5]]]) { const dx = q[0] - p[0], dy = q[1] - p[1]; k.box(Math.hypot(dx, dy), 0.45, 0.7, '#e8e4da', [(p[0] + q[0]) / 2, y0 + 3 + (p[1] + q[1]) / 2, z], {}, [0, 0, Math.atan2(dy, dx) + Math.PI]); } }
    // empenas laterais com grande triângulo envidraçado + claraboia na ponta da cobertura
    for (const z of [-28.15, 22.15]) { k.extrude([[-6, 4], [31, 18.5], [-6, 24.5]], 0.25, '#2f5578', { p: [0, y0 + 3, z] }, { rough: 0.12, metal: 0.55 }); for (let x = -2; x < 30; x += 4) { const lo = 4 + (x + 6) * 0.39, hi = 24.5 - (x + 6) * 0.162; k.box(0.3, hi - lo, 0.4, '#e8e4da', [x, y0 + 3 + lo, z]); } }
    for (let z = -26; z < 20; z += 3.4) k.box(15, 0.3, 2.7, '#3d6688', [27, y0 + 3 + 21.2, z + 1.5], { rough: 0.12, metal: 0.55 }, [0, 0, -0.124]);
    // face frontal inclinada em vidro
    for (let z = -26; z < 20; z += 3) { const dx = 32, dy = 16, L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx); k.box(L, 0.2, 2.7, (z + 26) % 9 ? '#2b4a68' : '#3d6688', [19.2, y0 + 3 + 8.3, z + 1.5], { rough: 0.12, metal: 0.55 }, [0, 0, ang]); k.box(L, 0.45, 0.25, '#e8e4da', [19.3, y0 + 3 + 8.3, z], {}, [0, 0, ang]); }
    for (const s of [-1, 1]) for (let x = -36; x < 4; x += 6) k.box(1, 17 + (x + 36) * 0.12, 0.6, '#b8b2a5', [x, y0 + 3, -3 + s * 25.2]);
    // foyer envidraçado e marquise
    for (let z = -26; z <= 18; z += 2.75) { k.box(0.3, 5.4, 2.4, '#ffd99a', [26, y0, z], { glow: 0.22, rough: 0.2 }); k.box(0.5, 5.6, 0.3, '#3a3d44', [26.1, y0, z + 1.37]); }
    k.box(24, 5.4, 44, '#6f6a61', [13.8, y0, -3]); k.box(17, 0.9, 52, '#e8e4da', [30, y0 + 5.4, -3]);
    for (let z = -24; z <= 18; z += 10.5) k.cyl(0.45, 0.45, 5.4, concreto, [35.5, y0, z], { seg: 10 });
    escadaria(k, { x: 37.5, z: -3, yaw: Math.PI / 2, y0: Math.min(y0 - 0.3, height(43, -3)), y1: y0 + 0.3, w: 30, prof: 4 });
    // caixa de palco ao fundo e painel colorido
    k.box(20, 30, 34, '#bcb6a8', [-32, y0, -3]); k.box(21, 0.6, 35, '#e8e4da', [-32, y0 + 30, -3]);
    for (let i = 0; i < 6; i++) k.box(3, 1.4, 2, '#8d887d', [-38 + (i % 3) * 6, y0 + 30.6, -14 + Math.floor(i / 3) * 16]);
    ['#c4432f', '#e0a24a', '#2f67b0', '#3f8a5c', '#e0a24a', '#c4432f'].forEach((c, i) => k.box(3, 4.6, 0.3, c, [-20 + i * 3.6, y0 + 0.3, 22.4 + 0.1]));
    runas(k, 38.6, y0 + 5.6, -3, 6, Math.PI / 2);
    group.add(k.mesh());
    return { group, segs: 'poly' };
  },

  arena_fonte_nova(info, height) {
    const k = new Kit(), group = new THREE.Group(), A = 126, B = 108, N = 80, GAP = 0.3; // abertura da ferradura em -x
    const a0 = Math.PI + GAP, a1 = Math.PI * 3 - GAP;
    const P = (t: number, d: number, y: number) => [Math.cos(t) * (A - d), y, Math.sin(t) * (B - d)];
    const chao = (t: number, d: number) => height(Math.cos(t) * (A - d), Math.sin(t) * (B - d));
    let ymax = -1e9, ymin = 1e9; for (let i = 0; i < 24; i++) for (const d of [0, 45]) { const h = chao((i / 24) * Math.PI * 2, d); ymax = Math.max(ymax, h); ymin = Math.min(ymin, h); }
    const y0 = Math.min(ymax, ymin + 6), base = ymin - 2;
    const cores = ['#2f67b0', '#c4432f', '#e8e4da', '#e0852f'];
    const n = Math.round(N * (a1 - a0) / (Math.PI * 2));
    for (let i = 0; i < n; i++) {
      const t = a0 + ((a1 - a0) * i) / n, u = a0 + ((a1 - a0) * (i + 1)) / n;
      // muro interno do campo
      quad(k, P(t, 38, base), P(u, 38, base), P(u, 38, y0 + 2.4), P(t, 38, y0 + 2.4), '#d9d4c8');
      // arquibancadas em degraus
      for (let j = 0; j < 12; j++) {
        const d = 38 - j * 2.5, d2 = d - 2.5, y = y0 + 2.4 + j * 1.25, c = cores[(Math.floor(i / 5) + (j > 5 ? 1 : 0)) % 4];
        quad(k, P(t, d, y), P(u, d, y), P(u, d2, y), P(t, d2, y), i % 5 === 0 ? '#bcb6a8' : c);
        quad(k, P(t, d2, y), P(u, d2, y), P(u, d2, y + 1.25), P(t, d2, y + 1.25), '#8d877a');
      }
      // fachada externa
      quad(k, P(t, 3, base), P(u, 3, base), P(u, 3, y0 + 20), P(t, 3, y0 + 20), i % 2 ? '#c9c5bb' : '#b4b0a6');
      for (const y of [5, 11]) quad(k, P(t, 2.7, y0 + y), P(u, 2.7, y0 + y), P(u, 2.7, y0 + y + 2.4), P(t, 2.7, y0 + y + 2.4), VIDRO, 0.2);
      for (const y of [8, 14, 20]) quad(k, P(t, 1.6, y0 + y), P(u, 1.6, y0 + y), P(u, 3, y0 + y + 0.5), P(t, 3, y0 + y + 0.5), '#f3efe4');
      // pilares inclinados
      const [px, , pz] = P(t, 1, 0); k.box(1.2, y0 + 24 - base, 1.2, '#eeeae0', [px, base, pz], {}, [0, -t, 0]);
      // cobertura de membrana em gomos
      const m = (t + u) / 2, c0 = i % 2 ? '#f7f6f0' : '#e6e6e2';
      for (const [v, w, yv, yw] of [[t, m, 24, 27], [m, u, 27, 24]]) { quad(k, P(v, -1, y0 + yv), P(w, -1, y0 + yw), P(w, 15, y0 + yw + 4), P(v, 15, y0 + yv + 4), c0, 0.55); quad(k, P(v, 15, y0 + yv + 4), P(w, 15, y0 + yw + 4), P(w, 31, y0 + yv + 1.5), P(v, 31, y0 + yv + 1.5), c0, 0.55); }
      const [bx, , bz] = P(t, 31, 0); k.box(1.6, 0.5, 0.8, '#fff2c0', [bx, y0 + 24.8, bz], { glow: 0.5 }, [0, -t, 0]);
    }
    // cabeceiras da ferradura
    for (const t of [a0, a1]) for (let j = 0; j < 12; j++) { const d = 38 - j * 2.5; quad(k, P(t, d, base), P(t, d - 2.5, base), P(t, d - 2.5, y0 + 3.65 + j * 1.25), P(t, d, y0 + 3.65 + j * 1.25), '#d9d4c8'); }
    // gramado acompanhando o terreno (caminhável)
    const g = (x: number, z: number, h = 0.08) => [x, height(x, z) + h, z];
    for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++) {
      const x = -54 + i * 4.5, z = -35 + j * 5;
      quad(k, g(x, z), g(x + 4.5, z), g(x + 4.5, z + 5), g(x, z + 5), i % 2 ? '#4f9a43' : '#5eac4c');
    }
    const linha = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), m = Math.ceil(L / 4), nx = (-(z1 - z0) / L) * 0.18, nz = ((x1 - x0) / L) * 0.18; for (let i = 0; i < m; i++) { const ax = x0 + ((x1 - x0) * i) / m, az = z0 + ((z1 - z0) * i) / m, bx = x0 + ((x1 - x0) * (i + 1)) / m, bz = z0 + ((z1 - z0) * (i + 1)) / m; quad(k, g(ax + nx, az + nz, 0.13), g(bx + nx, bz + nz, 0.13), g(bx - nx, bz - nz, 0.13), g(ax - nx, az - nz, 0.13), '#f6f6ee'); } };
    const ret = (x0: number, z0: number, x1: number, z1: number) => { linha(x0, z0, x1, z0); linha(x1, z0, x1, z1); linha(x1, z1, x0, z1); linha(x0, z1, x0, z0); };
    ret(-52.5, -34, 52.5, 34); linha(0, -34, 0, 34); ret(-52.5, -20, -36, 20); ret(36, -20, 52.5, 20);
    for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2, u = ((i + 1) / 20) * Math.PI * 2; linha(Math.cos(t) * 9, Math.sin(t) * 9, Math.cos(u) * 9, Math.sin(u) * 9); }
    for (const s of [-1, 1]) { const x = s * 53, y = height(x, 0); for (const z of [-3.7, 3.7]) k.box(0.25, 2.5, 0.25, '#ffffff', [x, y, z]); k.box(0.25, 0.25, 7.6, '#ffffff', [x, y + 2.5, 0]); }
    group.add(k.mesh());
    // colisão: anel interno e externo abertos em -x, fechados nas cabeceiras
    const segs: number[] = [];
    for (const d of [1, 38]) for (let i = 0; i < 48; i++) { const t = a0 + ((a1 - a0) * i) / 48, u = a0 + ((a1 - a0) * (i + 1)) / 48, p = P(t, d, 0), q = P(u, d, 0); segs.push(p[0], p[2], q[0], q[2]); }
    for (const t of [a0, a1]) { const p = P(t, 1, 0), q = P(t, 38, 0); segs.push(p[0], p[2], q[0], q[2]); }
    const circles: number[] = []; for (const s of [-1, 1]) circles.push(s * 53, -3.7, 0.35, s * 53, 3.7, 0.35);
    return { group, segs, circles };
  },

  palacio_aclamacao(info, height) {
    const k = new Kit(), f = new Kit(), group = new THREE.Group(), pts = plantaLocal(info);
    const a = faixaAltura(pts, height), y0 = Math.max(height(0, -10), height(0, 0)) + 0.6, base = a.min - 1.5, H = 10, cor = '#f0d9a4';
    k.box(59.4, y0 - base, 17.2, PAL.pedra, [0, base, 0], { ao: 0.3 });
    k.box(58.6, H, 15.6, cor, [0, y0, 0], { ao: 0.1 });
    for (const [yaw, len, off] of [[Math.PI, 58.6, 7.8], [0, 58.6, 7.8], [Math.PI / 2, 15.6, 29.3], [-Math.PI / 2, 15.6, 29.3]] as const) k.at({ p: [0, y0, 0], r: [0, yaw, 0] }, () => k.at({ p: [0, 0, off] }, () => {
      cornija(k, len, 4.8, { alt: 0.45, sal: 0.35 }); cornija(k, len, H - 0.3, { alt: 0.65, sal: 0.6 });
      const n = Math.floor(len / 3.7); for (let i = 0; i < n; i++) { const x = -len / 2 + (len / n) * (i + 0.5); janela(k, { x, y: 1.2, w: 1.4, h: 2.7 }); janela(k, { x, y: 5.9, w: 1.4, h: 3, sacada: true, arco: i % 2 === 0 }); }
      for (let i = 0; i <= n; i++) pilastra(k, -len / 2 + (len / n) * i * 0.985 + 0.3, 0, H - 0.3, { w: 0.5 });
      balaustrada(k, -len / 2, -0.2, len / 2, -0.2, H + 0.35);
    }));
    telhado(k, 55, 12.6, 3.4, { y: y0 + H + 0.4, beiral: 0 });
    // corpo central (-z) com pórtico
    k.at({ p: [0, y0, -8.2], r: [0, Math.PI, 0] }, () => {
      k.box(15, H + 1.6, 1.4, '#f6e6bd', [0, 0, -0.4]);
      for (const x of [-4.4, 0, 4.4]) { porta(k, { x, y: 0, z: 0.35, w: 2.3, h: 4.3 }); janela(k, { x, y: 5.9, z: 0.35, w: 1.9, h: 3.6 }); }
      for (const x of [-6.6, -2.2, 2.2, 6.6]) { k.cyl(0.42, 0.34, H - 0.8, TRIM, [x, 0, 1.6], { seg: 12 }); k.box(1.1, 0.4, 1.1, TRIM, [x, H - 0.8, 1.6]); }
      k.box(14.8, 0.9, 2.4, TRIM, [0, H - 0.4, 0.9]); frontao(k, { y: H + 1.6, w: 14, h: 3.4, z: 0.3, cor: '#f6e6bd', tipo: 'triangular' });
      escadaria(k, { z: 0.4, y0: Math.min(-0.5, height(0, -12) - y0), y1: 0, w: 14, prof: 2.6 });
      runas(k, 0, H - 0.2, 2.15, 4);
    });
    for (const x of [-26, -16, 16, 26]) palmeira(k, f, x, height(x, -11), -11, 11);
    group.add(k.mesh(), malhaPlanta(f));
    return { group, segs: 'poly' };
  },

  igreja_vitoria(info, height) {
    const k = new Kit(), f = new Kit(), group = new THREE.Group(), pts = plantaLocal(info);
    const a = faixaAltura(pts, height), y0 = Math.max(height(-20, 0), height(0, 0)) + 0.5, base = a.min - 1.5, br = '#f9f6ec', H = 9.5;
    k.prism(pts, y0 - base, PAL.lioz, base, { ao: 0.25 });
    k.box(29, H, 12, br, [-1.5, y0, 0], { ao: 0.1 }); telhado(k, 29, 12, 3.8, { x: -1.5, y: y0 + H + 0.2, tipo: 'duas', beiral: 0.4 });
    for (const s of [-1, 1]) k.at({ p: [-1.5, y0, s * 6], r: [0, s > 0 ? 0 : Math.PI, 0] }, () => { cornija(k, 29, H - 0.3); for (let i = 0; i < 7; i++) janela(k, { x: -12 + i * 4, y: 4.6, w: 1.2, h: 2.6 }); for (let i = 0; i < 8; i++) pilastra(k, -14 + i * 4, 0, H - 0.3, { w: 0.45 }); });
    k.box(5.5, 7, 15.5, br, [15, y0, 0]); telhado(k, 15.5, 5.5, 2.2, { x: 15, y: y0 + 7.2, yaw: Math.PI / 2 });
    // fachada (-x) com uma torre
    k.at({ p: [-16.4, y0, -2], r: [0, -Math.PI / 2, 0] }, () => {
      k.box(10, H + 0.6, 1.2, br, [0, 0, -0.2]);
      for (const x of [-4.7, 4.7]) pilastra(k, x, 0, H + 0.4, { w: 0.6, z: 0.4 });
      cornija(k, 10, H, { z: 0.3, alt: 0.6, sal: 0.6 });
      porta(k, { x: 0, y: 0, z: 0.4, w: 2.4, h: 4.4, madeira: '#35603f' }); for (const x of [-3, 3]) janela(k, { x, y: 1.6, z: 0.4, w: 1, h: 2 }); for (const x of [-2.6, 0, 2.6]) janela(k, { x, y: 5.6, z: 0.4, w: 1.3, h: 2.6, sacada: true });
      frontao(k, { y: H + 0.9, z: 0.2, w: 10, h: 4.4, cor: br, tipo: 'triangular', cruz: true });
    });
    torreSineira(k, { x: -14.6, z: 5.7, y: y0, w: 5.2, h: 16, yaw: -Math.PI / 2, cor: br, topo: 'cupula' });
    escadaria(k, { x: -17.6, z: 0, yaw: -Math.PI / 2, y0: Math.min(y0 - 0.5, height(-20, 0)), y1: y0, w: 14, prof: 2 });
    for (const z of [-10.5, 10.5]) for (const x of [-18, -6]) palmeira(k, f, x, height(x, z), z, 10);
    group.add(k.mesh(), malhaPlanta(f));
    return { group, segs: segsDe([[-17.8, -8.6], [18.3, -8.6], [18.3, 8.6], [-17.8, 8.6]]) };
  },
};
