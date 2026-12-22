import * as THREE from 'three';
import { Kit, PAL, arch } from '../kit';
import type { LandmarkBuilder } from '../../core/types';
import { Pt, plantaLocal, segsDe, contorno, muralha, guarita, canhao, telhadoCone, janela, porta, runas, rachadura, bandeira } from './pecas';

export const landmarks: Record<string, LandmarkBuilder> = {
  forte_sao_marcelo(info, height) {
    const k = new Kit(), group = new THREE.Group(), pts = plantaLocal(info);
    // raio médio da planta e portão voltado para a cidade (leste)
    const R = pts.reduce((a, p) => a + Math.hypot(p[0], p[1]), 0) / pts.length - 2.5;
    const leste = Math.atan2(Math.sin(-info.ang), Math.cos(-info.ang)); // ângulo em x-z local
    const P = (a: number, r: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];
    const vao = 4.2 / R, N = 30, arco: Pt[] = [];
    for (let i = 0; i <= N; i++) arco.push(P(leste + vao + ((Math.PI * 2 - vao * 2) * i) / N, R - 2));
    muralha(k, arco, { h: 5.2, esp: 4, talude: 2.2, base: -6, canhoneiras: 6.5, fechada: false, centro: [0, 0] });
    for (let i = 1; i < 13; i++) { const a = leste + (i / 13) * Math.PI * 2, [x, z] = P(a, R - 2.6); k.at({ p: [x, 0, z], r: [0, Math.PI / 2 - a, 0] }, () => { k.extrude(arch(2.2, 3.2), 0.12, '#1c1a22', { p: [0, 0, -1.45] }, {}); k.extrude(arch(2.8, 3.5), 0.3, '#d8cfb8', { p: [0, 0, -1.5] }, { holes: [arch(2.2, 3.2)] }); }); const c = P(a + 0.12, R - 1.5); canhao(k, c[0], 5.2, c[1], Math.PI / 2 - a - 0.12); }
    for (let i = 0; i < 5; i++) { const [x, z] = P(leste + Math.PI / 5 + (i * Math.PI * 2) / 5, R + 0.3); guarita(k, x, 5.4, z); }
    // pátio: piso em anel
    const piso = (r0: number, r1: number, cor: string, y: number) => k.geo(new THREE.RingGeometry(r0, r1, 48), cor, { p: [0, y, 0], r: [-Math.PI / 2, 0, 0] });
    piso(11, R - 3.6, '#b3a78c', 0.06); for (let r = 14, i = 0; r < R - 4; r += 3.4, i++) piso(r, r + 0.22, i % 2 ? '#8f8570' : '#d3c9b0', 0.08);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; k.box(R - 15.5, 0.02, 0.18, '#8f8570', [...P(a, (R + 8) / 2).slice(0, 1), 0.08, P(a, (R + 8) / 2)[1]] as [number, number, number], {}, [0, -a, 0]); }
    piso(19, 19.35, PAL.runa, 0.1); // círculo rúnico
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.at({ p: [...P(a, 19.9).slice(0, 1), 0.12, P(a, 19.9)[1]] as [number, number, number], r: [0, -a, 0] }, () => { k.box(0.9, 0.03, 0.12, PAL.runa, [0, 0, 0], { glow: 0.45 }); k.box(0.12, 0.03, 0.7, PAL.runa, [0.2, 0, 0.2], { glow: 0.45 }); }); }
    for (let i = 0; i < 7; i++) { const a = leste + 0.7 + i * 0.83, [x, z] = P(a, 23 + (i % 3) * 2.5); k.box(3 + (i % 2), 0.03, 0.14, PAL.caos, [x, 0.11, z], { glow: 0.45 }, [0, a * 2.3, 0]); k.box(1.6, 0.03, 0.09, PAL.caos, [x + 0.8, 0.11, z + 0.5], { glow: 0.45 }, [0, a * 2.3 + 0.8, 0]); }
    // barris e balas de canhão junto à muralha
    for (let i = 0; i < 8; i++) { const a = leste + 0.5 + i * 0.74, [x, z] = P(a, R - 5.2); if (i % 2) { for (const [dx, dz, dy] of [[0, 0, 0], [0.55, 0, 0], [0.27, 0.45, 0], [0.27, 0.16, 0.42]]) k.sphere(0.28, '#2b2d34', [x + dx, 0.28 + dy, z + dz], { seg: 7, metal: 0.7, rough: 0.4 }); } else for (const d of [0, 1]) k.lathe([[0.42, 0], [0.55, 0.55], [0.42, 1.1], [0, 1.1]], '#7a4a28', [x + d * 1.05, 0, z + d * 0.3], { seg: 9 }); }
    // torreão central
    k.cyl(10.4, 9.6, 8.6, '#e6dec9', [0, 0, 0], { seg: 24, ao: 0.2 }); k.cyl(10.9, 10.7, 0.7, PAL.pedra, [0, 0, 0], { seg: 24 });
    for (const y of [4.4, 8.4]) k.cyl(10.4, 10.4, 0.4, '#f6f1e3', [0, y, 0], { seg: 24 });
    for (let i = 0; i < 12; i++) { const a = leste + (i / 12) * Math.PI * 2; k.at({ r: [0, Math.PI / 2 - a, 0] }, () => { if (i === 0) porta(k, { x: 0, y: 0, z: 10.2, w: 2.6, h: 4 }); else janela(k, { x: 0, y: 1.3, z: 10.15, w: 1, h: 1.8 }); janela(k, { x: 0, y: 5.4, z: 9.75, w: 1.1, h: 2 }); if (i % 3 === 1) runas(k, 2.4, 2.2, 10.1, 2); }); }
    contorno(k, Array.from({ length: 24 }, (_, i) => P((i / 24) * Math.PI * 2, 9.8)), 8.8, 0.9, 0.3, '#d8cfb8');
    telhadoCone(k, 9.4, 3.6, { y: 9.2 });
    k.cyl(3, 3, 3.2, '#e6dec9', [0, 11, 0], { seg: 12 }); for (let i = 0; i < 6; i++) k.at({ r: [0, i * 1.047, 0] }, () => janela(k, { x: 0, y: 12.2, z: 2.95, w: 0.8, h: 1.4 }));
    telhadoCone(k, 3.8, 2.2, { y: 14.2 }); k.cyl(0.2, 0.1, 10, PAL.ferro, [0, 15.8, 0], { metal: 0.6 });
    rachadura(k, ...[...P(leste + 2.2, 10.45)].slice(0, 1) as [number], 0.3, P(leste + 2.2, 10.45)[1], 6, Math.PI / 2 - leste - 2.2);
    // portão com arco e atracadouro
    k.at({ p: [...P(leste, R - 2).slice(0, 1), 0, P(leste, R - 2)[1]] as [number, number, number], r: [0, Math.PI / 2 - leste, 0] }, () => { // +z = para fora
      for (const s of [-1, 1]) { k.box(2.4, 7.4, 5.6, '#d8cfb8', [s * 5.2, -1, 0.2]); k.box(2.8, 0.45, 6, '#f6f1e3', [s * 5.2, 6.4, 0.2]); guarita(k, s * 5.2, 6.9, 1.5); runas(k, s * 5.2, 2.6, 3.05, 2); }
      k.extrude([[-4.1, 3.4], [-3, 4.6], [-1.6, 5.3], [0, 5.55], [1.6, 5.3], [3, 4.6], [4.1, 3.4], [4.1, 6.6], [-4.1, 6.6]], 4.4, '#d8cfb8', {}); k.box(8.6, 0.4, 5, '#f6f1e3', [0, 6.6, 0]);
      k.extrude([[-2, 0], [2, 0], [0, 1.5]], 0.5, '#f6f1e3', { p: [0, 7, 2.2] }); k.sphere(0.45, PAL.runa, [0, 7.55, 2.5], { seg: 8, glow: 0.6 });
      for (let z = 4; z < 16; z += 0.75) k.box(5, 0.22, 0.66, z % 1.5 < 0.75 ? '#7b5232' : '#6a4529', [0, -0.12, z]);
      for (let z = 5; z < 17; z += 3.5) for (const s of [-1, 1]) k.cyl(0.26, 0.24, 4.2, '#4a3120', [s * 2.6, -3, z], { seg: 8 });
    });
    // pedras na base, dentro do mar
    for (let i = 0; i < 46; i++) { const a = leste + 0.25 + (i / 46) * (Math.PI * 2 - 0.5), [x, z] = P(a, R + 2.6 + (i % 3) * 0.6), r = 1 + ((i * 7) % 5) * 0.28; k.geo(new THREE.DodecahedronGeometry(r, 0), i % 2 ? '#6e6a62' : '#827c70', { p: [x, Math.max(-2.6, height(x, z)) + r * 0.2, z], r: [i, i * 2, 0], s: [1.3, 0.7, 1.3] }, { flat: true }); }
    group.add(k.mesh());
    const b = bandeira(5.4, 3.4); b.obj.position.set(0, 25.6, 0); group.add(b.obj);
    // colisão: muralha em dois anéis com o portão, torreão circular
    const segs: number[] = [];
    for (const r of [R - 4, R + 1.5]) { const g = 4 / r, a = Array.from({ length: 33 }, (_, i) => P(leste + g + ((Math.PI * 2 - 2 * g) * i) / 32, r)); for (let i = 0; i < 32; i++) segs.push(...a[i], ...a[i + 1]); }
    for (const s of [-1, 1]) segs.push(...P(leste + (s * 4) / (R - 4), R - 4), ...P(leste + (s * 4) / (R + 1.5), R + 1.5));
    return { group, segs, circles: [0, 0, 10.7], update(t) { b.update(t); } };
  },
};
