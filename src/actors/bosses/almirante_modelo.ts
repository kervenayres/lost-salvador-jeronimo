/** Modelos do Almirante Fantasma: o chefe (rig), o navio fantasma, os destroços e a bala. */
import * as THREE from 'three';
import { Kit, type MatOpt } from '../../world/kit';
import { HUMAN, HUMAN_ANIMS, RigBuilder, type Clip, type FnClip, type KeyClip, type Pose, type RigModel } from '../rig';

const H = 4.2, U = H / 1.8;
const NEGRO = '#1b1d29', CASACA = '#1f2a44', FORRO = '#5b1f4a', OURO = '#b89443', OUROV = '#5f8f72', PELE = '#b4d8e4', CIANO = '#46d5ff', ROXO = '#8a4bff', ACO = '#c4dbe6', COURO = '#2b2230';
const metal: MatOpt = { metal: 0.65, rough: 0.38 }, brilho: MatOpt = { glow: 0.9 };

const fenda = (k: Kit, x: number, y: number, z: number, ry = 0, s = 1) => k.at({ p: [x, y, z], r: [0, ry, 0], s }, () => { let px = 0, py = 0.09; for (const [dx, dy] of [[0.035, -0.055], [-0.05, -0.05], [0.04, -0.07], [-0.02, -0.05]]) { k.box(0.014, Math.hypot(dx, dy), 0.012, ROXO, [px + dx / 2, py + dy / 2 - Math.hypot(dx, dy) / 2, 0], { glow: 1.2 }, [0, 0, Math.atan2(-dx, dy)]); px += dx; py += dy; } });
const vol = (k: Kit, pts: [number, number][], cor: string, z = 0.75, o: MatOpt = {}) => k.at({ s: [1, 1, z] }, () => k.lathe(pts, cor, [0, 0, 0], { seg: 14, ...o }));
const membro = (k: Kit, len: number, r0: number, r1: number, cor: string, o: MatOpt = {}) => { k.cyl(r1, r0, len, cor, [0, -len, 0], { seg: 9, ...o }); k.sphere(r0 * 1.05, cor, [0, 0, 0], { seg: 8, ...o }); };
/** tira de pano rasgada que termina em névoa ciano */
const aba = (k: Kit, w0: number, w1: number, len: number, cor: string, p: [number, number, number], r: [number, number, number]) => k.at({ p, r }, () => {
  k.extrude([[-w0 / 2, 0], [w0 / 2, 0], [w1 / 2, -len], [w1 * 0.25, -len * 0.82], [w1 * 0.08, -len * 1.08], [-w1 * 0.14, -len * 0.84], [-w1 * 0.34, -len * 1.02], [-w1 / 2, -len * 0.9]], 0.022, cor, {}, { rough: 0.9 });
  k.box(0.018, len * 0.85, 0.03, OURO, [-w0 / 2 - (w1 - w0) * 0.2, -len * 0.86, 0], metal, [0, 0, -(w1 - w0) / len / 2]);
  for (let i = 0; i < 5; i++) { const x = (i / 4 - 0.5) * w1 * 0.9; k.cyl(0.0, 0.035, 0.16 + (i % 2) * 0.09, CIANO, [x, -len * (1.1 + (i % 2) * 0.05), 0], { seg: 4, glow: 0.2 }); }
});

