/** Comercio: piratas mortos-vivos e fogo-fatuo. */
import * as THREE from 'three';
import type { Actor, MobDef } from '../../core/types';
import type { Game } from '../../game/game';
import { Kit } from '../../world/kit';
import { matWorld } from '../../render/materials';
import { CIANO, HUMAN, ROXO, RigBuilder, apto, ataque, baque, brilho, circulo, clip, cone, corpoMob, esmagar, fenda, fn, frente, gema, golpe, humanAnims, linha, membro, metal, olhos, peca, som, talho, varrida, vol } from './lote2_base';

const OSSO = '#e3d6b4', OSSO2 = '#b9a883', TRAPO = '#3b3148', PANO = '#b8332f', FERRO = '#5a5f6b', FERRUGEM = '#8a4a30', COURO = '#4a2e1c';
function caveira(k: Kit) {
  k.sphere(0.115, OSSO, [0, 0.115, 0], { seg: 12, s: [0.98, 1, 1.02] }); k.box(0.12, 0.07, 0.1, OSSO, [0, 0, 0.04]); k.box(0.11, 0.035, 0.09, OSSO2, [0, -0.04, 0.045]);
  for (const q of [-1, 1]) k.sphere(0.033, '#16101c', [q * 0.043, 0.1, 0.092], { seg: 8 }); olhos(k, 0.1, 0.116, 0.043, 0.017, ROXO); k.box(0.022, 0.03, 0.02, '#16101c', [0, 0.04, 0.095]);
  for (let i = -2; i <= 2; i++) k.box(0.018, 0.026, 0.012, '#fff6da', [i * 0.022, 0.001, 0.09]);
}
function costelas(at: ReturnType<typeof peca>) {
  at('chest', (k) => { for (let i = 0; i < 4; i++) k.geo(new THREE.TorusGeometry(0.13 - Math.abs(i - 2) * 0.012, 0.016, 5, 12), OSSO, { p: [0, -0.02 + i * 0.062, 0], r: [Math.PI / 2, 0, 0], s: [1.12, 0.82, 1] }); k.box(0.035, 0.25, 0.03, OSSO2, [0, -0.04, 0.09]); gema(k, 0.055, ROXO, [0, 0.08, 0], [1, 1.3, 1], { glow: 0.39 }); });
}
function cutelo(k: Kit, t = 1) {
  k.at({ p: [0, -0.06, 0], s: t }, () => { k.cyl(0.024, 0.024, 0.18, COURO, [0, 0, -0.1], { seg: 6 }, [Math.PI / 2, 0, 0]); k.box(0.04, 0.12, 0.03, '#c9a14a', [0, -0.06, 0.09], metal);
    k.extrude([[0, -0.04], [0.34, -0.07], [0.54, -0.1], [0.62, 0.02], [0.52, 0.09], [0.42, 0.045], [0, 0.045]], 0.02, '#c4ccd6', { p: [0, 0, 0.09], r: [0, -Math.PI / 2, 0] }, metal); k.box(0.028, 0.012, 0.36, ROXO, [0, 0.02, 0.15], brilho); });
}
const pirata = () => {
  const b = new RigBuilder(HUMAN(1.8, { shoulder: 0.21 }), 'l2_pirata'), at = peca(b, 1);
  for (const s of ['L', 'R']) {
    at('upArm' + s, (k) => { membro(k, 0.29, 0.042, 0.028, OSSO); if (s === 'L') k.sphere(0.075, PANO, [0, -0.02, 0], { seg: 8, s: [1, 1.1, 1] }); });
    at('loArm' + s, (k) => { membro(k, 0.26, 0.036, 0.024, OSSO); k.cyl(0.042, 0.048, 0.07, COURO, [0, -0.24, 0], { seg: 8 }); });
    at('hand' + s, (k) => k.sphere(0.048, OSSO, [0, -0.055, 0], { seg: 8 }));
    at('upLeg' + s, (k) => { membro(k, 0.44, 0.05, 0.035, OSSO); k.cyl(0.075, 0.09, 0.27, TRAPO, [0, -0.25, 0], { seg: 8 }); });
    at('loLeg' + s, (k) => { membro(k, 0.42, 0.04, 0.03, OSSO); if (s === 'L') { k.cyl(0.08, 0.065, 0.24, COURO, [0, -0.42, 0], { seg: 8 }); k.cyl(0.095, 0.095, 0.05, COURO, [0, -0.2, 0], { seg: 8 }); } });
    at('foot' + s, (k) => k.sphere(0.066, s === 'L' ? COURO : OSSO2, [0, -0.015, 0.05], { seg: 8, s: [0.95, 0.65, 1.65] }));
  }
  costelas(at);
  at('spine', (k) => { k.cyl(0.03, 0.03, 0.22, OSSO2, [0, -0.04, -0.03], { seg: 6 }); });
  at('hips', (k) => { vol(k, [[0.05, -0.1], [0.13, -0.04], [0.14, 0.05], [0.11, 0.1]], TRAPO); k.cyl(0.145, 0.14, 0.07, PANO, [0, 0.03, 0], { seg: 12 }); k.box(0.07, 0.28, 0.02, PANO, [0.11, -0.23, 0.08], {}, [0, 0.4, 0.15]); });
  at('chest', (k) => { for (const q of [-1, 1]) k.box(0.085, 0.34, 0.2, TRAPO, [q * 0.15, -0.09, -0.01], {}, [0, 0, q * 0.1]); k.box(0.26, 0.3, 0.035, TRAPO, [0, -0.07, -0.12]); fenda(k, [0, 0.07, -0.145], [0, Math.PI, 0], ROXO, 1.3); });
  at('head', (k) => { caveira(k); k.sphere(0.126, PANO, [0, 0.165, -0.008], { seg: 12, s: [1.02, 0.66, 1.06] }); k.cyl(0.127, 0.126, 0.035, '#e8ddc0', [0, 0.145, -0.008], { seg: 14 }); k.sphere(0.035, PANO, [0.09, 0.15, -0.1], { seg: 6 }); for (const [x, r] of [[0.1, 0.5], [0.15, 0.9]]) k.box(0.04, 0.17, 0.014, PANO, [x, -0.01, -0.12], {}, [0.4, 0, r]); fenda(k, [-0.06, 0.12, 0.1], [-0.3, -0.4, 0], ROXO, 0.7); });
  at('handR', cutelo);
  return b.build({ height: 1.8, weapon: ['handR', [0, 0, 0.65]], anims: { ...humanAnims(1, (p, t) => p.rot('spine', 0.18, 0, Math.sin(t * 6.283) * 0.07).rot('head', -0.1, 0, 0.16).rot('loArmR', -0.45).rot('upArmR', -0.2, 0, -0.2).rot('upArmL', 0, 0, 0.25)),
    attack: talho, revés: varrida, bote: clip({ 0: { hips: { p: [0, 0, 0] } }, 0.35: { hips: { r: [0.25, 0, 0], p: [0, -0.35, 0] }, upLegL: { r: [-0.9, 0, 0] }, loLegL: { r: [1.4, 0, 0] }, upLegR: { r: [-0.5, 0, 0] }, loLegR: { r: [1.2, 0, 0] }, upArmR: { r: [-2.8, 0, -0.4] } }, 0.52: { hips: { r: [0.45, 0, 0], p: [0, 0.3, 0] }, upArmR: { r: [-2.4, 0, -0.3] }, upLegL: { r: [-0.7, 0, 0] }, loLegR: { r: [0.9, 0, 0] } }, 0.66: { hips: { r: [0.3, 0, 0], p: [0, -0.2, 0] }, upArmR: { r: [-0.5, 0, 0.2] }, handR: { r: [0.9, 0, 0] }, chest: { r: [0.5, 0.4, 0] } }, 1: { hips: { r: [0, 0, 0], p: [0, 0, 0] } } }) } });
};

