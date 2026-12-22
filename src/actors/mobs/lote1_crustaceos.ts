/** Barra: siri, caranguejo-mago e siri couraçado */
import type { MobDef } from '../../core/types';
import { meleeSwing } from '../../game/ai';
import { RigBuilder, type BoneDef, type Clip, type Pose, type V3 } from '../rig';
import { Kit } from '../../world/kit';
import { TAU } from '../../core/math';
import { CAOS, RUNA, avanco, bola, clip, osso, parado, rumo } from './lote1_util';

interface Cor { casco: string; claro: string; perna: string; ponta: string; barriga: string; olho: string; racha: string }
const PATAS = [0, 1, 2] as const, LADOS = [['L', 1], ['R', -1]] as const;
function ossos(): BoneDef[] {
  const b: BoneDef[] = [{ name: 'body', parent: null, pos: [0, 0.36, 0] }, { name: 'olhos', parent: 'body', pos: [0, 0.1, 0.24] }, { name: 'topo', parent: 'body', pos: [0, 0.14, -0.04] }];
  for (const [s, q] of LADOS) {
    for (const i of PATAS) b.push({ name: 'pata' + s + i, parent: 'body', pos: [q * 0.3, -0.04, 0.08 - i * 0.15] }, { name: 'tip' + s + i, parent: 'pata' + s + i, pos: [q * 0.24, 0.12, -i * 0.035] });
    b.push({ name: 'braco' + s, parent: 'body', pos: [q * 0.3, -0.01, 0.2] }, { name: 'pinca' + s, parent: 'braco' + s, pos: [q * 0.2, 0.08, 0.16] }, { name: 'dedo' + s, parent: 'pinca' + s, pos: [-q * 0.02, 0.05, 0.1] });
  }
  return b;
}
function patas(b: RigBuilder, c: Cor, gordo = 1) {
  for (const [s, q] of LADOS) {
    for (const i of PATAS) {
      b.part('pata' + s + i, (k) => { osso(k, [0, 0, 0], [q * 0.24, 0.12, -i * 0.035], 0.052 * gordo, 0.042 * gordo, c.perna, {}, 6); k.sphere(0.05 * gordo, c.ponta, [q * 0.24, 0.12, -i * 0.035], { seg: 6 }); });
      b.part('tip' + s + i, (k) => { osso(k, [0, 0, 0], [q * 0.12, -0.2, -i * 0.02], 0.042 * gordo, 0.03 * gordo, c.perna, {}, 6); osso(k, [q * 0.12, -0.2, -i * 0.02], [q * 0.13, -0.42, -i * 0.02], 0.03 * gordo, 0.004, c.ponta, {}, 6); });
    }
    b.part('braco' + s, (k) => { osso(k, [0, 0, 0], [q * 0.2, 0.08, 0.02], 0.065, 0.055, c.perna); k.sphere(0.065, c.ponta, [q * 0.2, 0.08, 0.02], { seg: 8 }); osso(k, [q * 0.2, 0.08, 0.02], [q * 0.2, 0.08, 0.16], 0.05, 0.07, c.casco); });
    b.part('pinca' + s, (k) => { k.sphere(0.11, c.casco, [0, 0, 0.08], { seg: 10, s: [0.85, 0.75, 1.3], rough: 0.45 }); k.sphere(0.07, c.claro, [0, 0.045, 0.07], { seg: 7, s: [0.8, 0.55, 1.3] }); osso(k, [q * 0.015, -0.035, 0.16], [-q * 0.045, -0.045, 0.36], 0.05, 0.004, c.ponta); for (let i = 0; i < 3; i++) osso(k, [q * 0.02, 0.06, i * 0.055], [q * 0.045, 0.12, i * 0.055 + 0.02], 0.018, 0.002, c.ponta, {}, 5); });
    b.part('dedo' + s, (k) => { osso(k, [0, 0, 0.04], [-q * 0.01, 0.02, 0.17], 0.042, 0.03, c.ponta); osso(k, [-q * 0.01, 0.02, 0.17], [-q * 0.04, -0.05, 0.27], 0.03, 0.003, c.ponta); });
  }
  b.part('olhos', (k) => { for (const q of [-1, 1]) { osso(k, [q * 0.07, -0.03, 0.02], [q * 0.11, 0.11, 0.08], 0.028, 0.022, c.perna); k.sphere(0.048, c.olho, [q * 0.11, 0.135, 0.085], { seg: 8, glow: 0.52 }); k.box(0.014, 0.04, 0.012, '#10061c', [q * 0.11, 0.115, 0.13]); } });
}
function carapaca(k: Kit, c: Cor) {
  k.sphere(0.34, c.casco, [0, 0.015, 0], { seg: 16, s: [1.28, 0.52, 0.92], rough: 0.4, jitter: 0.06 });
  k.sphere(0.3, c.barriga, [0, -0.05, 0.01], { seg: 12, s: [1.18, 0.44, 0.9] });
  for (const q of [-1, 1]) {
    osso(k, [q * 0.38, 0.02, 0.02], [q * 0.63, 0.06, 0.0], 0.07, 0.002, c.claro); // espinho lateral do siri
    for (let i = 0; i < 3; i++) osso(k, [q * (0.16 + i * 0.09), 0.04, 0.27 - i * 0.055], [q * (0.19 + i * 0.11), 0.05, 0.35 - i * 0.065], 0.033, 0.002, c.ponta, {}, 5);
    k.sphere(0.09, c.claro, [q * 0.17, 0.14, -0.04], { seg: 8, s: [1.3, 0.45, 1], rough: 0.4 });
    osso(k, [q * 0.035, -0.02, 0.28], [q * 0.1, -0.06, 0.34], 0.025, 0.01, c.ponta, {}, 5);
  }
}
/** rachaduras do Caos por cima do casco (pontos em x,y,z) */
function rachas(k: Kit, cor: string, linhas: V3[][], r = 0.009) { for (const l of linhas) for (let i = 1; i < l.length; i++) osso(k, l[i - 1], l[i], r, r, cor, { glow: 0.48 }, 4); }
const RACHAS: V3[][] = [[[0.02, 0.195, 0.13], [0.09, 0.19, 0.03], [0.05, 0.195, -0.07], [0.15, 0.185, -0.12], [0.24, 0.155, -0.11]], [[0.09, 0.19, 0.03], [0.2, 0.2, 0.05], [0.3, 0.14, 0.02]], [[-0.3, 0.13, 0.06], [-0.19, 0.19, -0.02], [-0.09, 0.19, 0.05]], [[-0.19, 0.19, -0.02], [-0.16, 0.16, -0.17]]];