let modeloAlm: (() => RigModel) | null = null;
export function almiranteModelo(): RigModel {
  if (modeloAlm) return modeloAlm();
  const clip = (keys: Record<number, Pose>, o: Partial<KeyClip> = {}): KeyClip => ({ dur: 1, keys, ...o });
  const post = (base: Clip, f?: (t: number) => void): FnClip => { const b = base as FnClip; return { dur: b.dur, loop: true, fn: (t, p, s) => { b.fn(t, p, s); f?.(t); p.rot('upArmR', -0.25, 0, -0.18).rot('loArmR', -0.45).rot('handR', 0.55).rot('upArmL', -0.1, 0, 0.3).rot('loArmL', -0.5).rot('chest', -0.06).rot('head', 0.06); } }; };
  const P = (o: Record<string, [number, number, number]>, hy = 0): Pose => { const q: Pose = {}; for (const k in o) q[k] = { r: o[k] }; q.hips = { r: o.hips ?? [0, 0, 0], p: [0, hy * U, 0] }; return q; };
  const zero = P({ chest: [0, 0, 0], spine: [0, 0, 0], upArmR: [-0.25, 0, -0.18], loArmR: [-0.45, 0, 0], handR: [0.55, 0, 0], upArmL: [-0.1, 0, 0.3], loArmL: [-0.5, 0, 0], handL: [0, 0, 0], head: [0, 0, 0], upLegL: [0, 0, 0], upLegR: [0, 0, 0], loLegL: [0, 0, 0], loLegR: [0, 0, 0] });
  const passo = { upLegL: [-0.55, 0, 0.1] as [number, number, number], loLegL: [0.5, 0, 0] as [number, number, number], upLegR: [0.4, 0, -0.1] as [number, number, number], loLegR: [0.3, 0, 0] as [number, number, number] };
  // golpes: armam até ~0.6, batem em ~0.7
  const anims: Record<string, Clip> = {
    idle: post(HUMAN_ANIMS.idle), walk: { ...post(HUMAN_ANIMS.walk), dur: 1.5 }, run: { ...post(HUMAN_ANIMS.run), dur: 1.1 },
    corte1: clip({ 0: zero, 0.55: P({ chest: [0, -0.9, 0], spine: [0, -0.3, 0], upArmR: [-1.5, -0.9, -1.1], loArmR: [-0.5, 0, 0], handR: [1.3, 0, 0], upArmL: [-0.9, 0, 0.5], ...passo }, -0.06), 0.72: P({ chest: [0.2, 0.8, 0], spine: [0.1, 0.35, 0], upArmR: [-1.35, 0.9, 0.2], loArmR: [-0.15, 0, 0], handR: [1.45, 0, 0], upArmL: [0.4, 0, 0.7], ...passo }, -0.1), 1: zero }),
    corte2: clip({ 0: zero, 0.55: P({ chest: [0, 0.9, 0], spine: [0, 0.3, 0], upArmR: [-1.4, 1.2, 0.3], loArmR: [-0.9, 0, 0], handR: [1.3, 0, 0], upArmL: [0.3, 0, 0.7], ...passo }, -0.06), 0.72: P({ chest: [0.15, -0.85, 0], spine: [0.05, -0.3, 0], upArmR: [-1.4, -0.8, -1.2], loArmR: [-0.1, 0, 0], handR: [1.45, 0, 0], upArmL: [-0.9, 0, 0.4], ...passo }, -0.1), 1: zero }),
    corte3: clip({ 0: zero, 0.58: P({ chest: [-0.4, -0.15, 0], spine: [-0.2, 0, 0], upArmR: [-3.0, 0, -0.2], loArmR: [-0.7, 0, 0], handR: [0.7, 0, 0], upArmL: [-2.4, 0, 0.3], loArmL: [-0.8, 0, 0], head: [-0.2, 0, 0] }, 0.02), 0.72: P({ chest: [0.6, 0.1, 0], spine: [0.35, 0, 0], upArmR: [-0.8, 0, -0.1], loArmR: [-0.1, 0, 0], handR: [1.0, 0, 0], upArmL: [0.5, 0, 0.6], ...passo }, -0.22), 0.86: P({ chest: [0.55, 0.1, 0], upArmR: [-0.8, 0, -0.1], handR: [1.0, 0, 0], ...passo }, -0.22), 1: zero }),
    tiro: clip({ 0: zero, 0.35: P({ chest: [0, 0.55, 0], upArmL: [-1.55, 0, -0.1], loArmL: [0, 0, 0], handL: [1.55, 0, 0], head: [0.05, -0.45, 0], upArmR: [0.3, 0, -0.5], ...passo }, -0.08), 0.7: P({ chest: [0, 0.55, 0], upArmL: [-1.55, 0, -0.1], loArmL: [0, 0, 0], handL: [1.55, 0, 0], head: [0.05, -0.45, 0], upArmR: [0.3, 0, -0.5], ...passo }, -0.08), 0.76: P({ chest: [-0.35, 0.45, 0], upArmL: [-2.3, 0, -0.1], handL: [1.5, 0, 0], ...passo }, -0.05), 1: zero }),
    ordem: clip({ 0: zero, 0.25: P({ chest: [-0.3, 0, 0], upArmR: [-3.0, 0, -0.25], loArmR: [0, 0, 0], handR: [1.5, 0, 0], head: [-0.3, 0, 0], upArmL: [0.2, 0, 0.9] }), 0.65: P({ chest: [-0.3, 0, 0], upArmR: [-3.0, 0, -0.25], loArmR: [0, 0, 0], handR: [1.5, 0, 0], head: [-0.3, 0, 0], upArmL: [0.2, 0, 0.9] }), 0.78: P({ chest: [0.35, 0, 0], upArmR: [-1.5, 0, -0.1], handR: [1.5, 0, 0], ...passo }, -0.12), 1: zero }),
    estocada_prep: clip({ 0: zero, 0.4: P({ chest: [0.1, -0.85, 0], spine: [0.1, -0.2, 0], upArmR: [0.55, 0, -0.45], loArmR: [-1.5, 0, 0], handR: [0.95, 0.6, 0], upArmL: [-1.3, 0, 0.2], head: [0, 0.7, 0], ...passo }, -0.25), 1: P({ chest: [0.12, -0.9, 0], spine: [0.1, -0.2, 0], upArmR: [0.7, 0, -0.45], loArmR: [-1.6, 0, 0], handR: [0.95, 0.6, 0], upArmL: [-1.35, 0, 0.2], head: [0, 0.72, 0], ...passo }, -0.28) }),
    estocada: clip({ 0: P({ chest: [0.1, -0.85, 0], upArmR: [0.6, 0, -0.45], loArmR: [-1.5, 0, 0], handR: [0.95, 0.6, 0], ...passo }, -0.26), 0.2: P({ chest: [0.35, 0.6, 0], spine: [0.2, 0.2, 0], upArmR: [-1.6, 0, 0.1], loArmR: [0, 0, 0], handR: [1.55, 0, 0], upArmL: [0.8, 0, 0.6], head: [-0.2, -0.4, 0], upLegL: [-1.0, 0, 0], loLegL: [0.9, 0, 0], upLegR: [0.7, 0, 0] }, -0.3), 0.7: P({ chest: [0.3, 0.55, 0], upArmR: [-1.6, 0, 0.1], loArmR: [0, 0, 0], handR: [1.55, 0, 0], upLegL: [-0.9, 0, 0], loLegL: [0.8, 0, 0], upLegR: [0.6, 0, 0] }, -0.28), 1: zero }),
    sumir: clip({ 0: zero, 1: P({ chest: [0.5, 0.6, 0], spine: [0.4, 0, 0], upArmL: [-1.2, 0, -0.5], loArmL: [-1.4, 0, 0], head: [0.3, 0, 0], upLegL: [-0.8, 0, 0], loLegL: [1.4, 0, 0], upLegR: [-0.2, 0, 0], loLegR: [1.1, 0, 0] }, -0.35) }),
    giro_prep: clip({ 0: zero, 1: P({ hips: [0, -1.1, 0], chest: [0.15, -0.7, 0], upArmR: [-0.2, 0, -1.3], upArmL: [-0.2, 0, 1.3], loArmL: [-0.2, 0, 0], loArmR: [-0.2, 0, 0], ...passo }, -0.14) }),
    giro: clip({ 0: P({ hips: [0, -1.1, 0], upArmR: [0, 0, -1.55], upArmL: [0, 0, 1.55], handR: [0.2, -1.2, 0] }, -0.08), 0.75: P({ hips: [0, 6.28 * 2, 0], upArmR: [0, 0, -1.6], upArmL: [0, 0, 1.6], loArmL: [0, 0, 0], loArmR: [0, 0, 0], handR: [0.2, -1.2, 0] }, -0.08), 1: P({ hips: [0, 6.28 * 2, 0], upArmR: [-0.25, 0, -0.18], upArmL: [-0.1, 0, 0.3], handR: [0.55, 0, 0] }) }),
    rugido: clip({ 0: zero, 0.25: P({ chest: [0.45, 0, 0], head: [0.4, 0, 0], upArmR: [-0.6, 0, 0.3], upArmL: [-0.6, 0, -0.3] }, -0.2), 0.45: P({ chest: [-0.5, 0, 0], head: [-0.55, 0, 0], upArmR: [-0.5, 0, -1.4], upArmL: [-0.5, 0, 1.4], handR: [0.9, 0, 0] }, 0.05), 0.85: P({ chest: [-0.45, 0, 0], head: [-0.5, 0, 0], upArmR: [-0.5, 0, -1.4], upArmL: [-0.5, 0, 1.4], handR: [0.9, 0, 0] }, 0.05), 1: zero }),
    stun: { dur: 1.6, loop: true, fn: (t, p) => { const a = Math.sin(t * 6.283); p.pos('hips', 0, -0.5 * U * 0.6, 0).rot('upLegL', -1.3).rot('loLegL', 1.5).rot('upLegR', 0.15).rot('loLegR', 1.7).rot('spine', 0.3, 0, a * 0.08).rot('chest', 0.25).rot('head', 0.4, 0, a * 0.2).rot('upArmR', -0.5, 0, -0.3).rot('handR', 1.5).rot('upArmL', 0.1, 0, 0.35); } },
    die: clip({ 0: zero, 0.2: P({ chest: [-0.6, 0.2, 0], head: [-0.6, 0, 0], upArmR: [-2.4, 0, -0.9], upArmL: [-2.2, 0, 1.0] }, 0.06), 0.42: P({ chest: [0.35, 0, 0], head: [0.5, 0, 0], upArmR: [-0.6, 0, -0.3], upArmL: [-0.3, 0, 0.5], upLegL: [-1.4, 0, 0], loLegL: [1.6, 0, 0], upLegR: [0.1, 0, 0], loLegR: [1.8, 0, 0] }, -0.45), 0.68: P({ chest: [0.3, 0, 0], head: [-0.3, 0, 0], upArmR: [-1.0, 0, -0.3], handR: [1.6, 0, 0], upLegL: [-1.4, 0, 0], loLegL: [1.6, 0, 0], loLegR: [1.8, 0, 0] }, -0.45), 1: P({ hips: [1.45, 0, 0.1], chest: [0.1, 0, 0], head: [-0.4, 0.5, 0], upArmR: [-2.6, 0, -0.5], upArmL: [-2.3, 0, 0.6] }, -0.83) }, { dur: 3.4 }),
  };
  const make = () => {
    const bones = HUMAN(H, { shoulder: 0.27, hip: 0.12 });
    bones.push({ name: 'lanterna', parent: 'hips', pos: [0.24 * U, 0.02 * U, 0.14 * U] });
    const b = new RigBuilder(bones, 'boss_almirante');
    const at = (bone: string, f: (k: Kit) => void) => b.part(bone, (k) => k.at({ s: U }, () => f(k)));
    at('hips', (k) => {
      vol(k, [[0.02, -0.13], [0.15, -0.07], [0.17, 0.03], [0.14, 0.14]], NEGRO);
      k.cyl(0.175, 0.175, 0.06, COURO, [0, 0.04, 0], { seg: 14 }); k.box(0.1, 0.085, 0.03, OURO, [0, 0.03, 0.16], metal); k.box(0.04, 0.035, 0.02, CIANO, [0, 0.055, 0.178], brilho);
      for (const q of [-1, 1]) { aba(k, 0.14, 0.24, 0.6, CASACA, [q * 0.15, 0.04, 0.02], [-0.12, q * 1.35, 0]); aba(k, 0.1, 0.19, 0.52, CASACA, [q * 0.11, 0.03, 0.12], [-0.2, q * 0.55, 0]); }
      for (let j = 0; j < 2; j++) for (let i = 0; i <= 14; i++) { const t = i / 14, a = -1.5 + t * 3 + j * 0.25; k.geo(new THREE.TorusGeometry(0.022, 0.007, 5, 8), '#7e8f96', { p: [Math.sin(a) * (0.2 + j * 0.015), 0.04 - j * 0.04 - Math.sin(t * Math.PI) * (0.09 + j * 0.07), Math.cos(a) * 0.17], r: [i % 2 ? 1.57 : 0, a, 0] }, metal); }
    });
    at('lanterna', (k) => { k.cyl(0.006, 0.006, 0.12, '#7e8f96', [0, -0.12, 0], metal); k.cyl(0.02, 0.07, 0.04, OUROV, [0, -0.16, 0], { seg: 6, ...metal }); k.cyl(0.05, 0.05, 0.11, CIANO, [0, -0.27, 0], { seg: 6, glow: 1.3 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.box(0.01, 0.12, 0.01, OURO, [Math.sin(a) * 0.056, -0.275, Math.cos(a) * 0.056], metal); } k.cyl(0.07, 0.04, 0.04, OUROV, [0, -0.31, 0], { seg: 6, ...metal }); });
    at('spine', (k) => { vol(k, [[0.13, -0.03], [0.14, 0.08], [0.165, 0.2]], NEGRO, 0.75, metal); for (let i = 0; i < 3; i++) k.box(0.2 - i * 0.02, 0.018, 0.02, OURO, [0, 0.02 + i * 0.065, 0.11], metal); fenda(k, -0.07, 0.07, 0.118); });
    at('chest', (k) => {
      vol(k, [[0.15, -0.04], [0.215, 0.09], [0.22, 0.17], [0.16, 0.24], [0.07, 0.27]], NEGRO, 0.78, metal);
      k.box(0.026, 0.28, 0.025, OURO, [0, -0.04, 0.168], metal); k.geo(new THREE.TorusGeometry(0.07, 0.014, 6, 16), OURO, { p: [0, 0.09, 0.172] }, metal); k.sphere(0.042, ROXO, [0, 0.09, 0.172], { seg: 8, glow: 1.4 });
      for (const q of [-1, 1]) { k.box(0.05, 0.3, 0.05, CASACA, [q * 0.17, -0.03, 0.12], {}, [0, 0, -q * 0.16]); for (let i = 0; i < 4; i++) k.sphere(0.017, OURO, [q * (0.14 + i * 0.01), 0 + i * 0.06, 0.16], metal);
        // ombreiras largas: leem bem de cima
        k.sphere(0.13, NEGRO, [q * 0.27, 0.21, 0], { seg: 12, s: [1.15, 0.62, 1.15], ...metal }); k.geo(new THREE.TorusGeometry(0.135, 0.022, 6, 18), OURO, { p: [q * 0.27, 0.2, 0], r: [1.5708, 0, 0], s: [1.15, 1.15, 1] }, metal); k.sphere(0.05, OUROV, [q * 0.27, 0.29, 0], { seg: 8, s: [1.4, 0.6, 1.4], ...metal });
        for (let i = 0; i < 11; i++) { const a = -0.3 + i * 0.34 + (q < 0 ? 3.14 : 0); k.cyl(0.012, 0.016, 0.12, OURO, [q * 0.27 + Math.sin(a + 0.0) * 0.14, 0.08, Math.cos(a) * 0.15], { seg: 5, ...metal }); } }
      fenda(k, 0.1, 0.08, 0.166, 0.3, 1.1); fenda(k, -0.06, 0.1, -0.175, 3.14, 1.3);
    });
    at('neck', (k) => { k.cyl(0.055, 0.05, 0.13, PELE, [0, -0.02, 0], { seg: 9 }); for (let j = 0; j < 2; j++) for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + j * 0.12, r = 0.14 - j * 0.035; k.sphere(0.042, j ? '#f4fbff' : '#cfe6ee', [Math.sin(a) * r, -0.005 + j * 0.04 + (i % 2) * 0.014, Math.cos(a) * r], { seg: 6, s: [1, 0.55, 1], glow: 0.05 }); } });
    at('head', (k) => {
      k.sphere(0.11, PELE, [0, 0.085, 0], { seg: 12, s: [0.95, 1.08, 1] });
      for (const q of [-1, 1]) { k.sphere(0.03, '#14202c', [q * 0.042, 0.1, 0.092]); k.sphere(0.02, CIANO, [q * 0.042, 0.1, 0.11], { glow: 1.6 }); }
      k.cyl(0.0, 0.085, 0.22, '#dff4fb', [0, -0.15, 0.075], { seg: 7 }, [-0.18, 0, 0]); for (const q of [-1, 1]) k.cyl(0.0, 0.022, 0.13, '#dff4fb', [q * 0.06, 0.04, 0.1], { seg: 5 }, [0, 0, q * 1.7]);
      for (let i = 0; i < 9; i++) { const a = 1.3 + i * 0.46; k.cyl(0.0, 0.04, 0.26, '#8fcfe0', [Math.sin(a) * 0.1, -0.13, Math.cos(a) * 0.1], { seg: 5, glow: 0.12 }, [Math.cos(a) * -0.2, 0, Math.sin(a) * 0.2]); }
      fenda(k, 0.045, 0.13, 0.108, 0.25, 0.8);
      // chapéu de aba larga
      k.at({ p: [0, 0.175, -0.01], r: [-0.12, 0, -0.1] }, () => {
        k.lathe([[0.1, 0], [0.2, -0.005], [0.31, 0.015], [0.35, 0.055], [0.33, 0.06], [0.29, 0.035], [0.19, 0.02], [0.11, 0.03]], NEGRO, [0, 0, 0], { seg: 22 });
        k.geo(new THREE.TorusGeometry(0.345, 0.013, 5, 30), OURO, { p: [0, 0.058, 0], r: [1.5708, 0, 0] }, metal);
        k.lathe([[0.125, 0.01], [0.13, 0.08], [0.11, 0.17], [0.01, 0.19]], CASACA, [0, 0, 0], { seg: 16 }); k.cyl(0.134, 0.134, 0.045, OURO, [0, 0.03, 0], { seg: 18, ...metal }); k.sphere(0.04, ROXO, [0, 0.055, 0.135], { seg: 8, glow: 1.3 });
        for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const t = i / 8; k.sphere(0.062 * (1 - t * 0.55), j === 1 ? '#c9f6ff' : j ? '#6a4fd8' : CIANO, [0.13 + (j - 1) * 0.06 * (0.3 + t) + t * 0.08, 0.08 + Math.sin(t * 2.5) * 0.2 - j * 0.015, 0.06 - t * 0.55], { seg: 6, s: [0.65, 0.5, 1.7], glow: 0.08 + t * 0.2 }); }
      });
    });
    at('cape', (k) => { aba(k, 0.42, 0.56, 0.52, CASACA, [0, 0.04, -0.06], [0.06, 0, 0]); k.box(0.3, 0.05, 0.05, FORRO, [0, 0.02, -0.04]); fenda(k, -0.1, -0.25, -0.082, 3.14, 1.4); k.geo(new THREE.TorusGeometry(0.09, 0.012, 5, 16), OURO, { p: [0.02, -0.17, -0.08] }, metal); for (const a of [-0.6, 0, 0.6]) k.box(0.014, 0.19, 0.012, OURO, [0.02, -0.265, -0.084], metal, [0, 0, a]); });
    at('cape2', (k) => { for (const q of [-1, 0, 1]) aba(k, 0.2, 0.25, 0.46 - Math.abs(q) * 0.05, q ? CASACA : FORRO, [q * 0.19, 0.03, -0.085 + Math.abs(q) * 0.01], [0.08, -q * 0.15, q * 0.09]); });
    for (const s of ['L', 'R']) {
      at('upArm' + s, (k) => { membro(k, 0.29, 0.085, 0.066, CASACA); k.sphere(0.092, CASACA, [0, -0.09, 0], { seg: 10, s: [1, 1.25, 1] }); for (let i = 0; i < 4; i++) k.box(0.012, 0.15, 0.012, FORRO, [Math.sin(i * 1.57 + 0.7) * 0.094, -0.165, Math.cos(i * 1.57 + 0.7) * 0.094]); });
      at('loArm' + s, (k) => { membro(k, 0.26, 0.062, 0.048, CASACA); k.cyl(0.095, 0.062, 0.09, NEGRO, [0, -0.25, 0], { seg: 12 }); k.cyl(0.098, 0.098, 0.018, OURO, [0, -0.17, 0], { seg: 12, ...metal }); });
      at('hand' + s, (k) => k.sphere(0.062, COURO, [0, -0.055, 0], { seg: 9, s: [0.95, 1.15, 1.1] }));
      at('upLeg' + s, (k) => { membro(k, 0.44, 0.105, 0.072, NEGRO); k.sphere(0.12, FORRO, [0, -0.13, 0], { seg: 10, s: [1, 1.2, 1] }); });
      at('loLeg' + s, (k) => { membro(k, 0.42, 0.074, 0.058, COURO); k.cyl(0.11, 0.078, 0.11, COURO, [0, -0.11, 0], { seg: 12 }); k.cyl(0.113, 0.113, 0.02, OURO, [0, -0.01, 0], { seg: 12, ...metal }); });
      at('foot' + s, (k) => { k.box(0.13, 0.09, 0.26, COURO, [0, -0.09, 0.05]); k.box(0.08, 0.04, 0.03, OURO, [0, -0.02, 0.18], metal); });
    }
    at('handR', (k) => k.at({ p: [0, -0.06, 0] }, () => { // sabre de abordagem
      k.cyl(0.026, 0.026, 0.22, COURO, [0, 0, -0.13], { seg: 7 }, [1.5708, 0, 0]); k.sphere(0.042, OURO, [0, 0, -0.14], metal); k.geo(new THREE.TorusGeometry(0.095, 0.017, 6, 14, Math.PI * 1.45), OURO, { p: [0, -0.02, 0.05], r: [0, 1.5708, -0.6] }, metal); k.sphere(0.08, OUROV, [0, 0, 0.09], { seg: 10, s: [1.3, 1.3, 0.3], ...metal });
      const lamina: [number, number][] = [[0, -0.045], [0.4, -0.07], [0.78, -0.035], [1.05, 0.08], [1.22, 0.24], [0.98, 0.17], [0.72, 0.075], [0.4, 0.045], [0, 0.045]];
      k.extrude(lamina, 0.022, ACO, { p: [0, 0, 0.1], r: [0, -1.5708, 0] }, metal);
      k.extrude([[0.05, -0.052], [0.4, -0.082], [0.78, -0.047], [1.06, 0.072], [1.22, 0.24], [1.0, 0.075], [0.76, -0.02], [0.4, -0.055], [0.05, -0.03]], 0.028, CIANO, { p: [0, 0, 0.1], r: [0, -1.5708, 0] }, { glow: 0.8 });
      for (let i = 0; i < 4; i++) k.box(0.028, 0.028, 0.05, ROXO, [0, -0.01 + i * 0.004, 0.3 + i * 0.19], brilho);
    }));
    at('handL', (k) => k.at({ p: [0, -0.06, 0] }, () => { // pistolão de mão
      k.box(0.06, 0.18, 0.08, COURO, [0, -0.15, -0.05], {}, [0.35, 0, 0]); k.box(0.1, 0.09, 0.24, '#3a2a2c', [0, -0.05, 0.02]);
      k.cyl(0.062, 0.052, 0.46, '#394552', [0, 0.02, -0.04], { seg: 10, ...metal }, [1.5708, 0, 0]); k.cyl(0.095, 0.064, 0.09, OURO, [0, 0.02, 0.41], { seg: 12, ...metal }, [1.5708, 0, 0]); k.cyl(0.066, 0.066, 0.02, CIANO, [0, 0.02, 0.495], { seg: 12, glow: 1.3 }, [1.5708, 0, 0]);
      for (const z of [0.08, 0.26]) k.cyl(0.07, 0.07, 0.03, OUROV, [0, 0.02, z], { seg: 10, ...metal }, [1.5708, 0, 0]);
    }));
    const m = b.build({ height: H, weapon: ['handR', [0, 0, 1.1 * U]], anchors: { handL: ['handL', [0, -0.05, 0.5 * U]] }, runSpeed: 6, anims,
      post: (bn, t) => { const s = Math.sin(t * 2.1); bn.cape.rotation.x += 0.14 + s * 0.07; bn.cape2.rotation.x += 0.12 + Math.sin(t * 2.6 + 1) * 0.12; bn.cape2.rotation.z += Math.sin(t * 1.7) * 0.06; bn.lanterna.rotation.z = Math.sin(t * 2.3) * 0.18; bn.lanterna.rotation.x = Math.sin(t * 3.1) * 0.12; } });
    m.uniforms.uRim.value.set('#62e6ff'); m.mesh.frustumCulled = false; return m;
  };
  modeloAlm = make; return make();
}