/** ancora: haste ao longo de +z, unhas na ponta */
function ancora(k: Kit) {
  k.cyl(0.035, 0.035, 0.95, FERRO, [0, 0, -0.14], { seg: 8, ...metal }, [Math.PI / 2, 0, 0]); k.geo(new THREE.TorusGeometry(0.075, 0.022, 6, 12), FERRO, { p: [0, 0, -0.2], r: [0, Math.PI / 2, 0] }, metal);
  k.box(0.46, 0.055, 0.055, FERRUGEM, [0, -0.028, 0.16], metal); k.geo(new THREE.TorusGeometry(0.29, 0.042, 6, 16, Math.PI), FERRO, { p: [0, 0, 0.52], r: [Math.PI / 2, 0, 0] }, metal);
  for (const q of [-1, 1]) { k.cyl(0.11, 0.0, 0.2, FERRUGEM, [q * 0.29, 0, 0.55], { seg: 4, ...metal }, [-Math.PI / 2, 0, q * 0.2]); k.sphere(0.045, FERRUGEM, [q * 0.23, 0, 0.16], { seg: 6 }); }
  for (const z of [0.3, 0.55]) gema(k, 0.05, ROXO, [0, 0.04, z], [1, 0.8, 1.5], { glow: 0.39 }); k.sphere(0.06, FERRO, [0, 0, 0.81], { seg: 8, ...metal });
}
const bruto = () => {
  const h = 3, b = new RigBuilder(HUMAN(h, { shoulder: 0.31 }), 'l2_bruto'), u = h / 1.8, at = peca(b, u);
  corpoMob(b, u, { tronco: OSSO2, cintura: TRAPO, manga: OSSO, antebraco: OSSO, mao: OSSO, calca: TRAPO, canela: OSSO2, bota: COURO, grosso: 1.22 });
  costelas(at);
  at('chest', (k) => { vol(k, [[0.15, -0.05], [0.24, 0.08], [0.27, 0.18], [0.18, 0.27], [0.06, 0.29]], TRAPO, { z: 0.62, p: [0, 0, -0.05] }); for (const q of [-1, 1]) { k.box(0.1, 0.34, 0.06, TRAPO, [q * 0.15, -0.08, 0.1], {}, [0, 0, q * 0.12]); }
    k.sphere(0.16, FERRUGEM, [0.3, 0.2, 0], { seg: 10, s: [1.1, 0.8, 1.1], ...metal }); for (let i = 0; i < 3; i++) k.cyl(0.028, 0.0, 0.12, FERRO, [0.27 + i * 0.05, 0.3, -0.07 + i * 0.07], { seg: 5, ...metal }, [0, 0, -0.4 * i]);
    for (let i = 0; i < 9; i++) k.geo(new THREE.TorusGeometry(0.038, 0.012, 4, 8), FERRO, { p: [-0.2 + i * 0.05, 0.2 - i * 0.042, 0.165], r: [0, i % 2 ? 0.9 : 0, 0.8] }, metal); fenda(k, [0.12, 0.12, -0.23], [0, Math.PI, 0], ROXO, 2); fenda(k, [-0.1, 0.02, -0.215], [0, 3.6, 0], ROXO, 1.5); });
  at('hips', (k) => { k.cyl(0.2, 0.19, 0.09, COURO, [0, 0.03, 0], { seg: 12 }); gema(k, 0.055, '#d9a836', [0, 0.075, 0.15], [1.2, 1, 0.5], metal); });
  at('head', (k) => { k.at({ s: 1.05 }, () => caveira(k)); // tricornio e barba de algas
    k.at({ p: [0, 0.2, 0] }, () => { k.cyl(0.125, 0.1, 0.1, '#231a2a', [0, 0, 0], { seg: 12 }); k.extrude([[0, 0.25], [-0.24, -0.15], [0.24, -0.15]], 0.028, '#231a2a', { p: [0, 0.01, 0], r: [Math.PI / 2, 0, 0] }); k.sphere(0.04, OSSO, [0, 0.07, 0.11], { seg: 8 }); });
    for (let i = -2; i <= 2; i++) k.cyl(0.0, 0.03, 0.2 - Math.abs(i) * 0.035, '#2f6a58', [i * 0.033, -0.2 + Math.abs(i) * 0.035, 0.085], { seg: 5 }); });
  at('handR', (k) => k.at({ p: [0, -0.06, 0] }, () => ancora(k)));
  return b.build({ height: h, weapon: ['handR', [0, 0, 0.8]], anims: { ...humanAnims(u, (p) => p.rot('spine', 0.15).rot('head', -0.12).rot('upArmR', -0.1, 0, -0.3).rot('loArmR', -0.15).rot('handR', 0.45).rot('upArmL', 0, 0, 0.35)), attack: esmagar,
    arremesso: clip({ 0: { chest: { r: [0, 0, 0] } }, 0.42: { upArmR: { r: [0.9, 0, -0.9] }, chest: { r: [-0.15, -1, 0] }, hips: { r: [0, -0.4, 0] }, upArmL: { r: [-1.4, 0, 0.3] } }, 0.54: { upArmR: { r: [-1.7, 0, 0] }, handR: { r: [1.7, 0, 0], s: 0.05 }, chest: { r: [0.3, 0.6, 0] }, hips: { r: [0, 0.3, 0] } }, 0.85: { upArmR: { r: [-1.5, 0, 0] }, handR: { r: [1.5, 0, 0], s: 0.05 }, chest: { r: [0.2, 0.4, 0] } }, 1: { chest: { r: [0, 0, 0] }, handR: { s: 1 } } }),
    giro: clip({ 0: { hips: { r: [0, 0, 0] } }, 0.45: { hips: { r: [0, -0.9, 0] }, upArmR: { r: [-1.2, 0, -1.2] }, handR: { r: [0.5, 0, 0] }, upArmL: { r: [-0.5, 0, 0.9] } }, 0.72: { hips: { r: [0, 6.283, 0] }, upArmR: { r: [-1.4, 0, -1.3] }, handR: { r: [0.3, 0, 0] }, upArmL: { r: [-0.5, 0, 1.2] } }, 1: { hips: { r: [0, 6.283, 0] } } }, { ease: 'inOut' }) } });
};

