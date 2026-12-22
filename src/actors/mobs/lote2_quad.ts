/** Esqueleto e animacoes de quadrupedes (jacares e devorador). Nao define mobs. */
import type { MobDef } from '../../core/types';
import type { BoneDef, Clip, PoseOut } from '../rig';
import { TAU } from '../../core/math';
import { clip, fn } from './lote2_base';
export const mobs: MobDef[] = [];

export interface QuadOpts { y: number; corpo: number; largura: number; pescoco: number; cabeca: number; cauda: number }
/** ossos: hips, chest, neck, head, jaw, jawL/R, tail1..3, uFL/lFL ... uBR/lBR */
export function quadBones(o: QuadOpts): BoneDef[] {
  const b: BoneDef[] = [{ name: 'hips', parent: null, pos: [0, o.y, -o.corpo / 2] }, { name: 'chest', parent: 'hips', pos: [0, 0, o.corpo] }, { name: 'neck', parent: 'chest', pos: [0, 0.02, o.pescoco] }, { name: 'head', parent: 'neck', pos: [0, 0, o.cabeca] }, { name: 'jaw', parent: 'head', pos: [0, -0.07, 0.04] }, { name: 'jawL', parent: 'head', pos: [0.1, 0, 0.12] }, { name: 'jawR', parent: 'head', pos: [-0.1, 0, 0.12] },
    { name: 'tail1', parent: 'hips', pos: [0, 0, -0.22] }, { name: 'tail2', parent: 'tail1', pos: [0, -0.04, -o.cauda] }, { name: 'tail3', parent: 'tail2', pos: [0, -0.06, -o.cauda] }];
  for (const [s, q] of [['L', 1], ['R', -1]] as const) for (const [f, pai] of [['F', 'chest'], ['B', 'hips']] as const) b.push({ name: 'u' + f + s, parent: pai, pos: [q * o.largura, -0.03, 0] }, { name: 'l' + f + s, parent: 'u' + f + s, pos: [q * 0.17, -(o.y - 0.24), 0] });
  return b;
}
const S = Math.sin;
function passo(p: PoseOut, a: number, amp: number) {
  for (const [s, f, k] of [['FL', 1, 0], ['BR', 1, 0], ['FR', 1, Math.PI], ['BL', 1, Math.PI]] as const) { const c = S(a + k); p.rot('u' + s, -c * amp * f, 0, 0).pos('u' + s, 0, Math.max(0, Math.cos(a + k)) * amp * 0.18, 0).rot('l' + s, c * amp * 0.5); }
}
const anda = (amp: number, onda: number) => fn(1, (t, p) => { const a = t * TAU; passo(p, a, amp); p.rot('hips', 0, S(a) * 0.12, 0).rot('chest', 0, -S(a) * 0.22, 0).rot('head', 0, S(a) * 0.08).rot('tail1', 0, -S(a) * onda).rot('tail2', 0, -S(a - 1) * onda * 1.3).rot('tail3', 0, -S(a - 2) * onda * 1.6).pos('hips', 0, Math.abs(S(a)) * 0.04, 0).rot('jaw', 0.08); });
export function quadAnims(y: number): Record<string, Clip> {
  return {
    idle: fn(3, (t, p) => { const a = t * TAU, b = S(a); p.pos('hips', 0, b * 0.012, 0).rot('head', -0.03 - b * 0.03, S(a + 1) * 0.14).rot('jaw', 0.14 + Math.max(0, S(a * 2)) * 0.14).rot('jawL', 0, 0.08 + b * 0.06).rot('jawR', 0, -0.08 - b * 0.06).rot('tail1', 0, b * 0.16).rot('tail2', 0, S(a - 1) * 0.24).rot('tail3', 0, S(a - 2) * 0.3); }),
    walk: anda(0.5, 0.25), run: anda(0.85, 0.38),
    attack: clip({ 0: { head: { r: [0, 0, 0] } }, 0.42: { neck: { r: [-0.35, 0, 0] }, head: { r: [-0.35, 0, 0] }, jaw: { r: [0.85, 0, 0] }, jawL: { r: [0, 0.8, 0] }, jawR: { r: [0, -0.8, 0] }, hips: { p: [0, 0, -0.22] } }, 0.54: { neck: { r: [0.1, 0, 0] }, head: { r: [0.15, 0, 0] }, jaw: { r: [0, 0, 0] }, jawL: { r: [0, -0.12, 0] }, jawR: { r: [0, 0.12, 0] }, hips: { p: [0, 0, 0.4] } }, 0.72: { head: { r: [0.1, 0.3, 0] }, hips: { p: [0, 0, 0.3] } }, 1: { head: { r: [0, 0, 0] }, hips: { p: [0, 0, 0] }, jaw: { r: [0.1, 0, 0] } } }),
    rabada: clip({ 0: { hips: { r: [0, 0, 0] } }, 0.44: { hips: { r: [0, 0.8, 0] }, tail1: { r: [0, 0.7, 0] }, tail2: { r: [0, 0.6, 0] }, jaw: { r: [0.5, 0, 0] } }, 0.66: { hips: { r: [0, -6.283, 0] }, tail1: { r: [0, -0.5, 0] }, tail2: { r: [0, -0.5, 0] }, tail3: { r: [0, -0.4, 0] } }, 1: { hips: { r: [0, -6.283, 0] }, tail1: { r: [0, 0, 0] }, tail2: { r: [0, 0, 0] }, tail3: { r: [0, 0, 0] } } }),
    armar: clip({ 0: { hips: { p: [0, 0, 0] } }, 0.45: { hips: { p: [0, -0.1, -0.2], r: [0, 0, -0.3] }, jaw: { r: [0.8, 0, 0] }, tail1: { r: [0, 0.6, 0] }, tail2: { r: [0, 0.7, 0] } }, 1: { hips: { p: [0, -0.1, -0.2], r: [0, 0, -0.45] }, jaw: { r: [0.8, 0, 0] }, tail1: { r: [0, 0.7, 0] }, tail2: { r: [0, 0.8, 0] } } }, { dur: 1.8 }),
    rolar: clip({ 0: { hips: { r: [0, 0, 0], p: [0, 0, 0] } }, 0.5: { hips: { r: [0, 0, 9.42], p: [0, 0.18, 0] }, uFL: { r: [-0.8, 0, 0] }, uFR: { r: [-0.8, 0, 0] }, uBL: { r: [0.8, 0, 0] }, uBR: { r: [0.8, 0, 0] } }, 1: { hips: { r: [0, 0, 18.85], p: [0, 0, 0] } } }, { ease: 'inOut' }),
    hit: clip({ 0: { head: { r: [0, 0, 0] } }, 0.3: { head: { r: [-0.3, 0.25, 0] }, chest: { r: [-0.1, -0.15, 0] }, jaw: { r: [0.4, 0, 0] } }, 1: { head: { r: [0, 0, 0] } } }, { dur: 0.3 }),
    stun: fn(1.1, (t, p) => { const b = S(t * TAU); p.pos('hips', 0, -0.1, 0).rot('head', 0.2, 0, b * 0.3).rot('neck', 0, b * 0.3).rot('jaw', 0.4).rot('tail2', 0, b * 0.1); }),
    die: clip({ 0: { hips: { r: [0, 0, 0], p: [0, 0, 0] } }, 0.3: { hips: { r: [-0.2, 0, 0.7], p: [0, 0.3, 0] } }, 1: { hips: { r: [0, 0.2, 3.1], p: [0, -y * 0.35, 0] }, head: { r: [0, 0.4, 0] }, jaw: { r: [0.7, 0, 0] }, uFL: { r: [-0.5, 0, 0.4] }, uFR: { r: [0.3, 0, -0.5] }, uBL: { r: [0.6, 0, 0.3] }, uBR: { r: [-0.4, 0, -0.4] }, tail2: { r: [0, 0.6, 0] } } }, { dur: 0.9 }),
  };
}
