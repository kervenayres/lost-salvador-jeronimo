/** Pecas, animacoes e golpes compartilhados pelos inimigos do lote 2 (nao define mobs). */
import * as THREE from 'three';
import type { Actor, HitOpts, MobAttack, MobDef, Shape } from '../../core/types';
import type { Game } from '../../game/game';
import { HUMAN, HUMAN_ANIMS, RigBuilder, type Clip, type FnClip, type KeyClip, type Pose, type PoseOut, type V3 } from '../rig';
import type { Kit, MatOpt } from '../../world/kit';
export const mobs: MobDef[] = [];

export const ROXO = '#9a55ff', CIANO = '#46d5ff';
export const brilho: MatOpt = { glow: 0.39, rough: 0.4 };
export const metal: MatOpt = { metal: 0.65, rough: 0.38 };

// ------------------------------------------------------------------ pecas (coordenadas em escala de 1,8 m)
/** perfil de revolucao achatado em z */
export const vol = (k: Kit, pts: [number, number][], cor: string, o: MatOpt & { seg?: number; z?: number; p?: V3 } = {}) =>
  k.at({ p: o.p, s: [1, 1, o.z ?? 0.72] }, () => k.lathe(pts, cor, [0, 0, 0], { seg: 12, ...o }));
/** pedra/cristal facetado */
export const gema = (k: Kit, r: number, cor: string, p: V3, s: V3 = [1, 1, 1], o: MatOpt = {}, rot: V3 = [0, 0, 0]) => k.geo(new THREE.IcosahedronGeometry(r, 0), cor, { p, s, r: rot }, { flat: true, jitter: 0.14, ...o });
/** segmento de membro descendo de y=0 ate -len, com junta arredondada */
export const membro = (k: Kit, len: number, r0: number, r1: number, cor: string, o: MatOpt = {}) => { k.cyl(r1, r0, len, cor, [0, -len, 0], { seg: 8, ...o }); k.sphere(r0 * 1.06, cor, [0, 0, 0], { seg: 7, ...o }); };
/** rachadura do Caos: zigue-zague brilhante sobre um plano voltado para +z (ou girado por r) */
export function fenda(k: Kit, p: V3, r: V3 = [0, 0, 0], cor = ROXO, t = 1) {
  k.at({ p, r, s: t }, () => { let x = 0, y = 0.09; for (const [dx, dy] of [[0.035, -0.06], [-0.045, -0.05], [0.04, -0.07]]) { const l = Math.hypot(dx, dy); k.box(0.017, l, 0.012, cor, [x, y, 0], brilho, [0, 0, Math.atan2(-dx, dy)]); x += dx; y += dy; } k.box(0.012, 0.05, 0.012, cor, [0.005, 0.02, 0], brilho, [0, 0, -1.1]); });
}
export const olhos = (k: Kit, y: number, z: number, sep = 0.045, r = 0.022, cor = CIANO) => { for (const q of [-1, 1]) k.sphere(r, cor, [q * sep, y, z], { seg: 6, glow: 0.45 }); };

export interface Corpo { tronco: string; cintura: string; manga: string; antebraco: string; mao: string; calca: string; canela: string; bota: string; grosso?: number; o?: MatOpt }
/** tronco, bracos e pernas de um humanoide arredondado */
export function corpoMob(b: RigBuilder, u: number, c: Corpo) {
  const g = c.grosso ?? 1, o = c.o ?? {}, at = (bone: string, f: (k: Kit) => void) => b.part(bone, (k) => k.at({ s: u }, () => f(k)));
  at('hips', (k) => vol(k, [[0.02, -0.13], [0.13 * g, -0.07], [0.15 * g, 0.03], [0.125 * g, 0.14]], c.cintura, o));
  at('spine', (k) => vol(k, [[0.12 * g, -0.03], [0.13 * g, 0.08], [0.15 * g, 0.2]], c.tronco, o));
  at('chest', (k) => vol(k, [[0.13 * g, -0.03], [0.19 * g, 0.09], [0.19 * g, 0.16], [0.14 * g, 0.23], [0.06, 0.26]], c.tronco, o));
  at('neck', (k) => k.cyl(0.055 * g, 0.05 * g, 0.13, c.mao, [0, -0.02, 0], { seg: 8, ...o }));
  for (const s of ['L', 'R']) {
    at('upArm' + s, (k) => membro(k, 0.29, 0.078 * g, 0.056 * g, c.manga, o));
    at('loArm' + s, (k) => membro(k, 0.26, 0.058 * g, 0.042 * g, c.antebraco, o));
    at('hand' + s, (k) => k.sphere(0.058 * g, c.mao, [0, -0.055, 0], { seg: 8, s: [0.95, 1.15, 1.1], ...o }));
    at('upLeg' + s, (k) => membro(k, 0.44, 0.095 * g, 0.066 * g, c.calca, o));
    at('loLeg' + s, (k) => { membro(k, 0.42, 0.068 * g, 0.05 * g, c.canela, o); k.cyl(0.066 * g, 0.082 * g, 0.2, c.bota, [0, -0.42, 0], { seg: 8, ...o }); });
    at('foot' + s, (k) => k.sphere(0.075 * g, c.bota, [0, -0.015, 0.055], { seg: 9, s: [0.95, 0.65, 1.7], ...o }));
  }
}
/** versao de corpoMob que so desenha em osso: helper para pecas extras na mesma escala */
export const peca = (b: RigBuilder, u: number) => (bone: string, f: (k: Kit) => void) => b.part(bone, (k) => k.at({ s: u }, () => f(k)));

