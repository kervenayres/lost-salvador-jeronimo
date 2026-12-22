/** Animações do Arqueiro. Cada quadro diz onde está o arco (bw: posição a partir do peito, +x esquerda, +z frente;
 *  rotação [pitch, yaw, roll]: pitch - = mira para cima), a mão direita solta (dr), a puxada e se a mão está na corda. */
import { HUMAN_ANIMS, type Clip, type FnClip, type KeyClip, type Pose, type PoseOut, type V3 } from '../rig';
import { TAU } from '../../core/math';

const A = (bw: V3, rot: V3, dr: V3, draw = 0, hold = 0, preso = 0): Pose => ({ bw: { p: bw, r: rot }, dr: { p: dr }, nk: { p: [draw, hold, preso] } });
interface Corpo { hy?: number; hz?: number; hry?: number; cy?: number; cx?: number; hx?: number; lL?: number; kL?: number; lR?: number; kR?: number; ab?: number }
const corpo = (o: Corpo): Pose => ({
  hips: { p: [0, o.hy ?? -0.06, o.hz ?? 0], r: [0, o.hry ?? 0, 0] }, spine: { r: [(o.cx ?? 0.03) * 0.4, (o.cy ?? 0) * 0.3, 0] }, chest: { r: [(o.cx ?? 0.03) * 0.6, (o.cy ?? 0) * 0.7, 0] }, head: { r: [o.hx ?? 0, -(o.cy ?? 0) * 0.92 - (o.hry ?? 0), 0] },
  upLegL: { r: [o.lL ?? -0.1, 0, o.ab ?? 0.1] }, loLegL: { r: [o.kL ?? 0.18, 0, 0] }, upLegR: { r: [o.lR ?? 0.05, 0, -(o.ab ?? 0.1)] }, loLegR: { r: [o.kR ?? 0.16, 0, 0] },
  footL: { r: [-(o.lL ?? -0.1) - (o.kL ?? 0.18), 0, 0] }, footR: { r: [-(o.lR ?? 0.05) - (o.kR ?? 0.16), 0, 0] },
});
const k = (a: Pose, o: Corpo = {}): Pose => ({ ...corpo(o), ...a });
const c = (dur: number, keys: Record<number, Pose>, o: Partial<KeyClip> = {}): KeyClip => ({ dur, keys, flui: true, ...o });

// arco baixo ao lado, deitado o bastante para se ler de cima
const BAIXO: V3 = [0.36, -0.27, 0.16], BROT: V3 = [1.0, 0.25, -0.35], SOLTA: V3 = [-0.3, -0.27, 0.06];
const guarda = k(A(BAIXO, BROT, SOLTA), { cy: -0.15, hry: -0.1 });
const MIRA: V3 = [0.07, 0.15, 0.66];
const mira = (draw: number, pitch = 0, roll = -0.5, p: V3 = MIRA, preso = 0) => A(p, [pitch, 0, roll], SOLTA, draw, 1, preso);
const soltou = (pitch = 0, roll = -0.6, p: V3 = MIRA) => A([p[0] + 0.03, p[1] - 0.02, p[2] + 0.02], [pitch + 0.25, 0, roll], [-0.4, p[1] + 0.08, -0.2], 0, 0);
const POSE: Corpo = { cy: -1.05, hry: -0.2, lL: -0.42, kL: 0.35, lR: 0.3, kR: 0.22, hy: -0.1, ab: 0.14 };
const alto: V3 = [0.08, 0.42, 0.46];

/** disparo do básico: arma a flecha subindo o arco, abre o peito na puxada, solta e o corpo devolve o coice */
const tiro = (roll: number, extra: Corpo = {}) => c(0.42, {
  0: k(mira(0.1, 0.35, roll * 0.5, [0.12, 0.02, 0.58]), { ...POSE, cy: -0.6, cx: 0.12, hy: -0.12 }),
  0.14: k(mira(0.6, 0.06, roll * 0.9), { ...POSE, ...extra, cy: -0.95, hz: 0.05 }),
  0.27: k(mira(1.1, -0.02, roll), { ...POSE, ...extra, cy: -1.16, cx: 0.07, hz: 0.08 }),
  0.35: k(soltou(-0.12, roll - 0.3), { ...POSE, ...extra, cy: -1.24, cx: -0.12, hz: -0.05, hx: 0.04 }),
  0.5: k(soltou(0.06, roll - 0.2), { ...POSE, ...extra, cy: -1.14, cx: -0.06, hz: -0.04 }),
  0.7: k(A([0.2, -0.02, 0.5], [0.5, 0.1, roll * 0.8], [-0.36, -0.04, -0.06]), { ...POSE, cy: -0.6 }),
  1: guarda }, { upper: true });

