/** Modelo do Rei Siri: siri colossal com coroa de coral, destroços encravados e cristais do Caos. */
import * as THREE from 'three';
import { RigBuilder, type BoneDef, type Clip, type Pose, type V3 } from '../rig';
import { Kit } from '../../world/kit';
import { TAU } from '../../core/math';
import { clip, osso } from '../mobs/lote1_util';

const CASCO = '#12566e', ESCURO = '#0a3346', CLARO = '#2b8c9e', BARRIGA = '#e8cf9f', PERNA = '#1b6680', PONTA = '#f08a2a', OSSO = '#f2e3c2', ROXO = '#8a4bff', ROXO2 = '#c9a0ff', CORAL = '#e8506a', CORAL2 = '#ff8e5c', OURO = '#d9a836';
const LADOS = [['L', 1], ['R', -1]] as const, PATAS = [0, 1, 2, 3] as const;
const RX = 2.4, RY = 0.9, RZ = 1.7;
/** ponto em cima do casco */
const topo = (x: number, z: number, d = 0): V3 => [x, RY * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2 - (z / RZ) ** 2)) + d, z];

function ossos(): BoneDef[] {
  const b: BoneDef[] = [{ name: 'body', parent: null, pos: [0, 1.75, 0] }, { name: 'olhos', parent: 'body', pos: [0, 0.2, 1.5] }];
  for (const [s, q] of LADOS) {
    for (const i of PATAS) b.push({ name: 'pata' + s + i, parent: 'body', pos: [q * (1.9 - Math.abs(i - 1) * 0.12), -0.25, 0.6 - i * 0.55] }, { name: 'tip' + s + i, parent: 'pata' + s + i, pos: [q * 0.95, 0.55, -i * 0.12] });
    b.push({ name: 'braco' + s, parent: 'body', pos: [q * 1.75, -0.15, 1.05] }, { name: 'pinca' + s, parent: 'braco' + s, pos: [q * 0.95, 0.25, 0.85] }, { name: 'dedo' + s, parent: 'pinca' + s, pos: [-q * 0.1, q > 0 ? 0.35 : 0.22, q > 0 ? 0.65 : 0.45] });
  }
  return b;
}
function craca(k: Kit, p: V3, r: number) { osso(k, p, [p[0], p[1] + r * 0.9, p[2]], r, r * 0.55, '#cfc6b0', { flat: true }, 7); k.sphere(r * 0.42, '#3a2c2c', [p[0], p[1] + r * 0.88, p[2]], { seg: 6, s: [1, 0.35, 1] }); }
function cristal(k: Kit, p: V3, dir: V3, h: number, r: number) {
  const m: V3 = [p[0] + dir[0] * h * 0.7, p[1] + dir[1] * h * 0.7, p[2] + dir[2] * h * 0.7], e: V3 = [p[0] + dir[0] * h, p[1] + dir[1] * h, p[2] + dir[2] * h];
  osso(k, p, m, r * 0.6, r, ROXO, { glow: 0.18, flat: true, rough: 0.2 }, 5); osso(k, m, e, r, 0.01, ROXO2, { glow: 0.34, flat: true, rough: 0.2 }, 5);
}
function coral(k: Kit, p: V3, dir: V3, len: number, r: number, cor: string, n = 2) {
  const e: V3 = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len];
  osso(k, p, e, r, r * 0.65, cor, { rough: 0.6 }, 6); k.sphere(r * 0.8, n ? cor : '#ffd9a8', e, { seg: 6 });
  if (n) for (const q of [-1, 1]) coral(k, e, [dir[0] + q * 0.55, dir[1] + 0.15, dir[2] + q * 0.25 * (n - 1.5)], len * 0.62, r * 0.65, cor, n - 1);
}
function casco(k: Kit) {
  k.sphere(1, CASCO, [0, 0, 0], { seg: 30, s: [RX, RY, RZ], rough: 0.35, jitter: 0.04 });
  k.sphere(1, BARRIGA, [0, -0.22, 0.04], { seg: 20, s: [RX * 0.93, RY * 0.78, RZ * 0.94] });
  // gomos do casco
  for (const [x, z, r] of [[0, 0.1, 0.75], [-1.15, 0.15, 0.62], [1.15, 0.15, 0.62], [-0.65, -0.75, 0.55], [0.65, -0.75, 0.55], [0, 0.95, 0.45]] as const) k.sphere(r, CLARO, topo(x, z, -r * 0.3), { seg: 14, s: [1.15, 0.5, 0.95], rough: 0.4 });
  // borda serrilhada e espinhos laterais
  for (const q of [-1, 1]) {
    for (let i = 0; i < 6; i++) { const a = 0.18 + i * 0.22, x = q * Math.sin(a) * RX * 0.97, z = Math.cos(a) * RZ * 0.97; osso(k, [x, 0.06, z], [x * 1.13, 0.2, z * 1.16], 0.2, 0.01, OSSO, {}, 6); }
    osso(k, [q * 2.25, 0.05, 0], [q * 3.25, 0.4, -0.25], 0.34, 0.01, PONTA, {}, 8);
    for (let i = 0; i < 4; i++) { const a = 1.9 + i * 0.3, x = q * Math.sin(a) * RX * 0.97, z = Math.cos(a) * RZ * 0.97; osso(k, [x, 0.05, z], [x * 1.12, 0.14, z * 1.14], 0.14, 0.01, CLARO, {}, 5); }
    osso(k, [q * 0.2, -0.2, 1.55], [q * 0.55, -0.5, 1.85], 0.14, 0.04, PONTA);
  }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.35 + ((i * 7) % 11) / 18, x = Math.sin(a) * RX * r, z = Math.cos(a) * RZ * r; craca(k, topo(x, z, -0.05), 0.08 + ((i * 5) % 7) * 0.018); }
  // coroa de coral (alta, na testa) com aro dourado
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, x = Math.sin(a) * 0.62, z = 0.35 + Math.cos(a) * 0.55, frente = Math.cos(a) > 0.3; coral(k, topo(x, z, 0), [Math.sin(a) * 0.28, 1, Math.cos(a) * 0.28], frente ? 0.55 : 0.42, 0.12, i % 2 ? CORAL : CORAL2, 2); const b = ((i + 1) / 9) * TAU; osso(k, topo(x, z, 0.12), topo(Math.sin(b) * 0.62, 0.35 + Math.cos(b) * 0.55, 0.12), 0.09, 0.09, OURO, { metal: 0.85, rough: 0.3 }, 6); }
  k.sphere(0.17, '#46d5ff', topo(0, 0.95, 0.2), { seg: 8, glow: 0.35, flat: true });
  // canhão encravado
  osso(k, topo(-1.05, -0.35, -0.35), [-2.05, 1.65, -0.9], 0.36, 0.25, '#2c2c34', { metal: 0.8, rough: 0.45 }, 12);
  for (const t of [0.35, 0.65, 0.98]) { const a = topo(-1.05, -0.35, -0.35), x = a[0] + (-2.05 - a[0]) * t, y = a[1] + (1.65 - a[1]) * t, z = a[2] + (-0.9 - a[2]) * t; k.geo(new THREE.TorusGeometry(0.36 - t * 0.1, 0.07, 6, 14), '#6b4a2e', { p: [x, y, z], r: [0.75, -1.05, 0] }, { metal: 0.6 }); }
  k.sphere(0.18, '#101015', [-2.08, 1.67, -0.91], { seg: 8 });
  // mastro quebrado com vela rasgada
  osso(k, topo(0.9, -0.7, -0.3), [1.55, 2.45, -1.55], 0.17, 0.11, '#7a5232', {}, 8);
  osso(k, [0.75, 1.75, -1.45], [2.15, 2.05, -1.1], 0.08, 0.08, '#63422a', {}, 6);
  k.extrude([[-0.68, 0], [0.68, 0], [0.55, -0.55], [0.3, -0.42], [0.12, -0.85], [-0.15, -0.5], [-0.38, -0.72], [-0.6, -0.35]], 0.04, '#e4d8bd', { p: [1.45, 1.88, -1.26], r: [0.25, -0.22, 0.2] });
  for (const d of [0, 0.12, 0.24]) osso(k, [1.55, 2.45 - d, -1.55], [1.5 + d, 2.62, -1.5 - d], 0.04, 0.005, '#7a5232', {}, 4);
  // cristais do Caos rachando o casco
  const C: [number, number, V3, number][] = [[1.45, -0.25, [0.45, 1, -0.2], 1.05], [1.75, 0.05, [0.8, 0.8, 0.1], 0.65], [1.2, -0.55, [0.1, 1, -0.5], 0.6], [-0.35, -1.15, [-0.2, 1, -0.6], 0.85], [-0.05, -1.25, [0.25, 0.9, -0.7], 0.5], [-1.6, 0.5, [-0.7, 0.9, 0.2], 0.6]];
  for (const [x, z, d, h] of C) cristal(k, topo(x, z, -0.1), d, h, h * 0.2);
  const rachas: [number, number][][] = [[[1.45, -0.25], [1.0, 0.25], [0.95, 0.75], [0.5, 1.05]], [[1.45, -0.25], [0.75, -0.3], [0.3, -0.75], [-0.35, -1.15]], [[-1.6, 0.5], [-1.1, 0.2], [-0.8, 0.55]], [[1.75, 0.05], [1.9, 0.55], [1.55, 0.85]]];
  for (const l of rachas) for (let i = 1; i < l.length; i++) osso(k, topo(l[i - 1][0], l[i - 1][1], 0.05), topo(l[i][0], l[i][1], 0.05), 0.055, 0.035, ROXO, { glow: 0.4 }, 5);
}
function pinca(k: Kit, q: number, f: number) {
  k.sphere(0.62 * f, CASCO, [0, 0, 0.35 * f], { seg: 18, s: [0.9, 0.85, 1.35], rough: 0.35 });
  k.sphere(0.44 * f, CLARO, [0, 0.28 * f, 0.3 * f], { seg: 12, s: [0.85, 0.65, 1.3], rough: 0.4 });
  osso(k, [0, -0.2 * f, 0.9 * f], [-q * 0.25 * f, -0.2 * f, 2.05 * f], 0.34 * f, 0.02, BARRIGA, {}, 9);
  osso(k, [-q * 0.14 * f, -0.2 * f, 1.5 * f], [-q * 0.25 * f, -0.2 * f, 2.07 * f], 0.17 * f, 0.01, PONTA, {}, 8);
  for (let i = 0; i < 4; i++) { const z = (1 + i * 0.24) * f; osso(k, [-q * i * 0.04, -0.02 * f, z], [-q * i * 0.04, 0.2 * f, z + 0.05], 0.08 * f, 0.005, OSSO, {}, 5); }
  for (let i = 0; i < 4; i++) osso(k, [q * 0.4 * f, 0.25 * f, i * 0.28 * f], [q * 0.72 * f, 0.5 * f, i * 0.28 * f + 0.1], 0.11 * f, 0.005, PONTA, {}, 5);
  craca(k, [q * 0.15 * f, 0.5 * f, 0.1], 0.15 * f); craca(k, [-q * 0.1 * f, 0.52 * f, 0.55 * f], 0.1 * f);
  if (q > 0) { cristal(k, [0.1, 0.45 * f, 0.35], [0.3, 1, 0.1], 0.65, 0.14); coral(k, [-0.15, 0.55, -0.1], [-0.2, 1, -0.3], 0.3, 0.07, CORAL, 1); }
}

