/** Modelo da Mula sem Cabeça: corcel espectral negro, fogo no pescoço, ferro quebrado e ferraduras em brasa. */
import * as THREE from 'three';
import { RigBuilder, type BoneDef, type Clip, type Pose, type PoseOut, type V3 } from '../rig';
import { Kit } from '../../world/kit';
import { TAU } from '../../core/math';
import { clip, osso } from '../mobs/lote1_util';

const PELO = '#1d1726', LOMBO = '#2e2338', SOMBRA = '#0f0b14', CASCO = '#2a1c18', BRASA = '#ff5a14', FOGO = '#ff6a0a', NUCLEO = '#ffc83a', FERRO = '#5a5560', COURO = '#5a2f22';
const LADOS = [['L', 1], ['R', -1]] as const;

function ossos(): BoneDef[] {
  const b: BoneDef[] = [{ name: 'hips', parent: null, pos: [0, 2.05, -0.95] }, { name: 'chest', parent: 'hips', pos: [0, 0.05, 1.75] }, { name: 'neck', parent: 'chest', pos: [0, 0.35, 0.45] }, { name: 'coto', parent: 'neck', pos: [0, 0.75, 0.55] },
    { name: 'tail1', parent: 'hips', pos: [0, 0.2, -0.65] }, { name: 'tail2', parent: 'tail1', pos: [0, -0.1, -0.55] }, { name: 'tail3', parent: 'tail2', pos: [0, -0.3, -0.45] },
    { name: 'fogo0', parent: 'coto', pos: [0, 0.1, 0.06] }, { name: 'fogo1', parent: 'fogo0', pos: [0, 0.55, -0.04] }, { name: 'fogo2', parent: 'fogo1', pos: [0, 0.55, -0.1] }];
  for (const [s, q] of LADOS) {
    b.push({ name: 'uF' + s, parent: 'chest', pos: [q * 0.52, -0.3, 0.12] }, { name: 'lF' + s, parent: 'uF' + s, pos: [0, -0.82, 0.04] }, { name: 'hF' + s, parent: 'lF' + s, pos: [0, -0.68, -0.03] });
    b.push({ name: 'uB' + s, parent: 'hips', pos: [q * 0.5, -0.15, -0.08] }, { name: 'lB' + s, parent: 'uB' + s, pos: [0, -0.86, -0.3] }, { name: 'hB' + s, parent: 'lB' + s, pos: [0, -0.8, 0.2] });
  }
  return b;
}
function chama(k: Kit, p: V3, dir: V3, len: number, r: number, cor = FOGO, glow = 0.32) {
  const m: V3 = [p[0] + dir[0] * len * 0.35, p[1] + dir[1] * len * 0.35, p[2] + dir[2] * len * 0.35], e: V3 = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len];
  osso(k, p, m, r * 0.65, r, cor, { glow, flat: true }, 6); osso(k, m, e, r, 0.004, cor === FOGO ? BRASA : cor, { glow: glow * 0.85, flat: true }, 6);
}
const elo = (k: Kit, p: V3, rx: number, ry: number, r = 0.1) => k.geo(new THREE.TorusGeometry(r, r * 0.32, 5, 9), FERRO, { p, r: [rx, ry, 0] }, { metal: 0.85, rough: 0.4 });
const fenda = (k: Kit, pts: V3[]) => { for (let i = 1; i < pts.length; i++) osso(k, pts[i - 1], pts[i], 0.035, 0.025, BRASA, { glow: 0.5 }, 4); };

