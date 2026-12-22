/** Montaria: fera de pelo cinza com armadura vermelha e dourada (malha em tools/herois/montaria.py; mesma ordem de ossos).
 *  Pernas em três partes: a = ombro/coxa, b = joelho, c = pata. */
import { RigBuilder, type Clip, type PoseOut, type V3 } from '../rig';
import { pronto } from '../heroes/pronto';
import { TAU } from '../../core/math';

const S = Math.sin, C = Math.cos;
export function fera() {
  const ossos: { name: string; parent: string | null; pos: V3 }[] = [
    { name: 'body', parent: null, pos: [0, 1.12, 0] }, { name: 'chest', parent: 'body', pos: [0, 0.05, 0.46] }, { name: 'neck', parent: 'chest', pos: [0, 0.16, 0.32] }, { name: 'head', parent: 'neck', pos: [0, 0.02, 0.34] }, { name: 'jaw', parent: 'head', pos: [0, -0.1, 0.1] },
    { name: 't1', parent: 'body', pos: [0, 0.1, -0.78] }, { name: 't2', parent: 't1', pos: [0, -0.1, -0.36] }, { name: 't3', parent: 't2', pos: [0, -0.16, -0.36] }, { name: 't4', parent: 't3', pos: [0, -0.06, -0.38] }];
  for (const [q, g] of [['L', 1], ['R', -1]] as const) ossos.push(
    { name: 'aF' + q, parent: 'chest', pos: [g * 0.27, -0.1, 0.06] }, { name: 'bF' + q, parent: 'aF' + q, pos: [g * 0.02, -0.42, -0.08] }, { name: 'cF' + q, parent: 'bF' + q, pos: [0, -0.45, 0.06] },
    { name: 'aB' + q, parent: 'body', pos: [g * 0.26, -0.04, -0.52] }, { name: 'bB' + q, parent: 'aB' + q, pos: [g * 0.02, -0.4, 0.14] }, { name: 'cB' + q, parent: 'bB' + q, pos: [0, -0.32, -0.24] });
  const b = new RigBuilder(ossos), pele = pronto('montaria');
  if (!pele) { // reserva simples se a malha do Blender faltar
    b.part('body', (k) => k.sphere(0.36, '#8d1a12', [0, 0, -0.1], { seg: 14, s: [0.9, 0.9, 2] })); b.part('head', (k) => k.sphere(0.2, '#8d1a12', [0, 0.05, 0.15], { seg: 12, s: [0.9, 0.9, 1.7] }));
    for (const n of ['FL', 'FR', 'BL', 'BR']) { b.part('a' + n, (k) => k.cyl(0.14, 0.1, 0.44, '#6d6d78', [0, -0.42, 0], { seg: 9 })); b.part('b' + n, (k) => k.cyl(0.09, 0.08, 0.46, '#6d6d78', [0, -0.46, 0], { seg: 9 })); }
  }
  const cauda = (p: PoseOut, t: number, f: number) => p.rot('t1', 0.1 * f + S(t) * 0.05, S(t) * 0.16).rot('t2', 0.12 * f + S(t - 0.9) * 0.07, S(t - 0.9) * 0.22).rot('t3', 0.1 * f + S(t - 1.8) * 0.09, S(t - 1.8) * 0.26).rot('t4', -0.25 + S(t - 2.7) * 0.1, S(t - 2.7) * 0.3);
  /** uma perna: fase f 0..1, metade no chão (vai para trás) e metade no ar (dobra e volta para a frente) */
  const perna = (p: PoseOut, n: string, f: number, amp: number, dobra: number) => {
    const x = ((f % 1) + 1) % 1, chao = 0.46, apoio = x < chao, u = apoio ? x / chao : (x - chao) / (1 - chao), a = apoio ? -amp + 2 * amp * u : amp - 2 * amp * (u * u * (3 - 2 * u)), d = apoio ? 0.08 * S(u * Math.PI) : S(Math.min(1, u * 1.15) * Math.PI) * dobra, tras = n[0] === 'B';
    p.rot('a' + n, a - (tras ? d * 0.45 : d * 0.55)).rot('b' + n, tras ? d : d * 1.25).rot('c' + n, tras ? -a * 0.55 - d * 0.35 : -a * 0.6 + d * 0.5);
  };
  const passo: Clip = { dur: 1.1, loop: true, fn: (t, p) => { const a = t * TAU; for (const [n, f] of [['FL', 0], ['BR', 0.06], ['FR', 0.5], ['BL', 0.56]] as const) perna(p, n, t + f, 0.36, 0.6);
    p.pos('body', S(a) * 0.012, -0.012 + C(a * 2) * 0.018, 0).rot('body', C(a * 2) * 0.015, S(a) * 0.03, S(a) * 0.025).rot('chest', 0, -S(a) * 0.05).rot('neck', 0.04 - C(a * 2 - 0.5) * 0.05).rot('head', 0.02 + C(a * 2 - 0.9) * 0.05).rot('jaw', 0.05); cauda(p, a, 0.4); } };
  /** galope: as de trás empurram juntas, a coluna estica, as da frente recebem uma depois da outra, a coluna encolhe */
  const galope: Clip = { dur: 0.62, loop: true, fn: (t, p) => { const a = t * TAU; for (const [n, f] of [['BL', 0], ['BR', 0.09], ['FL', 0.45], ['FR', 0.56]] as const) perna(p, n, t + f, 0.78, 1.25);
    const curva = S(a + 0.5); p.pos('body', 0, 0.045 + S(a - 1.9) * 0.075, 0).rot('body', C(a - 0.5) * 0.10, 0, S(a) * 0.02).rot('chest', -curva * 0.13).rot('neck', 0.16 + curva * 0.10 - C(a - 0.5) * 0.06).rot('head', -0.12 - C(a - 0.9) * 0.08).rot('jaw', 0.16 + S(a) * 0.05); cauda(p, a, 1.6 + C(a) * 0.6); } };
  return b.build({ pele, height: 1.9, runSpeed: 10, anims: {
    idle: { dur: 4, loop: true, fn: (t, p) => { const a = t * TAU, r = S(a * 2); p.pos('body', 0, r * 0.008, 0).rot('chest', r * 0.012).rot('neck', S(a) * 0.05 + 0.03, S(a - 0.4) * 0.16).rot('head', S(a - 0.7) * 0.05, S(a - 0.8) * 0.18).rot('jaw', 0.05 + Math.max(0, S(a * 2 - 1)) * 0.08); cauda(p, a, 0); } }, walk: passo, run: galope } });
}