const S = Math.sin;
const andar = (amp: number, freq: number): Clip => ({ dur: 1, loop: true, fn: (t, p) => {
  p.pos('body', 0, Math.abs(S(t * TAU * freq)) * 0.12, 0).rot('body', 0, S(t * TAU) * 0.06, S(t * TAU * freq) * 0.04);
  for (const [s, q] of LADOS) { for (const i of PATAS) { const a = t * TAU * freq + i * 2.1 + (q > 0 ? 0 : 1.6); p.rot('pata' + s + i, S(a) * 0.14, S(a) * 0.18, q * Math.max(0, S(a + 1.5)) * amp).rot('tip' + s + i, 0, 0, -q * Math.max(0, S(a + 1.5)) * amp * 0.6); } p.rot('braco' + s, S(t * TAU + q) * 0.08, 0, 0).rot('dedo' + s, -0.18 - S(t * TAU * 2 + q) * 0.12); }
} });
const br = (rx: number, ry: number, rz: number, dedo: number, lados: 'LR' | 'L' | 'R' = 'LR'): Pose => { const o: Pose = {}; for (const [s, q] of LADOS) if (lados.includes(s)) { o['braco' + s] = { r: [rx, q * ry, q * rz] }; o['dedo' + s] = { r: [dedo, 0, 0] }; } return o; };
const patas = (v: number): Pose => { const o: Pose = {}; for (const [s, q] of LADOS) for (const i of PATAS) { o['pata' + s + i] = { r: [0, 0, q * v] }; o['tip' + s + i] = { r: [0, 0, q * v * 0.7] }; } return o; };
const pincada = (s: 'L' | 'R', q: number): Clip => clip(0.6, { 0.3: { body: { r: [-0.18, q * 0.35, 0], p: [0, 0.2, -0.3] }, ...br(-0.9, q * 0.5 * q, 0.35, -0.85, s) }, 0.52: { body: { r: [0.16, -q * 0.3, 0], p: [0, -0.2, 0.55] }, ...br(0.3, -0.75, -0.1, 0.1, s) }, 0.75: { body: { r: [0.08, -q * 0.2, 0], p: [0, -0.1, 0.3] }, ...br(0.2, -0.5, 0, 0.05, s) } });

