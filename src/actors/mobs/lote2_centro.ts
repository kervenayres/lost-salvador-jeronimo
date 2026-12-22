/** Centro: fantasmas da invasao holandesa de 1624. */
import * as THREE from 'three';
import type { Actor, MobDef } from '../../core/types';
import type { Game } from '../../game/game';
import type { Kit } from '../../world/kit';
import { CIANO, HUMAN, RigBuilder, apto, ataque, baque, brilho, clip, cone, corpoMob, estocada, fenda, frente, golpe, humanAnims, linha, metal, olhos, peca, som, talho, varrida, vol } from './lote2_base';

const PELE = '#a9d8e8', PANO = '#3f6d96', LARANJA = '#c98a4c', ACO = '#9fbdd0', COURO = '#2c4560', PAU = '#4d5d70';
const espectro: { glow: number } = { glow: 0.03 };
/** corpo translucido: material e por instancia */
const fantasma = (m: ReturnType<RigBuilder['build']>) => { m.material.transparent = true; m.material.opacity = 0.86; m.uniforms.uRim.value.set('#7fe8ff'); return m; };
/** calcoes bufantes com gomos */
const bufantes = (at: ReturnType<typeof peca>) => { for (const s of ['L', 'R']) at('upLeg' + s, (k) => { k.sphere(0.135, LARANJA, [0, -0.15, 0], { seg: 10, s: [1, 1.15, 1.05], rough: 0.9 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.box(0.028, 0.24, 0.028, '#7d5a44', [Math.sin(a) * 0.128, -0.27, Math.cos(a) * 0.134]); } k.cyl(0.085, 0.085, 0.04, COURO, [0, -0.34, 0], { seg: 8 }); }); };
const rosto = (k: Kit) => { k.sphere(0.105, PELE, [0, 0.08, 0], { seg: 10, s: [0.95, 1.08, 1], ...espectro }); olhos(k, 0.095, 0.092, 0.038, 0.02); k.sphere(0.06, '#7fa8c4', [0, 0.015, 0.05], { seg: 8, s: [1.1, 0.8, 0.9] }); };
const couraca = (at: ReturnType<typeof peca>) => at('chest', (k) => {
  vol(k, [[0.15, -0.07], [0.205, 0.07], [0.205, 0.16], [0.14, 0.235], [0.08, 0.25]], ACO, { ...metal, z: 0.82 });
  k.box(0.022, 0.27, 0.02, '#d5ecf7', [0, -0.05, 0.158], metal); fenda(k, [0.08, 0.07, 0.172], [0, 0.35, 0], CIANO, 1.3); fenda(k, [-0.07, 0.1, -0.175], [0, 3.5, 0], CIANO, 1.2);
  for (const q of [-1, 1]) k.sphere(0.092, ACO, [q * 0.21, 0.19, 0], { seg: 10, s: [1.15, 0.72, 1.1], ...metal });
});
function alabarda(k: Kit) { // cabo ao longo de +z, passando pelo punho
  k.at({ p: [0, -0.06, 0] }, () => { k.cyl(0.022, 0.022, 1.75, PAU, [0, 0, -0.65], { seg: 6 }, [Math.PI / 2, 0, 0]); k.cyl(0.045, 0.0, 0.3, ACO, [0, 0, 1.1], { seg: 4, ...metal }, [Math.PI / 2, 0, 0]);
    k.extrude([[0, 0], [0.1, 0.02], [0.24, -0.09], [0.27, 0.09], [0.22, 0.23], [0.09, 0.14], [0, 0.17]], 0.022, ACO, { p: [0, 0, 1.08], r: [0, Math.PI / 2, -Math.PI / 2] }, metal);
    k.extrude([[0, 0.04], [-0.17, 0.09], [0, 0.13]], 0.022, ACO, { p: [0, 0, 0.99], r: [Math.PI / 2, 0, 0] }, metal); k.box(0.025, 0.012, 0.16, CIANO, [0, 0.01, 0.93], brilho); });
}

const soldado = () => {
  const b = new RigBuilder(HUMAN(1.95, { shoulder: 0.23 }), 'l2_soldado'), u = 1.95 / 1.8, at = peca(b, u);
  corpoMob(b, u, { tronco: PANO, cintura: LARANJA, manga: LARANJA, antebraco: PANO, mao: PELE, calca: PANO, canela: PANO, bota: COURO, o: espectro });
  couraca(at); bufantes(at);
  at('head', (k) => { rosto(k); // morriao: copa, crista e aba em barco
    k.sphere(0.128, ACO, [0, 0.15, 0], { seg: 12, s: [1, 0.9, 1.08], ...metal }); k.extrude([[-0.15, 0], [-0.08, 0.11], [0.04, 0.13], [0.15, 0]], 0.022, '#d5ecf7', { p: [0, 0.22, 0], r: [0, Math.PI / 2, 0] }, metal);
    k.sphere(0.17, ACO, [0, 0.14, 0], { seg: 14, s: [1, 0.11, 1.15], ...metal }); for (const q of [-1, 1]) k.cyl(0.07, 0.0, 0.14, ACO, [0, 0.145, q * 0.16], { seg: 6, ...metal }, [q * 1.15, 0, 0]); });
  at('handR', alabarda); at('hips', (k) => { k.cyl(0.158, 0.155, 0.055, COURO, [0, 0.05, 0], { seg: 12 }); k.box(0.07, 0.06, 0.03, CIANO, [0, 0.047, 0.14], brilho); });
  return fantasma(b.build({ height: 1.95, anims: { ...humanAnims(u, (p) => p.rot('upArmR', -0.15).rot('loArmR', -0.5).rot('handR', 0.3).rot('chest', 0.05)), attack: talho, estocada }, weapon: ['handR', [0, 0, 1.2]] }));
};

function mosquete(k: Kit) {
  k.at({ p: [0, -0.06, 0] }, () => { k.box(0.05, 0.08, 0.5, '#5a4a48', [0, -0.05, -0.18]); k.box(0.06, 0.13, 0.2, '#5a4a48', [0, -0.11, -0.34], {}, [0.25, 0, 0]); k.cyl(0.028, 0.024, 0.95, '#6f8799', [0, 0.012, 0.12], { seg: 7, ...metal }, [Math.PI / 2, 0, 0]); k.box(0.05, 0.035, 0.5, '#5a4a48', [0, -0.04, 0.3]); k.cyl(0.035, 0.035, 0.05, ACO, [0, 0.012, 1.02], { seg: 7, ...metal }, [Math.PI / 2, 0, 0]); k.sphere(0.022, CIANO, [0, 0.055, 0.06], { seg: 6, glow: 0.42 }); });
}
const mosqueteiro = () => {
  const b = new RigBuilder(HUMAN(1.9), 'l2_mosqueteiro'), u = 1.9 / 1.8, at = peca(b, u);
  corpoMob(b, u, { tronco: PANO, cintura: LARANJA, manga: PANO, antebraco: LARANJA, mao: PELE, calca: LARANJA, canela: PANO, bota: COURO, grosso: 0.92, o: espectro });
  bufantes(at);
  at('chest', (k) => { vol(k, [[0.13, -0.05], [0.2, 0.08], [0.19, 0.16], [0.12, 0.24]], COURO); k.box(0.05, 0.5, 0.02, LARANJA, [0.01, -0.22, 0.142], {}, [0, 0, 0.62]); k.box(0.05, 0.5, 0.02, LARANJA, [-0.01, -0.22, -0.142], {}, [0, 0, -0.62]); for (let i = 0; i < 5; i++) k.cyl(0.018, 0.018, 0.055, '#cfe4ee', [-0.11 + i * 0.052, -0.11 + i * 0.07, 0.16], { seg: 6 }); fenda(k, [-0.08, 0.12, 0.145], [0, -0.4, 0], CIANO);
    k.sphere(0.21, '#2f5378', [0, 0.02, -0.13], { seg: 10, s: [1, 1.15, 0.35] }); });
  at('neck', (k) => k.cyl(0.13, 0.08, 0.035, '#e4f2f8', [0, -0.01, 0], { seg: 12 }));
  at('head', (k) => { rosto(k); k.at({ p: [0, 0.16, 0], r: [0.08, 0, -0.14] }, () => { k.cyl(0.29, 0.28, 0.02, '#2b4a6e', [0, 0, 0], { seg: 18 }); k.cyl(0.12, 0.095, 0.13, '#2b4a6e', [0, 0.01, 0], { seg: 12 }); k.cyl(0.125, 0.12, 0.035, LARANJA, [0, 0.02, 0], { seg: 12 });
      for (let i = 0; i < 7; i++) { const t = i / 6; k.sphere(0.052 * (1 - t * 0.55), i % 2 ? '#bff4ff' : CIANO, [0.11 + t * 0.09, 0.07 + Math.sin(t * 2.6) * 0.12, 0.06 - t * 0.34], { seg: 6, s: [0.6, 0.55, 1.5], glow: 0.17 }); } }); });
  at('handR', mosquete);
  return fantasma(b.build({ height: 1.9, weapon: ['handR', [0, -0.05, 1.05]], anims: { ...humanAnims(u, (p) => p.rot('upArmR', -0.2).rot('loArmR', -0.55).rot('handR', 0.45).rot('upArmL', -0.55, 0, -0.45).rot('loArmL', -0.9)),
    attack: clip({ 0: { chest: { r: [0, 0, 0] } }, 0.2: { upArmR: { r: [-0.95, 0, 0.15] }, loArmR: { r: [-0.55, 0, 0] }, handR: { r: [1.5, 0, 0] }, upArmL: { r: [-1.35, 0, -0.55] }, chest: { r: [0.05, -0.55, 0] }, head: { r: [0.1, 0.5, 0.15] }, upLegL: { r: [-0.45, 0, 0] }, upLegR: { r: [0.35, 0, 0] } }, 0.5: { upArmR: { r: [-0.95, 0, 0.15] }, handR: { r: [1.5, 0, 0] }, upArmL: { r: [-1.35, 0, -0.55] }, chest: { r: [0.1, -0.55, 0] }, head: { r: [0.1, 0.5, 0.15] }, upLegL: { r: [-0.45, 0, 0] }, upLegR: { r: [0.35, 0, 0] } }, 0.58: { upArmR: { r: [-1.3, 0, 0.15] }, handR: { r: [1.55, 0, 0] }, chest: { r: [-0.35, -0.55, 0] }, hips: { p: [0, 0, -0.12] } }, 1: { chest: { r: [0, 0, 0] } } }), estocada } }));
};

function disparo(g: Game, m: Actor, len: number, mult: number) {
  const p = frente(m, 1); som(g, 'explosao', m); g.fx.burst({ x: p.x, y: m.y + 1.4, z: p.z, color: 0x9fe8ff, n: 16, speed: 4, life: 0.35, kind: 'smoke' });
  g.projectile({ src: m, x: m.x, z: m.z, y: m.y + 1.2, yaw: m.yaw, speed: 36, r: 0.3, life: len / 36, obj: g.fx.orb(0x8ff0ff, 0.17), hit: { mult, knock: 3, color: 0x8ff0ff } });
}

const capitao = () => {
  const h = 2.8, b = new RigBuilder(HUMAN(h, { shoulder: 0.25 }), 'l2_capitao'), u = h / 1.8, at = peca(b, u);
  corpoMob(b, u, { tronco: PANO, cintura: LARANJA, manga: LARANJA, antebraco: COURO, mao: PELE, calca: PANO, canela: COURO, bota: '#223448', grosso: 1.1, o: espectro });
  couraca(at); bufantes(at);
  at('chest', (k) => { for (const q of [-1, 1]) { k.sphere(0.105, '#e6c46a', [q * 0.23, 0.22, 0], { seg: 10, s: [1.15, 0.45, 1.15], ...metal }); for (let i = 0; i < 5; i++) k.box(0.02, 0.09, 0.02, '#e6c46a', [q * (0.28 + 0.012 * Math.sin(i)), 0.12, -0.07 + i * 0.035], metal); } k.box(0.06, 0.52, 0.025, LARANJA, [0.02, -0.21, 0.165], {}, [0, 0, -0.65]); });
  at('cape', (k) => { k.extrude([[-0.2, 0.02], [0.2, 0.02], [0.27, -0.5], [-0.27, -0.5]], 0.025, '#b8743c', { p: [0, 0, -0.05] }, { rough: 0.9 }); });
  at('cape2', (k) => { k.extrude([[-0.27, 0], [0.27, 0], [0.31, -0.42], [0.2, -0.34], [0.09, -0.46], [-0.05, -0.33], [-0.17, -0.47], [-0.31, -0.38]], 0.022, '#a5632f', { p: [0, 0, -0.05] }, { rough: 0.9 }); fenda(k, [0.08, -0.18, -0.068], [0, Math.PI, 0], CIANO, 1.6); });
  at('neck', (k) => { for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; k.sphere(0.045, '#eef8ff', [Math.sin(a) * 0.12, 0.02 + (i % 2) * 0.018, Math.cos(a) * 0.12], { seg: 6, s: [1, 0.55, 1], glow: 0.04 }); } k.cyl(0.13, 0.11, 0.025, '#eef8ff', [0, 0.01, 0], { seg: 14 }); });
  at('head', (k) => { rosto(k); k.cyl(0.045, 0.0, 0.12, '#cfeefc', [0, -0.07, 0.08], { seg: 6 }, [0.2, 0, 0]); k.at({ p: [0, 0.165, 0] }, () => { k.cyl(0.23, 0.22, 0.022, '#22405f', [0, 0, 0], { seg: 18 }); k.cyl(0.115, 0.1, 0.14, '#22405f', [0, 0.01, 0], { seg: 12 }); k.cyl(0.12, 0.118, 0.035, '#e6c46a', [0, 0.02, 0], { seg: 12, ...metal });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const t = i / 5; k.sphere(0.05 * (1 - t * 0.5), j === 1 ? '#f0b070' : '#d88a48', [(j - 1) * 0.07 * (0.4 + t), 0.14 + Math.sin(t * 2.5) * 0.11, 0.04 - t * 0.34], { seg: 6, s: [0.65, 0.55, 1.6], glow: 0.07 }); } }); });
  at('handR', (k) => k.at({ p: [0, -0.06, 0] }, () => { k.cyl(0.02, 0.02, 0.17, COURO, [0, 0, -0.09], { seg: 6 }, [Math.PI / 2, 0, 0]); k.geo(new THREE.TorusGeometry(0.06, 0.012, 5, 10, Math.PI * 1.4), '#e6c46a', { p: [0, -0.02, 0.05], r: [0, Math.PI / 2, -0.6] }, metal); k.extrude([[0, -0.028], [0.45, -0.045], [0.72, 0.01], [0.86, 0.11], [0.66, 0.07], [0.4, 0.028], [0, 0.028]], 0.016, '#d5ecf7', { p: [0, 0, 0.09], r: [0, -Math.PI / 2, 0] }, { ...metal, glow: 0.06 }); k.box(0.022, 0.012, 0.5, CIANO, [0, -0.004, 0.14], brilho); }));
  at('handL', (k) => k.at({ p: [0, -0.06, 0] }, () => { k.box(0.045, 0.14, 0.06, '#5a4a48', [0, -0.11, -0.03], {}, [0.35, 0, 0]); k.cyl(0.032, 0.028, 0.34, '#6f8799', [0, 0.02, -0.02], { seg: 7, ...metal }, [Math.PI / 2, 0, 0]); k.cyl(0.04, 0.05, 0.05, '#e6c46a', [0, 0.02, 0.3], { seg: 8, ...metal }, [Math.PI / 2, 0, 0]); }));
  return fantasma(b.build({ height: h, weapon: ['handR', [0, 0, 0.8]], anims: { ...humanAnims(u, (p) => p.rot('chest', -0.08).rot('head', 0.05).rot('loArmR', -0.35).rot('handR', 0.2).rot('upArmL', 0, 0, 0.12)), attack: varrida,
    tiro: clip({ 0: { chest: { r: [0, 0, 0] } }, 0.3: { upArmL: { r: [-1.5, 0, -0.1] }, handL: { r: [1.5, 0, 0] }, chest: { r: [0, 0.5, 0] }, head: { r: [0, -0.4, 0] } }, 0.5: { upArmL: { r: [-1.5, 0, -0.1] }, handL: { r: [1.5, 0, 0] }, chest: { r: [0, 0.5, 0] } }, 0.6: { upArmL: { r: [-2.2, 0, -0.1] }, chest: { r: [-0.25, 0.4, 0] } }, 1: { chest: { r: [0, 0, 0] } } }),
    ordem: clip({ 0: { chest: { r: [0, 0, 0] } }, 0.4: { upArmR: { r: [-3, 0, -0.25] }, handR: { r: [1.55, 0, 0] }, chest: { r: [-0.3, 0, 0] }, head: { r: [-0.3, 0, 0] }, upArmL: { r: [0.2, 0, 0.8] } }, 0.75: { upArmR: { r: [-3, 0, -0.25] }, handR: { r: [1.55, 0, 0] }, chest: { r: [-0.3, 0, 0] }, upArmL: { r: [0.2, 0, 0.8] } }, 1: { chest: { r: [0, 0, 0] } } }) } }));
};