function perna(b: RigBuilder, s: string, q: number, f: 'F' | 'B') {
  const tras = f === 'B', mid: V3 = tras ? [0, -0.86, -0.3] : [0, -0.82, 0.04], low: V3 = tras ? [0, -0.8, 0.2] : [0, -0.68, -0.03];
  b.part('u' + f + s, (k) => { k.sphere(tras ? 0.45 : 0.38, PELO, [-q * 0.08, -0.05, 0], { seg: 12, s: [0.75, 1.25, 1.05] }); osso(k, [0, 0, 0], mid, tras ? 0.3 : 0.26, 0.14, PELO, {}, 9); k.sphere(0.15, LOMBO, mid, { seg: 8 }); fenda(k, [[q * 0.26, 0.15, 0.1], [q * 0.3, -0.15, -0.02], [q * 0.22, -0.4, tras ? -0.1 : 0.08]]); });
  b.part('l' + f + s, (k) => { osso(k, [0, 0, 0], low, 0.13, 0.1, SOMBRA, {}, 8); k.sphere(0.13, PELO, low, { seg: 8 }); });
  b.part('h' + f + s, (k) => {
    osso(k, [0, 0, 0], [0, -0.22, 0.08], 0.1, 0.12, PELO, {}, 8);
    osso(k, [0, -0.18, 0.08], [0, -0.42, 0.13], 0.15, 0.24, CASCO, { rough: 0.4 }, 10);
    k.geo(new THREE.TorusGeometry(0.22, 0.055, 6, 14), BRASA, { p: [0, -0.41, 0.13], r: [Math.PI / 2, 0, 0] }, { glow: 0.65 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; chama(k, [Math.sin(a) * 0.14, -0.18, 0.08 + Math.cos(a) * 0.14], [Math.sin(a) * 0.4, 1, Math.cos(a) * 0.4 - 0.5], 0.32, 0.055); }
    elo(k, [0, -0.08, 0.04], Math.PI / 2, 0, 0.14); if (!tras) for (let i = 0; i < 3; i++) elo(k, [q * 0.17, -0.1 - i * 0.13, 0.04], 0, (i % 2) * 1.57, 0.075);
  });
}

const S = Math.sin;
function pernas(p: PoseOut, a: number, amp: number, fase: Record<string, number>) {
  for (const n in fase) { const c = S(a + fase[n]), sobe = Math.max(0, Math.cos(a + fase[n])), tras = n[0] === 'B'; p.rot('u' + n, -c * amp - (tras ? 0 : sobe * amp * 0.5)).rot('l' + n, sobe * amp * (tras ? -0.5 : 1.7)).rot('h' + n, sobe * amp * (tras ? 1.1 : 0.7)); }
}
const TROTE = { FL: 0, BR: 0, FR: Math.PI, BL: Math.PI }, GALOPE = { BL: 0, BR: 0.5, FL: 2.6, FR: 3.1 };
const trote: Clip = { dur: 1, loop: true, fn: (t, p) => { const a = t * TAU; pernas(p, a, 0.5, TROTE); p.pos('hips', 0, Math.abs(S(a)) * 0.14, 0).rot('chest', 0, S(a) * 0.06).rot('neck', S(a * 2) * 0.08).rot('tail1', 0.1, S(a) * 0.25).rot('tail2', 0, S(a - 1) * 0.3); } };
const galope: Clip = { dur: 0.55, loop: true, fn: (t, p) => { const a = t * TAU; pernas(p, a, 0.9, GALOPE); p.pos('hips', 0, Math.max(0, S(a + 0.6)) * 0.45, 0).rot('hips', S(a) * 0.16).rot('chest', S(a + 1.6) * 0.12).rot('neck', 0.25 - S(a) * 0.14).rot('tail1', 0.75 + S(a) * 0.2).rot('tail2', 0.3 + S(a - 1) * 0.25).rot('tail3', S(a - 2) * 0.3); } };
/** empinada: ancas giram para cima, patas traseiras compensam e ficam no chão */
const empina = (ang: number, coice = 0): Pose => ({ hips: { r: [-ang, 0, 0], p: [0, -ang * 0.12, 0] }, uBL: { r: [ang + coice, 0, 0] }, uBR: { r: [ang + coice, 0, 0] }, neck: { r: [ang * 0.35, 0, 0] } });
const frente = (u: number, l: number): Pose => ({ uFL: { r: [u, 0, 0] }, lFL: { r: [l, 0, 0] }, uFR: { r: [u * 0.7, 0, 0] }, lFR: { r: [l * 1.15, 0, 0] } });
const traseiras = (v: number): Pose => ({ uBL: { r: [v, 0, 0] }, uBR: { r: [v * 0.9, 0, 0] }, lBL: { r: [v * 0.3, 0, 0] }, lBR: { r: [v * 0.3, 0, 0] } });

function anims(): Record<string, Clip> {
  return {
    idle: { dur: 3.2, loop: true, fn: (t, p) => { const a = S(t * TAU), pata = Math.max(0, S(t * TAU * 2)) * (t < 0.5 ? 1 : 0); p.pos('hips', 0, a * 0.035, 0).rot('neck', a * 0.07, S(t * TAU + 1) * 0.12).rot('tail1', 0.1, S(t * TAU * 2) * 0.2).rot('tail2', 0, S(t * TAU * 2 - 1) * 0.3).rot('uFR', -pata * 0.45).rot('lFR', pata * 1.2); } },
    walk: trote, run: galope, galope,
    preparar: clip(1.2, { 0.2: { ...frente(-0.6, 1.4), neck: { r: [0.35, 0, 0] } }, 0.4: { ...frente(0.3, 0.1), neck: { r: [0.45, 0, 0] } }, 0.6: { ...frente(-0.6, 1.4), neck: { r: [0.45, 0, 0] } }, 1: { neck: { r: [0.65, 0, 0] }, hips: { r: [0.1, 0, 0], p: [0, -0.12, -0.25] }, ...frente(-0.25, 0.2) } }, true),
    coice: clip(1.5, { 0.4: { hips: { r: [-0.08, 0, 0], p: [0, -0.2, 0.2] }, neck: { r: [0.55, 0, 0] }, ...traseiras(-0.35) }, 0.58: { hips: { r: [0.55, 0, 0], p: [0, 0.55, 0] }, ...frente(-0.55, 0), neck: { r: [0.35, 0, 0] }, ...traseiras(1.35) }, 0.7: { hips: { r: [0.45, 0, 0], p: [0, 0.4, 0] }, ...frente(-0.45, 0), ...traseiras(1.1) } }),
    empinar: clip(1.2, { 0.45: { ...empina(0.85), ...frente(-1.1, 1.7) }, 0.7: { ...empina(0.95), ...frente(-0.5, 1.1) }, 1: { ...empina(0.9), ...frente(-1.2, 1.8) } }, true),
    pisao: clip(0.8, { 0: { ...empina(0.9), ...frente(-1.2, 1.8) }, 0.25: { hips: { r: [0.12, 0, 0], p: [0, -0.25, 0] }, ...frente(-0.35, 0.1), neck: { r: [0.3, 0, 0] } }, 0.5: { hips: { r: [-0.4, 0, 0], p: [0, 0, 0] }, uBL: { r: [0.4, 0, 0] }, uBR: { r: [0.4, 0, 0] }, ...frente(-0.9, 1.4) }, 0.75: { hips: { r: [0.1, 0, 0], p: [0, -0.2, 0] }, ...frente(-0.3, 0.1) } }),
    labareda: clip(2.4, { 0.2: { neck: { r: [-0.35, 0.5, 0] }, hips: { p: [0, 0, -0.3], r: [-0.12, 0, 0] } }, 0.34: { neck: { r: [1.0, 0.75, 0] }, coto: { r: [0.45, 0, 0] }, fogo0: { s: 1.2 }, chest: { r: [0.1, 0.15, 0] } }, 0.8: { neck: { r: [1.0, -0.75, 0] }, coto: { r: [0.45, 0, 0] }, fogo0: { s: 1.3 }, chest: { r: [0.1, -0.15, 0] } } }),
    rugido: clip(1.6, { 0.3: { ...empina(0.75), ...frente(-1.2, 1.6), fogo0: { s: 1.55 } }, 0.5: { ...empina(0.85), ...frente(-0.5, 1.0), fogo0: { s: 1.9 } }, 0.68: { ...empina(0.8), ...frente(-1.2, 1.7), fogo0: { s: 1.6 } }, 0.85: { hips: { r: [0.08, 0, 0], p: [0, -0.15, 0] }, fogo0: { s: 1.2 } } }),
    stun: { dur: 1.5, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('hips', 0, -0.75, 0).rot('hips', 0.12, 0, a * 0.08).rot('neck', 1.0, a * 0.3).rot('fogo0', 0, 0, a * 0.3).scale('fogo0', 0.45); for (const [s, q] of LADOS) { p.rot('uF' + s, -0.75, 0, q * 0.22).rot('lF' + s, 1.7).rot('uB' + s, -0.45, 0, q * 0.25).rot('lB' + s, -0.5).rot('hB' + s, 0.9); } } },
    die: clip(2.4, { 0.18: { ...empina(0.95), ...frente(-1.3, 1.5), fogo0: { s: 1.9 } }, 0.35: { ...empina(0.75), ...frente(-0.4, 0.6), fogo0: { s: 1.3 } }, 0.6: { hips: { r: [0, 0, 0.5], p: [0, -0.7, 0] }, ...frente(-0.9, 1.9), fogo0: { s: 0.8 } }, 1: { hips: { r: [0.05, 0.2, 1.45], p: [0.6, -1.45, 0] }, neck: { r: [0.7, 0, -0.2] }, ...frente(-0.6, 0.8), ...traseiras(-0.45), tail1: { r: [-0.3, 0, 0] }, fogo0: { s: 0.001 } } }, true),
  };
}

