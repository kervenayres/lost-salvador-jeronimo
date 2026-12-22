/** Barra: marinheiro afogado e urubu sombrio */
import type { MobDef } from '../../core/types';
import { meleeSwing } from '../../game/ai';
import { HUMAN, RigBuilder, type BoneDef, type Clip, type Pose, type V3 } from '../rig';
import { mecha, tubo } from '../heroes/corpo';
import { TAU } from '../../core/math';
import { CAOS, RUNA, avanco, bola, clip, osso, parado, rumo } from './lote1_util';

const S = Math.sin, LADOS = [['L', 1], ['R', -1]] as const;
// ------------------------------------------------------------------ afogado
function afogado() {
  const b = new RigBuilder(HUMAN(1.85, { shoulder: 0.27, hip: 0.12 }), 'afogado'), pele = '#6fa595', camisa = '#e4dcc4', listra = '#2b4f7a', calca = '#3b3348', alga = '#2f7a3a', alga2 = '#7a9a26';
  const y = (n: string) => b.at(n).y, hy = y('hips'), sy = y('upArmL');
  b.soft(['hips', 'spine', 'chest'], (k) => {
    tubo(k, 0, 0, [[0.02, hy - 0.12], [0.17, hy - 0.06], [0.16, hy + 0.14]], calca, 0.75, 0.9, 10);
    const perf: [number, number][] = [[0.155, hy + 0.12], [0.165, hy + 0.21], [0.19, hy + 0.3], [0.22, sy - 0.16], [0.235, sy - 0.08], [0.2, sy + 0.02], [0.09, sy + 0.08]];
    for (let i = 0; i < perf.length - 1; i++) tubo(k, 0, 0, [perf[i], perf[i + 1]], i % 2 ? listra : camisa, 0.72, 0.9, 10);
  }, 0.09);
  for (const [s, q] of LADOS) {
    const sh = b.at('upArm' + s), el = b.at('loArm' + s), wr = b.at('hand' + s), hp = b.at('upLeg' + s), kn = b.at('loLeg' + s), an = b.at('foot' + s);
    b.soft(['upArm' + s, 'loArm' + s], (k) => { tubo(k, sh.x, 0, [[0.06, el.y], [0.075, sh.y - 0.1], [0.085, sh.y], [0.01, sh.y + 0.06]], q > 0 ? camisa : pele, 1, 0.9, 8); tubo(k, wr.x, 0, [[0.045, wr.y], [0.075, el.y - 0.1], [0.058, el.y + 0.02]], pele, 1, 0.6, 8); }, 0.05);
    b.part('hand' + s, (k) => { k.sphere(0.072, pele, [0, -0.07, 0.01], { seg: 8, s: [0.9, 1.15, 1] }); for (let i = 0; i < 3; i++) osso(k, [0, -0.11, (i - 1) * 0.045], [-q * 0.02, -0.23, (i - 1) * 0.065], 0.022, 0.006, pele, {}, 5); });
    b.soft(['upLeg' + s, 'loLeg' + s], (k) => { tubo(k, hp.x, 0, [[0.08, kn.y], [0.105, hp.y - 0.15], [0.09, hp.y + 0.03]], calca, 1, 0.9, 8); tubo(k, an.x, 0, [[0.052, an.y], [0.065, an.y + 0.2], [0.095, kn.y - 0.04], [0.08, kn.y + 0.02]], calca, 1, 0.9, 8); }, 0.06);
    b.part('foot' + s, (k) => k.sphere(0.085, q > 0 ? pele : '#2a1c14', [0, -0.012, 0.06], { seg: 8, s: [0.95, 0.66, 1.7] }));
    b.part('upArm' + s, (k) => { for (let i = 0; i < 3; i++) mecha(k, [[q * (i * 0.045 - 0.04), 0.08, -0.02 + i * 0.02], [q * (i * 0.06), -0.08, 0.08 - i * 0.07], [q * (i * 0.07), -0.3 - i * 0.04, 0.07 - i * 0.08]], 0.024, i % 2 ? alga2 : alga, 6); });
  }
  b.part('head', (k) => {
    k.sphere(0.13, pele, [0, 0.11, 0], { seg: 12, s: [0.95, 1.05, 1], rough: 0.55 }); k.sphere(0.085, pele, [0, 0.04, 0.04], { seg: 8, s: [1, 0.75, 0.95] });
    for (const q of [-1, 1]) { k.sphere(0.032, '#10201e', [q * 0.048, 0.13, 0.11], { seg: 6 }); k.sphere(0.022, RUNA, [q * 0.048, 0.13, 0.135], { seg: 6, glow: 0.6 }); }
    k.box(0.08, 0.035, 0.02, '#14282a', [0, 0.025, 0.11]);
    for (let i = 0; i < 6; i++) mecha(k, [[0.06 - i * 0.022, 0.0, 0.11], [0.08 - i * 0.033, -0.1, 0.16], [0.08 - i * 0.032 + S(i) * 0.03, -0.2 - (i % 3) * 0.05, 0.14]], 0.02, i % 2 ? alga2 : alga, 5); // barba de algas
    // chapéu de marujo
    k.cyl(0.135, 0.145, 0.05, '#2b4f7a', [0, 0.19, -0.01], { seg: 12 }, [-0.15, 0, 0.14]); k.sphere(0.165, '#e8e0cc', [-0.015, 0.265, -0.02], { seg: 12, s: [1, 0.36, 1] }); k.sphere(0.032, '#c9342c', [-0.02, 0.32, -0.02], { seg: 6 });
  });
  b.part('chest', (k) => {
    const craca = (p: V3, r: number) => { k.cyl(r, r * 0.55, r, '#d9d3c0', p, { seg: 6, flat: true }, [p[2] > 0 ? 0.8 : -0.8, 0, -p[0] * 2]); k.sphere(r * 0.45, '#3a2c33', [p[0], p[1] + r * 0.9, p[2] * 1.12], { seg: 5 }); };
    craca([0.21, 0.19, 0.02], 0.085); craca([0.29, 0.17, -0.06], 0.05); craca([0.14, 0.24, -0.08], 0.05); craca([-0.13, -0.02, 0.15], 0.045); craca([-0.08, 0.1, -0.17], 0.06);
    for (let i = 0; i < 5; i++) mecha(k, [[-0.26 + i * 0.05, 0.22, 0.02], [-0.22 + i * 0.09, 0.08, -0.19], [-0.24 + i * 0.11, -0.22 - (i % 2) * 0.12, -0.19]], 0.032, i % 2 ? alga2 : alga, 6);
    mecha(k, [[-0.24, 0.2, 0.03], [-0.05, 0.08, 0.18], [0.13, -0.14, 0.15], [0.17, -0.32, 0.13]], 0.028, alga);
    for (const l of [[[0.02, 0.1, 0.17], [0.08, 0.02, 0.172], [0.03, -0.08, 0.15], [0.09, -0.15, 0.135]], [[0.08, 0.02, 0.172], [0.15, 0.08, 0.15]]] as V3[][]) for (let i = 1; i < l.length; i++) osso(k, l[i - 1], l[i], 0.012, 0.012, CAOS, { glow: 0.56 }, 4);
  });
  const arrasto: Clip = { dur: 1, loop: true, fn: (t, p, s) => { const a = t * TAU; p.pos('hips', 0, Math.abs(S(a)) * 0.05 - 0.06, 0).rot('spine', 0.3, 0, S(a) * 0.16).rot('head', 0.05, S(a) * 0.1, 0.25 - S(a) * 0.15).rot('upLegL', -S(a) * 0.6).rot('loLegL', Math.max(0, S(a + 1.9)) * 0.9).rot('upLegR', S(a) * 0.25, 0, -0.08).rot('loLegR', 0.15).rot('upArmL', -0.7 + S(a) * 0.25, 0, 0.18).rot('loArmL', -0.5).rot('upArmR', 0.15 - S(a) * 0.3, 0, -0.22).rot('loArmR', -0.2); void s; } };
  return b.build({ height: 1.9, runSpeed: 3.4, anims: {
    idle: { dur: 3.6, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('hips', 0, -0.05).rot('spine', 0.24, 0, a * 0.09).rot('head', 0.15, a * 0.3, 0.2).rot('upArmL', -0.15 + a * 0.08, 0, 0.2).rot('upArmR', -0.1 - a * 0.08, 0, -0.2).rot('loArmL', -0.3).rot('loArmR', -0.3).rot('upLegL', -0.1, 0, 0.08).rot('upLegR', 0, 0, -0.08).rot('loLegL', 0.15); } },
    walk: arrasto, run: arrasto,
    attack: clip(1.8, { 0.4: { spine: { r: [-0.3, 0, 0] }, upArmL: { r: [-1.5, 0, 1.15] }, upArmR: { r: [-1.5, 0, -1.15] }, loArmL: { r: [-0.4, 0, 0] }, loArmR: { r: [-0.4, 0, 0] } }, 0.52: { hips: { p: [0, -0.12, 0.3] }, spine: { r: [0.55, 0, 0] }, upArmL: { r: [-1.55, -0.45, 0.05] }, upArmR: { r: [-1.55, 0.45, -0.05] }, upLegL: { r: [-0.6, 0, 0] }, loLegL: { r: [0.6, 0, 0] } }, 0.78: { spine: { r: [0.45, 0, 0] }, upArmL: { r: [-1.2, -0.4, 0] }, upArmR: { r: [-1.2, 0.4, 0] } } }),
    vomito: clip(1.8, { 0.42: { spine: { r: [-0.45, 0, 0] }, head: { r: [-0.5, 0, 0] }, upArmL: { r: [0.5, 0, 0.5] }, upArmR: { r: [0.5, 0, -0.5] } }, 0.54: { hips: { p: [0, -0.12, 0.05] }, spine: { r: [0.65, 0, 0] }, head: { r: [-0.35, 0, 0] }, upArmL: { r: [0.3, 0, 0.6] }, upArmR: { r: [0.3, 0, -0.6] } }, 0.75: { spine: { r: [0.6, 0, 0] }, head: { r: [-0.3, 0, 0] } } }),
    hit: clip(0.3, { 0.3: { chest: { r: [-0.35, 0.25, 0] }, head: { r: [-0.3, 0, 0.3] }, upArmL: { r: [0.2, 0, 0.6] }, upArmR: { r: [0.2, 0, -0.6] } } }),
    die: clip(1.1, { 0.4: { hips: { r: [0.2, 0, 0], p: [0, -0.45, 0] }, loLegL: { r: [1.6, 0, 0] }, loLegR: { r: [1.7, 0, 0] }, upLegL: { r: [-0.5, 0, 0] }, spine: { r: [0.4, 0, 0] } }, 1: { hips: { r: [1.5, 0.2, 0], p: [0, -0.78, 0.35] }, loLegL: { r: [0.3, 0, 0] }, upArmL: { r: [-2.4, 0, 0.5] }, upArmR: { r: [-0.3, 0, -1] }, head: { r: [-0.3, 0.7, 0] } } }, true),
    stun: { dur: 1.3, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('hips', 0, -0.15).rot('spine', 0.4, a * 0.3, a * 0.18).rot('head', 0.5, 0, a * 0.4).rot('upArmL', 0, 0, 0.3).rot('upArmR', 0, 0, -0.3).rot('loLegL', 0.45).rot('loLegR', 0.45).rot('upLegL', -0.3).rot('upLegR', -0.25); } },
  } });
}

