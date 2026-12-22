/** Animações do Mago. 'wp' = onde a mão direita segura o cajado (espaço do peito: +x esquerda, +z frente),
 *  r = [inclinação p/ frente, giro, inclinação lateral]. O braço esquerdo é livre (aL = ombro, eL = cotovelo). */
import { type Clip, type FnClip, type KeyClip, type Pose, type V3 } from '../rig';
import { TAU } from '../../core/math';

interface B { wp?: V3; wr?: V3; two?: number; hy?: number; hz?: number; hry?: number; chest?: V3; head?: V3; aL?: V3; eL?: number; lL?: number; kL?: number; lR?: number; kR?: number; cape?: number; tail?: number }
const P = (o: B = {}): Pose => {
  const lL = o.lL ?? -0.1, kL = o.kL ?? 0.16, lR = o.lR ?? 0.02, kR = o.kR ?? 0.1, cp = o.cape ?? 0.1;
  return {
    wp: { p: o.wp ?? [-0.38, -0.12, 0.22], r: o.wr ?? [0.08, 0, 0.16] }, grip: { p: [o.two ?? 0, 0, 0] },
    hips: { p: [0, o.hy ?? 0, o.hz ?? 0], r: [0, o.hry ?? 0, 0] }, chest: { r: o.chest ?? [0, 0, 0] }, head: { r: o.head ?? [0, 0, 0] },
    upArmL: { r: o.aL ?? [-0.3, 0, 0.55] }, loArmL: { r: [o.eL ?? -0.9, 0, 0] },
    upLegL: { r: [lL, 0, 0.04] }, loLegL: { r: [kL, 0, 0] }, upLegR: { r: [lR, 0, -0.04] }, loLegR: { r: [kR, 0, 0] }, footL: { r: [-lL - kL, 0, 0] }, footR: { r: [-lR - kR, 0, 0] },
    cape: { r: [cp * 0.6, 0, 0] }, cape2: { r: [cp * 0.3, 0, 0] }, tail: { r: [o.tail ?? cp * 0.3, 0, 0] }, fxL: { r: [Math.min(0.4, cp * 0.3), 0, cp * 0.15] }, fxR: { r: [Math.min(0.4, cp * 0.3), 0, -cp * 0.15] },
  };
};
const c = (dur: number, keys: Record<number, Pose>, o: Partial<KeyClip> = {}): KeyClip => ({ dur, keys, flui: true, ...o });

