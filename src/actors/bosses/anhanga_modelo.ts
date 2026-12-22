/** Modelo de Anhangá: cervo-demônio colossal, ~6,5 m. */
import * as THREE from 'three';
import { RigBuilder, type BoneDef, type Clip, type Pose } from '../rig';
import type { Kit } from '../../world/kit';
import { TAU } from '../../core/math';
import { cadeia, tubo, type V3 } from './cuca_comum';

const PELO = '#c4c0da', PELO2 = '#8a85ae', SOMBRA = '#56507c', OBS = '#15101f', CIANO = '#46d5ff', ROXO = '#9a4bff', OLHO = '#ff5a1f', CEU = '#171338', OURO = '#d9a836';
/** cores das relíquias: Mar, Fogo, Memória, Luz, Água (+ Céu) */
export const RELIQUIAS = ['#2f7dff', '#ff6a1f', '#b04bff', '#ffe04a', '#35e07a', '#bff4ff'];

function bones(): BoneDef[] {
  const b: BoneDef[] = [
    { name: 'hips', parent: null, pos: [0, 2.75, -0.2] }, { name: 'spine', parent: 'hips', pos: [0, 0.55, 0.12] }, { name: 'chest', parent: 'spine', pos: [0, 0.75, 0.12] },
    { name: 'neck', parent: 'chest', pos: [0, 0.75, 0.2] }, { name: 'head', parent: 'neck', pos: [0, 0.7, 0.35] }, { name: 'jaw', parent: 'head', pos: [0, -0.16, 0.18] },
    { name: 'fogoL', parent: 'head', pos: [0.9, 1.1, -0.2] }, { name: 'fogoR', parent: 'head', pos: [-0.9, 1.1, -0.2] }, { name: 'vortice', parent: 'chest', pos: [0, 0.05, 0.66] },
    { name: 'cape', parent: 'chest', pos: [0, 0.55, -0.62] }, { name: 'cape2', parent: 'cape', pos: [0, -1.5, -0.45] }, { name: 'tail', parent: 'hips', pos: [0, 0.05, -0.55] },
    { name: 'orbita', parent: null, pos: [0, 4.2, -0.2] },
  ];
  for (const [s, q] of [['L', 1], ['R', -1]] as const) b.push(
    { name: 'upArm' + s, parent: 'chest', pos: [q * 1.15, 0.35, 0] }, { name: 'loArm' + s, parent: 'upArm' + s, pos: [q * 0.3, -1.15, 0] }, { name: 'hand' + s, parent: 'loArm' + s, pos: [0, -1.1, 0.25] },
    { name: 'upLeg' + s, parent: 'hips', pos: [q * 0.6, -0.1, 0] }, { name: 'loLeg' + s, parent: 'upLeg' + s, pos: [q * 0.15, -1.05, 0.55] }, { name: 'foot' + s, parent: 'loLeg' + s, pos: [0, -0.8, -0.85] });
  return b;
}

const tufo = (k: Kit, p: V3, r: V3, l: number, cor: string, w = 0.16) => k.cyl(w, 0, l, cor, p, { seg: 4, jitter: 0.12 }, r);
const chama = (k: Kit, p: V3, h: number, cor: string) => { const [x, y, z] = p, o = { seg: 4, glow: 0.5 }; k.sphere(h * 0.13, cor, p, { seg: 5, glow: 0.6 }); for (let i = 0; i < 4; i++) { const a = i * 2.4 + x * 3, r = h * (i ? 0.16 : 0.03), H = h * (i ? 0.5 + i * 0.09 : 0.95), m: V3 = [x + Math.cos(a) * r, y + H * 0.45, z + Math.sin(a) * r]; tubo(k, p, m, h * 0.09, h * 0.055, cor, o); tubo(k, m, [x + Math.cos(a + 1.3) * r * 0.5, y + H, z + Math.sin(a + 1.3) * r * 0.5], h * 0.055, 0, cor, o); } };