export const mobs: MobDef[] = [
  { id: 'soldado_holandes', name: 'Soldado Holandês', desc: 'Alma presa desde 1624, ainda de guarda.', tier: 'normal', hp: 85, atk: 11, def: 4, speed: 3.6, r: 0.5, xp: 10, aggro: 13, model: soldado,
    attacks: [
      ataque('talho', 1.5, 2.4, 0.7, function* (g, m) { if (yield* golpe(g, m, cone(m, 3, 1.5), { windup: 0.7, mult: 1.1, knock: 3 })) { som(g, 'corte', m); g.fx.slash({ x: m.x, y: m.y + 1, z: m.z, yaw: m.yaw, r: 3, arc: 1.5, color: 0x8ff0ff }); } }),
      ataque('estocada', 2.6, 3.5, 0.6, function* (g, m) { if (yield* golpe(g, m, linha(m, 3.8, 1.1), { windup: 0.6, mult: 1, knock: 4, anim: 'estocada' })) { som(g, 'corte', m); const a = frente(m, 0.5), z = frente(m, 3.8); g.fx.beam({ x: a.x, y: m.y + 1.2, z: a.z }, { x: z.x, y: m.y + 1.2, z: z.z }, 0x8ff0ff, 0.14, 0.2); } })] },
  { id: 'mosqueteiro_holandes', name: 'Mosqueteiro Holandês', desc: 'Atira de longe; saia da linha.', tier: 'fraco', hp: 55, atk: 9, def: 2, speed: 3.4, r: 0.45, xp: 7, aggro: 15, keep: 11, model: mosqueteiro,
    attacks: [
      ataque('tiro', 12.5, 3.6, 0.9, function* (g, m) { if (yield* golpe(g, m, linha(m, 14, 0.8), { windup: 0.9, mult: 1, dano: false })) disparo(g, m, 14, 1.1); }, 2),
      ataque('coronhada', 1.2, 2.6, 0.55, function* (g, m) { if (yield* golpe(g, m, cone(m, 2.2, 1.4), { windup: 0.55, mult: 0.8, knock: 7, anim: 'estocada' })) som(g, 'impacto', m); }, 3)] },
  { id: 'capitao_holandes', name: 'Capitão Holandês', desc: 'Comanda os mortos da invasão.', tier: 'elite', hp: 420, atk: 18, def: 8, speed: 3.9, r: 1.1, xp: 60, aggro: 15, model: capitao,
    attacks: [
      ataque('sabre', 2.4, 3, 0.75, function* (g, m) { if (yield* golpe(g, m, cone(m, 4.4, 2.5), { windup: 0.75, mult: 1.15, knock: 5 })) { som(g, 'pesado', m); g.fx.slash({ x: m.x, y: m.y + 1.5, z: m.z, yaw: m.yaw, r: 4.4, arc: 2.5, color: 0x8ff0ff, dur: 0.25 }); } }, 3),
      ataque('pistola', 11, 5, 0.7, function* (g, m) { if (yield* golpe(g, m, linha(m, 13, 1), { windup: 0.7, mult: 1, dano: false, anim: 'tiro' })) disparo(g, m, 13, 1.2); }, 2),
      ataque('ordem', 14, 13, 0.8, function* (g, m) {
        m.model?.play('ordem', { dur: 1.6 }); som(g, 'grito_guerra', m); g.fx.ring(m.x, m.z, 10, 0x46d5ff, 0.8); yield 0.8; if (!apto(g, m)) return; baque(g, m, 2.5, 0x8ff0ff, 0.1);
        for (const a of g.actors) { if (a.kind !== 'mob' || a.dead || Math.hypot(a.x - m.x, a.z - m.z) > 10) continue; g.status(a, 'power', 6, 0.2); g.fx.pillar(a.x, a.z, 0.3, 4, 0x46d5ff, 0.5); a.data.state = 'fight';
          if (!a.data.ordem) { a.data.ordem = true; g.run((function* () { const s = a.speed; a.speed = s * 1.4; for (const k in a.data.cds) a.data.cds[k] *= 0.4; yield 6; a.speed = s; a.data.ordem = false; })(), a); } }
      }, 1.5)] },
];