// ------------------------------------------------------------------ cenário fantasma
const cache: Record<string, THREE.BufferGeometry> = {};
function obj(id: string, mk: (k: Kit) => void, proto: (g: THREE.BufferGeometry) => THREE.Mesh): THREE.Mesh { if (!cache[id]) { const k = new Kit(); mk(k); cache[id] = k.geometry(); } const m = proto(cache[id]); m.userData.shared = true; m.frustumCulled = false; return m; }
const malha = (g: THREE.BufferGeometry) => { const k = new Kit().mesh(); k.geometry.dispose(); k.geometry = g; return k; };

/** proa + meio navio espectral, apontando para +z, ~15 m */
export const navio = () => obj('navio', (k) => {
  const casco = '#24405a', tabua = '#3b647f';
  const planta: [number, number][] = [[0, 8], [1.5, 5.8], [2.8, 3], [3.1, -1], [2.7, -6], [-2.7, -6], [-3.1, -1], [-2.8, 3], [-1.5, 5.8]];
  k.prism(planta.map(([x, z]) => [x * 0.7, z * 0.9]), 0.8, casco, 0.1); k.prism(planta.map(([x, z]) => [x * 0.9, z * 0.97]), 0.9, casco, 0.9); k.prism(planta, 0.8, tabua, 1.8);
  k.prism(planta.map(([x, z]) => [x * 0.86, z * 0.95]), 0.08, '#6d93a8', 2.6);
  for (let i = 0; i + 1 < planta.length; i++) { const [a, b] = planta[i], [c, d] = planta[i + 1], L = Math.hypot(c - a, d - b), ry = Math.atan2(c - a, d - b); for (const y of [1.75, 2.62]) k.box(0.18, 0.14, L, '#5fb8d8', [(a + c) / 2, y, (b + d) / 2], { glow: 0.12 }, [0, ry, 0]); k.box(0.2, 0.7, 0.2, tabua, [a, 2.6, b]); }
  for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -4.4 + i * 1.8, x = q * (2.92 - Math.max(0, z - 1) * 0.16); k.box(0.2, 0.55, 0.65, '#0d1a26', [x, 1.95, z]); k.cyl(0.2, 0.24, 0.8, '#202a35', [x, 2.2, z], { seg: 8, metal: 0.6 }, [0, 0, -q * 1.5708]); k.sphere(0.12, '#46d5ff', [x + q * 0.8, 2.2, z], { glow: 0.8 }); }
  k.cyl(0.12, 0.22, 5.2, tabua, [0, 2.4, 7.2], { seg: 7 }, [1.0, 0, 0]); // gurupés
  k.sphere(0.5, '#7fa8b8', [0, 2.6, 8], { seg: 8, s: [0.8, 1.2, 1], glow: 0.08 }); for (const q of [-1, 1]) k.sphere(0.12, '#8a4bff', [q * 0.2, 2.75, 8.42], { glow: 1.8 });
  for (const [z, h] of [[2.8, 10], [-2.4, 8.5]]) { k.cyl(0.14, 0.26, h, tabua, [0, 2.6, z], { seg: 8 }); for (const [y, w] of [[h * 0.92, 4.2], [h * 0.52, 5.4]]) { k.box(w, 0.16, 0.16, tabua, [0, 2.6 + y, z]); k.extrude([[-w / 2 + 0.2, 0], [w / 2 - 0.2, 0], [w * 0.46, -2.4], [w * 0.28, -1.7], [w * 0.18, -2.8], [0, -2.1], [-w * 0.2, -2.9], [-w * 0.3, -1.8], [-w * 0.45, -2.3]], 0.05, '#4a7488', { p: [0, 2.55 + y, z + 0.12] }, { glow: 0.03 }); } k.extrude([[0, 0], [1.6, -0.25], [0.9, -0.5], [1.5, -0.8], [0, -0.7]], 0.04, '#8a4bff', { p: [0, 2.6 + h + 0.7, z] }, { glow: 0.7 }); }
  k.box(4.6, 1.3, 2.2, casco, [0, 2.6, -4.9]); for (const x of [-1.5, 0, 1.5]) k.box(0.7, 0.55, 0.1, '#2a9ac0', [x, 3.0, -6.05], { glow: 0.5 });
}, malha);