export function anhangaModelo() {
  const b = new RigBuilder(bones(), 'chefe_anhanga');
  b.part('hips', (k) => {
    k.sphere(0.72, PELO2, [0, 0, 0], { seg: 12, s: [1.1, 0.9, 1] });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; tufo(k, [Math.sin(a) * 0.68, 0.1, Math.cos(a) * 0.6], [Math.PI - Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], 0.85 + (i % 3) * 0.2, i % 2 ? PELO : PELO2, 0.2); }
    k.geo(new THREE.TorusGeometry(0.78, 0.09, 5, 18), OBS, { p: [0, 0.18, 0], r: [Math.PI / 2, 0, 0], s: [1.05, 0.9, 1] }, { metal: 0.6, rough: 0.3 }); k.sphere(0.2, OURO, [0, 0.16, 0.72], { seg: 8, metal: 0.8, rough: 0.3, glow: 0.2 });
    k.extrude([[-0.38, 0], [0.38, 0], [0.22, -1.25], [0, -1.55], [-0.22, -1.25]], 0.05, CEU, { p: [0, 0.1, 0.74], r: [-0.1, 0, 0] });
    for (let i = 0; i < 9; i++) k.sphere(0.022 + (i % 3) * 0.008, i % 2 ? CIANO : '#ffffff', [((i * 7) % 5 - 2) * 0.11, -0.1 - i * 0.14, 0.79 + i * 0.012], { seg: 4, glow: 1.2 });
  });
  b.soft(['hips', 'spine', 'chest'], (k) => {
    cadeia(k, [[0, 2.75, -0.2], [0, 3.35, -0.08], [0, 3.95, 0.02], [0, 4.45, 0.12]], 0.55, 0.62, PELO, { seg: 12 });
    for (const q of [-1, 1]) {
      k.sphere(0.66, PELO, [q * 0.58, 4.25, 0.02], { seg: 12, s: [1.1, 0.95, 0.95] });
      for (let i = 0; i < 3; i++) k.sphere(0.2, PELO2, [q * 0.24, 3.2 + i * 0.27, 0.42], { seg: 7, s: [1, 0.65, 0.7] });
      // costelas abertas ao redor do vórtice
      for (let i = 0; i < 4; i++) cadeia(k, [[q * 0.85, 4.5 - i * 0.24, 0.3], [q * 0.62, 4.45 - i * 0.26, 0.72], [q * 0.3, 4.38 - i * 0.27, 0.82]], 0.075, 0.025, i % 2 ? OBS : SOMBRA, { seg: 5 });
      cadeia(k, [[q * 0.5, 4.75, 0.35], [q * 0.75, 4.3, 0.62], [q * 0.55, 3.65, 0.58], [q * 0.15, 3.45, 0.55]], 0.07, 0.05, ROXO, { seg: 5, glow: 0.55 });
    }
    k.sphere(0.5, '#07030f', [0, 4.1, 0.38], { seg: 12, s: [1, 1.1, 0.7] });
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) tufo(k, [i * 0.2, 4.85 - j * 0.15, 0.3 + j * 0.2 - Math.abs(i) * 0.05], [Math.PI - 0.55, 0, i * 0.12], 0.6, j ? PELO : PELO2, 0.15);
  }, 0.25);
  b.part('vortice', (k) => {
    for (let i = 0; i < 3; i++) k.geo(new THREE.TorusGeometry(0.42 - i * 0.12, 0.035, 5, 20, TAU * 0.78), [ROXO, CIANO, '#ff5ad0'][i], { p: [0, 0, i * 0.04], r: [0, 0, i * 2.1] }, { glow: 1.2 });
    k.sphere(0.12, '#f0d8ff', [0, 0, 0.1], { seg: 8, glow: 1.6 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; cadeia(k, [[0, 0, 0.08], [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.07], [Math.cos(a + 0.9) * 0.36, Math.sin(a + 0.9) * 0.36, 0.02]], 0.035, 0.008, ROXO, { seg: 4, glow: 1 }); }
  });
  b.soft(['chest', 'neck', 'head'], (k) => {
    cadeia(k, [[0, 4.5, 0.15], [0, 5.0, 0.35], [0, 5.45, 0.65]], 0.44, 0.3, PELO, { seg: 10 });
    for (let i = 0; i < 7; i++) for (const q of [-1, 1]) tufo(k, [q * (0.28 - i * 0.012), 5.35 - i * 0.14, 0.45 - i * 0.07], [Math.PI + 0.5, 0, q * 0.55], 0.55, i % 2 ? PELO : PELO2);
  }, 0.18);
  b.part('head', (k) => {
    k.sphere(0.36, PELO, [0, 0.05, 0.05], { seg: 12, s: [1, 0.95, 1.05] });
    tubo(k, [0, 0.02, 0.2], [0, -0.14, 0.95], 0.28, 0.13, PELO, { seg: 10 }); k.sphere(0.13, OBS, [0, -0.13, 0.98], { seg: 8, s: [1.1, 0.85, 0.9] });
    tubo(k, [0, 0.34, 0.12], [0, 0.0, 0.86], 0.07, 0.03, OBS, { seg: 5 }); k.geo(new THREE.OctahedronGeometry(0.12, 0), CIANO, { p: [0, 0.33, 0.3], s: [0.7, 1.4, 0.5] }, { glow: 1.3 });
    for (const q of [-1, 1]) {
      k.sphere(0.13, OBS, [q * 0.22, 0.13, 0.3], { seg: 8 }); k.sphere(0.085, OLHO, [q * 0.25, 0.14, 0.38], { seg: 8, glow: 1.6 }); tubo(k, [q * 0.27, 0.16, 0.38], [q * 0.62, 0.34, 0.12], 0.055, 0.0, OLHO, { seg: 4, glow: 1 });
      tubo(k, [q * 0.3, 0.14, -0.05], [q * 0.85, 0.16, -0.22], 0.13, 0.0, PELO2, { seg: 5 }); tubo(k, [q * 0.32, 0.15, -0.02], [q * 0.72, 0.16, -0.14], 0.07, 0.0, SOMBRA, { seg: 4 });
      for (let i = 0; i < 3; i++) tufo(k, [q * 0.28, -0.05, -0.02 + i * 0.1], [Math.PI, 0, q * 0.45], 0.4, PELO2, 0.09);
      // galhada: haste principal + pontas, com fragmentos de azulejo e brasas
      const cor = q > 0 ? CIANO : ROXO, H: V3[] = [[q * 0.16, 0.3, -0.02], [q * 0.55, 0.72, -0.2], [q * 1.15, 0.98, -0.3], [q * 1.7, 1.4, -0.2], [q * 1.9, 1.98, 0.02], [q * 1.72, 2.45, 0.28]];
      cadeia(k, H, 0.16, 0.035, OBS, { seg: 7 });
      const pontas: [number, V3, V3][] = [[1, [q * 0.55, 1.3, 0.3], [q * 0.52, 1.75, 0.55]], [2, [q * 1.1, 1.6, -0.45], [q * 0.85, 2.15, -0.4]], [3, [q * 2.25, 1.5, -0.35], [q * 2.7, 1.9, -0.3]], [4, [q * 1.5, 2.3, -0.15], [q * 1.15, 2.6, -0.2]], [2, [q * 1.45, 0.9, 0.2], [q * 1.75, 0.95, 0.65]]];
      for (const [i, m, f] of pontas) { cadeia(k, [H[i], m, f], 0.085, 0.015, OBS, { seg: 5 }); tubo(k, m, f, 0.05, 0.012, cor, { seg: 4, glow: 0.9 }); chama(k, f, 0.55, cor); }
      chama(k, H[5], 0.8, cor); for (let i = 1; i < 5; i++) { const [x, y, z] = H[i]; chama(k, [x, y + 0.08, z], 0.3, cor); k.at({ p: [x + q * 0.06, y - 0.06, z + 0.12], r: [0.3, q * 0.4, i * 0.7] }, () => { k.box(0.2, 0.2, 0.03, '#eef3ff'); k.box(0.11, 0.11, 0.035, '#1f5fd0', [0, 0.045, 0], { glow: 0.2 }); }); }
    }
  });
  b.part('jaw', (k) => { tubo(k, [0, -0.02, 0], [0, -0.14, 0.68], 0.17, 0.07, PELO2, { seg: 8 }); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) k.cyl(0.028, 0, i ? 0.11 : 0.22, '#fff7ea', [q * (0.14 - i * 0.018), 0.02 - i * 0.025, 0.2 + i * 0.13], { seg: 4 }); for (let i = -2; i <= 2; i++) tufo(k, [i * 0.07, -0.1, 0.2], [Math.PI + 0.2, 0, i * 0.15], 0.55 - Math.abs(i) * 0.1, PELO, 0.07); });
  for (const s of ['L', 'R']) b.part('fogo' + s, (k) => { const cor = s === 'L' ? CIANO : ROXO, q = s === 'L' ? 1 : -1; for (let i = 0; i < 5; i++) chama(k, [q * ((i % 3) * 0.3 - 0.2), ((i * 2) % 5) * 0.22, (i % 2) * 0.2 - 0.1], 0.35 + (i % 3) * 0.12, cor); });
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    b.part('upArm' + s, (k) => { k.sphere(0.44, PELO, [0, 0, 0], { seg: 10 }); tubo(k, [0, 0, 0], [q * 0.3, -1.15, 0], 0.34, 0.22, PELO, { seg: 9 }); for (let i = 0; i < 6; i++) tufo(k, [q * (0.18 + (i % 2) * 0.14), 0.22 - i * 0.07, -0.26 + i * 0.1], [Math.PI, 0, q * 0.75], 0.75, i % 2 ? PELO2 : PELO, 0.17); for (let i = 0; i < 3; i++) k.cyl(0.13, 0, 0.7 - i * 0.14, OBS, [q * (0.05 + i * 0.22), 0.3 - i * 0.1, -0.08], { seg: 4, metal: 0.5, rough: 0.3 }, [-0.25, 0, -q * (0.25 + i * 0.3)]); });
    b.part('loArm' + s, (k) => { k.sphere(0.24, SOMBRA, [0, 0, 0], { seg: 9 }); tubo(k, [0, 0, 0], [0, -1.1, 0.25], 0.22, 0.2, SOMBRA, { seg: 9 }); tubo(k, [0, -0.45, 0.1], [0, -0.95, 0.215], 0.27, 0.25, OBS, { seg: 8, metal: 0.55, rough: 0.3 }); tubo(k, [0, -0.62, 0.14], [0, -0.68, 0.155], 0.285, 0.285, q > 0 ? CIANO : ROXO, { seg: 8, glow: 0.8 }); });
    b.part('hand' + s, (k) => { k.sphere(0.27, OBS, [0, -0.1, 0.03], { seg: 9, s: [1.15, 1, 0.85], metal: 0.5, rough: 0.3 }); for (let i = -1; i <= 1; i++) { const a: V3 = [i * 0.18, -0.2, 0.1], m: V3 = [i * 0.3, -0.55, 0.32]; tubo(k, a, m, 0.1, 0.075, OBS, { seg: 5, metal: 0.5, rough: 0.25 }); tubo(k, m, [i * 0.32, -1.02, 0.3], 0.085, 0, OBS, { seg: 5, metal: 0.7, rough: 0.2 }); k.sphere(0.035, ROXO, m, { seg: 5, glow: 1 }); } tubo(k, [-q * 0.2, -0.05, 0.1], [-q * 0.42, -0.55, 0.36], 0.09, 0, OBS, { seg: 5, metal: 0.6, rough: 0.25 }); });
    b.part('upLeg' + s, (k) => { k.sphere(0.46, PELO, [0, 0, 0], { seg: 10 }); tubo(k, [0, 0, 0], [q * 0.15, -1.05, 0.55], 0.44, 0.23, PELO, { seg: 10 }); for (let i = 0; i < 5; i++) tufo(k, [q * 0.32, -0.1 - i * 0.1, -0.2 + i * 0.14], [Math.PI, 0, q * 0.3], 0.6, PELO2, 0.15); });
    b.part('loLeg' + s, (k) => { k.sphere(0.25, PELO2, [0, 0, 0], { seg: 8 }); tubo(k, [0, 0, 0], [0, -0.8, -0.85], 0.22, 0.14, SOMBRA, { seg: 9 }); tufo(k, [0, -0.75, -0.95], [-2.2, 0, 0], 0.55, PELO, 0.14); });
    b.part('foot' + s, (k) => { k.sphere(0.16, SOMBRA, [0, 0, 0], { seg: 7 }); tubo(k, [0, 0, 0], [0, -0.55, 0.3], 0.14, 0.17, SOMBRA, { seg: 8 }); k.cyl(0.36, 0.22, 0.42, OBS, [0, -0.8, 0.36], { seg: 9, metal: 0.6, rough: 0.25 }); k.cyl(0.37, 0.37, 0.05, ROXO, [0, -0.8, 0.36], { seg: 9, glow: 0.8 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; tufo(k, [Math.cos(a) * 0.2, -0.3, 0.26 + Math.sin(a) * 0.2], [Math.PI - Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4], 0.32, PELO, 0.09); } });
  }
  // manto de estrelas: arco de tecido atrás das costas, frente e verso, barra em pontas
  const manto = (k: Kit, r0: number, r1: number, y0: number, y1: number, zc0: number, zc1: number, pontas: boolean, seed: number) => {
    const N = 28, M = 5, P: number[] = [], I: number[] = [], at = (u: number, v: number): V3 => { const a = (u - 0.5) * 2.5, r = r0 + (r1 - r0) * v + Math.sin(u * 44) * 0.07 * v, ponta = pontas && v === 1 ? (Math.round(u * N) % 4 === 2 ? 0.55 : Math.round(u * N) % 2 ? 0.2 : 0) : 0; return [Math.sin(a) * r, y0 + (y1 - y0) * v - ponta, zc0 + (zc1 - zc0) * v - Math.cos(a) * r * 0.55]; };
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) P.push(...at(i / N, j / M));
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; I.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
    for (const [cor, inv] of [[CEU, false], ['#3b1f66', true]] as const) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(inv ? [...I].reverse() : I); g.computeVertexNormals(); k.geo(g, cor, {}, { rough: 0.9 }); }
    for (let i = 0; i < 34; i++) { const [x, y, z] = at((i * 0.618 + seed) % 1, (i * 0.377 + seed) % 0.95); k.geo(new THREE.OctahedronGeometry(i % 5 ? 0.028 : 0.062, 0), i % 3 ? '#cfe8ff' : CIANO, { p: [x * 1.02, y, z - 0.035] }, { glow: 1.1 }); }
  };
  b.part('cape', (k) => { manto(k, 0.95, 1.35, 0.1, -1.5, 0.45, 0.22, false, 0.05); k.geo(new THREE.TorusGeometry(0.85, 0.09, 5, 14, Math.PI), OURO, { p: [0, 0.08, 0.14], r: [-1.7, 0, 0] }, { metal: 0.8, rough: 0.3 }); });
  b.part('cape2', (k) => manto(k, 1.35, 1.9, 0, -1.35, 0.67, 0.35, true, 0.4));
  b.part('tail', (k) => { for (let i = -2; i <= 2; i++) tufo(k, [i * 0.1, 0, 0], [-2.1, 0, i * 0.2], 1.1 - Math.abs(i) * 0.15, i % 2 ? PELO2 : PELO, 0.2); chama(k, [0, -0.45, -0.75], 0.45, CIANO); });
  b.part('orbita', (k) => RELIQUIAS.slice(0, 5).forEach((c, i) => { const a = (i / 5) * TAU, p: V3 = [Math.cos(a) * 2.5, Math.sin(a * 2) * 0.25, Math.sin(a) * 2.5]; k.geo(new THREE.OctahedronGeometry(0.22, 0), c, { p, s: [0.8, 1.35, 0.8] }, { glow: 1.2, flat: true }); k.geo(new THREE.TorusGeometry(0.3, 0.02, 4, 12), OURO, { p, r: [Math.PI / 2, 0, 0] }, { metal: 0.8, rough: 0.3, glow: 0.3 }); }));
  return b.build({ height: 6.6, runSpeed: 6, anims: anims(), anchors: { head: ['head', [0, 0.2, 0.5]], chest: ['vortice', [0, 0, 0.2]] },
    post: (bn, t) => { bn.orbita.rotation.y = t * 0.8; bn.orbita.position.y = 4.2 + Math.sin(t * 1.3) * 0.2; bn.vortice.rotation.z = -t * 2.4; bn.vortice.scale.multiplyScalar(1 + Math.sin(t * 5) * 0.07); for (const [f, q] of [['fogoL', 1], ['fogoR', -1]] as const) { bn[f].scale.y *= 1 + Math.sin(t * 9 + q) * 0.18; bn[f].rotation.y = Math.sin(t * 2.3 * q) * 0.4; bn[f].position.y += Math.sin(t * 4 + q) * 0.08; } bn.cape2.rotation.x += Math.sin(t * 1.8) * 0.08; } });
}