// ------------------------------------------------------------------ urubu
function urubu() {
  const bones: BoneDef[] = [{ name: 'body', parent: null, pos: [0, 1.65, 0] }, { name: 'neck', parent: 'body', pos: [0, 0.08, 0.26] }, { name: 'head', parent: 'neck', pos: [0, 0.14, 0.16] }, { name: 'tail', parent: 'body', pos: [0, 0, -0.3] }];
  for (const [s, q] of LADOS) bones.push({ name: 'asa' + s, parent: 'body', pos: [q * 0.17, 0.08, 0.06] }, { name: 'ponta' + s, parent: 'asa' + s, pos: [q * 0.56, 0, 0] }, { name: 'leg' + s, parent: 'body', pos: [q * 0.11, -0.17, -0.06] });
  const b = new RigBuilder(bones, 'urubu'), preto = '#2a2438', pena = '#3d3557', brilho = '#5a4a8c', pele = '#8d7f8c';
  b.part('body', (k) => {
    k.sphere(0.25, preto, [0, 0, -0.02], { seg: 12, s: [0.95, 0.85, 1.45] }); k.sphere(0.2, pena, [0, 0.07, -0.08], { seg: 10, s: [1, 0.7, 1.4], rough: 0.6 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; osso(k, [S(a) * 0.14, 0.09 + Math.cos(a) * 0.12, 0.23], [S(a) * 0.24, 0.1 + Math.cos(a) * 0.2, 0.16], 0.055, 0.002, '#e6dcf0', {}, 5); } // colar branco
    for (const l of [[[0, 0.21, 0.08], [0.05, 0.22, -0.03], [-0.03, 0.22, -0.13], [0.04, 0.19, -0.24]], [[0.05, 0.22, -0.03], [0.14, 0.17, -0.07]]] as V3[][]) for (let i = 1; i < l.length; i++) osso(k, l[i - 1], l[i], 0.015, 0.015, CAOS, { glow: 0.56 }, 4);
  });
  b.part('neck', (k) => { osso(k, [0, 0, 0], [0, 0.11, 0.05], 0.075, 0.055, pele); osso(k, [0, 0.11, 0.05], [0, 0.14, 0.16], 0.055, 0.05, pele); });
  b.part('head', (k) => { k.sphere(0.095, pele, [0, 0.01, 0.03], { seg: 10, s: [0.95, 0.95, 1.15] }); k.sphere(0.06, '#b0455a', [0, 0.085, 0.01], { seg: 6, s: [0.6, 0.6, 1.2] }); osso(k, [0, 0, 0.11], [0, -0.01, 0.23], 0.047, 0.03, '#e8d9a0'); osso(k, [0, -0.01, 0.23], [0, -0.085, 0.27], 0.03, 0.002, '#4a3a30'); for (const q of [-1, 1]) k.sphere(0.028, RUNA, [q * 0.075, 0.035, 0.08], { seg: 6, glow: 0.64 }); });
  for (const [s, q] of LADOS) {
    b.part('asa' + s, (k) => { osso(k, [0, 0, 0.02], [q * 0.56, 0, 0.05], 0.055, 0.035, preto); k.sphere(0.28, pena, [q * 0.28, 0.005, -0.08], { seg: 10, s: [1.1, 0.12, 0.72], rough: 0.6 }); k.sphere(0.2, brilho, [q * 0.24, 0.035, -0.01], { seg: 8, s: [1.25, 0.12, 0.45], rough: 0.5 });
      for (let i = 0; i < 6; i++) { const x = q * (0.05 + i * 0.1); k.sphere(0.06, i % 2 ? preto : pena, [x, -0.01, -0.29], { seg: 6, s: [0.85, 0.16, 2.6] }); } });
    b.part('ponta' + s, (k) => { osso(k, [0, 0, 0.05], [q * 0.3, 0, 0.03], 0.035, 0.015, preto); k.sphere(0.2, pena, [q * 0.12, 0, -0.08], { seg: 8, s: [1, 0.1, 0.8] });
      for (let i = 0; i < 6; i++) { const a = i * 0.3 - 0.1, x0 = q * (0.14 + 0.03 * (5 - i)), z0 = -0.14 + i * 0.035, L = 0.36, x = x0 + q * Math.cos(a - 0.9) * L, z = z0 + S(a - 0.9) * L; osso(k, [x0, 0, z0], [x, 0.01, z], 0.036, 0.004, i % 2 ? preto : brilho, {}, 4); if (i % 2 === 0) k.sphere(0.022, CAOS, [x, 0.012, z], { seg: 5, glow: 0.44 }); } });
    b.part('leg' + s, (k) => { osso(k, [0, 0, 0], [0, -0.16, 0.02], 0.035, 0.022, '#c9b8b0'); for (let i = -1; i <= 1; i++) osso(k, [0, -0.16, 0.02], [i * 0.05, -0.2, 0.1], 0.018, 0.002, '#2a1c14', {}, 4); });
  }
  b.part('tail', (k) => { for (let i = -2; i <= 2; i++) k.sphere(0.07, i % 2 ? pena : preto, [i * 0.075, 0, -0.17 + Math.abs(i) * 0.03], { seg: 6, s: [0.8, 0.18, 2.8] }); });
  const voo = (inc: number): Clip => ({ dur: 1, loop: true, fn: (_t, p, s) => { const a = s.time * 6; p.pos('body', 0, S(a - 1) * 0.08, 0).rot('body', inc).rot('neck', -inc * 0.6).rot('head', -inc * 0.3, S(s.time * 1.3) * 0.3).rot('tail', S(a) * 0.15).rot('legL', 0.4).rot('legR', 0.4); for (const [n, q] of LADOS) p.rot('asa' + n, 0, 0, q * (S(a) * 0.55 + 0.1)).rot('ponta' + n, 0, 0, q * S(a - 0.9) * 0.55); } });
  const asas = (z: number, z2: number, y = 0): Pose => ({ asaL: { r: [0, y, z] }, asaR: { r: [0, -y, -z] }, pontaL: { r: [0, y, z2] }, pontaR: { r: [0, -y, -z2] } });
  return b.build({ height: 2.2, runSpeed: 5, scale: 1, anims: {
    idle: voo(0.05), walk: voo(0.2), run: voo(0.35),
    // 0.5 = começo do mergulho
    attack: clip(1.5, { 0.4: { body: { r: [-0.6, 0, 0], p: [0, 0.45, -0.2] }, neck: { r: [0.5, 0, 0] }, ...asas(0.95, 0.5) }, 0.55: { body: { r: [0.55, 0, 0], p: [0, -1.1, 0] }, neck: { r: [-0.4, 0, 0] }, ...asas(0.35, 0.2, 0.9), legL: { r: [-1.1, 0, 0] }, legR: { r: [-1.1, 0, 0] } }, 0.72: { body: { r: [0.3, 0, 0], p: [0, -1.15, 0] }, ...asas(0.1, 0.1, 0.8), legL: { r: [-1, 0, 0] }, legR: { r: [-1, 0, 0] } } }),
    rajada: clip(1.6, { 0.45: { body: { r: [-0.7, 0, 0], p: [0, 0.2, -0.1] }, neck: { r: [0.5, 0, 0] }, ...asas(1.1, 0.4) }, 0.56: { body: { r: [-0.2, 0, 0], p: [0, -0.15, 0.1] }, neck: { r: [0.1, 0, 0] }, ...asas(-0.5, -0.3, -0.7) }, 0.75: { body: { r: [-0.1, 0, 0], p: [0, -0.1, 0] }, ...asas(-0.3, -0.3, -0.4) } }),
    hit: clip(0.3, { 0.3: { body: { r: [-0.4, 0.3, 0.4], p: [0, -0.1, -0.12] }, ...asas(0.6, 0.6) } }),
    die: clip(0.9, { 0.4: { body: { r: [0.3, 1.2, 1.2], p: [0, -0.7, 0] }, ...asas(0.9, 0.4) }, 1: { body: { r: [0.1, 2.4, 0.15], p: [0, -1.44, 0] }, neck: { r: [0.7, 0.4, 0] }, head: { r: [0.3, 0.6, 0] }, ...asas(-0.02, -0.08, 0.25) } }, true),
    stun: { dur: 1, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('body', 0, -0.9 + a * 0.05, 0).rot('body', 0.1, 0, a * 0.25).rot('neck', 0.8, 0, a * 0.4).rot('asaL', 0, 0, -0.35 + a * 0.2).rot('asaR', 0, 0, 0.35 + a * 0.2); } },
  } });
}

