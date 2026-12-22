/** Itapagipe: cultistas do Caos, devorador do vazio e o colosso de pedra portuguesa. */
import * as THREE from 'three';
import type { MobDef } from '../../core/types';
import type { Game } from '../../game/game';
import type { Kit } from '../../world/kit';
import { CIANO, HUMAN, ROXO, RigBuilder, apto, ataque, baque, brilho, circulo, clip, cone, corpoMob, esmagar, fenda, fn, frente, gema, golpe, humanAnims, linha, morrer, olhos, peca, som, varrida, vol } from './lote2_base';
import { quadAnims, quadBones } from './lote2_quad';

// ---------------------------------------------------------------- cultista
const MANTO = '#5b2a8c', MANTO2 = '#35164f', OURO = '#c9a14a';
const cultista = () => {
  const b = new RigBuilder(HUMAN(1.85), 'l2_cultista'), u = 1.85 / 1.8, at = peca(b, u);
  b.bone('runa', 'hips', [0, 0.35 * u, 0]);
  corpoMob(b, u, { tronco: MANTO, cintura: MANTO2, manga: MANTO, antebraco: MANTO2, mao: '#b6a0c8', calca: MANTO2, canela: MANTO2, bota: '#1d0f2a' });
  at('hips', (k) => { vol(k, [[0.36, -0.82], [0.27, -0.45], [0.18, -0.1], [0.145, 0.1]], MANTO, { z: 0.85, seg: 14 }); vol(k, [[0.375, -0.83], [0.355, -0.76]], ROXO, { z: 0.85, seg: 14, glow: 0.19 }); k.box(0.08, 0.7, 0.03, MANTO2, [0, -0.66, 0.24], {}, [-0.22, 0, 0]); k.cyl(0.16, 0.155, 0.06, OURO, [0, 0.04, 0], { seg: 12, metal: 0.6, rough: 0.4 }); });
  at('chest', (k) => { vol(k, [[0.3, 0.06], [0.24, 0.17], [0.11, 0.26], [0.05, 0.28]], MANTO2, { z: 0.8, seg: 14 }); vol(k, [[0.31, 0.05], [0.3, 0.08]], OURO, { z: 0.8, seg: 14 }); gema(k, 0.05, ROXO, [0, 0.07, 0.19], [1, 1.4, 0.6], { glow: 0.42 }); fenda(k, [-0.1, 0.14, -0.19], [-0.5, Math.PI, 0], ROXO, 1.5); });
  for (const s of ['L', 'R']) at('loArm' + s, (k) => k.cyl(0.11, 0.055, 0.2, MANTO, [0, -0.24, 0], { seg: 10 }));
  at('head', (k) => { k.sphere(0.1, '#150a20', [0, 0.08, 0.02], { seg: 10 }); olhos(k, 0.085, 0.115, 0.04, 0.021, ROXO); k.sphere(0.145, MANTO, [0, 0.13, -0.035], { seg: 14, s: [1.05, 1.08, 1] }); k.geo(new THREE.TorusGeometry(0.115, 0.03, 6, 16), MANTO2, { p: [0, 0.09, 0.09], s: [1, 1.15, 1] }); k.cyl(0.085, 0.0, 0.24, MANTO, [0, 0.2, -0.09], { seg: 8 }, [-0.95, 0, 0]); });
  at('handL', (k) => { k.cyl(0.018, 0.022, 1.3, '#2a1c28', [0, -0.55, 0.0], { seg: 6 }); k.geo(new THREE.TorusGeometry(0.09, 0.018, 5, 12, 4.6), OURO, { p: [0, 0.84, 0], r: [0, 0, 2.4] }, { metal: 0.6 }); gema(k, 0.075, ROXO, [0, 0.84, 0], [0.8, 1.4, 0.8], { glow: 0.42 }); });
  b.part('runa', (k) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; k.at({ p: [Math.sin(a) * 0.62, Math.sin(i * 2.3) * 0.08, Math.cos(a) * 0.62], r: [0, a, 0] }, () => { k.box(0.1, 0.14, 0.02, MANTO2); for (const [y, a] of [[0.035, 0.8], [0.07, -0.8], [0.105, 0.8]]) k.box(0.013, 0.055, 0.028, i % 2 ? CIANO : ROXO, [0, y - 0.022, 0], brilho, [0, 0, a]); }); } });
  const gira = (p: import('../rig').PoseOut, t: number) => { p.rot('runa', 0, t * 6.283 / 5).pos('runa', 0, Math.sin(t * 6.283) * 0.06, 0).rot('upArmL', -0.35, 0, 0.1).rot('loArmL', -0.75).rot('handL', 1.1).rot('head', 0.12).rot('spine', 0.08).pos('hips', 0, 0.04 + Math.sin(t * 6.283) * 0.03, 0); };
  const a = humanAnims(u, gira); for (const n of ['walk', 'run']) { const c = a[n] as import('../rig').FnClip, base = c.fn; a[n] = { ...c, fn: (t, p, s) => { base(t, p, s); for (const q of ['L', 'R']) { const i = (p as any).ix['upLeg' + q], j = (p as any).ix['loLeg' + q]; p.r[i * 3] *= 0.35; p.r[j * 3] *= 0.35; } } }; }
  return b.build({ height: 1.85, weapon: ['handL', [0, 0.85, 0]], anims: { ...a,
    attack: clip({ 0: { chest: { r: [0, 0, 0] } }, 0.4: { upArmR: { r: [0.5, 0, -1.2] }, upArmL: { r: [-1.4, 0, 0.3] }, chest: { r: [-0.15, -0.6, 0] } }, 0.54: { upArmR: { r: [-1.6, 0, 0.1] }, loArmR: { r: [-0.1, 0, 0] }, chest: { r: [0.3, 0.5, 0] } }, 1: { chest: { r: [0, 0, 0] } } }),
    conjurar: clip({ 0: { chest: { r: [0, 0, 0] }, runa: { s: 1 } }, 0.45: { upArmR: { r: [-2.9, 0, -0.5] }, upArmL: { r: [-2.7, 0, 0.5] }, head: { r: [-0.45, 0, 0] }, chest: { r: [-0.3, 0, 0] }, hips: { p: [0, 0.3, 0] }, runa: { s: 1.5, p: [0, 0.6, 0], r: [0, 4, 0] } }, 0.62: { upArmR: { r: [-0.6, 0, -0.2] }, upArmL: { r: [-0.6, 0, 0.2] }, chest: { r: [0.4, 0, 0] }, hips: { p: [0, -0.1, 0] }, runa: { s: 1.9, r: [0, 6.283, 0] } }, 1: { chest: { r: [0, 0, 0] }, runa: { s: 1 } } }) } });
};