const S = Math.sin;
const R = (o: Record<string, V3>): Pose => Object.fromEntries(Object.entries(o).map(([k, r]) => [k, { r }]));
const base: Record<string, V3> = { upArmL: [-0.12, 0, 0.22], upArmR: [-0.12, 0, -0.22], loArmL: [-0.45, 0, 0], loArmR: [-0.45, 0, 0] };
function anims(): Record<string, Clip> {
  const postura = (p: any) => { for (const k in base) p.rot(k, ...base[k]); };
  const zero: Record<string, V3> = { hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], jaw: [0.05, 0, 0], upLegL: [0, 0, 0], upLegR: [0, 0, 0], loLegL: [0, 0, 0], loLegR: [0, 0, 0] };
  const k = (keys: Record<number, Record<string, V3>>, dur = 1): Clip => ({ dur, keys: Object.fromEntries(Object.entries(keys).map(([t, v]) => [t, R({ ...base, ...v })])) });
  const anda = (amp: number): Clip => ({ dur: 1, loop: true, fn: (t, p) => { const a = t * TAU; postura(p); for (const [s, f] of [['L', 1], ['R', -1]] as const) p.rot('upLeg' + s, -S(a) * amp * f).rot('loLeg' + s, Math.max(0, Math.cos(a) * f) * amp * 1.1).rot('foot' + s, -Math.max(0, Math.cos(a) * f) * amp * 0.6).rot('upArm' + s, S(a) * amp * 0.5 * f);
    p.pos('hips', 0, Math.abs(S(a)) * 0.18 - 0.08, 0).rot('hips', 0, S(a) * 0.12, S(a) * 0.04).rot('chest', 0.08, -S(a) * 0.18).rot('head', -0.06).rot('cape', 0.2 + S(a * 2) * 0.08).rot('cape2', 0.15); } });
  const garra = (s: 'L' | 'R', q: number): Clip => k({ 0: zero, 0.38: { ['upArm' + s]: [-2.5, -q * 0.4, q * 1.3], ['loArm' + s]: [-0.7, 0, 0], chest: [-0.2, q * 0.8, 0], jaw: [0.5, 0, 0] }, 0.52: { ['upArm' + s]: [-1.0, q * 0.8, -q * 0.7], ['loArm' + s]: [-0.15, 0, 0], chest: [0.35, -q * 0.8, 0], spine: [0.25, 0, 0] }, 0.75: { ['upArm' + s]: [-0.5, q * 0.7, -q * 0.6], chest: [0.3, -q * 0.6, 0] }, 1: zero });
  const agachar: Record<string, V3> = { upLegL: [-0.7, 0, 0.05], upLegR: [-0.7, 0, -0.05], loLegL: [1.1, 0, 0], loLegR: [1.1, 0, 0] };
  return {
    idle: { dur: 4.5, loop: true, fn: (t, p) => { const a = t * TAU, b = S(a * 2); postura(p); p.pos('hips', 0, b * 0.05, 0).rot('chest', b * 0.035).rot('neck', 0, S(a) * 0.12).rot('head', -b * 0.04, S(a + 1) * 0.18, S(a) * 0.06).rot('jaw', 0.05 + Math.max(0, S(a * 3)) * 0.1).rot('upArmL', b * 0.06, 0, b * 0.04).rot('upArmR', b * 0.06, 0, -b * 0.04).rot('handL', S(a * 3) * 0.18).rot('handR', -S(a * 3) * 0.18).rot('cape', 0.08 + b * 0.05).rot('tail', b * 0.2, S(a) * 0.3); } },
    walk: anda(0.42), run: anda(0.7),
    garraL: garra('L', 1), garraR: garra('R', -1),
    baixar: k({ 0: zero, 0.45: { ...agachar, chest: [0.45, 0, 0], neck: [0.4, 0, 0], head: [0.65, 0, 0], upArmL: [0.7, 0, 0.6], upArmR: [0.7, 0, -0.6] }, 0.9: { ...agachar, chest: [0.55, 0, 0], neck: [0.45, 0, 0], head: [0.7, 0, 0], upArmL: [0.9, 0, 0.6], upArmR: [0.9, 0, -0.6] }, 1: zero }, 1.8),
    investida: { dur: 0.5, loop: true, fn: (t, p) => { const a = t * TAU; p.rot('spine', 0.4).rot('chest', 0.3).rot('neck', 0.35).rot('head', 0.55).rot('upArmL', 0.9, 0, 0.5).rot('upArmR', 0.9, 0, -0.5).rot('upLegL', -S(a) * 1.0 - 0.3).rot('upLegR', S(a) * 1.0 - 0.3).rot('loLegL', 0.6).rot('loLegR', 0.6).rot('cape', 1.0).rot('cape2', 0.4); } },
    salto: k({ 0: zero, 0.2: { ...agachar, chest: [0.4, 0, 0] }, 0.5: { chest: [-0.35, 0, 0], upArmL: [-2.9, 0, 0.4], upArmR: [-2.9, 0, -0.4], upLegL: [-0.9, 0, 0], loLegL: [1.4, 0, 0], upLegR: [-0.3, 0, 0], loLegR: [1.0, 0, 0] }, 0.8: { ...agachar, chest: [0.7, 0, 0], head: [0.3, 0, 0], upArmL: [-0.6, 0, 0.5], upArmR: [-0.6, 0, -0.5] }, 1: zero }),
    lanca: k({ 0: zero, 0.42: { upArmL: [-2.2, 0, 1.2], upArmR: [-2.2, 0, -1.2], loArmL: [-1.0, 0, 0], loArmR: [-1.0, 0, 0], chest: [-0.35, 0, 0], head: [-0.25, 0, 0], jaw: [0.6, 0, 0] }, 0.55: { upArmL: [-1.4, 0, -0.1], upArmR: [-1.4, 0, 0.1], loArmL: [-0.05, 0, 0], loArmR: [-0.05, 0, 0], chest: [0.3, 0, 0] }, 1: zero }),
    esmagar: k({ 0: zero, 0.42: { upArmL: [-3.0, 0, 0.35], upArmR: [-3.0, 0, -0.35], chest: [-0.45, 0, 0], jaw: [0.6, 0, 0] }, 0.53: { ...agachar, upArmL: [-0.5, 0, 0.2], upArmR: [-0.5, 0, -0.2], chest: [0.75, 0, 0], spine: [0.3, 0, 0] }, 0.8: { ...agachar, upArmL: [-0.5, 0, 0.2], upArmR: [-0.5, 0, -0.2], chest: [0.7, 0, 0] }, 1: zero }),
    canalizar: { dur: 2.4, loop: true, fn: (t, p) => { const a = t * TAU; p.pos('hips', 0, 0.25 + S(a) * 0.15, 0).rot('upArmL', -1.0 + S(a) * 0.1, 0, 1.25).rot('upArmR', -1.0 - S(a) * 0.1, 0, -1.25).rot('loArmL', -0.7).rot('loArmR', -0.7).rot('chest', -0.3).rot('head', -0.4, S(a) * 0.15).rot('jaw', 0.5 + S(a * 3) * 0.1).rot('upLegL', 0.15).rot('upLegR', -0.25).rot('loLegL', 0.5).rot('loLegR', 0.7).rot('cape', 0.4 + S(a * 2) * 0.15).rot('cape2', 0.3); } },
    roar: k({ 0: zero, 0.2: { ...agachar, chest: [0.5, 0, 0], head: [0.5, 0, 0] }, 0.4: { chest: [-0.45, 0, 0], neck: [-0.25, 0, 0], head: [-0.45, 0, 0], jaw: [0.95, 0, 0], upArmL: [-0.5, 0, 1.6], upArmR: [-0.5, 0, -1.6] }, 0.82: { chest: [-0.4, 0, 0], head: [-0.35, 0.15, 0], jaw: [0.85, 0, 0], upArmL: [-0.5, 0, 1.6], upArmR: [-0.5, 0, -1.6] }, 1: zero }, 1.8),
    hit: { dur: 0.3, upper: true, keys: { 0: R({ head: [0, 0, 0] }), 0.3: R({ head: [-0.2, 0.15, 0], chest: [-0.1, -0.08, 0] }), 1: R({ head: [0, 0, 0], chest: [0, 0, 0] }) } },
    stun: { dur: 1.8, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('hips', 0, -0.75, 0).rot('upLegL', -1.0).rot('loLegL', 1.6).rot('upLegR', 0.1).rot('loLegR', 1.3).rot('spine', 0.3, 0, a * 0.08).rot('chest', 0.3).rot('neck', 0.3).rot('head', 0.35, 0, a * 0.22).rot('jaw', 0.45).rot('upArmL', -0.4, 0, 0.35).rot('upArmR', -0.4, 0, -0.35); } },
    die: { dur: 4.5, keys: { 0: { hips: { r: [0, 0, 0], p: [0, 0, 0] } }, 0.15: { chest: { r: [-0.6, 0, 0] }, head: { r: [-0.7, 0, 0] }, jaw: { r: [1.0, 0, 0] }, upArmL: { r: [-0.6, 0, 1.8] }, upArmR: { r: [-0.6, 0, -1.8] }, hips: { p: [0, 0.6, 0] } }, 0.4: { chest: { r: [-0.55, 0.3, 0] }, head: { r: [-0.6, -0.3, 0] }, hips: { p: [0, 0.9, 0] } }, 0.62: { hips: { p: [0, -1.3, 0] }, upLegL: { r: [-1.2, 0, 0] }, upLegR: { r: [-1.2, 0, 0] }, loLegL: { r: [2.1, 0, 0] }, loLegR: { r: [2.1, 0, 0] } }, 1: { hips: { r: [0.35, 0, 0], p: [0, -1.55, 0] }, spine: { r: [0.35, 0, 0] }, chest: { r: [0.4, 0, 0] }, neck: { r: [0.45, 0, 0] }, head: { r: [0.5, 0.2, 0] }, jaw: { r: [0.3, 0, 0] }, upArmL: { r: [-0.5, 0, 0.3] }, upArmR: { r: [-0.5, 0, -0.3] } } } },
  };
}
