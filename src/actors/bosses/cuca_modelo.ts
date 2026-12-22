/** Modelo da Cuca: bruxa-jacaroa anciã, curvada, ~4,5 m. Design próprio. */
import * as THREE from 'three';
import { RigBuilder, type BoneDef, type Clip, type Pose } from '../rig';
import type { Kit } from '../../world/kit';
import { TAU } from '../../core/math';
import { cadeia, tubo, type V3 } from './cuca_comum';

const COURO = '#3f6b45', COURO2 = '#27452f', VENTRE = '#b9ad6a', FOLHA = '#2f6330', FOLHA2 = '#8a8a2c', CIPO = '#355a22', REDE = '#b79a66', OSSO = '#eee4c6', CABACA = '#c4762c', PAU = '#5d3b22', FOGO = '#5cff6a', ROXO = '#9a4bff', AMBAR = '#ffb31f';

function bones(): BoneDef[] {
  const b: BoneDef[] = [
    { name: 'hips', parent: null, pos: [0, 1.7, -0.3] }, { name: 'spine', parent: 'hips', pos: [0, 0.45, 0.2] }, { name: 'chest', parent: 'spine', pos: [0, 0.55, 0.3] },
    { name: 'neck', parent: 'chest', pos: [0, 0.55, 0.35] }, { name: 'head', parent: 'neck', pos: [0, 0.35, 0.35] }, { name: 'jaw', parent: 'head', pos: [0, -0.1, 0.12] },
    { name: 'cape', parent: 'chest', pos: [0, 0.45, -0.45] }, { name: 'cape2', parent: 'cape', pos: [0, -0.95, -0.3] },
    { name: 'hair1', parent: 'head', pos: [0, 0.22, -0.2] }, { name: 'hair2', parent: 'hair1', pos: [0, -0.6, -0.25] },
    { name: 'tail1', parent: 'hips', pos: [0, -0.1, -0.35] }, { name: 'tail2', parent: 'tail1', pos: [0, -0.55, -0.85] }, { name: 'tail3', parent: 'tail2', pos: [0, -0.5, -0.95] },
  ];
  for (const [s, q] of [['L', 1], ['R', -1]] as const) b.push(
    { name: 'upArm' + s, parent: 'chest', pos: [q * 0.72, 0.3, 0.15] }, { name: 'loArm' + s, parent: 'upArm' + s, pos: [q * 0.22, -0.8, 0] }, { name: 'hand' + s, parent: 'loArm' + s, pos: [0, -0.72, 0.18] },
    { name: 'upLeg' + s, parent: 'hips', pos: [q * 0.45, -0.1, 0] }, { name: 'loLeg' + s, parent: 'upLeg' + s, pos: [q * 0.1, -0.72, 0.28] }, { name: 'foot' + s, parent: 'loLeg' + s, pos: [0, -0.7, -0.3] });
  b.push({ name: 'lamp', parent: 'handR', pos: [-0.1, 1.45, 0.75] });
  return b;
}