// ------------------------------------------------------------------ animações
const S = Math.sin;
/** andar de lado: o corpo gira quase 90° e as patas remam na direção do movimento */
function andar(giro: number, amp: number, freq: number): Clip {
  return { dur: 1, loop: true, fn: (t, p) => {
    p.rot('body', 0, giro, S(t * TAU * freq) * 0.05).pos('body', 0, Math.abs(S(t * TAU * freq)) * 0.035, 0).rot('olhos', 0, -giro * 0.6);
    for (const [s, q] of LADOS) { for (const i of PATAS) { const a = t * TAU * freq + i * 2.1 + (q > 0 ? 0 : 1.6); p.rot('pata' + s + i, S(a) * 0.12, S(a) * 0.14, q * Math.max(0, S(a + 1.5)) * amp).rot('tip' + s + i, 0, 0, -q * S(a) * amp * 0.7); } p.rot('braco' + s, -0.1, -q * 0.15, q * 0.12).rot('dedo' + s, -0.15 - S(t * TAU * 2) * 0.1); }
  } };
}
const idle: Clip = { dur: 2.4, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('body', 0, a * 0.015, 0).rot('olhos', a * 0.08, S(t * TAU + 1) * 0.25); for (const [s, q] of LADOS) { p.rot('braco' + s, a * 0.07 * q, 0, q * a * 0.05).rot('dedo' + s, -0.15 - Math.max(0, S(t * TAU * 3 + q)) * 0.35); for (const i of PATAS) p.rot('pata' + s + i, 0, 0, q * S(t * TAU + i * 2) * 0.04); } } };
const bracos = (rx: number, ry: number, rz: number, dedo: number): Pose => ({ bracoL: { r: [rx, -ry, rz] }, bracoR: { r: [rx, ry, -rz] }, dedoL: { r: [dedo, 0, 0] }, dedoR: { r: [dedo, 0, 0] } });
const curl = (v: number): Pose => { const o: Pose = {}; for (const [s, q] of LADOS) for (const i of PATAS) { o['pata' + s + i] = { r: [0, 0, q * v] }; o['tip' + s + i] = { r: [0, 0, q * v * 1.6] }; } return o; };
const comum: Record<string, Clip> = {
  idle, walk: andar(1.35, 0.3, 2), run: andar(1.35, 0.42, 3),
  attack: clip(0.9, { 0.4: { body: { r: [-0.35, 0, 0], p: [0, 0.08, -0.1] }, ...bracos(-0.8, 0.35, 0.3, -0.8) }, 0.55: { body: { r: [0.2, 0, 0], p: [0, -0.03, 0.2] }, ...bracos(0.1, -0.55, 0, 0.15) }, 0.75: { body: { r: [0.1, 0, 0], p: [0, 0, 0.08] }, ...bracos(0.1, -0.3, 0, 0.1) } }),
  hit: clip(0.3, { 0.3: { body: { r: [-0.3, 0.2, 0.12], p: [0, 0.02, -0.08] } } }),
  die: clip(0.8, { 0.35: { body: { r: [0, 0, 1.4], p: [0, 0.35, 0] }, ...curl(0.3) }, 1: { body: { r: [0.1, 0.3, Math.PI], p: [0, -0.14, 0] }, ...curl(0.75), ...bracos(-0.3, -0.4, 0.2, -0.6) } }, true),
  stun: { dur: 1.1, loop: true, fn: (t, p) => { const a = S(t * TAU); p.rot('body', 0.1, a * 0.25, a * 0.18).pos('body', 0, -0.1, 0).rot('olhos', 0.6, 0, a * 0.5); for (const [s, q] of LADOS) { p.rot('braco' + s, 0.45, 0, -q * 0.1); for (const i of PATAS) p.rot('pata' + s + i, 0, 0, -q * 0.25); } } },
};