function evalKeys(cl: KeyClip, t: number, out: PoseOut) {
  const K = Object.entries(cl.keys).map(([n, p]) => ({ t: +n, p })).sort((a, b) => a.t - b.t), names = new Set(K.flatMap((q) => Object.keys(q.p)));
  for (const b of names) { const has = K.filter((q) => q.p[b]); let a = has[0], z = has[has.length - 1]; for (const q of has) { if (q.t <= t) a = q; if (q.t >= t) { z = q; break; } } if (z.t < a.t) z = a; const m = z.t > a.t ? (t - a.t) / (z.t - a.t) : 0;
    const mix = (x?: V3, y?: V3): V3 => { const q = x ?? [0, 0, 0], w = y ?? [0, 0, 0]; return [q[0] + (w[0] - q[0]) * m, q[1] + (w[1] - q[1]) * m, q[2] + (w[2] - q[2]) * m]; };
    out.rot(b, ...mix(a.p[b].r, z.p[b].r)); out.pos(b, ...mix(a.p[b].p, z.p[b].p)); }
}
/** clipe padrão do humanoide + arco */
const com = (base: Clip, extra: (p: PoseOut, t: number) => void, o: { upper?: boolean } = {}): FnClip => ({ dur: base.dur, loop: base.loop, upper: o.upper, fn: (t, p, s) => { if ('fn' in base) base.fn(t, p, s); else evalKeys(base, t, p); extra(p, t); } });
const arma = (p: PoseOut, bw: V3, r: V3, dr: V3, preso = 0) => { p.pos('bw', ...bw).rot('bw', ...r).pos('dr', ...dr).pos('nk', 0, 0, preso); };
const giro = (t: number, fim: number) => (t < fim ? (t / fim) * TAU : 0); // volta completa sem "desenrolar" no fim