// ------------------------------------------------------------------ animacoes
export const clip = (keys: Record<number, Pose>, o: Partial<KeyClip> = {}): KeyClip => ({ dur: 1, keys, ...o });
export const fn = (dur: number, f: FnClip['fn']): FnClip => ({ dur, loop: true, fn: f });
/** soma uma postura a uma animacao por funcao */
export const mais = (base: Clip, extra: (p: PoseOut, t: number) => void): FnClip => { const b = base as FnClip; return { dur: b.dur, loop: true, fn: (t, p, s) => { b.fn(t, p, s); extra(p, t); } }; };
/** queda para tras proporcional a altura */
export const morrer = (u: number): KeyClip => clip({
  0: { hips: { r: [0, 0, 0], p: [0, 0, 0] } }, 0.35: { hips: { r: [-0.35, 0.2, 0], p: [0, -0.25 * u, -0.1 * u] }, loLegL: { r: [1.1, 0, 0] }, loLegR: { r: [0.8, 0, 0] }, head: { r: [-0.5, 0, 0] } },
  1: { hips: { r: [-1.52, 0.2, 0], p: [0, -0.8 * u, -0.5 * u] }, loLegL: { r: [0.4, 0, 0] }, loLegR: { r: [0.15, 0, 0] }, upArmL: { r: [-0.3, 0, 1.3] }, upArmR: { r: [-0.2, 0, -1.1] }, head: { r: [0.1, 0.6, 0] } } }, { dur: 0.9, ease: 'in' });
export const humanAnims = (u: number, postura: (p: PoseOut, t: number) => void = () => {}): Record<string, Clip> => ({ idle: mais(HUMAN_ANIMS.idle, postura), walk: mais(HUMAN_ANIMS.walk, postura), run: mais(HUMAN_ANIMS.run, postura), hit: HUMAN_ANIMS.hit, stun: HUMAN_ANIMS.stun, die: morrer(u) });
/** golpe de cima para baixo com o braco direito (impacto em 0,5) */
export const talho = clip({ 0: { upArmR: { r: [0, 0, 0] }, chest: { r: [0, 0, 0] } }, 0.4: { upArmR: { r: [-2.7, 0, -0.35] }, loArmR: { r: [-0.6, 0, 0] }, chest: { r: [-0.25, -0.45, 0] }, upArmL: { r: [-0.6, 0, 0.5] } }, 0.54: { upArmR: { r: [-0.75, 0, 0.2] }, loArmR: { r: [-0.1, 0, 0] }, handR: { r: [0.8, 0, 0] }, chest: { r: [0.5, 0.35, 0] }, hips: { r: [0.12, 0, 0] } }, 0.75: { upArmR: { r: [-0.6, 0, 0.2] }, handR: { r: [0.8, 0, 0] }, chest: { r: [0.4, 0.3, 0] } }, 1: { upArmR: { r: [0, 0, 0] }, chest: { r: [0, 0, 0] } } });
/** corte horizontal largo */
export const varrida = clip({ 0: { upArmR: { r: [0, 0, 0] }, chest: { r: [0, 0, 0] } }, 0.42: { upArmR: { r: [-1.3, -0.5, -1.3] }, chest: { r: [0, -0.9, 0] }, hips: { r: [0, -0.35, 0] } }, 0.56: { upArmR: { r: [-1.4, 0.6, 0.5] }, chest: { r: [0.15, 0.9, 0] }, hips: { r: [0, 0.3, 0] } }, 0.75: { upArmR: { r: [-1.1, 0.8, 0.8] }, chest: { r: [0.15, 0.9, 0] } }, 1: { upArmR: { r: [0, 0, 0] }, chest: { r: [0, 0, 0] } } });
/** estocada com as duas maos */
export const estocada = clip({ 0: { chest: { r: [0, 0, 0] } }, 0.42: { upArmR: { r: [0.6, 0, -0.3] }, loArmR: { r: [-1.7, 0, 0] }, handR: { r: [1.1, 0, 0] }, upArmL: { r: [-0.9, 0, -0.3] }, chest: { r: [0, -0.5, 0] } }, 0.55: { upArmR: { r: [-1.45, 0, 0.1] }, loArmR: { r: [-0.1, 0, 0] }, handR: { r: [1.45, 0, 0] }, upArmL: { r: [-1.2, 0, -0.4] }, chest: { r: [0.35, 0.25, 0] }, hips: { r: [0.15, 0, 0], p: [0, -0.1, 0.2] } }, 0.75: { upArmR: { r: [-1.45, 0, 0.1] }, handR: { r: [1.45, 0, 0] }, chest: { r: [0.3, 0.2, 0] } }, 1: { chest: { r: [0, 0, 0] } } });
/** ergue os dois bracos e esmaga o chao */
export const esmagar = clip({ 0: { chest: { r: [0, 0, 0] } }, 0.42: { upArmL: { r: [-2.8, 0, 0.25] }, upArmR: { r: [-2.8, 0, -0.25] }, loArmL: { r: [-0.5, 0, 0] }, loArmR: { r: [-0.5, 0, 0] }, chest: { r: [-0.4, 0, 0] }, hips: { p: [0, 0.08, 0] } }, 0.53: { upArmL: { r: [-0.7, 0, -0.15] }, upArmR: { r: [-0.7, 0, 0.15] }, handR: { r: [0.6, 0, 0] }, chest: { r: [0.8, 0, 0] }, hips: { p: [0, -0.3, 0.1] }, upLegL: { r: [-0.5, 0, 0] }, loLegL: { r: [1, 0, 0] }, upLegR: { r: [-0.3, 0, 0] }, loLegR: { r: [0.8, 0, 0] } }, 0.75: { upArmL: { r: [-0.7, 0, -0.15] }, upArmR: { r: [-0.7, 0, 0.15] }, chest: { r: [0.7, 0, 0] }, hips: { p: [0, -0.28, 0.1] }, loLegL: { r: [1, 0, 0] }, loLegR: { r: [0.8, 0, 0] }, upLegL: { r: [-0.5, 0, 0] }, upLegR: { r: [-0.3, 0, 0] } }, 1: { chest: { r: [0, 0, 0] } } });