// ------------------------------------------------------------------ siri
const AZUL: Cor = { casco: '#14579e', claro: '#2f86cc', perna: '#2a5fa8', ponta: '#ff8c1f', barriga: '#f2d9ae', olho: RUNA, racha: RUNA };
function siri() {
  const b = new RigBuilder(ossos(), 'siri'); patas(b, AZUL);
  b.part('body', (k) => { carapaca(k, AZUL); rachas(k, RUNA, RACHAS); });
  return b.build({ height: 0.8, runSpeed: 4.6, anims: { ...comum, investida: clip(1.5, { 0.45: { body: { r: [-0.1, 1.5, -0.2], p: [0, -0.1, 0] }, ...bracos(-0.3, 0.3, 0.2, -0.7) }, 0.62: { body: { r: [0.1, 1.5, 0.3], p: [0, 0.06, 0] }, ...bracos(-0.5, -0.2, 0.5, -0.8), ...curl(0.25) }, 0.85: { body: { r: [0, 1.4, 0], p: [0, 0, 0] }, ...bracos(0, -0.3, 0, 0.1) } }) } });
}

// ------------------------------------------------------------------ caranguejo-mago
const ROXO: Cor = { casco: '#b83a4a', claro: '#e8705a', perna: '#8e2c48', ponta: '#f2b25c', barriga: '#f0d8b8', olho: CAOS, racha: CAOS };
function mago() {
  const b = new RigBuilder(ossos(), 'caranguejo_mago'); b.bone('chama', 'topo', [0, 0.66, -0.16]); patas(b, ROXO);
  b.part('body', (k) => { carapaca(k, ROXO); rachas(k, CAOS, [RACHAS[0].map(([x, y, z]) => [x + 0.14, y - 0.02, z + 0.1] as V3), RACHAS[2]]); });
  b.part('topo', (k) => {
    // concha em espiral
    for (let i = 0; i < 9; i++) { const f = i / 8, a = f * 8.5, r = 0.27 * (1 - f * 0.72), x = Math.sin(a) * 0.09 * (1 - f), y = 0.1 + f * 0.33, z = -0.12 + Math.cos(a) * 0.08 * (1 - f); k.sphere(r, i % 2 ? '#e9c9a0' : '#c98a78', [x, y, z], { seg: 7, s: [1.05, 0.72, 1], rough: 0.5 }); if (i < 4) for (let j = 0; j < 3; j++) { const t = a + j * 2.1; osso(k, [x + Math.sin(t) * r * 0.85, y, z + Math.cos(t) * r * 0.85], [x + Math.sin(t) * r * 1.4, y + 0.05, z + Math.cos(t) * r * 1.4], 0.035, 0.002, '#f6e6c8', {}, 4); } }
    // altar de pedra com velas
    k.cyl(0.1, 0.14, 0.07, '#6d6276', [0, 0.45, -0.16], { seg: 8, flat: true }); k.cyl(0.155, 0.155, 0.025, '#d9a836', [0, 0.52, -0.16], { seg: 8, metal: 0.8, rough: 0.35 });
    for (let j = 0; j < 4; j++) { const a = j * TAU / 4 + 0.78, x = Math.sin(a) * 0.12, z = -0.16 + Math.cos(a) * 0.12; k.cyl(0.018, 0.018, 0.08, '#efe3c8', [x, 0.545, z], { seg: 5 }); k.sphere(0.022, '#ffb23a', [x, 0.645, z], { seg: 5, s: [0.8, 1.5, 0.8], glow: 0.56 }); }
  });
  b.part('chama', (k) => { k.sphere(0.085, CAOS, [0, 0.02, 0], { seg: 8, glow: 0.36 }); k.lathe([[0.07, 0.04], [0.045, 0.14], [0.001, 0.26]], '#b57cff', [0, 0, 0], { seg: 7, glow: 0.4 }); k.sphere(0.05, '#d8f4ff', [0, 0.04, 0.04], { seg: 6, glow: 0.52 }); for (const q of [-1, 1]) k.lathe([[0.03, 0], [0.001, 0.13]], RUNA, [q * 0.08, 0.01, 0], { seg: 5, glow: 0.4 }); });
  return b.build({ height: 1.2, runSpeed: 4, scale: 1.08, anims: { ...comum, walk: andar(1.1, 0.3, 2), run: andar(1.1, 0.4, 3),
    bolhas: clip(1.7, { 0.45: { body: { r: [-0.45, 0, 0], p: [0, 0.14, -0.06] }, topo: { r: [0.3, 0, 0], s: 1.12 }, ...bracos(-1.3, 0.1, 0.5, -0.7) }, 0.55: { body: { r: [0.22, 0, 0], p: [0, -0.02, 0.08] }, topo: { r: [-0.15, 0, 0] }, ...bracos(-0.4, -0.3, 0.2, -0.2) } }) },
    post: (bn, t) => { const f = 1 + S(t * 11) * 0.12 + S(t * 17) * 0.08; bn.chama.scale.set(2 - f, f, 2 - f); bn.chama.rotation.y = t * 2; } });
}

