/** Dique do Tororo: jacares cristalizados e o Bicho d'Agua. */
import * as THREE from 'three';
import type { Actor, MobDef } from '../../core/types';
import type { Game } from '../../game/game';
import type { Kit } from '../../world/kit';
import type { Clip, Pose } from '../rig';
import { CIANO, HUMAN, ROXO, RigBuilder, apto, ataque, baque, brilho, circulo, clip, cone, corpoMob, fenda, fn, frente, gema, golpe, humanAnims, linha, peca, som, vol } from './lote2_base';
import { quadAnims, quadBones } from './lote2_quad';

// ---------------------------------------------------------------- jacare
function jacareModelo(alfa: boolean) {
  const b = new RigBuilder(quadBones({ y: 0.42, corpo: 0.75, largura: 0.3, pescoco: 0.32, cabeca: 0.22, cauda: 0.55 }), alfa ? 'l2_jacare_alfa' : 'l2_jacare');
  const C = alfa ? '#27402f' : '#4f7a34', C2 = alfa ? '#1b2c24' : '#3a5c28', BARRIGA = alfa ? '#a89a68' : '#cfc27c', cr = alfa ? ROXO : CIANO;
  const couro = (k: Kit, r: number, z0: number, z1: number, rx = 1, ry = 0.62) => { const L = z1 - z0; k.geo(new THREE.CylinderGeometry(r, r, L, 10), C, { p: [0, 0.01, (z0 + z1) / 2], r: [Math.PI / 2, 0, 0], s: [rx, 1, ry] }, { jitter: 0.1 }); k.sphere(r * 0.92, BARRIGA, [0, -r * ry * 0.4, (z0 + z1) / 2], { seg: 10, s: [rx * 0.9, 0.55, L / r / 1.7] }); };
  const dorso = (k: Kit, y: number, zs: number[], t: number, x = 0.11) => { for (const z of zs) { for (const q of [-1, 1]) gema(k, 0.065, C2, [q * x, y, z], [0.8, 0.75, 1.2]); gema(k, t * 0.8, cr, [0, y + t * 0.7, z], [0.55, 1.5, 0.8], { glow: 0.3 }, [-0.45, 0, 0]); if (alfa) for (const q of [-1, 1]) gema(k, t * 0.6, cr, [q * x * 1.7, y + t * 0.3, z - 0.06], [0.55, 1.6, 0.8], { glow: 0.28 }, [-0.3, 0, -q * 0.6]); } };
  b.part('hips', (k) => { couro(k, 0.32, -0.2, 0.4, 1.12); k.sphere(0.32, C, [0, 0.01, -0.18], { seg: 10, s: [1.1, 0.62, 0.8] }); dorso(k, 0.19, [-0.15, 0.08, 0.3], 0.1); });
  b.part('chest', (k) => { couro(k, 0.34, -0.38, 0.18, 1.14); k.sphere(0.34, C, [0, 0.01, 0.15], { seg: 10, s: [1.08, 0.6, 0.8] }); dorso(k, 0.2, [-0.25, -0.02, 0.18], 0.13); for (const q of [-1, 1]) fenda(k, [q * 0.385, 0.03, -0.08], [0, q * 1.57, 0], cr, 1.5); });
  b.part('neck', (k) => { couro(k, 0.24, -0.12, 0.22, 1.1, 0.68); dorso(k, 0.14, [0.06], 0.07, 0.08); });
  b.part('head', (k) => { k.sphere(0.2, C, [0, 0.03, 0.04], { seg: 10, s: [1.15, 0.62, 1.1] });
    k.geo(new THREE.CylinderGeometry(0.075, 0.15, 0.56, 8), C, { p: [0, 0.005, 0.4], r: [Math.PI / 2, 0, 0], s: [1.15, 1, 0.55] }); k.sphere(0.09, C, [0, 0.015, 0.68], { seg: 8, s: [1.1, 0.6, 0.9] });
    for (const q of [-1, 1]) { k.sphere(0.075, C2, [q * 0.13, 0.12, 0.08], { seg: 8 }); k.sphere(0.043, '#ffe25a', [q * 0.14, 0.165, 0.105], { seg: 7, glow: 0.28 }); k.box(0.012, 0.05, 0.02, '#1a0d20', [q * 0.142, 0.15, 0.142]); k.sphere(0.028, C2, [q * 0.045, 0.055, 0.7], { seg: 6 }); for (let i = 0; i < 6; i++) k.cyl(0.0, 0.02, 0.07, '#f4eed8', [q * (0.15 - i * 0.016), -0.085, 0.2 + i * 0.09], { seg: 4 }); }
    dorso(k, 0.11, [0], 0.05, 0.07); });
  b.part('jaw', (k) => { k.geo(new THREE.CylinderGeometry(0.065, 0.13, 0.62, 8), BARRIGA, { p: [0, -0.03, 0.35], r: [Math.PI / 2, 0, 0], s: [1.15, 1, 0.42] }); k.box(0.14, 0.015, 0.5, '#a0305a', [0, -0.008, 0.33], { glow: 0.09 }); for (const q of [-1, 1]) for (let i = 0; i < 5; i++) k.cyl(0.018, 0.0, 0.06, '#f4eed8', [q * (0.12 - i * 0.014), -0.01, 0.22 + i * 0.1], { seg: 4 }); });
  [[0.24, 0.17], [0.17, 0.11], [0.11, 0.02]].forEach(([r0, r1], i) => b.part('tail' + (i + 1), (k) => { k.geo(new THREE.CylinderGeometry(r0, r1, 0.6, 9), C, { p: [0, 0, -0.27], r: [Math.PI / 2, 0, 0], s: [1.05, 1, 0.68] }, { jitter: 0.1 }); dorso(k, r0 * 0.55, [-0.1, -0.35], 0.085 - i * 0.018, 0.07 - i * 0.02); }));
  for (const s of ['FL', 'FR', 'BL', 'BR']) { const q = s[1] === 'L' ? 1 : -1;
    b.part('u' + s, (k) => { k.sphere(0.13, C, [q * 0.05, -0.03, 0], { seg: 8, s: [1.2, 0.85, 1] }); k.geo(new THREE.CylinderGeometry(0.085, 0.07, 0.26, 7), C2, { p: [q * 0.09, -0.1, 0.01], r: [0, 0, q * 0.85] }); });
    b.part('l' + s, (k) => { k.cyl(0.055, 0.07, 0.19, C2, [0, -0.19, 0], { seg: 7 }); k.sphere(0.085, C, [0, -0.19, 0.05], { seg: 8, s: [1.15, 0.45, 1.3] }); for (let i = -1; i <= 1; i++) k.cyl(0.022, 0.0, 0.09, '#e8dfc0', [i * 0.055, -0.2, 0.14], { seg: 4 }, [Math.PI / 2, i * 0.3, 0]); }); }
  return b.build({ height: alfa ? 1.7 : 0.95, scale: alfa ? 1.75 : 1, anims: quadAnims(0.42) });
}
/** golpes do jacare, proporcionais ao tamanho */
const mordida = (r: number, windup: number, mult: number) => function* (g: Game, m: Actor) { if (yield* golpe(g, m, cone(m, r, 1.3), { windup, mult, knock: 3 })) { som(g, 'impacto', m); const p = frente(m, r * 0.7); g.fx.burst({ x: p.x, y: m.y + 0.5, z: p.z, color: 0xfff0c0, n: 10, speed: 4, life: 0.3, kind: 'spark' }); } };
const rabada = (r: number, windup: number) => function* (g: Game, m: Actor) { m.data.busy = windup + 0.6; if (yield* golpe(g, m, circulo(m, r), { windup, mult: 1, knock: 8, anim: 'rabada' })) { som(g, 'pesado', m); g.fx.slash({ x: m.x, y: m.y + 0.5, z: m.z, yaw: m.yaw + Math.PI, r, arc: 6.28, color: 0x9adf6a, dur: 0.3 }); baque(g, m, r, 0x8a7a55, 0.15); } };