// ---------------------------------------------------------------- devorador
const COURO = '#3a2355', COURO2 = '#221334', CARNE = '#c23a8a';
const devorador = () => {
  const b = new RigBuilder(quadBones({ y: 0.82, corpo: 0.6, largura: 0.24, pescoco: 0.28, cabeca: 0.16, cauda: 0.4 }), 'l2_devorador');
  b.part('hips', (k) => { k.sphere(0.27, COURO, [0, 0, 0.04], { seg: 10, s: [1, 0.85, 1.25], jitter: 0.1 }); k.geo(new THREE.CylinderGeometry(0.24, 0.17, 0.4, 9), COURO, { p: [0, 0.03, 0.34], r: [Math.PI / 2, 0, 0] }); for (const q of [-1, 1]) fenda(k, [q * 0.275, 0.05, 0.02], [0, q * 1.57, 0], ROXO, 1.4); gema(k, 0.08, ROXO, [0, 0.25, 0.05], [0.5, 1.7, 0.8], { glow: 0.32 }, [-0.6, 0, 0]); });
  b.part('chest', (k) => { k.sphere(0.36, COURO, [0, 0.07, 0], { seg: 12, s: [1.08, 1, 1.05], jitter: 0.1 }); for (let i = 0; i < 4; i++) gema(k, 0.13 - i * 0.012, i % 2 ? COURO2 : ROXO, [0, 0.42 - i * 0.045, 0.14 - i * 0.14], [0.45, 1.8, 0.8], { glow: i % 2 ? 0 : 0.32 }, [-0.75, 0, 0]); for (const q of [-1, 1]) { gema(k, 0.11, COURO2, [q * 0.3, 0.25, 0.02], [0.8, 1.3, 1], {}, [0, 0, -q * 0.6]); fenda(k, [q * 0.39, 0.06, 0], [0, q * 1.57, 0], CIANO, 1.5); } });
  b.part('neck', (k) => k.sphere(0.24, COURO2, [0, 0.02, 0.04], { seg: 10, s: [1, 0.95, 1.2] }));
  b.part('head', (k) => { k.sphere(0.2, COURO2, [0, 0, 0.02], { seg: 10, s: [1.1, 1, 1] }); k.sphere(0.14, '#ff6ad8', [0, -0.01, 0.15], { seg: 10, s: [0.55, 1.15, 0.6], glow: 0.32 }); for (const q of [-1, 1]) for (let i = 0; i < 2; i++) k.sphere(0.028 - i * 0.008, CIANO, [q * (0.14 + i * 0.045), 0.13 - i * 0.06, 0.13 - i * 0.03], { seg: 6, glow: 0.45 }); });
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    b.part('jaw' + s, (k) => { k.sphere(0.17, COURO, [q * 0.015, 0, 0.13], { seg: 10, s: [0.55, 1.1, 1.4] }); k.sphere(0.13, CARNE, [-q * 0.02, 0, 0.14], { seg: 8, s: [0.35, 1.05, 1.35], glow: 0.12 }); for (let i = 0; i < 5; i++) { const y = -0.14 + i * 0.07; k.cyl(0.024, 0.0, 0.13, '#f2e8ff', [-q * 0.05, y, 0.3 - Math.abs(y) * 0.5], { seg: 4 }, [0, 0, q * 1.2]); } k.cyl(0.05, 0.0, 0.2, COURO2, [q * 0.04, 0.14, 0.2], { seg: 5 }, [0.9, 0, -q * 0.3]); });
    b.part('tail1', (k) => k.geo(new THREE.ConeGeometry(0.13, 0.5, 7), COURO, { p: [0, 0, -0.14], r: [-Math.PI / 2, 0, 0] }));
    for (const f of ['F', 'B']) { const t = f === 'F' ? 1.15 : 1;
      b.part('u' + f + s, (k) => { k.sphere(0.15 * t, COURO, [q * 0.05, 0, 0], { seg: 8, s: [0.85, 1.15, 1.1] }); k.geo(new THREE.CylinderGeometry(0.1 * t, 0.06, 0.64, 7), COURO, { p: [q * 0.09, -0.28, 0], r: [0, 0, q * 0.28] }); gema(k, 0.06, ROXO, [q * 0.17, 0.1, -0.03], [0.6, 1.6, 0.6], { glow: 0.28 }, [0, 0, -q * 0.8]); });
      b.part('l' + f + s, (k) => { k.sphere(0.075, COURO2, [0, 0, 0], { seg: 7 }); k.cyl(0.04, 0.065, 0.2, COURO2, [0, -0.2, 0], { seg: 7 }); k.sphere(0.1 * t, COURO, [0, -0.19, 0.04], { seg: 8, s: [1.1, 0.5, 1.2] }); for (let i = -1; i <= 1; i++) k.cyl(0.028, 0.0, 0.15, '#e6dcff', [i * 0.06, -0.19, 0.12], { seg: 4 }, [1.75, i * 0.35, 0]); }); }
  }
  b.part('tail2', (k) => k.geo(new THREE.ConeGeometry(0.07, 0.5, 6), COURO2, { p: [0, 0, -0.18], r: [-Math.PI / 2, 0, 0] }));
  b.part('tail3', (k) => gema(k, 0.11, ROXO, [0, 0, -0.1], [0.7, 0.7, 1.9], { glow: 0.35 }));
  const a = quadAnims(0.82);
  return b.build({ height: 1.35, anims: { ...a, salto: clip({ 0: { hips: { p: [0, 0, 0] } }, 0.3: { hips: { p: [0, -0.28, -0.1], r: [-0.15, 0, 0] }, uBL: { r: [-0.6, 0, 0] }, uBR: { r: [-0.6, 0, 0] }, uFL: { r: [0.4, 0, 0] }, uFR: { r: [0.4, 0, 0] } }, 0.5: { hips: { p: [0, 0, 0], r: [-0.45, 0, 0] }, uFL: { r: [-1.2, 0, 0] }, uFR: { r: [-1.2, 0, 0] }, uBL: { r: [0.9, 0, 0] }, uBR: { r: [0.9, 0, 0] }, jawL: { r: [0, 0.9, 0] }, jawR: { r: [0, -0.9, 0] } }, 0.68: { hips: { p: [0, -0.2, 0], r: [0.35, 0, 0] }, uFL: { r: [-0.3, 0, 0] }, uFR: { r: [-0.3, 0, 0] }, jawL: { r: [0, -0.15, 0] }, jawR: { r: [0, 0.15, 0] } }, 1: { hips: { p: [0, 0, 0], r: [0, 0, 0] } } }) } });
};