// ------------------------------------------------------------------ siri couraçado (elite)
const FERRO: Cor = { casco: '#3d6478', claro: '#6b93a0', perna: '#34536a', ponta: '#d9702a', barriga: '#c9b694', olho: CAOS, racha: CAOS };
function couracado() {
  const b = new RigBuilder(ossos(), 'siri_couracado'); b.bone('canhao', 'topo', [0, 0.14, -0.06]); patas(b, FERRO, 1.15);
  b.part('body', (k) => {
    carapaca(k, FERRO);
    rachas(k, CAOS, RACHAS.map((l) => l.map(([x, y, z]) => [x * 1.15, y + 0.012, z * 1.05] as V3)), 0.012);
    const craca = (x: number, y: number, z: number, r: number) => { k.cyl(r, r * 0.55, r * 0.9, '#d8d2bd', [x, y, z], { seg: 6, open: true, flat: true }, [z * 1.2, 0, -x * 1.2]); k.sphere(r * 0.45, '#4a3a38', [x, y + r * 0.45, z], { seg: 5 }); };
    for (const [x, y, z, r] of [[0.27, 0.12, 0.1, 0.055], [0.33, 0.11, 0.02, 0.035], [-0.28, 0.11, -0.12, 0.06], [-0.34, 0.1, -0.03, 0.04], [-0.2, 0.14, 0.15, 0.03], [0.16, 0.13, -0.22, 0.045], [0.02, 0.15, -0.26, 0.035], [-0.4, 0.06, 0.08, 0.03]]) craca(x, y, z, r);
  });
  b.part('topo', (k) => { // reparo de madeira do canhão
    k.box(0.3, 0.07, 0.24, '#4a2e1c', [0, 0, -0.05]); for (const q of [-1, 1]) { k.box(0.05, 0.13, 0.2, '#6a4226', [q * 0.11, 0.05, -0.05]); k.cyl(0.075, 0.075, 0.045, '#2a2320', [q * 0.19, 0.04, -0.06], { seg: 10 }, [0, 0, q * 1.5708]); k.cyl(0.025, 0.025, 0.055, '#8a5a2a', [q * 0.19, 0.04, -0.06], { seg: 6, metal: 0.5 }, [0, 0, q * 1.5708]); }
  });
  b.part('canhao', (b0) => { const k = b0; k.at({ s: 0.8 }, () => {
    const ferr = { seg: 10, metal: 0.65, rough: 0.55, jitter: 0.25 };
    osso(k, [0, 0.0, -0.26], [0, 0.07, 0.34], 0.105, 0.072, '#5a3b30', ferr, 10);
    for (const f of [0.08, 0.42, 0.98]) { const z = -0.26 + 0.6 * f, y = 0.07 * f, r = 0.11 - 0.035 * f; osso(k, [0, y, z - 0.022], [0, y + 0.005, z + 0.022], r + 0.012, r + 0.012, '#8c4f2a', ferr, 10); }
    k.sphere(0.11, '#4a302a', [0, 0, -0.26], { seg: 9, metal: 0.6, rough: 0.55 }); k.sphere(0.035, '#8c4f2a', [0, -0.01, -0.37], { seg: 6 }); k.sphere(0.06, CAOS, [0, 0.072, 0.345], { seg: 8, s: [1, 1, 0.45], glow: 0.52 });
  }); });
  const giro: Clip = { dur: 2, loop: false, fn: (t, p) => { const k = t < 0.45 ? 0 : Math.min(1, (t - 0.45) / 0.4), prep = t < 0.45 ? S((t / 0.45) * Math.PI / 2) : 1 - k; p.rot('body', 0, -0.6 * prep + k * TAU * 2, 0).pos('body', 0, -0.09 * prep + (k > 0 && k < 1 ? 0.07 : 0), 0); const abre = k > 0 && k < 1 ? 1 : 0; for (const [s, q] of LADOS) { p.rot('braco' + s, 0, q * (0.7 * abre - 0.3 * prep * (1 - abre)), q * 0.15).rot('dedo' + s, -0.6 * prep); for (const i of PATAS) p.rot('pata' + s + i, 0, 0, q * 0.15 * abre); } } };
  return b.build({ height: 2.1, scale: 2.55, runSpeed: 4, anims: { ...comum, walk: andar(1.2, 0.24, 2), run: andar(1.2, 0.32, 2), giro,
    attack: clip(1.8, { 0.42: { body: { r: [-0.55, 0, 0], p: [0, 0.14, -0.08] }, ...bracos(-1.25, 0.25, 0.35, -0.8) }, 0.52: { body: { r: [0.28, 0, 0], p: [0, -0.08, 0.14] }, ...bracos(0.5, -0.4, 0, 0.1), ...curl(0.15) }, 0.78: { body: { r: [0.2, 0, 0], p: [0, -0.05, 0.08] }, ...bracos(0.4, -0.3, 0, 0.1) } }),
    canhao: clip(1.8, { 0.45: { body: { r: [0.3, 0, 0], p: [0, -0.1, 0] }, canhao: { r: [-0.35, 0, 0] }, ...bracos(0.3, -0.2, 0, -0.3) }, 0.53: { body: { r: [-0.2, 0, 0], p: [0, 0.02, -0.1] }, canhao: { r: [-0.45, 0, 0], p: [0, 0, -0.12] }, ...bracos(-0.3, 0.2, 0.2, -0.5) } }) } });
}