// ---------------------------------------------------------------- Bicho d'Agua
const E = '#2f8c8a', E2 = '#1e5c6e', VENTRE = '#b6d8b0', BARB = '#e0764a';
const bicho = () => {
  const b = new RigBuilder(HUMAN(1.85, { shoulder: 0.29, hip: 0.13 }), 'l2_bicho'), u = 1.85 / 1.8, at = peca(b, u);
  corpoMob(b, u, { tronco: E, cintura: E2, manga: E, antebraco: E, mao: E2, calca: E2, canela: E2, bota: E2, o: { rough: 0.45, jitter: 0.12 } });
  const nadadeira = (k: Kit, pts: [number, number][], p: [number, number, number], r: [number, number, number]) => { k.extrude(pts, 0.016, BARB, { p, r }, { glow: 0.06 }); for (const [x, y] of pts.slice(1, -1)) k.box(0.014, Math.hypot(x, y), 0.02, '#8a3a40', p, {}, [r[0], r[1], r[2] - Math.atan2(x, y)]); };
  at('chest', (k) => { // cabeca e peito fundidos
    k.sphere(0.25, E, [0, 0.15, 0.02], { seg: 14, s: [1.12, 0.95, 0.95], rough: 0.4 }); k.sphere(0.2, VENTRE, [0, 0.03, 0.09], { seg: 10, s: [0.95, 0.9, 0.8] });
    k.sphere(0.13, '#f4f1d8', [0, 0.23, 0.2], { seg: 12 }); k.sphere(0.08, '#ffb024', [0, 0.255, 0.29], { seg: 10, s: [1, 1, 0.5], glow: 0.26 }); k.sphere(0.036, ROXO, [0, 0.262, 0.33], { seg: 8, s: [0.6, 1.4, 0.5], glow: 0.32 });
    k.geo(new THREE.TorusGeometry(0.14, 0.04, 6, 14, Math.PI), E2, { p: [0, 0.27, 0.19], r: [-0.45, 0, 0] });
    k.sphere(0.1, '#1b1030', [0, 0.04, 0.215], { seg: 10, s: [1.5, 0.42, 0.6] }); for (let i = -3; i <= 3; i++) k.cyl(0.0, 0.017, 0.055, '#fff6da', [i * 0.038, 0.035, 0.27 - Math.abs(i) * 0.012], { seg: 4 });
    nadadeira(k, [[-0.22, 0], [-0.19, 0.19], [-0.06, 0.13], [0.0, 0.3], [0.08, 0.14], [0.2, 0.18], [0.18, 0]], [0, 0.3, -0.04], [0, Math.PI / 2, 0]);
    for (const q of [-1, 1]) { nadadeira(k, [[0, 0.08], [q * 0.2, 0.17], [q * 0.14, 0.04], [q * 0.22, -0.05], [0, -0.06]], [q * 0.25, 0.17, -0.02], [0, q * 0.5, 0]); for (let i = 0; i < 3; i++) gema(k, 0.04, E2, [q * (0.12 + i * 0.04), 0.32 - i * 0.05, -0.1], [1, 0.6, 1]); }
    fenda(k, [0.14, 0.14, -0.23], [0, 2.7, 0], CIANO, 1.4); fenda(k, [-0.16, 0.2, -0.2], [0, 3.8, 0], ROXO, 1.1); });
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    at('loArm' + s, (k) => nadadeira(k, [[0, 0], [q * 0.15, -0.02], [q * 0.08, -0.1], [q * 0.13, -0.2], [0, -0.22]], [q * 0.02, -0.02, -0.02], [0, q * 0.6, 0]));
    at('hand' + s, (k) => { k.sphere(0.09, E2, [0, -0.08, 0.01], { seg: 8, s: [1, 1.15, 0.8] }); for (let i = -1; i <= 1; i++) k.cyl(0.0, 0.026, 0.13, '#e9f0c8', [i * 0.055, -0.24, 0.05], { seg: 5 }, [-0.2, 0, i * 0.2]); });
    at('foot' + s, (k) => k.extrude([[-0.05, -0.05], [-0.15, 0.24], [-0.05, 0.17], [0, 0.29], [0.05, 0.17], [0.15, 0.24], [0.05, -0.05]], 0.022, BARB, { p: [0, -0.045, 0.02], r: [Math.PI / 2, 0, 0] }));
  }
  return b.build({ height: 1.85, anims: { ...humanAnims(u, (p, t) => p.pos('hips', 0, -0.1, 0).rot('spine', 0.3, Math.sin(t * 6.283) * 0.12).rot('chest', 0.05).rot('upLegL', -0.3, 0, 0.12).rot('upLegR', -0.3, 0, -0.12).rot('loLegL', 0.55).rot('loLegR', 0.55).rot('footL', -0.25).rot('footR', -0.25).rot('upArmL', -0.25, 0, 0.3).rot('upArmR', -0.25, 0, -0.3)),
    attack: clip({ 0: { chest: { r: [0, 0, 0] } }, 0.42: { upArmL: { r: [-2.3, 0, 0.7] }, upArmR: { r: [-2.3, 0, -0.7] }, chest: { r: [-0.3, 0, 0] } }, 0.54: { upArmL: { r: [-0.9, 0, -0.5] }, upArmR: { r: [-0.9, 0, 0.5] }, chest: { r: [0.6, 0, 0] }, hips: { p: [0, -0.1, 0.2] } }, 1: { chest: { r: [0, 0, 0] } } }),
    jato: clip({ 0: { chest: { r: [0, 0, 0] } }, 0.42: { chest: { r: [-0.55, 0, 0], s: 1.22 }, spine: { r: [-0.25, 0, 0] }, upArmL: { r: [0.6, 0, 0.9] }, upArmR: { r: [0.6, 0, -0.9] } }, 0.52: { chest: { r: [0.25, 0, 0], s: 0.95 }, upArmL: { r: [0.3, 0, 0.5] }, upArmR: { r: [0.3, 0, -0.5] } }, 0.8: { chest: { r: [0.25, 0, 0], s: 0.95 } }, 1: { chest: { r: [0, 0, 0], s: 1 } } }) } });
};