// ---------------------------------------------------------------- colosso
const PEDRA = '#7f7a72', PEDRA2 = '#4e4a46', CLARA = '#e2dccb', PRETA = '#33303a', AZ = '#f2efe4', AZUL = '#2a62b8';
/** azulejo quebrado: quadrado branco com losango azul e canto faltando */
const azulejo = (k: Kit, p: [number, number, number], r: [number, number, number], t = 1) => k.at({ p, r, s: t }, () => { k.extrude([[-0.07, -0.07], [0.07, -0.07], [0.07, 0.02], [0.02, 0.07], [-0.07, 0.07]], 0.022, AZ, {}, { rough: 0.25 }); k.box(0.062, 0.062, 0.008, AZUL, [0.031, -0.031, 0.012], {}, [0, 0, Math.PI / 4]); k.box(0.02, 0.02, 0.014, AZ, [0, -0.01, 0.014]); for (const [x, y] of [[-0.052, -0.055], [-0.052, 0.035]]) k.box(0.022, 0.022, 0.012, AZUL, [x, y, 0.008]); });
/** mosaico de pedra portuguesa sobre um plano horizontal */
const calcada = (k: Kit, p: [number, number, number], nx: number, nz: number, r: [number, number, number] = [0, 0, 0]) => k.at({ p, r }, () => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.box(0.05, 0.035, 0.05, Math.sin((i + 0.4) * 1.3 + j * 1.9) > 0.1 ? PRETA : CLARA, [(i - (nx - 1) / 2) * 0.056, Math.random() * 0.012, (j - (nz - 1) / 2) * 0.056], {}, [0, Math.random() * 0.4 - 0.2, 0]); });
const colosso = () => {
  const h = 3.4, b = new RigBuilder(HUMAN(h, { shoulder: 0.42, hip: 0.17 }), 'l2_colosso'), u = h / 1.8, at = peca(b, u);
  at('hips', (k) => { gema(k, 0.19, PEDRA2, [0, -0.02, 0], [1.25, 0.85, 1]); calcada(k, [0, -0.02, 0.17], 6, 2, [1.57, 0, 0]); });
  at('spine', (k) => { gema(k, 0.11, ROXO, [0, 0.08, 0], [1, 1.5, 1], { glow: 0.32 }); for (const q of [-1, 1]) gema(k, 0.11, PEDRA, [q * 0.12, 0.06, -0.01], [0.9, 1.1, 1.1], {}, [0, q, 0]); });
  at('chest', (k) => { gema(k, 0.27, PEDRA, [0, 0.14, -0.08], [1.4, 0.95, 0.85], {}, [0.2, 0.3, 0]); for (const q of [-1, 1]) { gema(k, 0.17, PEDRA, [q * 0.21, 0.15, 0.08], [1, 1.05, 0.8], {}, [0, q * 0.5, q * 0.4]); azulejo(k, [q * 0.22, 0.17, 0.23], [-0.15, q * 0.35, q * 0.2], 1.15); azulejo(k, [q * 0.12, 0.02, 0.2], [0.2, q * 0.3, -q * 0.5], 0.85); }
    gema(k, 0.105, ROXO, [0, 0.12, 0.17], [1, 1.25, 0.8], { glow: 0.42 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.box(0.02, 0.11, 0.02, ROXO, [Math.sin(a) * 0.11, 0.07 + Math.cos(a) * 0.14, 0.195], brilho, [0, 0, -a]); }
    calcada(k, [0, 0.37, -0.06], 9, 5, [-0.12, 0, 0]); fenda(k, [0.12, 0.1, -0.315], [0, Math.PI, 0], ROXO, 2.4); fenda(k, [-0.16, 0.18, -0.3], [0, 3.4, 0], ROXO, 1.8); });
  at('head', (k) => { gema(k, 0.13, PEDRA, [0, 0.06, 0.06], [1.05, 0.95, 1], {}, [0.3, 0.5, 0]); k.box(0.2, 0.05, 0.08, PEDRA2, [0, 0.085, 0.13]); olhos(k, 0.06, 0.17, 0.052, 0.03, '#d29bff'); azulejo(k, [0, 0.19, 0.08], [-1.25, 0, 0.2], 0.9); });
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    at('upArm' + s, (k) => { gema(k, 0.19, PEDRA, [q * 0.04, 0.03, 0], [1.1, 0.95, 1.1], {}, [0, q, 0.3]); calcada(k, [q * 0.05, 0.2, 0], 4, 5, [0, 0, -q * 0.3]); azulejo(k, [q * 0.23, 0.05, 0.03], [0, q * 1.5, 0.3], 1.1); gema(k, 0.09, PEDRA2, [0, -0.19, 0], [1, 1.3, 1]); gema(k, 0.04, ROXO, [0, -0.11, 0.06], [1, 1, 1], { glow: 0.35 }); });
    at('loArm' + s, (k) => { gema(k, 0.15, PEDRA, [0, -0.14, 0], [1.05, 1.35, 1.05], {}, [0.2, q * 0.7, 0]); azulejo(k, [0, -0.13, 0.13], [0, 0, q * 0.4]); });
    at('hand' + s, (k) => { gema(k, 0.17, PEDRA2, [0, -0.09, 0.01], [1.1, 1, 1.15], {}, [q, 0.4, 0]); for (let i = -1; i <= 1; i++) gema(k, 0.055, CLARA, [i * 0.09, -0.14, 0.14], [1, 1, 1]); fenda(k, [q * 0.17, -0.09, 0.03], [0, q * 1.57, 0], ROXO, 1.2); });
    at('upLeg' + s, (k) => gema(k, 0.16, PEDRA, [0, -0.2, 0], [1.05, 1.6, 1.05], {}, [0, q * 0.6, 0]));
    at('loLeg' + s, (k) => { gema(k, 0.15, PEDRA2, [0, -0.2, 0], [1.1, 1.65, 1.1], {}, [0, q * 0.3, 0]); azulejo(k, [0, -0.12, 0.14], [0, 0, q * 0.3], 0.9); gema(k, 0.045, ROXO, [0, 0, 0.06], [1, 1, 1], { glow: 0.35 }); });
    at('foot' + s, (k) => gema(k, 0.13, PEDRA, [0, 0, 0.05], [1.15, 0.6, 1.5]));
  }
  return b.build({ height: h, anims: { ...humanAnims(u, (p) => p.rot('spine', 0.18).rot('head', -0.15).rot('upArmL', -0.1, 0, 0.22).rot('upArmR', -0.1, 0, -0.22)), die: clip({ 0: { hips: { p: [0, 0, 0] } }, 0.4: { hips: { p: [0, -0.5, 0], r: [0.2, 0, 0] }, loLegL: { r: [1.4, 0, 0] }, loLegR: { r: [1.4, 0, 0] }, head: { r: [0.6, 0, 0] } }, 1: { hips: { p: [0, -1.5, 0], r: [0.7, 0.3, 0] }, chest: { p: [0, -0.3, 0.2], r: [0.7, 0, 0.3] }, head: { p: [0.6, -0.3, 0.5], r: [1, 1, 0] }, upArmL: { p: [0.6, -0.2, 0], r: [0, 0, 1.2] }, upArmR: { p: [-0.5, -0.5, 0.2], r: [0, 0, -1.3] }, loArmL: { p: [0.2, -0.2, 0] }, loArmR: { p: [-0.3, -0.2, 0] }, loLegL: { r: [1.5, 0, 0], p: [0.3, 0, 0] }, loLegR: { r: [1.2, 0, 0], p: [-0.3, 0, 0] } } }, { dur: 1.1, ease: 'in' }),
    soco: clip({ 0: { chest: { r: [0, 0, 0] } }, 0.44: { upArmR: { r: [0.9, 0, -0.5] }, loArmR: { r: [-1.8, 0, 0] }, chest: { r: [-0.15, -0.8, 0] }, upArmL: { r: [-1.2, 0, 0.2] } }, 0.54: { upArmR: { r: [-1.5, 0, 0.1] }, loArmR: { r: [-0.1, 0, 0] }, chest: { r: [0.45, 0.6, 0] }, hips: { p: [0, -0.2, 0.3] }, upLegL: { r: [-0.5, 0, 0] }, loLegL: { r: [0.6, 0, 0] } }, 0.75: { upArmR: { r: [-1.5, 0, 0.1] }, chest: { r: [0.4, 0.5, 0] } }, 1: { chest: { r: [0, 0, 0] } } }),
    attack: esmagar, atirar: varrida } });
};