export function modeloMula(post?: (bones: Record<string, THREE.Bone>, t: number, dt: number) => void) {
  const b = new RigBuilder(ossos(), 'mula');
  b.soft(['hips', 'chest'], (k) => {
    k.sphere(0.72, PELO, [0, 2.08, -0.95], { seg: 20, s: [0.98, 0.95, 1.1] });
    k.sphere(0.6, PELO, [0, 1.98, -0.1], { seg: 16, s: [0.98, 0.98, 1.5] });
    k.sphere(0.76, PELO, [0, 2.12, 0.72], { seg: 20, s: [0.98, 1, 1] });
    for (const q of [-1, 1]) {
      k.sphere(0.36, LOMBO, [q * 0.36, 2.42, -1.0], { seg: 10, s: [0.9, 0.8, 1.2] }); k.sphere(0.38, LOMBO, [q * 0.34, 2.46, 0.7], { seg: 10, s: [0.9, 0.85, 1.15] }); k.sphere(0.34, LOMBO, [q * 0.3, 1.95, 1.3], { seg: 10 });
      fenda(k, [[q * 0.2, 2.73, -1.25], [q * 0.48, 2.66, -0.95], [q * 0.42, 2.6, -0.6], [q * 0.62, 2.35, -0.45]]); fenda(k, [[q * 0.3, 2.77, 0.85], [q * 0.62, 2.52, 0.65], [q * 0.74, 2.2, 0.85], [q * 0.68, 1.85, 0.6]]);
    }
    // cilha e sela de ferro quebradas
    k.geo(new THREE.TorusGeometry(0.66, 0.075, 6, 24), COURO, { p: [0, 2.04, 0.18], s: [1, 1.02, 1] });
    for (let i = -2; i <= 2; i++) osso(k, [i * 0.22, 2.68 - Math.abs(i) * 0.07, 0.18], [i * 0.27, 2.87 - Math.abs(i) * 0.1, 0.16], 0.07, 0.004, FERRO, { metal: 0.8, rough: 0.4 }, 5);
    k.box(0.5, 0.1, 0.55, COURO, [0, 2.6, -0.2]); for (const q of [-1, 1]) for (let i = 0; i < 5; i++) elo(k, [q * (0.66 + i * 0.015), 1.85 - i * 0.14, 0.2], 0, (i % 2) * 1.57);
    for (let i = 0; i < 6; i++) chama(k, [0, 2.73 - Math.abs(i - 3) * 0.02, 0.75 - i * 0.14], [(i % 2 - 0.5) * 0.35, 1, -0.9], 0.55 - i * 0.04, 0.11);
  }, 0.5);
  b.soft(['chest', 'neck', 'coto'], (k) => {
    osso(k, [0, 2.2, 1.0], [0, 2.85, 1.45], 0.52, 0.36, PELO, {}, 14); osso(k, [0, 2.85, 1.45], [0, 3.28, 1.78], 0.36, 0.31, PELO, {}, 14);
    for (let i = 0; i < 7; i++) { const f = i / 6; chama(k, [0, 2.75 + f * 0.6, 0.95 + f * 0.62], [(i % 2 - 0.5) * 0.5, 0.75, -0.8], 0.75, 0.15); }
    for (const q of [-1, 1]) fenda(k, [[q * 0.34, 2.45, 1.45], [q * 0.3, 2.85, 1.6], [q * 0.3, 3.15, 1.62]]);
    k.geo(new THREE.TorusGeometry(0.43, 0.085, 7, 20), FERRO, { p: [0, 2.82, 1.44], r: [-0.95, 0, 0] }, { metal: 0.85, rough: 0.4 });
    for (let i = 0; i < 6; i++) elo(k, [0.3 + i * 0.045, 2.5 - i * 0.15, 1.66 + i * 0.03], 0, (i % 2) * 1.57, 0.11);
  }, 0.25);
  b.part('coto', (k) => {
    k.geo(new THREE.TorusGeometry(0.28, 0.08, 7, 18), BRASA, { p: [0, 0.04, 0.03], r: [-0.95, 0, 0] }, { glow: 0.7 });
    k.sphere(0.26, NUCLEO, [0, 0.03, 0.02], { seg: 12, s: [1, 0.7, 1], glow: 0.55 });
  });
  b.part('fogo0', (k) => { chama(k, [0, -0.1, 0], [0, 1, 0], 1.0, 0.34, FOGO, 0.28); chama(k, [0, 0, 0.04], [0, 1, 0.05], 0.7, 0.2, NUCLEO, 0.4); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; chama(k, [Math.sin(a) * 0.2, -0.05, Math.cos(a) * 0.16], [Math.sin(a) * 0.4, 1, Math.cos(a) * 0.35 - 0.15], 0.75, 0.13); } });
  b.part('fogo1', (k) => { chama(k, [0, -0.1, 0], [0, 1, -0.1], 0.95, 0.27, FOGO, 0.3); for (const q of [-1, 1]) chama(k, [q * 0.2, -0.15, 0], [q * 0.4, 1, -0.2], 0.55, 0.12); });
  b.part('fogo2', (k) => { chama(k, [0, -0.1, 0], [0, 1, -0.3], 0.8, 0.18, BRASA, 0.35); chama(k, [0.16, -0.2, -0.05], [0.3, 1, -0.5], 0.45, 0.08); });
  for (const [s, q] of LADOS) { perna(b, s, q, 'F'); perna(b, s, q, 'B'); }
  b.part('tail1', (k) => { osso(k, [0, 0, 0], [0, -0.1, -0.55], 0.19, 0.12, SOMBRA); for (let i = 0; i < 5; i++) chama(k, [(i - 2) * 0.07, 0, -0.2 - (i % 2) * 0.2], [(i - 2) * 0.22, 0.35, -1], 0.75, 0.13); });
  b.part('tail2', (k) => { for (let i = 0; i < 5; i++) chama(k, [(i - 2) * 0.09, 0, 0], [(i - 2) * 0.16, -0.05 + (i % 2) * 0.3, -1], 0.9, 0.16); });
  b.part('tail3', (k) => { for (let i = 0; i < 3; i++) chama(k, [(i - 1) * 0.12, 0, 0], [(i - 1) * 0.2, -0.3 + (i % 2) * 0.4, -1], 0.85, 0.14, BRASA); });
  return b.build({ height: 4, runSpeed: 9, anims: anims(), post: (bn, t, dt) => {
    for (let i = 0; i < 3; i++) { const f = bn['fogo' + i], w = S(t * (13 + i * 4) + i) * 0.12 + S(t * (23 - i * 3)) * 0.08; f.scale.x *= 1 - w * 0.6; f.scale.z *= 1 - w * 0.6; f.scale.y *= 1 + w; f.rotation.z += S(t * 7 + i * 2) * 0.1; f.rotation.x += S(t * 9 + i) * 0.08; }
    bn.tail2.rotation.y += S(t * 6) * 0.08; bn.tail3.rotation.y += S(t * 6 - 1.3) * 0.14;
    post?.(bn, t, dt);
  } });
}