let geoAncora: THREE.BufferGeometry | null = null;
function ancoraSolta() {
  if (!geoAncora) { const k = new Kit(); k.at({ s: 1.7, p: [0, 0, -0.5] }, () => ancora(k)); geoAncora = k.geometry(); }
  const m = new THREE.Mesh(geoAncora, matWorld); m.userData.shared = true; m.castShadow = true; return m;
}

// ---------------------------------------------------------------- fogo-fatuo
const fatuo = () => {
  const b = new RigBuilder([{ name: 'hips', parent: null, pos: [0, 1.05, 0] }, ...[0, 1, 2, 3, 4].map((i) => ({ name: 'f' + i, parent: 'hips', pos: [0, 0.12, 0] as [number, number, number] })), { name: 'orbit', parent: 'hips', pos: [0, 0, 0] }], 'l2_fatuo');
  b.part('hips', (k) => { k.sphere(0.25, '#1fbfa8', [0, 0, 0], { seg: 12, s: [1, 1.08, 1], glow: 0.16 }); k.sphere(0.17, '#bffff0', [0, -0.02, 0.1], { seg: 10, glow: 0.19 }); for (const q of [-1, 1]) k.sphere(0.05, '#1a0b33', [q * 0.09, 0.05, 0.255], { seg: 7, s: [1, 1.4, 0.6] }); k.sphere(0.05, '#1a0b33', [0, -0.09, 0.25], { seg: 7, s: [1.6, 0.6, 0.6] }); for (const q of [-1, 1]) k.sphere(0.018, ROXO, [q * 0.09, 0.05, 0.29], { seg: 5, glow: 0.49 }); });
  ['#22d6c0', '#2fa8ff', '#1fe0a0', '#3a7dff', '#22d6c0'].forEach((c, i) => b.part('f' + i, (k) => { const a = (i / 5) * 6.283, x = Math.sin(a) * 0.14, z = Math.cos(a) * 0.14 - 0.04, l = i ? 0.3 : 0.48; k.lathe([[0.005, -0.08], [0.12, 0.04], [0.085, l * 0.45], [0.035, l * 0.75], [0.003, l]], c, [x, 0, z], { seg: 7, glow: 0.17 }); }));
  b.part('orbit', (k) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283; gema(k, 0.06, i % 2 ? ROXO : CIANO, [Math.sin(a) * 0.48, Math.sin(i * 2) * 0.12, Math.cos(a) * 0.48], [0.8, 1.5, 0.8], { glow: 0.35 }); } });
  const chamas = (vel: number, incl: number) => fn(1.2, (t, p, s) => { p.pos('hips', 0, Math.sin(t * 6.283) * 0.1, 0).rot('hips', incl, 0, Math.sin(t * 6.283) * 0.08).rot('orbit', 0, s.time * vel);
    for (let i = 0; i < 5; i++) { const w = Math.sin(s.time * 9 + i * 2.1); p.rot('f' + i, -incl * 1.6 + w * 0.22, 0, Math.sin(s.time * 7 + i) * 0.2).scale('f' + i, 1 + w * 0.18); } });
  return b.build({ height: 1.6, anims: { idle: chamas(1.6, 0), walk: chamas(2.6, 0.2), run: chamas(3.5, 0.4),
    attack: clip({ 0: { hips: { s: 1 } }, 0.42: { hips: { s: 1.3, p: [0, 0.2, -0.3], r: [-0.3, 0, 0] } }, 0.54: { hips: { s: 0.85, p: [0, -0.1, 0.45], r: [0.5, 0, 0] } }, 1: { hips: { s: 1, p: [0, 0, 0], r: [0, 0, 0] } } }),
    nova: clip({ 0: { hips: { s: 1 } }, 0.2: { hips: { s: 0.75, p: [0, -0.25, 0] } }, 0.48: { hips: { s: 1.55, p: [0, 0.3, 0], r: [0, 5, 0] }, orbit: { s: 2 } }, 0.56: { hips: { s: 1.9, p: [0, 0.3, 0], r: [0, 6.283, 0] }, orbit: { s: 3 } }, 1: { hips: { s: 1, r: [0, 6.283, 0] }, orbit: { s: 1 } } }),
    hit: clip({ 0: { hips: { s: 1 } }, 0.3: { hips: { s: 0.75, p: [0, 0.05, -0.15] } }, 1: { hips: { s: 1 } } }, { dur: 0.3 }),
    stun: fn(0.8, (t, p) => { p.pos('hips', Math.sin(t * 6.283) * 0.12, -0.4, 0).scale('hips', 0.8); }),
    die: clip({ 0: { hips: { s: 1 } }, 0.25: { hips: { s: 1.5 } }, 1: { hips: { s: 0.01, p: [0, -0.9, 0] }, orbit: { s: 4 } } }, { dur: 0.7 }) } });
};
const estouro = (g: Game, p: { x: number; z: number }, r: number) => { const y = g.height(p.x, p.z); som(g, 'fogo', p); g.fx.ring(p.x, p.z, r, 0x3affd0, 0.45, 0.35); g.fx.burst({ x: p.x, y: y + 1, z: p.z, color: 0x3affd0, color2: 0x2f8bff, n: 36, speed: r * 3, up: 3, size: 0.3, life: 0.55, kind: 'ember' }); g.fx.decal('scorch', p.x, p.z, r * 0.7, 2.5); };