const rochas = (g: Game, p: { x: number; z: number }, r: number) => { som(g, 'quebra', p); baque(g, p, r, 0x9a948a, 0.4); g.fx.decal('crack', p.x, p.z, r * 0.9, 2.5); g.fx.burst({ x: p.x, y: g.height(p.x, p.z) + 0.4, z: p.z, color: 0x9a55ff, n: 14, speed: r * 2, up: 3, life: 0.45, kind: 'spark' }); };

export const mobs: MobDef[] = [
  { id: 'cultista', name: 'Cultista do Caos', desc: 'Entregou a razão à fenda roxa.', tier: 'normal', hp: 70, atk: 11, def: 2, speed: 3.4, r: 0.45, xp: 10, aggro: 15, keep: 8, model: cultista,
    attacks: [
      ataque('dardos', 10.5, 3, 0.7, function* (g, m) { m.model?.play('attack', { dur: 1.4 }); const yaw = m.yaw; for (const d of [-0.28, 0, 0.28]) g.telegraph({ kind: 'rect', x: m.x, z: m.z, yaw: yaw + d, len: 10, wid: 0.6 }, 0.7, undefined, { owner: m }); yield 0.7; if (!apto(g, m)) return; som(g, 'arcano', m);
        for (const d of [-0.28, 0, 0.28]) g.projectile({ src: m, yaw: yaw + d, speed: 12, r: 0.3, life: 0.85, obj: g.fx.orb(0x9a55ff, 0.22), hit: { mult: 0.75, color: 0xb98aff }, onStep: (p) => g.fx.burst({ x: p.x, y: p.y, z: p.z, color: 0x7a3adf, n: 1, speed: 0.3, up: 0.5, grav: 0, life: 0.25 }) }); }, 2),
      ataque('circulo_runico', 11, 6, 0.9, function* (g, m, t) { const p = { x: t.x, z: t.z }; m.data.busy = 1.6; m.model?.play('conjurar', { dur: 1.8 }); g.fx.decal('rune', p.x, p.z, 2.3, 1.4, 0x9a55ff); g.telegraph(circulo(p, 2.3), 1, undefined, { owner: m }); yield 1; if (!apto(g, m)) return; g.hit(m, circulo(p, 2.3), { mult: 1.3, status: { id: 'slow', dur: 1.5, v: 0.35 } }); som(g, 'arcano', p); g.fx.pillar(p.x, p.z, 1.8, 6, 0x9a55ff, 0.45); g.fx.ring(p.x, p.z, 2.6, 0x46d5ff, 0.4); })] },
  { id: 'devorador', name: 'Devorador do Vazio', desc: 'Fera que só tem fome, e salta.', tier: 'normal', hp: 90, atk: 12, def: 3, speed: 5, r: 0.65, xp: 10, aggro: 14, model: devorador,
    onDeath(_g, m) { m.lift = 0; },
    attacks: [
      ataque('mordida', 1.2, 2, 0.55, function* (g, m) { if (yield* golpe(g, m, cone(m, 2.3, 1.4), { windup: 0.55, mult: 1, knock: 3 })) { som(g, 'impacto', m); const p = frente(m, 1.6); g.fx.burst({ x: p.x, y: m.y + 0.8, z: p.z, color: 0xff6ad8, n: 12, speed: 4, life: 0.3, kind: 'spark' }); } }),
      ataque('salto', 7, 5.5, 0.85, function* (g, m, t) {
        const p = { x: t.x, z: t.z }, voo = 0.4; m.data.busy = 1.25; m.lift = 0; m.model?.play('salto', { dur: 1.3 }); g.telegraph(circulo(p, 2), 0.85, undefined, { owner: m }); yield 0.85 - voo; if (!apto(g, m)) return;
        const x0 = m.x, z0 = m.z; let tm = 0, last = g.time; som(g, 'rugido', m);
        while (tm < voo) { yield; const dt = g.time - last; last = g.time; tm += dt; const k = Math.min(1, tm / voo); g.col.move(m, x0 + (p.x - x0) * k - m.x, z0 + (p.z - z0) * k - m.z, m.r); m.lift = Math.sin(k * Math.PI) * 2.2; }
        m.lift = 0; if (!apto(g, m)) return; g.hit(m, circulo(p, 2), { mult: 1.25, knock: 5 }); som(g, 'pesado', m); baque(g, p, 2, 0x7a4aaa, 0.2);
      }, 1.5)] },
  { id: 'colosso', name: 'Colosso de Pedra Portuguesa', desc: 'A calçada da cidade, de pé e furiosa.', tier: 'elite', hp: 420, atk: 18, def: 14, speed: 3.2, r: 1.4, xp: 60, aggro: 13, model: colosso,
    attacks: [
      ataque('soco', 2.6, 3.2, 0.85, function* (g, m) { m.data.busy = 1.3; const p = frente(m, 3); if (yield* golpe(g, m, circulo(p, 2.2), { windup: 0.85, mult: 1.2, knock: 6, anim: 'soco' })) { rochas(g, p, 2.2); const yaw = m.yaw; // onda de choque em linha
        const s = { kind: 'rect' as const, x: p.x + Math.sin(yaw) * 2.2, z: p.z + Math.cos(yaw) * 2.2, yaw, len: 5, wid: 2 }; g.telegraph(s, 0.45, () => { g.hit(m, s, { mult: 0.8, knock: 5 }); for (let i = 1; i < 4; i++) rochas(g, { x: s.x + Math.sin(yaw) * i * 1.5, z: s.z + Math.cos(yaw) * i * 1.5 }, 1.1); }, { owner: m }); } }, 2),
      ataque('terremoto', 2.8, 8, 1, function* (g, m) { m.data.busy = 2.3; if (!(yield* golpe(g, m, circulo(m, 3.6), { windup: 1, mult: 1.3, knock: 7 }))) return; rochas(g, m, 3.6);
        const s = { kind: 'ring' as const, x: m.x, z: m.z, r0: 3.8, r: 6.8 }; g.telegraph(s, 0.8, undefined, { owner: m }); yield 0.8; if (!apto(g, m)) return; g.hit(m, s, { mult: 1, knock: 4 }); som(g, 'quebra', m); g.fx.ring(m.x, m.z, 6.8, 0xb98aff, 0.45, 0.45); for (let i = 0; i < 10; i++) baque(g, { x: m.x + Math.sin(i * 0.628) * 5.3, z: m.z + Math.cos(i * 0.628) * 5.3 }, 1, 0x9a948a, 0); }, 1.5),
      ataque('pedregulho', 11, 5, 1, function* (g, m, t) { const p = { x: t.x, z: t.z }; m.data.busy = 1.5; m.model?.play('atirar', { dur: 1.3 }); g.telegraph(circulo(p, 2.2), 1.1, undefined, { owner: m }); yield 0.55; if (!apto(g, m)) return;
        const o = g.fx.orb(0x7a6a8a, 0.55), x0 = m.x, z0 = m.z, y0 = m.y + 2.8; g.fx.object(o, 0.55, (k) => o.position.set(x0 + (p.x - x0) * k, y0 + (g.height(p.x, p.z) - y0) * k + Math.sin(k * Math.PI) * 4, z0 + (p.z - z0) * k)); yield 0.55; g.hit(m, circulo(p, 2.2), { mult: 1.1, knock: 4 }); rochas(g, p, 2.2); }, 2)] },
];