export const mobs: MobDef[] = [
  { id: 'afogado', name: 'Marujo Afogado', desc: 'Marinheiro que a baía não quis devolver. Lento, coberto de algas e cracas.', tier: 'normal', hp: 95, atk: 12, def: 4, speed: 3.2, r: 0.5, xp: 10, aggro: 12, model: afogado, attacks: [
    { id: 'agarrao', range: 1.5, cd: 2.8, windup: 0.85, weight: 3, run: (g, m, t) => { m.data.busy = 1.5; return meleeSwing(g, m, t, { windup: 0.85, r: 1.9, angle: 1.5, mult: 1.15, status: { id: 'slow', dur: 1.5, v: 0.4 } }); } },
    { id: 'vomito', range: 5, cd: 6, windup: 0.8, weight: 2, run: function* (g, m, t) { m.data.busy = 1.4; const yaw = rumo(m, t); m.yaw = yaw; m.model?.play('vomito', { dur: 1.6 }); const s = { kind: 'cone' as const, x: m.x, z: m.z, yaw, r: 5.2, angle: 0.8 }; g.telegraph(s, 0.8, undefined, { owner: m }); yield 0.82; if (parado(g, m)) return; g.bus.emit('sfx', { id: 'agua', x: m.x, z: m.z });
      for (let i = 0; i < 4; i++) g.fx.burst({ x: m.x + Math.sin(yaw) * (0.8 + i), y: m.y + 1.3 - i * 0.25, z: m.z + Math.cos(yaw) * (0.8 + i), color: 0x49c8a8, n: 14, speed: 2 + i * 0.6, up: 2, size: 0.28, life: 0.5 }); g.fx.decal('water', m.x + Math.sin(yaw) * 3, m.z + Math.cos(yaw) * 3, 1.6, 2.5); g.hit(m, s, { mult: 1, knock: 3, status: { id: 'slow', dur: 2, v: 0.35 } }); } }] },
  { id: 'urubu', name: 'Urubu Sombrio', desc: 'Paira em círculos e mergulha quando fareja fraqueza.', tier: 'fraco', hp: 48, atk: 9, def: 1, speed: 4.8, r: 0.5, xp: 7, aggro: 15, model: urubu, attacks: [
    { id: 'mergulho', range: 6, cd: 3.2, windup: 0.75, weight: 3, run: function* (g, m, t) { m.data.busy = 1.55; const yaw = rumo(m, t), dist = Math.min(7, Math.hypot(t.x - m.x, t.z - m.z) + 1.5); m.yaw = yaw; m.model?.play('attack', { dur: 1.5 }); g.telegraph({ kind: 'rect', x: m.x, z: m.z, yaw, len: dist + 0.4, wid: 1.3 }, 0.75, undefined, { owner: m }); yield 0.75; if (parado(g, m)) return; let pegou = false; g.bus.emit('sfx', { id: 'esquiva', x: m.x, z: m.z });
      yield* avanco(g, m, yaw, dist, 0.34, () => { if (!pegou && g.hit(m, { kind: 'circle', x: m.x, z: m.z, r: 0.8 }, { mult: 1.15, knock: 2 }).length) pegou = true; }); g.fx.burst({ x: m.x, y: m.y + 0.5, z: m.z, color: 0x8a4bff, n: 10, speed: 3, life: 0.4 }); } },
    { id: 'rajada', range: 7, cd: 4.5, windup: 0.7, weight: 2, run: function* (g, m, t) { m.data.busy = 1.1; const yaw = rumo(m, t); m.yaw = yaw; m.model?.play('rajada', { dur: 1.4 }); g.telegraph({ kind: 'rect', x: m.x, z: m.z, yaw, len: 8, wid: 1 }, 0.7, undefined, { owner: m }); yield 0.72; if (parado(g, m)) return; g.bus.emit('sfx', { id: 'flecha', x: m.x, z: m.z });
      g.projectile({ src: m, yaw, speed: 9, r: 0.45, life: 0.95, obj: bola(0x8a4bff, 0.28), hit: { mult: 0.9, color: 0xb98aff }, onStep: (p) => { if (g.rand() < 0.5) g.fx.burst({ x: p.x, y: p.y, z: p.z, color: 0x3d3557, n: 2, speed: 1.5, up: 0.5, size: 0.2, life: 0.35, kind: 'smoke' }); } }); } }] },
];