// ------------------------------------------------------------------ golpes
export const apto = (g: Game, m: Actor) => !m.dead && !g.has(m, 'stun') && !g.has(m, 'freeze');
export const frente = (m: Actor, d: number, lado = 0) => ({ x: m.x + Math.sin(m.yaw) * d + Math.cos(m.yaw) * lado, z: m.z + Math.cos(m.yaw) * d - Math.sin(m.yaw) * lado });
export const cone = (m: Actor, r: number, angle: number): Shape => ({ kind: 'cone', x: m.x, z: m.z, yaw: m.yaw, r, angle });
export const linha = (m: Actor, len: number, wid: number): Shape => ({ kind: 'rect', x: m.x, z: m.z, yaw: m.yaw, len, wid });
export const circulo = (p: { x: number; z: number }, r: number): Shape => ({ kind: 'circle', x: p.x, z: p.z, r });
export const som = (g: Game, id: string, m: { x: number; z: number }) => g.bus.emit('sfx', { id, x: m.x, z: m.z });
/** aviso no chao -> espera -> dano. A animacao chega ao impacto (0,5) junto com o fim do aviso. Devolve false se interrompido. */
export function* golpe(g: Game, m: Actor, s: Shape, o: HitOpts & { windup: number; anim?: string; dano?: boolean }) {
  m.model?.play(o.anim ?? 'attack', { dur: o.windup / 0.5 }); g.telegraph(s, o.windup, undefined, { owner: m }); yield o.windup; if (!apto(g, m)) return false;
  if (o.dano !== false) g.hit(m, s, o); return true;
}
export const ataque = (id: string, range: number, cd: number, windup: number, run: (g: Game, m: Actor, t: Actor) => Generator<number | void, void, void>, weight = 1): MobAttack => ({ id, range, cd, windup, run, weight });
/** poeira/estilhacos de impacto no chao */
export function baque(g: Game, p: { x: number; z: number }, r: number, cor = 0xb59a7a, tremor = 0.2) {
  const y = g.height(p.x, p.z); g.fx.ring(p.x, p.z, r, 0xff9a55, 0.35); g.fx.burst({ x: p.x, y: y + 0.2, z: p.z, color: cor, n: 18, speed: r * 2, up: 4, size: 0.28, life: 0.55, kind: 'rock' }); if (tremor) g.fx.shake(tremor);
}
export { HUMAN, HUMAN_ANIMS, RigBuilder };