export const mobs: MobDef[] = [
  { id: 'pirata', name: 'Pirata Afogado', desc: 'Voltou do fundo da baía com o cutelo na mão.', tier: 'fraco', hp: 52, atk: 8, def: 2, speed: 4.6, r: 0.45, xp: 7, aggro: 14, model: pirata,
    attacks: [
      ataque('combo', 1.3, 2.4, 0.95, function* (g, m, t) {
        m.data.busy = 1.35; const corte = () => { som(g, 'corte', m); g.fx.slash({ x: m.x, y: m.y + 1, z: m.z, yaw: m.yaw, r: 2.3, arc: 1.7, color: 0xc08aff }); };
        if (!(yield* golpe(g, m, cone(m, 2.3, 1.7), { windup: 0.5, mult: 0.65 }))) return; corte(); yield 0.1; m.yaw = Math.atan2(t.x - m.x, t.z - m.z); m.vx += Math.sin(m.yaw) * 4; m.vz += Math.cos(m.yaw) * 4;
        if (yield* golpe(g, m, cone(m, 2.8, 2), { windup: 0.45, mult: 0.7, knock: 4, anim: 'revés' })) corte();
      }, 2),
      ataque('bote', 4.5, 5, 0.75, function* (g, m) {
        const d = 4.2; m.data.busy = 1.25; const s = linha(m, d + 1, 1.4); m.model?.play('bote', { dur: 1.2 }); g.telegraph(s, 0.75, undefined, { owner: m }); yield 0.55; if (!apto(g, m)) return; m.vx += Math.sin(m.yaw) * d * 7; m.vz += Math.cos(m.yaw) * d * 7; som(g, 'esquiva', m); yield 0.2; if (!apto(g, m)) return; g.hit(m, s, { mult: 1.1, knock: 3 }); som(g, 'corte', m);
      })] },
  { id: 'pirata_bruto', name: 'Contramestre Bruto', desc: 'Arrasta a âncora do navio que o afundou.', tier: 'elite', hp: 420, atk: 18, def: 9, speed: 3.4, r: 1.3, xp: 60, aggro: 14, model: bruto,
    attacks: [
      ataque('batida', 2.4, 3.4, 0.9, function* (g, m) { const p = frente(m, 3.1); if (yield* golpe(g, m, circulo(p, 2.6), { windup: 0.9, mult: 1.3, knock: 6 })) { som(g, 'pesado', m); baque(g, p, 2.6, 0xb59a7a, 0.45); g.fx.decal('crack', p.x, p.z, 2.4, 3); } }, 2),
      ataque('giro', 2.6, 6.5, 0.9, function* (g, m) { m.data.busy = 1.5; if (yield* golpe(g, m, circulo(m, 4.3), { windup: 0.9, mult: 1.1, knock: 9, anim: 'giro' })) { som(g, 'pesado', m); g.fx.slash({ x: m.x, y: m.y + 1.2, z: m.z, yaw: m.yaw, r: 4.3, arc: 6.28, color: 0xc08aff, dur: 0.3 }); baque(g, m, 4.3); } }, 1.5),
      ataque('arremesso', 11, 6, 0.9, function* (g, m) {
        const L = 11, ida = 0.45; m.data.busy = 0.9 + ida * 2 + 0.2; const s = linha(m, L, 1.8), x0 = m.x, z0 = m.z, yaw = m.yaw; m.model?.play('arremesso', { dur: 1.8 }); g.telegraph(s, 0.9, undefined, { owner: m }); yield 0.9; if (!apto(g, m)) return;
        const o = ancoraSolta(), feitos = new Set<number>(); som(g, 'aviso', m);
        g.fx.object(o, ida * 2, (k) => { const d = Math.sin(k * Math.PI) * L, x = x0 + Math.sin(yaw) * d, z = z0 + Math.cos(yaw) * d; o.position.set(x, g.height(x, z) + 1.2, z); o.rotation.set(0, yaw, k * 22);
          if (!m.dead && k < 0.55) for (const a of g.foes(m)) if (!feitos.has(a.id) && Math.hypot(a.x - x, a.z - z) < a.r + 1) { feitos.add(a.id); g.damage(m, a, { mult: 1.15, knock: 5, knockFrom: { x: x0, z: z0 } }); } });
        yield ida; baque(g, { x: x0 + Math.sin(yaw) * L, z: z0 + Math.cos(yaw) * L }, 1.8, 0xb59a7a, 0.3);
      }, 2)] },
  { id: 'fogo_fatuo', name: 'Fogo-Fátuo', desc: 'Chama viva do Caos. Estoura quando apagada.', tier: 'fraco', hp: 45, atk: 8, def: 1, speed: 4.2, r: 0.45, xp: 7, aggro: 13, model: fatuo,
    onDeath(g, m) { const p = { x: m.x, z: m.z }; g.telegraph(circulo(p, 2.2), 0.75, () => { g.hit(m, circulo(p, 2.2), { mult: 0.8, knock: 3, status: { id: 'burn', dur: 2 } }); estouro(g, p, 2.2); }, { color: 0x2fd8b0 }); },
    attacks: [
      ataque('brasa', 8, 2.8, 0.6, function* (g, m) { m.model?.play('attack', { dur: 1.2 }); g.telegraph(linha(m, 9, 0.7), 0.6, undefined, { owner: m }); yield 0.6; if (!apto(g, m)) return; som(g, 'fogo', m);
        g.projectile({ src: m, yaw: m.yaw, speed: 13, r: 0.35, life: 0.7, obj: g.fx.orb(0x3affd0, 0.26), hit: { mult: 0.9, status: { id: 'burn', dur: 2 } }, onStep: (p) => g.fx.burst({ x: p.x, y: p.y, z: p.z, color: 0x2fb8ff, n: 1, speed: 0.4, up: 1, life: 0.3, kind: 'ember' }) }); }, 2),
      ataque('nova', 2.4, 5.5, 0.9, function* (g: Game, m: Actor) { m.data.busy = 1.5; const s = { kind: 'ring' as const, x: m.x, z: m.z, r0: 1.1, r: 3.6 }; if (yield* golpe(g, m, s, { windup: 0.9, mult: 1.1, anim: 'nova', status: { id: 'burn', dur: 2.5 } })) estouro(g, m, 3.6); }, 2)] },
];