const folha = (k: Kit, p: V3, r: V3, l: number, cor: string) => k.extrude([[0, 0], [l * 0.32, -l * 0.4], [l * 0.12, -l * 0.7], [0, -l], [-l * 0.14, -l * 0.68], [-l * 0.3, -l * 0.38]], 0.025, cor, { p, r }, { jitter: 0.25 });
const vitoria = (k: Kit, p: V3, r: number, rot: V3 = [0, 0, 0]) => k.at({ p, r: rot }, () => { k.cyl(r, r * 1.1, 0.07, FOLHA2, [0, 0, 0], { seg: 11, jitter: 0.15 }); k.cyl(r * 0.82, r * 0.82, 0.02, FOLHA, [0, 0.07, 0], { seg: 11 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.sphere(r * 0.22, '#ff8fc8', [Math.cos(a) * r * 0.22, 0.11, Math.sin(a) * r * 0.22], { seg: 5, s: [1, 0.55, 1], glow: 0.12 }); } k.sphere(r * 0.16, '#ffd94a', [0, 0.14, 0], { seg: 5, glow: 0.3 }); });
const ossinho = (k: Kit, p: V3, l = 0.16, a = 0) => { const [x, y, z] = p; tubo(k, [x, y, z], [x + Math.sin(a) * l, y - Math.cos(a) * l, z], 0.022, 0.022, OSSO, { seg: 4 }); k.sphere(0.035, OSSO, p, { seg: 5 }); k.sphere(0.035, OSSO, [x + Math.sin(a) * l, y - Math.cos(a) * l, z], { seg: 5 }); };
const cabaca = (k: Kit, x: number, y: number, z: number, s = 1) => { k.sphere(0.13 * s, CABACA, [x, y, z], { seg: 8 }); k.sphere(0.075 * s, CABACA, [x, y + 0.15 * s, z], { seg: 7 }); tubo(k, [x, y + 0.2 * s, z], [x, y + 0.32 * s, z], 0.015, 0.012, REDE, { seg: 4 }); };
const racha = (k: Kit, pts: V3[]) => cadeia(k, pts, 0.028, 0.012, ROXO, { seg: 4, glow: 0.7 });

export function cucaModelo() {
  const b = new RigBuilder(bones(), 'chefe_cuca');
  b.part('hips', (k) => {
    k.sphere(0.55, COURO, [0, 0, 0], { seg: 12, s: [1.1, 0.95, 1], jitter: 0.05 });
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; folha(k, [Math.sin(a) * 0.56, 0.15, Math.cos(a) * 0.5], [0.25, a, 0], 0.95 + (i % 3) * 0.22, i % 3 === 0 ? '#6b4a26' : i % 2 ? FOLHA : COURO2); }
    tubo(k, [-0.62, 0.14, 0.2], [0.62, 0.14, 0.2], 0.05, 0.05, REDE); cabaca(k, 0.6, -0.2, 0.3, 1.1); cabaca(k, -0.55, -0.25, 0.38); ossinho(k, [0.25, 0.08, 0.58], 0.28, 0.2); ossinho(k, [-0.15, 0.08, 0.6], 0.2, -0.15);
  });
  b.soft(['hips', 'spine', 'chest'], (k) => {
    cadeia(k, [[0, 1.7, -0.3], [0, 2.15, -0.12], [0, 2.68, 0.2], [0, 3.0, 0.42]], 0.46, 0.44, COURO, { seg: 11 });
    k.sphere(0.66, COURO, [0, 2.7, 0.12], { seg: 14, s: [1.18, 0.95, 0.98] });
    for (let i = 0; i < 6; i++) k.sphere(0.3 - i * 0.012, VENTRE, [0, 1.75 + i * 0.22, 0.1 + i * 0.1], { seg: 9, s: [1.05, 0.55, 0.75] });
    for (const [y, z] of [[2.3, -0.55], [2.75, -0.55], [3.15, -0.3], [3.3, 0.05]]) { k.cyl(0.16, 0.0, 0.46, COURO2, [0, y, z], { seg: 5 }, [-0.9, 0, 0]); for (const q of [-1, 1]) k.cyl(0.1, 0.0, 0.28, COURO2, [q * 0.34, y - 0.1, z + 0.05], { seg: 4 }, [-0.9, 0, -q * 0.4]); }
    for (const q of [-1, 1]) { racha(k, [[q * 0.2, 2.95, 0.74], [q * 0.34, 2.7, 0.76], [q * 0.25, 2.5, 0.72], [q * 0.44, 2.25, 0.55]]); racha(k, [[q * 0.6, 3.05, 0.35], [q * 0.74, 2.8, 0.25], [q * 0.68, 2.55, 0.3]]); }
    // colar de ossos
    for (let i = -4; i <= 4; i++) ossinho(k, [i * 0.14, 3.02 - Math.cos(i * 0.38) * 0.26, 0.82 - Math.abs(i) * 0.04], 0.2, i * 0.1);
  }, 0.2);
  b.part('cape', (k) => {
    for (let i = -4; i <= 4; i++) folha(k, [i * 0.2, 0.12 - Math.abs(i) * 0.05, -0.05 + Math.abs(i) * 0.06], [0.45, i * 0.2, i * 0.07], 1.35, i % 3 === 0 ? '#6b4a26' : i % 2 ? FOLHA : COURO2);
    for (let i = -3; i <= 3; i++) folha(k, [i * 0.26, 0.2, -0.02], [0.65, i * 0.22, 0], 0.8, FOLHA2);
    vitoria(k, [0.62, 0.22, 0.25], 0.38, [0.1, 0, -0.45]); vitoria(k, [-0.66, 0.2, 0.3], 0.3, [0.1, 0, 0.5]);
  });
  b.part('cape2', (k) => { // rede de pesca
    const P = (u: number, v: number): V3 => [u * (0.85 + v * 0.45), -v * 1.35, -0.1 - v * 0.25 + u * u * 0.4];
    for (let j = 0; j < 5; j++) for (let i = -5; i < 5; i++) for (const d of [0, 1]) tubo(k, P((i + d) / 5, j / 5), P((i + 1 - d) / 5, (j + 1) / 5), 0.011, 0.011, REDE, { seg: 3 });
    for (let i = -5; i < 5; i++) tubo(k, P(i / 5, 1), P((i + 1) / 5, 1), 0.024, 0.024, REDE, { seg: 4 });
    for (let i = -4; i <= 4; i += 2) { const p = P(i / 4, 1); ossinho(k, p, 0.22, i * 0.1); folha(k, [p[0] + 0.15, p[1] + 0.5, p[2] - 0.05], [0.1, i * 0.2, 0.2], 0.6, FOLHA); } cabaca(k, 0.5, -0.9, -0.4); cabaca(k, -0.7, -1.15, -0.4, 0.85);
  });
  b.soft(['chest', 'neck', 'head'], (k) => cadeia(k, [[0, 2.85, 0.35], [0, 3.25, 0.6], [0, 3.6, 0.92]], 0.36, 0.27, COURO, { seg: 10 }), 0.14);
  b.part('head', (k) => {
    k.sphere(0.38, COURO, [0, 0.06, 0.02], { seg: 12, s: [1.12, 0.82, 1] });
    k.geo(new THREE.CylinderGeometry(0.14, 0.29, 1.15, 10), COURO, { p: [0, 0.01, 0.82], r: [Math.PI / 2, 0, 0], s: [1.2, 1, 0.55] }); k.sphere(0.19, COURO, [0, 0.04, 1.4], { seg: 10, s: [1.15, 0.6, 0.95] });
    for (let i = 0; i < 5; i++) k.sphere(0.07, COURO2, [0, 0.16 - i * 0.012, 0.42 + i * 0.2], { seg: 6, s: [1, 0.6, 1.4] });
    for (const q of [-1, 1]) {
      k.sphere(0.16, COURO2, [q * 0.24, 0.24, 0.2], { seg: 9 }); k.sphere(0.095, AMBAR, [q * 0.26, 0.29, 0.3], { seg: 9, glow: 1.3 }); k.box(0.022, 0.13, 0.02, '#220c02', [q * 0.268, 0.225, 0.39]);
      k.cyl(0.07, 0.0, 0.42, COURO2, [q * 0.3, 0.3, 0.05], { seg: 5 }, [-1.0, 0, -q * 0.7]); k.sphere(0.05, '#14240f', [q * 0.08, 0.12, 1.47], { seg: 6 });
      for (let i = 0; i < 8; i++) k.cyl(0.0, i % 3 ? 0.035 : 0.055, i % 3 ? 0.13 : 0.22, OSSO, [q * (0.3 - i * 0.021), i % 3 ? -0.21 : -0.3, 0.4 + i * 0.135], { seg: 4 });
      racha(k, [[q * 0.2, 0.3, 0.02], [q * 0.3, 0.16, 0.18], [q * 0.32, 0.02, 0.12], [q * 0.3, -0.04, 0.42]]);
    }
    vitoria(k, [0.05, 0.33, -0.18], 0.36, [-0.2, 0, -0.12]);
    for (let i = 0; i < 11; i++) { const a = -2.5 + i * 0.5; cadeia(k, [[Math.sin(a) * 0.28, 0.28, -0.05 - Math.cos(a) * 0.18], [Math.sin(a) * 0.55, -0.05, -0.1 - Math.cos(a) * 0.32], [Math.sin(a) * 0.62, -0.55 - (i % 3) * 0.2, -0.05 - Math.cos(a) * 0.36]], 0.045, 0.012, i % 2 ? CIPO : FOLHA, { seg: 4 }); }
  });
  b.part('hair1', (k) => { for (let i = -3; i <= 3; i++) { cadeia(k, [[i * 0.11, 0, 0], [i * 0.17, -0.35, -0.22], [i * 0.2, -0.65, -0.28]], 0.06, 0.04, i % 2 ? CIPO : FOLHA, { seg: 4 }); folha(k, [i * 0.18, -0.25, -0.22], [0.4, i * 0.2, i * 0.1], 0.42, i % 2 ? FOLHA2 : FOLHA); } });
  b.part('hair2', (k) => { for (let i = -3; i <= 3; i++) cadeia(k, [[i * 0.2, 0, 0], [i * 0.26, -0.45, -0.05], [i * 0.23, -0.9 - (i & 1) * 0.3, 0.05]], 0.04, 0.012, i % 2 ? CIPO : FOLHA, { seg: 4 }); vitoria(k, [0.22, -0.45, -0.14], 0.15, [-1.3, 0, 0]); vitoria(k, [-0.4, -0.2, -0.1], 0.12, [-1.3, 0, 0.3]); });
  b.part('jaw', (k) => {
    k.geo(new THREE.CylinderGeometry(0.11, 0.24, 1.15, 9), VENTRE, { p: [0, -0.1, 0.66], r: [Math.PI / 2, 0, 0], s: [1.2, 1, 0.42] }); k.box(0.3, 0.02, 0.95, '#8c2455', [0, -0.055, 0.66], { glow: 0.12 });
    for (const q of [-1, 1]) for (let i = 0; i < 7; i++) k.cyl(i === 5 ? 0.05 : 0.03, 0.0, i === 5 ? 0.22 : 0.12, OSSO, [q * (0.24 - i * 0.02), -0.05, 0.38 + i * 0.13], { seg: 4 });
    for (let i = 0; i < 4; i++) cadeia(k, [[-0.15 + i * 0.1, -0.2, 0.3], [-0.18 + i * 0.12, -0.55 - (i & 1) * 0.18, 0.28]], 0.025, 0.006, CIPO, { seg: 4 });
  });
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    b.part('upArm' + s, (k) => { k.sphere(0.27, COURO, [0, 0, 0], { seg: 9 }); tubo(k, [0, 0, 0], [q * 0.22, -0.8, 0], 0.22, 0.15, COURO, { seg: 9 }); for (let i = 0; i < 3; i++) k.cyl(0.07, 0.0, 0.2, COURO2, [q * (0.2 + i * 0.05), -0.12 - i * 0.2, -0.08], { seg: 4 }, [0, 0, -q * 1.3]); folha(k, [q * 0.12, 0.2, 0], [0, q * 1.57, q * 0.35], 0.75, FOLHA); racha(k, [[q * 0.1, -0.2, 0.2], [q * 0.2, -0.4, 0.18], [q * 0.12, -0.6, 0.17]]); });
    b.part('loArm' + s, (k) => { k.sphere(0.165, COURO, [0, 0, 0], { seg: 8 }); tubo(k, [0, 0, 0], [0, -0.72, 0.18], 0.16, 0.11, COURO, { seg: 9 }); for (let i = 0; i < 3; i++) tubo(k, [0, -0.5 - i * 0.07, 0.125 + i * 0.018], [0, -0.55 - i * 0.07, 0.138 + i * 0.018], 0.15, 0.15, REDE, { seg: 8 }); ossinho(k, [q * 0.15, -0.55, 0.18], 0.25, q * 0.2); });
    b.part('hand' + s, (k) => { k.sphere(0.15, COURO2, [0, -0.06, 0.02], { seg: 8, s: [1.15, 1, 0.9] }); for (let i = -1; i <= 1; i++) { const a: V3 = [i * 0.11, -0.1, 0.08], m: V3 = [i * 0.17, -0.28, 0.2]; tubo(k, a, m, 0.055, 0.04, COURO2, { seg: 5 }); tubo(k, m, [i * 0.18, -0.52, 0.2], 0.042, 0.0, OSSO, { seg: 5 }); } tubo(k, [-q * 0.12, -0.02, 0.06], [-q * 0.22, -0.28, 0.2], 0.05, 0.0, OSSO, { seg: 5 }); });
    b.part('upLeg' + s, (k) => { k.sphere(0.3, COURO, [0, 0, 0], { seg: 9 }); tubo(k, [0, 0, 0], [q * 0.1, -0.72, 0.28], 0.29, 0.17, COURO, { seg: 9 }); });
    b.part('loLeg' + s, (k) => { k.sphere(0.18, COURO, [0, 0, 0], { seg: 8 }); tubo(k, [0, 0, 0], [0, -0.7, -0.3], 0.17, 0.12, COURO2, { seg: 9 }); });
    b.part('foot' + s, (k) => { k.sphere(0.2, COURO2, [0, -0.04, 0.08], { seg: 9, s: [1.15, 0.6, 1.4] }); for (let i = -1; i <= 1; i++) { tubo(k, [i * 0.1, -0.06, 0.2], [i * 0.2, -0.1, 0.5], 0.08, 0.05, COURO2, { seg: 6 }); tubo(k, [i * 0.2, -0.1, 0.5], [i * 0.23, -0.17, 0.72], 0.045, 0.0, OSSO, { seg: 5 }); } });
  }
  [['tail1', 0.42, 0.3, [0, -0.55, -0.85]], ['tail2', 0.3, 0.19, [0, -0.5, -0.95]], ['tail3', 0.19, 0.03, [0, -0.02, -1.15]]].forEach(([n, r0, r1, e]: any) => b.part(n, (k) => {
    tubo(k, [0, 0, 0], e, r0, r1, COURO, { seg: 10, jitter: 0.08 }); k.sphere(r0, COURO, [0, 0, 0], { seg: 9 });
    for (let i = 0; i < 4; i++) { const t = i / 4 + 0.08, r = r0 + (r1 - r0) * t; for (const q of [-1, 1]) k.cyl(r * 0.28, 0.0, r * 1.1, COURO2, [q * r * 0.45, e[1] * t + r * 0.75, e[2] * t], { seg: 4 }, [-0.7, 0, -q * 0.25]); }
  }));
  // cajado torto com o caldeirão-lampião
  b.part('handR', (k) => {
    cadeia(k, [[0.04, -2.0, 0.15], [-0.04, -1.2, 0.3], [0.05, -0.45, 0.22], [0, -0.06, 0.16], [-0.08, 0.6, 0.12], [0.06, 1.25, 0.2], [-0.02, 1.8, 0.14], [-0.08, 2.08, 0.4], [-0.1, 1.98, 0.68], [-0.1, 1.72, 0.76]], 0.1, 0.055, PAU, { seg: 7 });
    cadeia(k, [[0.05, 1.3, 0.2], [0.35, 1.6, 0.1], [0.3, 1.9, 0.02]], 0.05, 0.012, PAU, { seg: 5 }); folha(k, [0.3, 1.92, 0.02], [0, 0, 0.9], 0.3, FOLHA2); cabaca(k, 0.16, 1.05, 0.28, 0.8); for (let i = 0; i < 3; i++) ossinho(k, [0.02, 1.55, 0.22 + i * 0.06], 0.35, (i - 1) * 0.35);
  });
  b.part('lamp', (k) => {
    tubo(k, [0, 0.3, 0], [0, 0, 0], 0.014, 0.014, '#3b3b42', { seg: 4 });
    for (const q of [-1, 1]) tubo(k, [0, 0, 0], [q * 0.26, -0.3, 0], 0.012, 0.012, '#3b3b42', { seg: 4 });
    k.lathe([[0.02, -0.74], [0.24, -0.68], [0.34, -0.52], [0.3, -0.34], [0.25, -0.29], [0.3, -0.26]], '#2c2a35', [0, 0, 0], { seg: 12, metal: 0.6, rough: 0.4 });
    k.sphere(0.25, FOGO, [0, -0.31, 0], { seg: 10, s: [1, 0.45, 1], glow: 1.5 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.cyl(0.07, 0.0, 0.28 + (i % 2) * 0.16, i % 2 ? FOGO : '#d8ff8a', [Math.cos(a) * 0.13, -0.3, Math.sin(a) * 0.13], { seg: 5, glow: 1.2 }); k.sphere(0.032, FOGO, [Math.cos(a) * 0.335, -0.52, Math.sin(a) * 0.335], { seg: 5, glow: 1 }); }
  });
  return b.build({ height: 4.4, runSpeed: 5, anims: anims(), weapon: ['lamp', [0, -0.3, 0]], anchors: { head: ['head', [0, 0.1, 0.8]], handL: ['handL', [0, -0.3, 0.2]] },
    post: (bn, t) => { bn.lamp.rotation.set(-bn.handR.rotation.x - bn.loArmR.rotation.x - bn.upArmR.rotation.x + Math.sin(t * 1.9) * 0.16, 0, -bn.upArmR.rotation.z + Math.sin(t * 2.6) * 0.14); bn.hair2.rotation.z += Math.sin(t * 1.7) * 0.07; bn.tail3.rotation.y += Math.sin(t * 1.4) * 0.15; } });
}