export const mobs: MobDef[] = [
  { id: 'siri', name: 'Siri do Caos', desc: 'Siri gigante que o Caos deixou furioso. Anda de lado e investe.', tier: 'fraco', hp: 55, atk: 9, def: 3, speed: 4.4, r: 0.55, xp: 7, aggro: 12, model: siri, attacks: [
    { id: 'pinca', range: 1.0, cd: 1.8, windup: 0.5, weight: 3, run: (g, m, t) => meleeSwing(g, m, t, { windup: 0.5, r: 1.4, angle: 1.8, mult: 1, knock: 2 }) },
    { id: 'investida', range: 5.5, cd: 5, windup: 0.75, weight: 2, run: function* (g, m, t) { m.data.busy = 1.6; const yaw = rumo(m, t); m.yaw = yaw; m.model?.play('investida', { dur: 1.55 }); g.telegraph({ kind: 'rect', x: m.x, z: m.z, yaw, len: 6, wid: 1.4 }, 0.75, undefined, { owner: m }); yield 0.75; if (parado(g, m)) return; let pegou = false; g.bus.emit('sfx', { id: 'esquiva', x: m.x, z: m.z });
      yield* avanco(g, m, yaw, 5.5, 0.38, () => { if (!pegou && g.hit(m, { kind: 'circle', x: m.x, z: m.z, r: m.r + 0.2 }, { mult: 1.2, knock: 5 }).length) pegou = true; }); } }] },
  { id: 'caranguejo_mago', name: 'Caranguejo Mandingueiro', desc: 'Carrega nas costas uma concha-altar em chama roxa e cospe bolhas enfeitiçadas.', tier: 'normal', hp: 70, atk: 10, def: 3, speed: 3.3, r: 0.55, xp: 10, aggro: 14, keep: 9, model: mago, attacks: [
    { id: 'bolhas', range: 11, cd: 3.2, windup: 0.75, weight: 3, run: function* (g, m, t) { m.data.busy = 1.25; const yaw = rumo(m, t); m.yaw = yaw; m.model?.play('bolhas', { dur: 1.55 });
      for (const d of [-0.32, 0, 0.32]) g.telegraph({ kind: 'rect', x: m.x, z: m.z, yaw: yaw + d, len: 8, wid: 0.6 }, 0.75, undefined, { owner: m }); yield 0.75; if (parado(g, m)) return; g.bus.emit('sfx', { id: 'agua', x: m.x, z: m.z });
      for (const d of [-0.32, 0, 0.32]) g.projectile({ src: m, x: m.x + Math.sin(yaw) * 0.6, z: m.z + Math.cos(yaw) * 0.6, yaw: yaw + d, speed: 6.5, r: 0.3, life: 1.9, obj: bola(0x55b8ff, 0.26, 1.45), hit: { mult: 0.85, color: 0x7fd8ff }, onHit: (_, p) => g.fx.burst({ x: p.x, y: p.y, z: p.z, color: 0x7fd8ff, n: 10, speed: 3, life: 0.35 }) }); } },
    { id: 'pinca', range: 1.0, cd: 2.2, windup: 0.55, run: (g, m, t) => meleeSwing(g, m, t, { windup: 0.55, r: 1.3, mult: 0.9, knock: 4 }) }] },
  { id: 'siri_couracado', name: 'Siri Couraçado', desc: 'Um siri do tamanho de uma jangada, com um canhão holandês preso ao casco.', tier: 'elite', hp: 420, atk: 18, def: 9, speed: 3.2, r: 1.4, xp: 60, aggro: 15, model: couracado, attacks: [
    { id: 'batida', range: 2.4, cd: 3.4, windup: 0.85, weight: 3, run: function* (g, m, t) { m.data.busy = 1.6; const yaw = rumo(m, t); m.yaw = yaw; m.model?.play('attack', { dur: 1.7 }); const x = m.x + Math.sin(yaw) * 2.2, z = m.z + Math.cos(yaw) * 2.2, s = { kind: 'circle' as const, x, z, r: 2.6 };
      g.telegraph(s, 0.85, undefined, { owner: m }); yield 0.87; if (parado(g, m)) return; g.hit(m, s, { mult: 1.3, knock: 7 }); g.fx.ring(x, z, 2.8, 0xb58aff, 0.4); g.fx.decal('crack', x, z, 2.2, 2.5); g.fx.burst({ x, y: m.y + 0.2, z, color: 0xd8c8a0, n: 26, speed: 6, up: 5, size: 0.3, life: 0.5, kind: 'rock' }); g.fx.shake(0.45); g.bus.emit('sfx', { id: 'pesado', x, z }); } },
    { id: 'giro', range: 3, cd: 8, windup: 0.9, weight: 2, run: function* (g, m) { m.data.busy = 1.9; m.model?.play('giro', { dur: 2 }); const s = { kind: 'circle' as const, x: m.x, z: m.z, r: 4 }; g.telegraph(s, 0.9, undefined, { owner: m }); yield 0.92; if (parado(g, m)) return; g.fx.ring(m.x, m.z, 4, 0xff8a4a, 0.5); g.bus.emit('sfx', { id: 'corte', x: m.x, z: m.z });
      g.fx.slash({ x: m.x, y: m.y + 1, z: m.z, yaw: 0, r: 4, arc: TAU, color: 0xff8a5a, dur: 0.4 }); g.hit(m, s, { mult: 1.1, knock: 8 }); g.fx.shake(0.3); } },
    { id: 'canhao', range: 13, cd: 6.5, windup: 0.9, weight: 2, run: function* (g, m, t) { m.data.busy = 1.6; m.yaw = rumo(m, t); m.model?.play('canhao', { dur: 1.8 }); const x = t.x, z = t.z, s = { kind: 'circle' as const, x, z, r: 2.2 }; g.telegraph(s, 0.9, undefined, { owner: m }); yield 0.55; if (parado(g, m)) return;
      const ox = m.x + Math.sin(m.yaw) * 1.2, oz = m.z + Math.cos(m.yaw) * 1.2, oy = m.y + 1.9, ball = bola(0x9a5cff, 0.35); g.bus.emit('sfx', { id: 'explosao', x: ox, z: oz }); g.fx.burst({ x: ox, y: oy, z: oz, color: 0xc8a0ff, n: 16, speed: 4, life: 0.35 });
      ball.position.set(ox, oy, oz); g.fx.object(ball, 0.37, (k) => ball.position.set(ox + (x - ox) * k, oy + (m.y + 0.3 - oy) * k + Math.sin(k * Math.PI) * 3, oz + (z - oz) * k)); yield 0.37; g.hit(m, s, { mult: 1.2, knock: 5 }); g.fx.ring(x, z, 2.4, 0x9a5cff, 0.4); g.fx.burst({ x, y: m.y + 0.4, z, color: 0xc070ff, n: 30, speed: 7, life: 0.55 }); g.fx.decal('scorch', x, z, 2, 2.5); g.fx.shake(0.3); } }] },
];