export function anims(): Record<string, Clip> {
  const G = P();
  const idle: FnClip = { dur: 3.2, loop: true, fn: (t, p) => { const a = t * TAU, b = Math.sin(a), d = Math.sin(a - 1);
    p.pos('hips', 0, 0.07 + b * 0.035).rot('chest', -0.03 + d * 0.025, 0.08).rot('head', 0.03 - d * 0.02, -0.08 + Math.sin(a + 1) * 0.06)
      .rot('upLegL', -0.3, 0, 0.03).rot('loLegL', 0.55 + d * 0.05).rot('footL', 0.25).rot('upLegR', 0.04, 0, -0.03).rot('loLegR', 0.14).rot('footR', 0.3)
      .rot('upArmL', -0.42 + d * 0.06, 0, 0.62 + b * 0.05).rot('loArmL', -1.0 - d * 0.08).rot('handL', -0.3, 0, 0.3)
      .pos('wp', -0.39, -0.1 + d * 0.015, 0.21).rot('wp', 0.1 + b * 0.025, 0, 0.17)
      .rot('cape', 0.08 + d * 0.04).rot('cape2', 0.05 + b * 0.05).rot('fxL', 0.1, 0, 0.12 + d * 0.05).rot('fxR', 0.1, 0, -0.12 - d * 0.05).rot('tail', 0.04 + d * 0.03); } };
  const loco = (run: boolean): FnClip => ({ dur: 1, loop: true, fn: (t, p, s) => {
    const a = t * TAU, b = Math.abs(Math.sin(a)), k = run ? 1 : 0, side = Math.abs(s.f) < 0.3 && Math.abs(s.r) > 0.3, dir = side ? 0 : Math.sign(s.f) || 1, amp = run ? 0.62 : 0.4;
    for (const [q, off] of [['L', 0], ['R', Math.PI]] as const) { const w = Math.sin(a + off), kn = Math.max(0, Math.sin(a + off + 1.9)); if (dir) p.rot('upLeg' + q, -w * amp * dir - 0.08 - k * 0.1); else p.rot('upLeg' + q, -0.1, 0, w * 0.22 * s.r); p.rot('loLeg' + q, 0.14 + kn * (run ? 1.1 : 0.6)).rot('foot' + q, w * 0.2 - kn * 0.15); }
    p.pos('hips', 0, b * (0.035 + k * 0.02) - 0.01).rot('hips', 0, Math.sin(a) * 0.07).rot('spine', (0.05 + k * 0.17) * (dir || 0.3)).rot('chest', k * 0.07, -Math.sin(a) * 0.1).rot('head', -0.04 - k * 0.2)
      .rot('upArmL', run ? 0.55 + Math.sin(a) * 0.25 : -0.15 + Math.sin(a) * 0.3, 0, run ? 0.75 : 0.45).rot('loArmL', run ? -0.45 : -0.65)
      .pos('wp', -0.38, -0.12 + b * 0.02, run ? 0.2 : 0.23).rot('wp', run ? 0.62 - b * 0.06 : 0.14 + Math.sin(a) * 0.05, 0, 0.16)
      .rot('cape', (0.45 + k * 0.6) * (dir > 0 || side ? 1 : 0.2) + b * 0.08).rot('cape2', 0.2 + Math.sin(a * 2 - 1) * 0.1).rot('tail', (0.16 + k * 0.36) * dir + b * 0.05).rot('tail2', (0.1 + k * 0.2) * dir + Math.sin(a * 2) * 0.08)
      .rot('fxL', 0.15 + k * 0.2, 0, 0.1).rot('fxR', 0.15 + k * 0.2, 0, -0.1).rot('fxL2', 0.05 + k * 0.1).rot('fxR2', 0.05 + k * 0.1);
  } });
  // ataque básico: estocada do cajado, sopro da mão esquerda, cajado nas duas mãos
  const a1 = c(0.4, { 0: G,
    0.17: P({ wp: [-0.42, 0.04, -0.1], wr: [-0.85, 0, -0.35], chest: [-0.12, -0.62, -0.05], head: [0, 0.52, 0], aL: [-1.35, 0, 0.35], eL: -0.35, lL: -0.35, kL: 0.4, lR: 0.2, kR: 0.3, hy: -0.03, cape: 0.1 }),
    0.36: P({ wp: [-0.16, 0.04, 0.64], wr: [1.14, 0, 0.1], chest: [0.24, 0.5, 0.04], head: [-0.16, -0.42, 0], aL: [0.85, 0, 0.95], eL: -0.3, lL: -0.62, kL: 0.5, lR: 0.42, kR: 0.25, hy: -0.1, hz: 0.08, cape: 0.8, tail: 0.35 }),
    0.5: P({ wp: [-0.18, 0.02, 0.6], wr: [1.08, 0, 0.05], chest: [0.2, 0.44, 0.03], head: [-0.13, -0.38, 0], aL: [0.7, 0, 0.9], eL: -0.35, lL: -0.58, kL: 0.46, lR: 0.38, kR: 0.22, hy: -0.09, hz: 0.07, cape: 0.65, tail: 0.3 }),
    0.76: P({ wp: [-0.34, -0.08, 0.36], wr: [0.6, 0, 0.12], chest: [0.06, 0.15, 0], head: [-0.05, -0.14, 0], aL: [0.05, 0, 0.7], eL: -0.7, lL: -0.3, kL: 0.28, lR: 0.16, hy: -0.03, cape: 0.3 }),
    1: G }, { upper: true });
  const a2 = c(0.4, { 0: G,
    0.17: P({ wp: [-0.3, -0.06, 0.24], wr: [0.3, 0, -0.15], chest: [-0.1, 0.62, 0.05], head: [0, -0.52, 0], aL: [-0.35, 0, 1.15], eL: -2.15, lR: -0.2, kR: 0.3, hy: -0.02, hz: -0.04, cape: 0.15 }),
    0.36: P({ wp: [-0.46, -0.04, -0.04], wr: [0.55, 0, -0.65], chest: [0.2, -0.66, -0.03], head: [-0.08, 0.56, 0], aL: [-1.72, 0, -0.02], eL: -0.02, lR: -0.55, kR: 0.5, lL: 0.38, kL: 0.2, hy: -0.09, hz: 0.08, cape: 0.8, tail: 0.35 }),
    0.5: P({ wp: [-0.45, -0.05, 0], wr: [0.5, 0, -0.6], chest: [0.16, -0.58, -0.02], head: [-0.07, 0.5, 0], aL: [-1.62, 0, 0.04], eL: -0.1, lR: -0.5, kR: 0.45, lL: 0.34, kL: 0.2, hy: -0.08, hz: 0.07, cape: 0.65, tail: 0.3 }),
    0.76: P({ wp: [-0.4, -0.1, 0.14], wr: [0.2, 0, -0.1], chest: [0.05, -0.2, 0], head: [-0.03, 0.18, 0], aL: [-0.9, 0, 0.3], eL: -0.6, lR: -0.2, kR: 0.25, lL: 0.1, hy: -0.03, cape: 0.3 }),
    1: G }, { upper: true });
  const a3 = c(0.52, { 0: G,
    0.13: P({ wp: [-0.2, -0.16, 0.3], wr: [0.35, 0, 0.1], two: 1, chest: [0.16, -0.12, 0], head: [-0.08, 0.1, 0], hy: -0.12, lL: -0.45, kL: 0.8, lR: -0.1, kR: 0.65, cape: 0.2 }),
    0.27: P({ wp: [-0.08, 0.3, 0.08], wr: [-1.05, 0, 0.1], two: 1, chest: [-0.36, -0.22, 0], head: [-0.05, 0.18, 0], hy: 0.2, lL: -0.5, kL: 0.95, lR: 0.15, kR: 0.55, cape: 0.4 }),
    0.41: P({ wp: [-0.1, -0.06, 0.6], wr: [1.0, 0, 0], two: 1, chest: [0.46, 0.12, 0], head: [-0.38, 0, 0], hy: -0.22, hz: 0.12, lL: -0.85, kL: 0.8, lR: 0.5, kR: 0.4, cape: 1.2, tail: 0.5 }),
    0.56: P({ wp: [-0.1, -0.06, 0.55], wr: [0.98, 0, 0], two: 1, chest: [0.38, 0.1, 0], head: [-0.3, 0, 0], hy: -0.2, hz: 0.11, lL: -0.8, kL: 0.76, lR: 0.46, kR: 0.38, cape: 0.8, tail: 0.35 }),
    0.8: P({ wp: [-0.26, -0.1, 0.36], wr: [0.7, 0, 0.1], two: 0.4, chest: [0.14, 0.04, 0], head: [-0.12, 0, 0], hy: -0.08, hz: 0.04, lL: -0.4, kL: 0.4, lR: 0.2, kR: 0.2, cape: 0.4 }),
    1: G });
  const lanca = c(0.6, { 0: G,
    0.27: P({ wp: [-0.36, 0.18, -0.2], wr: [-1.25, 0, -0.3], chest: [-0.28, -0.8, -0.06], head: [0, 0.55, 0], aL: [-1.5, 0, 0.15], eL: -0.2, lL: -0.4, kL: 0.3, lR: 0.3, hy: 0.04, cape: 0.3 }),
    0.42: P({ wp: [-0.12, 0.06, 0.68], wr: [1.06, 0, 0], chest: [0.4, 0.62, 0.05], head: [-0.2, -0.35, 0], aL: [0.7, 0, 0.9], eL: -0.3, lL: -0.7, kL: 0.6, lR: 0.45, kR: 0.3, hy: -0.16, cape: 1.0 }),
    0.75: P({ wp: [-0.2, 0.02, 0.56], wr: [1.1, 0, 0], chest: [0.28, 0.4, 0], head: [-0.18, -0.3, 0], aL: [0.6, 0, 0.85], lL: -0.65, kL: 0.55, lR: 0.4, hy: -0.14, cape: 0.6 }),
    1: G });
  const fincado = P({ wp: [-0.12, -0.2, 0.44], wr: [0.05, 0, 0], two: 1, chest: [0.3, 0, 0], head: [-0.22, 0, 0], hy: -0.26, lL: -0.85, kL: 1.1, lR: 0.3, kR: 0.9, cape: 0.9 });
  const nova = c(0.7, { 0: G,
    0.28: P({ wp: [-0.1, 0.24, 0.26], wr: [-0.1, 0, 0], two: 1, chest: [-0.28, 0, 0], head: [-0.15, 0, 0], hy: 0.34, lL: -0.8, kL: 1.3, lR: 0.0, kR: 1.0, cape: 0.5 }),
    0.4: fincado, 0.74: fincado, 1: G });
  const mao = (y: number): Pose => P({ wp: [-0.38, -0.06, 0.12], wr: [0.3, 0, -0.4], chest: [0.02, -0.4 + y, 0], head: [-0.05, 0.35 - y, 0], aL: [-1.55, y, 0.1], eL: -0.05, lL: -0.4, kL: 0.35, lR: 0.25, kR: 0.2, hy: -0.04, cape: 0.5 });
  const raio = c(0.65, { 0: G, 0.18: P({ aL: [-0.5, 0, 0.9], eL: -2.3, chest: [-0.2, 0.65, 0.06], head: [0, -0.5, 0], hz: -0.06, lR: -0.2, kR: 0.35, wp: [-0.36, -0.06, 0.14] }), 0.35: mao(-0.1), 0.5: mao(0.08), 0.65: mao(-0.06), 0.8: mao(0.02), 1: G }, { upper: true });
  const passo = c(0.45, { 0: P({ wp: [-0.3, -0.06, 0.1], wr: [0.9, 0, -0.2], chest: [0.3, 0, 0], hy: -0.2, lL: -0.6, kL: 0.9, lR: 0.2, kR: 0.7, aL: [0.6, 0, 0.7], cape: 1.2 }),
    0.35: P({ wp: [-0.42, 0.14, 0.1], wr: [-0.2, 0, -0.5], chest: [-0.18, 0, 0], hy: 0.26, lL: -0.5, kL: 1.0, lR: 0.05, kR: 0.5, aL: [-0.3, 0, 1.5], eL: -0.3, cape: 0.9 }), 1: G });
  const aberta = (g: number): Pose => P({ wp: [-0.46, 0.06 + g, 0.16], wr: [0.05, 0, -0.35], chest: [-0.2, 0, 0], head: [-0.15, 0, 0], aL: [-0.5, 0, 1.45 + g], eL: -0.35, hy: 0.18 + g, lL: -0.35, kL: 0.65, lR: 0.02, kR: 0.2, cape: 0.5 });
  const barreira = c(0.8, { 0: G, 0.18: P({ wp: [-0.1, -0.02, 0.3], two: 1, chest: [0.2, 0, 0], head: [0.15, 0, 0], hy: -0.1 }), 0.45: aberta(0), 0.62: aberta(0.04), 0.8: aberta(0), 1: G });
  const alto = (g: number): Pose => P({ wp: [-0.3, 0.34 + g, 0.14], wr: [-0.12, 0, -0.18], chest: [-0.26, -0.1, 0], head: [-0.3, 0, 0], aL: [-2.3, 0, 0.6 + g], eL: -0.5, hy: 0.14 + g, lL: -0.45, kL: 0.8, lR: 0.05, kR: 0.3, cape: 0.6 });
  const baixar = P({ wp: [-0.22, -0.04, 0.5], wr: [1.0, 0, 0], chest: [0.28, 0.2, 0], head: [-0.22, -0.15, 0], aL: [-1.3, 0, 0.35], eL: -0.2, hy: -0.12, lL: -0.6, kL: 0.55, lR: 0.35, kR: 0.3, cape: 0.8 });
  const chuva = c(0.9, { 0: G, 0.1: P({ wp: [-0.3, -0.24, 0.3], wr: [0.5, 0, 0.1], chest: [0.26, 0.1, 0], head: [-0.1, 0, 0], aL: [0.2, 0, 0.6], hy: -0.18, lL: -0.6, kL: 0.95, lR: -0.1, kR: 0.75 }), 0.28: alto(0.03), 0.45: alto(0.1), 0.58: baixar, 0.82: baixar, 1: G });
  const singular = c(0.75, { 0: G,
    0.3: P({ wp: [-0.14, -0.06, 0.34], wr: [0.5, 0, 0.5], two: 0, chest: [0.1, 0.35, 0], aL: [-1.1, -0.5, 0.2], eL: -1.6, hy: -0.12, lL: -0.5, kL: 0.5, lR: 0.3, kR: 0.4 }),
    0.5: mao(0), 0.75: P({ wp: [-0.38, -0.06, 0.12], wr: [0.3, 0, -0.4], chest: [0.06, -0.3, 0], head: [-0.05, 0.28, 0], aL: [-1.7, 0, 0.1], eL: -0.7, hy: -0.06, lL: -0.45, kL: 0.4, lR: 0.3, cape: 0.5 }), 1: G });
  const sol = (g: number): Pose => P({ wp: [-0.06, 0.46 + g, 0.16], wr: [-0.1, 0, 0], two: 1, chest: [-0.34, 0, 0], head: [-0.42, 0, 0], hy: 0.45 + g, lL: -0.45, kL: 0.95, lR: 0.08, kR: 0.35, cape: 0.7 + g * 4 });
  const eclipse = c(2.6, { 0: G, 0.1: fincado, 0.24: sol(0), 0.36: sol(0.06), 0.48: sol(0.02), 0.6: sol(0.08),
    0.68: P({ wp: [-0.1, 0.02, 0.56], wr: [1.0, 0, 0], two: 1, chest: [0.36, 0, 0], head: [-0.3, 0, 0], hy: 0.16, lL: -0.7, kL: 0.8, lR: 0.4, kR: 0.4, cape: 1.1 }),
    0.88: P({ wp: [-0.1, -0.02, 0.54], wr: [1.0, 0, 0], two: 1, chest: [0.3, 0, 0], head: [-0.26, 0, 0], hy: 0.06, lL: -0.6, kL: 0.7, lR: 0.35, cape: 0.6 }), 1: G });
  const hit = c(0.32, { 0: G, 0.3: P({ wp: [-0.4, -0.06, 0.12], wr: [-0.25, 0, -0.45], chest: [-0.36, 0.28, 0], head: [-0.3, 0, 0.16], aL: [0.3, 0, 1.1], eL: -1.3, hy: -0.04, hz: -0.08, cape: -0.2 }), 1: G }, { upper: true });
  const deitado: Pose = { ...P({ wp: [-0.5, 0.0, 0.14], wr: [1.5, 0, -0.9], aL: [-0.3, 0, 1.4], eL: -0.3, lL: -0.15, kL: 0.35, lR: 0.1, kR: 0.12 }), hips: { r: [-1.52, 0.1, 0], p: [0, -0.82, -0.42] }, head: { r: [0.1, 0.55, 0] }, tail: { r: [1.2, 0, 0] } };
  const die = c(1.0, { 0: G, 0.38: { ...P({ wp: [-0.36, -0.2, 0.3], wr: [0.6, 0, -0.3], chest: [-0.28, 0.25, 0], head: [-0.35, 0, 0], aL: [-0.6, 0, 0.9], hy: -0.3, lL: -0.5, kL: 1.3, lR: -0.2, kR: 1.0 }), hips: { r: [-0.25, 0, 0], p: [0, -0.3, -0.08] } }, 1: deitado }, { ease: 'in' });
  const stun: FnClip = { dur: 1.3, loop: true, fn: (t, p) => { const a = Math.sin(t * TAU), b = Math.cos(t * TAU);
    p.pos('hips', a * 0.04, -0.08).rot('spine', 0.22, 0, a * 0.14).rot('head', 0.38 + b * 0.1, 0, a * 0.3).rot('upArmL', 0.05, 0, 0.3).rot('loArmL', -0.3).rot('upLegL', -0.25).rot('loLegL', 0.4).rot('upLegR', -0.18).rot('loLegR', 0.35).rot('footL', -0.15).rot('footR', -0.17)
      .pos('wp', -0.24, -0.18, 0.3).rot('wp', 0.22 + b * 0.08, 0, 0.2 + a * 0.08).rot('cape', 0.05).rot('fxL', 0, 0, a * 0.1); } };
  const dash = c(0.36, { 0: G, 0.3: { ...P({ wp: [-0.38, -0.14, -0.02], wr: [1.25, 0, -0.25], chest: [0.25, 0, 0], head: [-0.45, 0, 0], aL: [1.1, 0, 0.7], eL: -0.3, hy: -0.18, lL: -0.9, kL: 1.1, lR: 0.55, kR: 0.5, cape: 1.6, tail: 0.9 }), hips: { r: [0.5, 0, 0], p: [0, -0.18, 0] } }, 1: G });
  return { idle, walk: loco(false), run: loco(true), a1, a2, a3, lanca, nova, raio, passo, barreira, chuva, singular, eclipse, hit, die, stun, dash };
}