function anims(): Record<string, Clip> {
  return {
    idle: { dur: 3, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('body', 0, a * 0.07, 0).rot('olhos', a * 0.1, S(t * TAU + 1) * 0.22); for (const [s, q] of LADOS) { p.rot('braco' + s, a * 0.07 * q, 0, q * a * 0.05).rot('dedo' + s, -0.2 - Math.max(0, S(t * TAU * 3 + q)) * 0.35); for (const i of PATAS) p.rot('pata' + s + i, 0, 0, q * S(t * TAU + i * 1.7) * 0.035); } } },
    walk: andar(0.3, 2), run: andar(0.45, 3),
    pincaL: pincada('L', 1), pincaR: pincada('R', -1),
    pinca2: clip(0.7, { 0.32: { body: { r: [-0.45, 0, 0], p: [0, 0.45, -0.35] }, ...br(-1.25, 0.25, 0.3, -0.9) }, 0.52: { body: { r: [0.28, 0, 0], p: [0, -0.35, 0.6] }, ...br(0.35, -0.55, 0, 0.12) }, 0.78: { body: { r: [0.15, 0, 0], p: [0, -0.2, 0.3] }, ...br(0.2, -0.4, 0, 0.1) } }),
    armar: clip(1.3, { 0.25: { body: { r: [-0.1, -1.45, 0.12], p: [0, -0.35, 0] }, ...br(-0.5, 0.45, 0.35, -0.9), ...patas(0.12) }, 1: { body: { r: [-0.1, -1.45, 0.18], p: [0, -0.45, 0] }, ...br(-0.6, 0.55, 0.45, -1), ...patas(0.18) } }, true),
    investida: { dur: 0.4, loop: true, fn: (t, p) => { p.rot('body', 0, -1.45, -0.18).pos('body', 0, -0.15, 0); for (const [s, q] of LADOS) { p.rot('braco' + s, -0.2, -q * 0.3, q * 0.3).rot('dedo' + s, -0.8); for (const i of PATAS) { const a = t * TAU + i * 1.6 + (q > 0 ? 0 : 1.6); p.rot('pata' + s + i, S(a) * 0.2, 0, q * Math.max(0, S(a)) * 0.6); } } } },
    chuva: clip(2.4, { 0.18: { body: { r: [-0.4, 0, 0], p: [0, 0.3, 0] }, ...br(-1.35, 0.2, 0.5, -0.9) }, 0.45: { body: { r: [-0.45, 0, 0.08], p: [0, 0.4, 0] }, ...br(-1.5, 0.35, 0.6, -0.4) }, 0.7: { body: { r: [-0.4, 0, -0.08], p: [0, 0.35, 0] }, ...br(-1.35, 0.15, 0.5, -0.9) } }),
    preparaGiro: clip(1.1, { 0.6: { body: { r: [0, -0.9, 0], p: [0, -0.35, 0] }, ...br(0, 0.8, 0.15, -0.8) }, 1: { body: { r: [0, -1.1, 0], p: [0, -0.4, 0] }, ...br(0, 0.9, 0.15, -0.9) } }, true),
    giro: clip(0.8, { 0: { body: { r: [0, -1.1, 0], p: [0, -0.3, 0] }, ...br(-0.1, 0.9, 0.2, -0.9) }, 0.85: { body: { r: [0, TAU * 2, 0], p: [0, 0.2, 0] }, ...br(-0.15, 0.85, 0.3, -0.8) }, 1: { body: { r: [0, TAU * 2, 0] } } }),
    mergulho: clip(0.9, { 0.3: { body: { r: [-0.25, 0, 0], p: [0, 0.3, 0] }, ...br(-1, 0, 0.4, -0.5) }, 1: { body: { r: [0.15, 2.5, 0], p: [0, -4.6, 0] }, ...br(0.3, -0.5, 0, 0), ...patas(0.5) } }, true),
    emergir: clip(1, { 0: { body: { r: [-0.2, -2, 0], p: [0, -4.6, 0] } }, 0.3: { body: { r: [-0.4, 0, 0], p: [0, 1.3, 0] }, ...br(-1.3, 0.2, 0.6, -0.9), ...patas(0.4) }, 0.65: { body: { r: [0.12, 0, 0], p: [0, -0.35, 0] }, ...br(0.2, -0.2, 0, 0) } }),
    onda: clip(1.6, { 0.55: { body: { r: [-0.55, 0, 0], p: [0, 0.6, -0.3] }, ...br(-1.5, 0.1, 0.45, -0.8) }, 0.7: { body: { r: [0.3, 0, 0], p: [0, -0.55, 0.3] }, ...br(0.45, -0.4, 0.1, 0.1), ...patas(0.25) }, 0.85: { body: { r: [0.15, 0, 0], p: [0, -0.3, 0.1] } } }),
    carga: { dur: 0.7, loop: true, fn: (t, p) => { const a = S(t * TAU), b = S(t * TAU * 4); p.pos('body', b * 0.05, -0.3 + a * 0.08, 0).rot('body', -0.18, 0, b * 0.025); for (const [s, q] of LADOS) { p.rot('braco' + s, -1.2 + a * 0.1, -q * 0.55, q * 0.25).rot('dedo' + s, -0.9 + b * 0.15); for (const i of PATAS) p.rot('pata' + s + i, 0, 0, q * 0.16); } } },
    rugido: clip(1.5, { 0.25: { body: { r: [-0.5, 0, 0], p: [0, 0.5, 0] }, ...br(-1.2, 0.5, 0.65, -1) }, 0.4: { body: { r: [-0.5, 0.08, 0.06], p: [0, 0.55, 0] }, ...br(-1.3, 0.55, 0.7, -0.2) }, 0.55: { body: { r: [-0.5, -0.08, -0.06], p: [0, 0.55, 0] }, ...br(-1.2, 0.5, 0.65, -1) }, 0.75: { body: { r: [-0.45, 0, 0], p: [0, 0.45, 0] }, ...br(-1.2, 0.5, 0.6, -0.3) } }),
    stun: { dur: 1.6, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('body', 0, -0.85, 0).rot('body', 0.16, a * 0.15, a * 0.12).rot('olhos', 0.8, 0, a * 0.5); for (const [s, q] of LADOS) { p.rot('braco' + s, 0.45, 0, -q * 0.05).rot('dedo' + s, -0.5 + a * 0.1); for (const i of PATAS) p.rot('pata' + s + i, 0, 0, q * 0.22).rot('tip' + s + i, 0, 0, q * 0.45); } } },
    die: clip(2.6, { 0.12: { body: { r: [-0.5, 0.2, 0.2], p: [0, 0.5, 0] }, ...br(-1.4, 0.4, 0.6, -1) }, 0.25: { body: { r: [-0.4, -0.25, -0.25], p: [0, 0.6, 0] }, ...br(-1.2, 0.5, 0.5, -0.4) }, 0.4: { body: { r: [-0.45, 0.2, 0.2], p: [0, 0.55, 0] }, ...br(-1.4, 0.3, 0.7, -1) }, 0.7: { body: { r: [0.14, 0, 0.1], p: [0, -1.0, 0] }, ...br(0.5, -0.2, -0.05, -0.2), ...patas(0.45) }, 1: { body: { r: [0.2, 0, 0.14], p: [0, -1.15, 0] }, ...br(0.55, -0.2, -0.08, -0.1), ...patas(0.55) } }, true),
  };
}