const S = Math.sin;
const R = (o: Record<string, V3>): Pose => Object.fromEntries(Object.entries(o).map(([k, r]) => [k, { r }]));
/** postura base: braço do cajado à frente, esquerdo pendendo com garras */
const base: Record<string, V3> = { upArmR: [-0.25, 0, -0.38], loArmR: [-0.45, 0, 0], handR: [0.7, 0, 0.38], upArmL: [-0.15, 0, 0.3], loArmL: [-0.55, 0, 0] };
function anims(): Record<string, Clip> {
  const postura = (p: any) => { for (const k in base) p.rot(k, ...base[k]); };
  const anda = (amp: number): Clip => ({ dur: 1, loop: true, fn: (t, p) => { const a = t * TAU; postura(p); for (const [s, f] of [['L', 1], ['R', -1]] as const) p.rot('upLeg' + s, -S(a) * amp * f).rot('loLeg' + s, Math.max(0, Math.cos(a) * f) * amp).rot('foot' + s, -Math.max(0, Math.cos(a) * f) * amp * 0.5);
    p.pos('hips', 0, Math.abs(S(a)) * 0.12 - 0.05, 0).rot('hips', 0, S(a) * 0.14, S(a) * 0.05).rot('chest', 0.08, -S(a) * 0.2).rot('head', -0.05, S(a) * 0.1).rot('upArmL', S(a) * amp * 0.7).rot('tail1', 0, -S(a) * 0.25).rot('tail2', 0, -S(a - 1) * 0.35).rot('tail3', 0, -S(a - 2) * 0.4).rot('cape', 0.15 + S(a * 2) * 0.08).rot('jaw', 0.1); } });
  const k = (keys: Record<number, Record<string, V3>>, dur = 1): Clip => ({ dur, keys: Object.fromEntries(Object.entries(keys).map(([t, v]) => [t, R({ ...base, ...v })])) });
  const zero: Record<string, V3> = { chest: [0, 0, 0], spine: [0, 0, 0], head: [0, 0, 0], neck: [0, 0, 0], jaw: [0.1, 0, 0], hips: [0, 0, 0], tail1: [0, 0, 0], tail2: [0, 0, 0], tail3: [0, 0, 0] };
  const garra = (s: 'L' | 'R', q: number): Clip => k({ 0: zero, 0.38: { ['upArm' + s]: [-2.3, -q * 0.5, q * 1.2], ['loArm' + s]: [-0.7, 0, 0], chest: [-0.15, q * 0.75, 0], head: [0, -q * 0.3, 0], jaw: [0.6, 0, 0] }, 0.52: { ['upArm' + s]: [-1.1, q * 0.7, -q * 0.6], ['loArm' + s]: [-0.2, 0, 0], chest: [0.35, -q * 0.75, 0], spine: [0.25, 0, 0], jaw: [0.2, 0, 0] }, 0.72: { ['upArm' + s]: [-0.6, q * 0.7, -q * 0.6], chest: [0.3, -q * 0.6, 0] }, 1: zero });
  return {
    idle: { dur: 4, loop: true, fn: (t, p) => { const a = t * TAU, b = S(a * 2); postura(p); p.pos('hips', 0, b * 0.035, 0).rot('chest', 0.03 + b * 0.03).rot('neck', S(a) * 0.08, S(a) * 0.15).rot('head', -b * 0.05, S(a + 1) * 0.2, S(a) * 0.08).rot('jaw', 0.12 + Math.max(0, S(a * 3)) * 0.15).rot('upArmL', b * 0.07).rot('handL', S(a * 3) * 0.2).rot('tail1', 0, S(a) * 0.22).rot('tail2', 0, S(a - 1) * 0.3).rot('tail3', 0, S(a - 2) * 0.4).rot('cape', b * 0.05); } },
    walk: anda(0.45), run: anda(0.7),
    garraL: garra('L', 1), garraR: garra('R', -1),
    rabada: k({ 0: zero, 0.45: { hips: [0, 0.9, 0], tail1: [-0.25, 0.8, 0], tail2: [0, 0.7, 0], tail3: [0, 0.6, 0], chest: [0.3, -0.4, 0], head: [0, -0.8, 0] }, 0.6: { hips: [0, -2.2, 0], tail1: [-0.3, -0.5, 0], tail2: [0, -0.7, 0], tail3: [0, -0.6, 0] }, 0.82: { hips: [0, -6.283, 0], tail1: [0, -0.2, 0] }, 1: { ...zero, hips: [0, -6.283, 0] } }),
    lancar: k({ 0: zero, 0.4: { upArmL: [-3.0, 0, 0.6], loArmL: [-1.1, 0, 0], chest: [-0.35, 0.5, 0], head: [-0.2, -0.3, 0], jaw: [0.5, 0, 0] }, 0.53: { upArmL: [-0.9, 0, -0.1], loArmL: [-0.1, 0, 0], chest: [0.45, -0.3, 0] }, 1: zero }),
    feitico: k({ 0: zero, 0.45: { upArmR: [-2.1, 0, -0.5], handR: [2.0, 0, 0.5], upArmL: [-1.9, 0, 0.9], loArmL: [-0.8, 0, 0], chest: [-0.3, 0, 0], head: [-0.35, 0, 0], jaw: [0.7, 0, 0] }, 0.55: { upArmR: [-0.5, 0, -0.3], handR: [0.6, 0, 0.3], upArmL: [-0.9, 0, 0.6], chest: [0.4, 0, 0], head: [0.2, 0, 0] }, 1: zero }),
    cantar: { dur: 2, loop: true, fn: (t, p) => { const a = t * TAU; postura(p); p.rot('upArmR', -1.5 + S(a) * 0.15, 0, -0.3).rot('handR', 1.3, 0, 0).rot('upArmL', -1.3 - S(a) * 0.2, 0, 0.7 + S(a) * 0.2).rot('chest', -0.15, S(a) * 0.25, 0).rot('spine', 0, 0, S(a) * 0.1).rot('head', -0.35, S(a + 1) * 0.2, S(a) * 0.25).rot('jaw', 0.55 + S(a * 3) * 0.15).rot('tail2', 0, S(a) * 0.4); } },
    roar: k({ 0: zero, 0.2: { chest: [0.45, 0, 0], head: [0.4, 0, 0], upArmL: [0.3, 0, 0.4] }, 0.4: { chest: [-0.45, 0, 0], neck: [-0.3, 0, 0], head: [-0.4, 0, 0], jaw: [1.0, 0, 0], upArmL: [-0.8, 0, 1.6], upArmR: [-1.0, 0, -1.4], tail1: [0.3, 0.3, 0] }, 0.8: { chest: [-0.4, 0, 0], head: [-0.3, 0.15, 0], jaw: [0.9, 0, 0], upArmL: [-0.8, 0, 1.6], upArmR: [-1.0, 0, -1.4], tail1: [0.3, -0.3, 0] }, 1: zero }, 1.6),
    hit: { dur: 0.3, upper: true, keys: { 0: R({ head: [0, 0, 0] }), 0.3: R({ head: [-0.25, 0.2, 0], chest: [-0.12, -0.1, 0] }), 1: R({ head: [0, 0, 0], chest: [0, 0, 0] }) } },
    stun: { dur: 1.6, loop: true, fn: (t, p) => { const a = S(t * TAU); postura(p); p.pos('hips', 0, -0.35, 0).rot('spine', 0.35, 0, a * 0.1).rot('chest', 0.25).rot('head', 0.35, 0, a * 0.3).rot('jaw', 0.5).rot('upArmL', -0.3).rot('upLegL', -0.45).rot('upLegR', -0.45).rot('loLegL', 0.7).rot('loLegR', 0.7).rot('foot' + 'L', -0.25).rot('footR', -0.25); } },
    die: { dur: 3, keys: { 0: { hips: { r: [0, 0, 0], p: [0, 0, 0] } }, 0.18: { hips: { r: [-0.25, 0, 0], p: [0, 0.1, 0] }, chest: { r: [-0.5, 0, 0] }, head: { r: [-0.6, 0, 0] }, jaw: { r: [1.0, 0, 0] }, upArmL: { r: [-1.6, 0, 1.4] }, upArmR: { r: [-1.6, 0, -1.4] } }, 0.4: { hips: { r: [0, 0.2, 0], p: [0, -0.7, 0] }, upLegL: { r: [-1.0, 0, 0] }, upLegR: { r: [-1.0, 0, 0] }, loLegL: { r: [1.7, 0, 0] }, loLegR: { r: [1.7, 0, 0] } }, 0.75: { hips: { r: [0.9, 0.2, 0.25], p: [0, -1.2, 0.3] }, chest: { r: [0.3, 0, 0] } }, 1: { hips: { r: [1.35, 0.25, 0.3], p: [0, -1.35, 0.5] }, chest: { r: [0.15, 0, 0] }, neck: { r: [0.2, 0, 0] }, head: { r: [-0.5, 0.4, 0.3] }, jaw: { r: [0.6, 0, 0] }, upArmL: { r: [-2.4, 0, 0.9] }, upArmR: { r: [-2.0, 0, -1.0] }, loLegL: { r: [0.6, 0, 0] }, loLegR: { r: [0.4, 0, 0] }, tail1: { r: [-0.4, 0.5, 0] }, tail2: { r: [-0.5, 0.4, 0] } } } },
  };
}