export const mobs: MobDef[] = [
  { id: 'jacare', name: 'Jacaré Cristalizado', desc: 'O Caos brotou no couro dele.', tier: 'normal', hp: 95, atk: 12, def: 6, speed: 3.6, r: 0.75, xp: 10, aggro: 12, model: () => jacareModelo(false),
    attacks: [ataque('mordida', 1.3, 2.3, 0.6, mordida(2.6, 0.6, 1.1), 2), ataque('rabada', 1.4, 5, 0.8, rabada(2.9, 0.8))] },
  { id: 'jacare_alfa', name: 'Jacaré-Rei do Dique', desc: 'Cinco metros de dentes e cristal.', tier: 'elite', hp: 420, atk: 18, def: 10, speed: 3.5, r: 1.4, xp: 60, aggro: 14, model: () => jacareModelo(true),
    attacks: [
      ataque('mordida', 2, 3, 0.7, mordida(4.2, 0.7, 1.25), 2),
      ataque('rabada', 2.2, 6, 0.9, rabada(4.6, 0.9)),
      ataque('rolamento', 9, 7, 0.9, function* (g, m) {
        const L = 11, dur = 0.7; m.data.busy = 0.9 + dur + 0.45; const s = linha(m, L, 3); if (!(yield* golpe(g, m, s, { windup: 0.9, mult: 1, anim: 'armar', dano: false }))) return;
        m.model?.play('rolar', { dur }); som(g, 'rugido', m); const feitos = new Set<number>(); let t = 0, last = g.time;
        while (t < dur && apto(g, m)) { yield; const dt = g.time - last; last = g.time; t += dt; g.col.move(m, Math.sin(m.yaw) * (L / dur) * dt, Math.cos(m.yaw) * (L / dur) * dt, m.r * 0.7);
          for (const a of g.foes(m)) if (!feitos.has(a.id) && Math.hypot(a.x - m.x, a.z - m.z) < a.r + 1.7) { feitos.add(a.id); g.damage(m, a, { mult: 1.4, knock: 9 }); }
          g.fx.burst({ x: m.x, y: m.y + 0.2, z: m.z, color: 0x8a7a55, n: 3, speed: 3, life: 0.4, kind: 'smoke' }); }
      }, 2)] },
  { id: 'caboclo_dagua', name: "Bicho d'Água", desc: 'Um olho só, sempre atento na beira do dique.', tier: 'normal', hp: 80, atk: 10, def: 4, speed: 3.6, r: 0.55, xp: 10, aggro: 14, keep: 6, model: bicho,
    attacks: [
      ataque('jato', 8.5, 3.8, 0.8, function* (g, m) { if (yield* golpe(g, m, linha(m, 10, 1.3), { windup: 0.8, mult: 1.05, knock: 9, anim: 'jato', status: { id: 'slow', dur: 1.5, v: 0.3 } })) { som(g, 'agua', m); const a = frente(m, 0.5), z = frente(m, 10), y = m.y + 1.3;
        g.fx.beam({ x: a.x, y, z: a.z }, { x: z.x, y: m.y + 0.8, z: z.z }, 0x4ab8ff, 0.32, 0.35); g.fx.beam({ x: a.x, y, z: a.z }, { x: z.x, y: m.y + 0.8, z: z.z }, 0xdff8ff, 0.12, 0.35);
        for (let i = 1; i <= 5; i++) { const p = frente(m, i * 2); g.fx.burst({ x: p.x, y: m.y + 0.8, z: p.z, color: 0x9fe0ff, n: 8, speed: 3, up: 3, life: 0.4 }); g.fx.decal('water', p.x, p.z, 0.8, 2); } } }, 2),
      ataque('garras', 1.4, 2.4, 0.55, function* (g, m) { if (yield* golpe(g, m, cone(m, 2.4, 1.9), { windup: 0.55, mult: 0.95, knock: 3 })) { som(g, 'corte', m); g.fx.slash({ x: m.x, y: m.y + 0.9, z: m.z, yaw: m.yaw, r: 2.4, arc: 1.9, color: 0x6ae8d0 }); } }, 3)] },
];