export const destroco = () => obj('destroco', (k) => {
  const m = '#5a4436', e = '#3c2e2a';
  k.box(2.8, 1.1, 0.5, m, [0, 0, 0], { jitter: 0.2 }, [0, 0.05, 0.08]); for (let i = 0; i < 7; i++) k.box(0.36, 1.2 + ((i * 7) % 5) * 0.22, 0.2, i % 2 ? m : e, [-1.2 + i * 0.4, 0, 0.3], { jitter: 0.2 }, [((i % 3) - 1) * 0.1, 0, ((i % 4) - 1.5) * 0.11]);
  k.cyl(0.18, 0.22, 3.4, e, [-1.4, 0.2, -0.2], { seg: 8 }, [0, 0, -1.15]); for (const [x, z] of [[1.3, 0.75], [-1.2, 0.8]]) { k.lathe([[0.32, 0], [0.44, 0.45], [0.32, 0.9], [0.01, 0.9]], m, [x, 0, z], { seg: 10 }); for (const y of [0.2, 0.68]) k.cyl(0.43, 0.43, 0.07, '#4b5560', [x, y, z], { seg: 10, metal: 0.6 }); }
  k.box(3.0, 0.1, 0.56, '#2f8fb0', [0, 1.14, 0], { glow: 0.12 }, [0, 0.05, 0.08]); k.extrude([[0, 0], [1.3, 0.2], [0.9, -0.5], [0.3, -0.9]], 0.05, '#9fd6e6', { p: [-0.2, 2.2, -0.15] }, { glow: 0.1 });
}, malha);

export const bala = () => obj('bala', (k) => { k.sphere(0.45, '#1a222c', [0, 0, 0], { seg: 10, metal: 0.7, rough: 0.35 }); k.geo(new THREE.TorusGeometry(0.47, 0.05, 5, 16), '#46d5ff', { r: [1.2, 0, 0] }, { glow: 1.4 }); }, malha);