export function modeloReiSiri() {
  const b = new RigBuilder(ossos(), 'rei_siri');
  b.part('body', casco);
  b.part('olhos', (k) => {
    for (const q of [-1, 1]) { osso(k, [q * 0.35, -0.1, 0], [q * 0.55, 0.62, 0.45], 0.15, 0.11, PERNA); k.sphere(0.25, '#46d5ff', [q * 0.56, 0.7, 0.48], { seg: 12, glow: 0.25 }); k.box(0.07, 0.26, 0.06, '#10061c', [q * 0.56, 0.57, 0.71]); osso(k, [q * 0.34, 0.84, 0.5], [q * 0.85, 1.02, 0.42], 0.09, 0.02, ESCURO); osso(k, [q * 0.15, 0, 0.1], [q * 0.9, 0.55, 1.15], 0.035, 0.008, PONTA, {}, 4); }
    for (let i = -2; i <= 2; i++) osso(k, [i * 0.13, -0.38, 0.12], [i * 0.15, -0.68, 0.25], 0.07, 0.01, OSSO, {}, 5);
  });
  for (const [s, q] of LADOS) {
    for (const i of PATAS) {
      const j: V3 = [q * 0.95, 0.55, -i * 0.12];
      b.part('pata' + s + i, (k) => { osso(k, [0, 0, 0], j, 0.24, 0.19, PERNA, {}, 8); k.sphere(0.23, PONTA, j, { seg: 8 }); craca(k, [j[0] * 0.55, j[1] * 0.55 + 0.17, j[2] * 0.55], 0.09); });
      b.part('tip' + s + i, (k) => { const m: V3 = [q * 0.55, -0.75, -i * 0.06]; osso(k, [0, 0, 0], m, 0.19, 0.14, CASCO, {}, 8); k.sphere(0.14, PERNA, m, { seg: 6 }); osso(k, m, [q * 0.6, -2.05 + 0.25 - 0.25, -i * 0.08], 0.14, 0.01, PONTA, {}, 7); });
    }
    const f = q > 0 ? 1.3 : 0.75;
    b.part('braco' + s, (k) => { const m: V3 = [q * 0.8, 0.3, 0.2]; osso(k, [0, 0, 0], m, 0.38, 0.3, PERNA); k.sphere(0.36, PONTA, m, { seg: 10 }); osso(k, m, [q * 0.95, 0.25, 0.85], 0.28 * f, 0.4 * f, CASCO); cristal(k, [m[0], m[1] + 0.25, m[2]], [q * 0.3, 1, -0.2], 0.4, 0.09); });
    b.part('pinca' + s, (k) => pinca(k, q, f));
    b.part('dedo' + s, (k) => { osso(k, [0, 0, 0], [-q * 0.05 * f, 0.12 * f, 0.85 * f], 0.27 * f, 0.19 * f, CASCO, {}, 9); osso(k, [-q * 0.05 * f, 0.12 * f, 0.85 * f], [-q * 0.14 * f, -0.33 * f, 1.42 * f], 0.19 * f, 0.01, PONTA, {}, 8); for (let i = 0; i < 3; i++) osso(k, [-q * 0.03, -0.05 * f, (0.3 + i * 0.25) * f], [-q * 0.03, -0.28 * f, (0.34 + i * 0.25) * f], 0.07 * f, 0.005, OSSO, {}, 5); });
  }
  return b.build({ height: 3.5, runSpeed: 7, anims: anims() });
}