export function anims(): Record<string, Clip> {
  const H = HUMAN_ANIMS, S = Math.sin;
  const idle: FnClip = { dur: 3.4, loop: true, fn: (t, p) => { const b = S(t * TAU);
    p.pos('hips', 0, -0.05 + b * 0.009).rot('hips', 0, -0.12).rot('chest', 0.03 + b * 0.028, -0.18).rot('head', -0.02 - b * 0.02, 0.28 + S(t * TAU + 1) * 0.1).rot('upLegL', -0.14, 0.14, 0.11).rot('upLegR', 0.04, -0.18, -0.11).rot('loLegL', 0.2).rot('loLegR', 0.1).rot('footL', -0.06, 0, -0.09).rot('footR', -0.14, 0, 0.09);
    arma(p, [0.37, -0.27 + b * 0.01, 0.17], [1.0 + b * 0.03, 0.25, -0.35], [-0.29, -0.26 + b * 0.008, 0.05]); } };
  const walk = com(H.walk, (p, t) => { const a = S(t * TAU); arma(p, [0.34, -0.22, 0.2 + a * 0.05], [1.2, 0.2, -0.35], [-0.29, -0.25, 0.03 - a * 0.14]); });
  const run = com(H.run, (p, t) => { const a = S(t * TAU), b = Math.abs(a); p.rot('spine', 0.16, a * 0.06).rot('chest', 0, -0.1); arma(p, [0.37, -0.2 + b * 0.04, 0.2 + a * 0.1], [1.38 + a * 0.12, 0.2, -0.4], [-0.3, -0.16 + b * 0.04, 0.06 - a * 0.26]); });
  // carregado: puxa e segura (hold), tremendo de leve
  const carga = c(1.2, { 0: k(mira(0.2, 0.1), POSE), 0.35: k(mira(0.85), { ...POSE, hy: -0.16 }), 0.7: k(mira(1.0, -0.02, -0.6), { ...POSE, cy: -1.12, hy: -0.2, lL: -0.55, kL: 0.5, lR: 0.38, kR: 0.3, cx: 0.06 }), 1: k(mira(1.08, 0, -0.65), { ...POSE, cy: -1.18, hy: -0.24, lL: -0.6, kL: 0.55, lR: 0.42, kR: 0.34, cx: 0.08 }) });
  const solta = c(0.45, { 0: k(mira(1, 0, -0.65), { ...POSE, hy: -0.2 }), 0.13: k(soltou(-0.22, -1.0), { ...POSE, cy: -1.3, hz: -0.18, cx: -0.22, hx: 0.06, lL: -0.2, kL: 0.2, lR: 0.5, kR: 0.5 }), 0.34: k(soltou(-0.05, -0.85), { ...POSE, cy: -1.2, hz: -0.2, cx: -0.14, lR: 0.48, kR: 0.5 }), 0.65: k(soltou(0.05, -0.75), { ...POSE, hz: -0.1 }), 1: guarda }, { upper: true });
  // chute giratório: roda o quadril com a perna estendida
  const chute: FnClip = { dur: 0.6, fn: (t, p) => { const a = giro(t, 0.55), q = S(Math.min(1, t / 0.6) * Math.PI); p.rot('hips', 0, -a).pos('hips', 0, -0.12 * q).rot('spine', -0.2 * q, 0, 0.25 * q).rot('chest', -0.18 * q, 0.3 * q).rot('head', 0.2 * q).rot('upLegR', -1.6 * q, 0, -0.55 * q).rot('loLegR', 0.08).rot('footR', 0.5 * q).rot('upLegL', 0.12 * q, 0, 0.08).rot('loLegL', 0.55 * q); arma(p, [0.5, -0.02, 0.05], [1.3, 0.6, -0.9], [-0.55, -0.02, -0.05], 1); } };
  const leque = c(0.6, { 0: guarda, 0.14: k(mira(0.5, 0.2, -1.0, [0.02, 0.0, 0.6]), { ...POSE, cy: -0.5, hy: -0.18, lL: -0.5, kL: 0.6 }), 0.3: k(mira(1, 0, -1.45, [0.05, 0.08, 0.64]), { ...POSE, hy: -0.28, lL: -0.8, kL: 0.95, lR: 0.55, kR: 0.5 }), 0.4: k(soltou(-0.05, -1.65, [0.12, 0.1, 0.62]), { ...POSE, cy: -0.55, cx: -0.1, hy: -0.3, lL: -0.8, kL: 1.0, lR: 0.55, kR: 0.55, hz: -0.14 }), 0.52: k(soltou(0, -1.55, [0.16, 0.1, 0.6]), { ...POSE, cy: -0.6, hy: -0.27, lL: -0.75, kL: 0.9, lR: 0.5, kR: 0.5, hz: -0.12 }), 0.7: k(soltou(0, -1.4), { ...POSE, hy: -0.2 }), 1: guarda });
  const paraCima = { ...POSE, cx: -0.3, hx: -0.4, hy: -0.16, lL: -0.6, kL: 0.6, lR: 0.4, kR: 0.5 };
  const chuva = c(0.75, { 0: guarda, 0.32: k(mira(1.05, -0.95, -0.3, alto), paraCima), 0.44: k(mira(0, -0.95, -0.3, alto), paraCima), 0.56: k(mira(1.05, -0.95, -0.3, alto), paraCima), 0.68: k(soltou(-1.0, -0.35, alto), paraCima), 1: guarda });
  const erguido = k(A([0.14, 0.62, 0.16], [-0.3, 0, -0.5], [-0.3, 0.38, 0.14]), { cy: -0.2, cx: -0.3, hx: -0.35, hy: -0.05, lL: -0.35, kL: 0.3, lR: 0.28 });
  const olho = c(0.75, { 0: guarda, 0.4: erguido, 0.75: erguido, 1: guarda });
  const agachado = { cy: -0.35, cx: 0.5, hx: -0.2, hy: -0.46, lL: -1.35, kL: 1.7, lR: 0.2, kR: 1.6 };
  const armadilha = c(0.65, { 0: guarda, 0.3: k(A([0.4, -0.1, 0.2], [1.4, 0.3, -0.6], [-0.3, 0.2, -0.1]), { cy: 0.3, hy: -0.15 }), 0.55: k(A([0.4, -0.15, 0.25], [1.45, 0.3, -0.6], [-0.08, -0.55, 0.45]), agachado), 0.75: k(A([0.4, -0.15, 0.25], [1.45, 0.3, -0.6], [-0.08, -0.55, 0.45]), agachado), 1: guarda });
  const vendaval = c(0.55, { 0: k(mira(0.3, 0, -1.2), POSE), 0.3: k(mira(1.15, 0, -1.3), { ...POSE, cx: 0.1, hy: -0.2 }), 0.41: k(soltou(-0.22, -1.5), { ...POSE, cy: -1.3, cx: -0.24, hz: -0.2, lR: 0.5, kR: 0.5 }), 0.54: k(soltou(-0.1, -1.35), { ...POSE, cy: -1.2, cx: -0.16, hz: -0.2, lR: 0.48, kR: 0.48 }), 0.7: k(soltou(0, -1.0), POSE), 1: guarda }, { upper: true });
  const ar = { cy: -1.05, cx: 0.22, lL: -1.25, kL: 1.7, lR: 0.35, kR: 1.35, hy: 0, ab: 0.18 };
  const despertar = c(2.2, {
    0: guarda,
    0.1: k(mira(0, 0.2), { ...POSE, hy: -0.42, lL: -1.1, kL: 1.6, lR: -0.4, kR: 1.3 }),
    0.24: k(mira(0.5, 0.2, -0.4), ar), 0.48: k(mira(1.15, 0.26, -0.5), ar), 0.6: k(mira(1.2, 0.26, -0.55), { ...ar, cx: 0.1 }),
    0.66: k(soltou(0.0, -0.9), { ...ar, cx: -0.35, hz: -0.25 }), 0.8: k(soltou(0.05, -0.8), { ...ar, cx: -0.2 }),
    0.9: k(A(BAIXO, BROT, SOLTA), { hy: -0.4, lL: -1.1, kL: 1.5, lR: 0.1, kR: 1.3 }), 1: guarda });
  // rolamento
  const dash: FnClip = { dur: 0.36, fn: (t, p) => { const q = S(Math.min(1, t / 0.95) * Math.PI); p.rot('hips', giro(t, 0.84)).pos('hips', 0, -0.48 * q, 0).rot('spine', 0.55 * q).rot('chest', 0.45 * q).rot('head', 0.5 * q).rot('upLegL', -2.0 * q, 0, 0.1).rot('upLegR', -1.75 * q, 0, -0.1).rot('loLegL', 2.2 * q).rot('loLegR', 2.0 * q); arma(p, [0.34, -0.14, 0.2], [1.4, 0.2, -1.1], [-0.2, -0.15, 0.22], 1); } };
  return {
    idle, walk, run, a1: tiro(-0.55), a2: tiro(-1.25, { hy: -0.16 }), a3: c(0.6, { 0: k(mira(0.2, 0.1), POSE), 0.34: k(mira(1.15, 0, -0.4), { ...POSE, hy: -0.24, lL: -0.7, kL: 0.7, lR: 0.45, kR: 0.4 }), 0.42: k(soltou(-0.28, -0.85), { ...POSE, cy: -1.3, hz: -0.2, cx: -0.24, hx: 0.06, hy: -0.18, lR: 0.5, kR: 0.5 }), 0.55: k(soltou(-0.1, -0.75), { ...POSE, cy: -1.2, hz: -0.18, cx: -0.14, hy: -0.16 }), 0.72: k(soltou(0, -0.6), POSE), 1: guarda }, { upper: true }),
    carga, solta, chute, leque, chuva, olho, armadilha, vendaval, despertar, dash,
    hit: com(H.hit, (p, t) => { const q = S(t * Math.PI); arma(p, [0.36 + q * 0.12, -0.27 + q * 0.12, 0.16 - q * 0.1], [1.0 - q * 0.6, 0.25, -0.35 - q * 0.4], [-0.3 - q * 0.12, -0.27 + q * 0.18, 0.06 - q * 0.1]); }, { upper: true }),
    die: com(H.die, (p, t) => { const q = Math.min(1, t / 0.6); arma(p, [0.36 + q * 0.18, -0.27 + q * 0.2, 0.16 - q * 0.1], [1.0 + q * 0.5, 0.25, -0.35 - q], [-0.3 - q * 0.22, -0.27 + q * 0.3, 0.06], q); }),
    stun: com(H.stun, (p, t) => { const a = S(t * TAU); arma(p, [0.3 + a * 0.02, -0.36, 0.24], [2.1, 0.1, -0.2], [-0.25, -0.34, 0.14 + a * 0.04]); }),
  };
}
