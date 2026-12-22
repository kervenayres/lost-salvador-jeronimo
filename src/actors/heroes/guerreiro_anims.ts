/** Animações do Guerreiro (espada numa mão, escudo na outra). Cada quadro diz onde estão os punhos no espaço do peito (+x esquerda,
 *  +z frente) e para onde apontam: a lâmina da espada e a face do escudo (yaw: + = esquerda; pitch: negativo = para cima).
 *  Todo golpe tem recuo, passo, contato e sobra; `flui` faz a mão atravessar os quadros sem parar em cada um. */
import { HUMAN_ANIMS, type Clip, type FnClip, type KeyClip, type Pose, type V3 } from '../rig';
import { TAU } from '../../core/math';

/** espada; roll 1.57 = fio na vertical (golpes de cima para baixo) */
const S = (p: V3, yaw: number, pitch: number, roll = 0): Pose => ({ wp: { p, r: [pitch, yaw, roll] } });
/** escudo */
const E = (p: V3, yaw: number, pitch = 0, roll = 0): Pose => ({ sp: { p, r: [pitch, yaw, roll] } });
type Corpo = { hy?: number; hz?: number; hx?: number; hrx?: number; hry?: number; spine?: V3; chest?: V3; head?: V3; lL?: number; kL?: number; lR?: number; kR?: number; aL?: number; aR?: number; cape?: number };
/** lL/lR = coxa (negativo = perna à frente), kL/kR = joelho, aL/aR = abertura lateral das pernas */
const body = (o: Corpo): Pose => ({
  hips: { p: [o.hx ?? 0, o.hy ?? -0.06, o.hz ?? 0], r: [o.hrx ?? 0, o.hry ?? 0, 0] }, spine: { r: o.spine ?? [0, 0, 0] }, chest: { r: o.chest ?? [0.04, 0, 0] }, head: { r: o.head ?? [0, 0, 0] },
  upLegL: { r: [o.lL ?? -0.22, 0, o.aL ?? 0.12] }, loLegL: { r: [o.kL ?? 0.26, 0, 0] }, upLegR: { r: [o.lR ?? 0.12, 0, -(o.aR ?? 0.12)] }, loLegR: { r: [o.kR ?? 0.22, 0, 0] },
  footL: { r: [-(o.lL ?? -0.22) - (o.kL ?? 0.26) - (o.hrx ?? 0), 0, 0] }, footR: { r: [-(o.lR ?? 0.12) - (o.kR ?? 0.22) - (o.hrx ?? 0), 0, 0] }, cape: { r: [(o.cape ?? 0.1) * 0.55, 0, 0] }, cape2: { r: [(o.cape ?? 0.1) * 0.3, 0, 0] },
});
const k = (s: Pose, e: Pose, b: Corpo): Pose => ({ ...body(b), ...s, ...e });
const ESC = E([0.2, 0.0, 0.36], 0.3, -0.06), ESP = S([-0.36, -0.12, 0.2], -0.22, -0.72);
const guarda = k(ESP, ESC, { chest: [0.06, -0.16, 0], hry: -0.12, head: [0, 0.26, 0] });
const c = (dur: number, keys: Record<number, Pose>, o: Partial<KeyClip> = {}): KeyClip => ({ dur, keys, flui: true, ...o });

const loco = (base: Clip, run: boolean): FnClip => ({ dur: 1, loop: true, fn: (t, p, s) => {
  (base as FnClip).fn(t, p, s); const a = t * TAU, b = Math.abs(Math.sin(a)), g = Math.sin(a), m = run ? 1 : 0.55;
  p.pos('wp', -0.36 - g * 0.02 * m, -0.2 + b * 0.03 + g * 0.04 * m, 0.1 + g * 0.13 * m).rot('wp', (run ? -0.22 : -0.5) - g * 0.16 * m, -0.38 + g * 0.12, 0.2);
  p.pos('sp', 0.23, -0.05 + b * 0.025 - g * 0.03 * m, 0.3 - g * 0.07 * m).rot('sp', -0.05 + g * 0.05, 0.42 - g * 0.14 * m, g * 0.05);
  p.rot('spine', run ? 0.13 : 0.02, g * 0.05 * m);
} });
const over = (c: Clip, extra: (t: number) => Pose): Clip => ({ dur: c.dur, loop: c.loop, upper: c.upper, fn: (t, p, s) => {
  if ('fn' in c) c.fn(t, p, s); else evalKeys(c, t, p); const e = extra(t); for (const b in e) { const q = e[b]; if (q.p) p.pos(b, ...q.p); if (q.r) p.rot(b, ...q.r); }
} });
function evalKeys(c: KeyClip, t: number, out: any) {
  const K = Object.entries(c.keys).map(([n, p]) => ({ t: +n, p })).sort((a, b) => a.t - b.t), names = new Set(K.flatMap((q) => Object.keys(q.p)));
  for (const b of names) { const has = K.filter((q) => q.p[b]); let a = has[0], z = has[has.length - 1]; for (const q of has) { if (q.t <= t) a = q; if (q.t >= t) { z = q; break; } } if (z.t < a.t) z = a; const m = z.t > a.t ? (t - a.t) / (z.t - a.t) : 0;
    const mix = (x?: V3, y?: V3): V3 => { const q = x ?? [0, 0, 0], w = y ?? [0, 0, 0]; return [q[0] + (w[0] - q[0]) * m, q[1] + (w[1] - q[1]) * m, q[2] + (w[2] - q[2]) * m]; };
    out.rot(b, ...mix(a.p[b].r, z.p[b].r)); out.pos(b, ...mix(a.p[b].p, z.p[b].p)); }
}

export function anims(): Record<string, Clip> {
  const idle: FnClip = { dur: 3.4, loop: true, fn: (t, p) => { const a = t * TAU, b = Math.sin(a), d = Math.sin(a - 0.7);
    p.pos('hips', b * 0.008, -0.07 + b * 0.01).rot('hips', 0, -0.12).rot('spine', 0.02 + d * 0.012).rot('chest', 0.05 + b * 0.03, -0.16).rot('head', -0.03 - d * 0.03, 0.27 + Math.sin(a + 1) * 0.05).rot('upLegL', -0.26, 0.12, 0.13).rot('upLegR', 0.12, -0.22, -0.15).rot('loLegL', 0.3).rot('loLegR', 0.24).rot('footL', -0.04, 0, -0.1).rot('footR', -0.36, 0, 0.1)
      .rot('cape', 0.08 + b * 0.025).rot('cape2', 0.05 + Math.sin(a - 1) * 0.05).pos('wp', -0.36, -0.12 + d * 0.012, 0.2).rot('wp', -0.72 + d * 0.05, -0.22 + b * 0.03).pos('sp', 0.2, b * 0.012, 0.36).rot('sp', -0.06 - d * 0.03, 0.3); } };
  // 1: corte de cima da direita para a esquerda, com passo; o escudo abre para dar contrapeso
  const a1 = c(0.5, {
    0: guarda,
    0.2: k(S([-0.42, 0.34, -0.08], -2.0, -0.75, 0.6), E([0.16, 0.04, 0.42], 0.1, -0.1), { chest: [-0.12, -0.62, 0], spine: [-0.05, -0.2, 0], hry: -0.42, head: [0.08, 0.95, 0], hy: -0.04, hz: -0.07, lL: -0.5, kL: 0.75, lR: 0.2, kR: 0.35 }),
    0.33: k(S([-0.3, 0.2, 0.36], -0.85, -0.3, 0.55), E([0.26, 0, 0.32], 0.5), { chest: [0.12, -0.12, 0], spine: [0.08, 0, 0], hry: -0.05, head: [0, 0.2, 0], hy: -0.14, hz: 0.12, lL: -0.85, kL: 0.62, lR: 0.42, kR: 0.22, cape: 0.5 }),
    0.42: k(S([-0.05, 0.0, 0.5], 0.35, 0.1, 0.45), E([0.34, -0.04, 0.16], 1.0), { chest: [0.24, 0.32, 0], spine: [0.12, 0.14, 0], hry: 0.24, head: [-0.1, -0.5, 0], hy: -0.21, hz: 0.2, lL: -0.92, kL: 0.8, lR: 0.55, kR: 0.18, cape: 0.8 }),
    0.56: k(S([0.12, -0.16, 0.34], 1.75, 0.34, 0.3), E([0.38, -0.04, 0.02], 1.4), { chest: [0.26, 0.66, 0], spine: [0.12, 0.22, 0], hry: 0.4, head: [-0.12, -0.95, 0], hy: -0.22, hz: 0.2, lL: -0.9, kL: 0.84, lR: 0.55, kR: 0.2, cape: 0.5 }),
    0.72: k(S([0.13, -0.17, 0.3], 1.95, 0.32, 0.2), E([0.36, -0.03, 0.05], 1.3), { chest: [0.2, 0.62, 0], spine: [0.1, 0.18, 0], hry: 0.34, head: [-0.1, -0.85, 0], hy: -0.18, hz: 0.16, lL: -0.76, kL: 0.7, lR: 0.44, kR: 0.22 }),
    1: guarda }, { upper: true });
  // 2: revés da esquerda para a direita, subindo
  const a2 = c(0.5, {
    0: k(S([0.13, -0.17, 0.3], 1.95, 0.32), E([0.36, -0.03, 0.05], 1.3), { chest: [0.2, 0.62, 0], hry: 0.34, head: [0, -0.8, 0], hz: 0.14, lL: -0.7, kL: 0.65, lR: 0.4 }),
    0.18: k(S([0.12, -0.18, 0.26], 2.45, 0.4, 0.2), E([0.32, 0.1, 0.24], 0.9), { chest: [0.28, 0.82, 0], spine: [0.1, 0.24, 0], head: [-0.1, -1.05, 0], hry: 0.46, hy: -0.24, hz: 0.08, lL: -0.6, kL: 0.8, lR: 0.2, kR: 0.5 }),
    0.33: k(S([0.06, -0.06, 0.48], 0.9, 0.12, -0.25), E([0.3, 0.04, 0.3], 0.6), { chest: [0.14, 0.28, 0], spine: [0.05, 0.05, 0], head: [-0.05, -0.35, 0], hry: 0.12, hy: -0.16, hz: 0.16, lL: 0.2, kL: 0.3, lR: -0.72, kR: 0.55, cape: 0.5 }),
    0.42: k(S([-0.2, 0.1, 0.48], -0.4, -0.12, -0.4), E([0.2, 0.0, 0.38], 0.25), { chest: [0.02, -0.26, 0], spine: [0, -0.14, 0], head: [0, 0.4, 0], hry: -0.2, hy: -0.15, hz: 0.24, lL: 0.46, kL: 0.24, lR: -0.88, kR: 0.7, cape: 0.9 }),
    0.56: k(S([-0.52, 0.22, 0.14], -1.75, -0.34, -0.4), E([0.12, 0.02, 0.42], 0.0), { chest: [-0.08, -0.62, 0], spine: [-0.03, -0.24, 0], head: [0, 0.9, 0], hry: -0.4, hy: -0.13, hz: 0.24, lL: 0.5, kL: 0.24, lR: -0.86, kR: 0.72, cape: 0.6 }),
    0.72: k(S([-0.52, 0.2, 0.1], -1.9, -0.36, -0.3), E([0.13, 0.02, 0.41], 0.05), { chest: [-0.06, -0.58, 0], spine: [-0.02, -0.2, 0], head: [0, 0.84, 0], hry: -0.36, hy: -0.11, hz: 0.18, lL: 0.4, kL: 0.24, lR: -0.7, kR: 0.6 }),
    1: guarda }, { upper: true });
  // 3: pulo curto e pancada de cima para baixo com o corpo todo
  const alto = (o: Corpo = {}, pitch = -2.55): Pose => k(S([-0.16, 0.54, -0.04], 0.05, pitch, 1.5), E([0.2, 0.2, 0.42], 0.1, -0.4), { chest: [-0.34, -0.18, 0], spine: [-0.16, 0, 0], head: [0.3, 0.1, 0], cape: 0.4, ...o });
  const baixo = (o: Corpo = {}): Pose => k(S([-0.1, -0.24, 0.46], 0.08, 0.62, 1.5), E([0.42, 0.0, 0.0], 1.35), { chest: [0.55, 0.12, 0], spine: [0.24, 0.05, 0], head: [-0.6, -0.1, 0], hy: -0.36, hz: 0.24, lL: -1.12, kL: 1.12, lR: 0.55, kR: 0.72, ...o });
  const slam = (dur: number) => c(dur, {
    0: guarda,
    0.14: k(S([-0.4, 0.06, 0.12], -0.4, -1.3, 0.8), E([0.2, -0.02, 0.36], 0.2), { chest: [0.18, -0.3, 0], head: [-0.1, 0.3, 0], hy: -0.26, lL: -0.6, kL: 0.95, lR: 0.0, kR: 0.75 }),
    0.31: alto({ hy: 0.18, hz: 0.06, lL: -0.95, kL: 1.35, lR: 0.1, kR: 1.05 }),
    0.38: k(S([-0.14, 0.4, 0.3], 0.06, -1.1, 1.5), E([0.3, 0.12, 0.26], 0.7), { chest: [0.05, 0, 0], spine: [0, 0, 0], head: [-0.05, 0, 0], hy: 0.06, hz: 0.18, lL: -1.0, kL: 1.0, lR: 0.35, kR: 0.8, cape: 1.2 }),
    0.44: baixo({ cape: 1.3 }), 0.5: baixo({ hy: -0.4, cape: 0.9 }), 0.72: baixo({ hy: -0.36, cape: 0.3 }),
    1: guarda });
  // roda inteira: três voltas por segundo, espada e escudo abertos
  const redemoinho: FnClip = { dur: 0.375, loop: true, fn: (t, p) => { const a = t * TAU;
    p.rot('hips', 0.06 * Math.sin(a), a, 0.06 * Math.cos(a)).pos('hips', 0, -0.22 + Math.sin(a * 2) * 0.02).rot('spine', 0.08, 0.2).rot('chest', 0.12, 0.32, 0).rot('head', -0.12, 0.5).rot('upLegL', -0.45, 0, 0.32).rot('upLegR', 0.22, 0, -0.34).rot('loLegL', 0.7).rot('loLegR', 0.55).rot('footL', -0.25).rot('footR', -0.77).rot('cape', 0.75).rot('cape2', 0.35)
      .pos('wp', -0.55, 0.04 + Math.sin(a) * 0.05, 0.2).rot('wp', 0.03, -1.15, 0.1).pos('sp', 0.5, 0.06, 0.12).rot('sp', -0.05, 1.25); } };
  // investida baixa e facho largo
  const corte_q = c(0.6, {
    0: guarda,
    0.13: k(S([-0.44, -0.08, -0.12], -2.5, 0.22), E([0.1, 0.02, 0.44], 0), { chest: [0.32, -0.7, 0], spine: [0.14, -0.2, 0], head: [-0.3, 0.95, 0], hry: -0.35, hy: -0.34, lL: -0.85, kL: 1.05, lR: 0.5, kR: 0.65 }),
    0.33: k(S([-0.46, -0.06, 0.0], -2.2, 0.14), E([0.14, 0.02, 0.46], 0.05), { chest: [0.42, -0.58, 0], spine: [0.24, -0.16, 0], head: [-0.5, 0.8, 0], hry: -0.3, hy: -0.36, hz: 0.2, lL: -1.12, kL: 0.95, lR: 0.86, kR: 0.4, cape: 1.4 }),
    0.42: k(S([-0.24, -0.06, 0.44], -0.7, 0.06), E([0.3, 0.02, 0.3], 0.7), { chest: [0.32, 0.02, 0], spine: [0.18, 0, 0], head: [-0.3, 0.05, 0], hry: 0.0, hy: -0.34, hz: 0.28, lL: -1.08, kL: 1.0, lR: 0.85, kR: 0.32, cape: 1.4 }),
    0.5: k(S([0.06, -0.04, 0.46], 0.95, 0.02), E([0.4, 0.0, 0.08], 1.3), { chest: [0.22, 0.5, 0], spine: [0.12, 0.16, 0], head: [-0.2, -0.65, 0], hry: 0.34, hy: -0.32, hz: 0.3, lL: -1.02, kL: 0.98, lR: 0.82, kR: 0.3, cape: 1.1 }),
    0.62: k(S([0.14, 0.02, 0.28], 2.2, -0.16), E([0.42, 0.0, -0.08], 1.7), { chest: [0.16, 0.8, 0], spine: [0.08, 0.24, 0], head: [-0.15, -1.0, 0], hry: 0.5, hy: -0.28, hz: 0.28, lL: -0.92, kL: 0.9, lR: 0.72, kR: 0.32, cape: 0.7 }),
    0.8: k(S([0.14, 0.0, 0.26], 2.25, -0.14), E([0.4, 0.0, -0.02], 1.5), { chest: [0.14, 0.72, 0], spine: [0.06, 0.2, 0], head: [-0.1, -0.9, 0], hry: 0.42, hy: -0.22, hz: 0.2, lL: -0.76, kL: 0.76, lR: 0.55, kR: 0.32 }),
    1: guarda });
  // escudo na frente do corpo, encolhe e explode numa escudada
  const muro = E([0.06, 0.06, 0.44], 0.02, -0.04), atras = S([-0.44, 0.02, -0.02], -0.75, -0.55);
  const muralha = c(0.85, {
    0: guarda,
    0.13: k(atras, muro, { chest: [0.16, -0.3, 0], hry: -0.2, head: [-0.1, 0.45, 0], hy: -0.3, lL: -0.8, kL: 0.95, lR: 0.45, kR: 0.6 }),
    0.33: k(S([-0.46, 0.0, -0.1], -0.9, -0.4), E([0.08, 0.0, 0.28], 0.1), { chest: [0.24, -0.5, 0], spine: [0.1, -0.12, 0], hry: -0.34, head: [-0.2, 0.8, 0], hy: -0.38, hz: -0.12, lL: -0.7, kL: 1.15, lR: 0.3, kR: 0.95 }),
    0.44: k(S([-0.48, -0.06, -0.14], -1.3, -0.1), E([0.02, 0.12, 0.6], 0.0, -0.1), { chest: [0.3, 0.42, 0], spine: [0.16, 0.14, 0], hry: 0.3, head: [-0.3, -0.7, 0], hy: -0.26, hz: 0.38, lL: -1.12, kL: 0.88, lR: 0.86, kR: 0.22, cape: 1.4 }),
    0.56: k(S([-0.48, -0.06, -0.12], -1.3, -0.1), E([0.02, 0.12, 0.58], 0.0, -0.08), { chest: [0.28, 0.38, 0], spine: [0.14, 0.12, 0], hry: 0.28, head: [-0.28, -0.64, 0], hy: -0.27, hz: 0.38, lL: -1.12, kL: 0.92, lR: 0.86, kR: 0.24, cape: 0.8 }),
    0.76: k(atras, muro, { chest: [0.18, 0.1, 0], hry: 0.05, head: [-0.1, -0.1, 0], hy: -0.22, hz: 0.24, lL: -0.86, kL: 0.78, lR: 0.55, kR: 0.35 }),
    1: guarda });
  const salto = c(0.85, {
    0: guarda,
    0.13: k(S([-0.44, -0.16, 0.0], -0.9, 0.1, 0.6), E([0.26, -0.1, 0.3], 0.5), { chest: [0.5, -0.2, 0], spine: [0.2, 0, 0], head: [-0.5, 0.2, 0], hy: -0.44, lL: -1.2, kL: 1.75, lR: -0.6, kR: 1.5 }),
    0.32: alto({ hy: 0.05, hrx: 0.1, lL: -1.35, kL: 1.8, lR: 0.35, kR: 1.3, cape: 1.6 }),
    0.55: alto({ chest: [-0.5, -0.1, 0], hy: 0.06, hrx: 0.12, lL: -1.4, kL: 1.9, lR: 0.55, kR: 1.5, cape: 1.9 }, -2.85),
    0.62: baixo({ hy: -0.4, lL: -1.25, kL: 1.45, lR: 0.4, kR: 1.3, cape: 1.6 }), 0.68: baixo({ hy: -0.5, lL: -1.3, kL: 1.62, lR: 0.35, kR: 1.5, cape: 1.2 }), 0.86: baixo({ hy: -0.46, lL: -1.25, kL: 1.5, lR: 0.35, kR: 1.4, cape: 0.4 }),
    1: guarda });
  // bate a espada no escudo e abre os braços no brado
  const brado = (d: number): Pose => k(S([-0.5, 0.4 + d, 0.04], -0.7, -1.15), E([0.5, 0.18 + d, 0.02], 1.2, -0.25), { chest: [-0.42, 0, 0], spine: [-0.16, 0, 0], head: [-0.42 + d, 0, 0], hy: -0.18, lL: -0.5, kL: 0.6, lR: 0.35, kR: 0.45, aL: 0.22, aR: 0.24, cape: 0.7 });
  const grito = c(0.9, { 0: guarda, 0.12: k(S([-0.4, 0.18, 0.2], 0.1, -0.7), E([0.12, 0.02, 0.36], -0.2), { chest: [0.16, -0.2, 0], hy: -0.16 }), 0.21: k(S([-0.16, 0.04, 0.42], 1.05, -0.2), E([0.12, 0.02, 0.38], -0.45), { chest: [0.42, 0.1, 0], spine: [0.16, 0, 0], head: [0.2, 0, 0], hy: -0.34, lL: -0.72, kL: 0.95, lR: -0.2, kR: 0.85, aL: 0.2, aR: 0.2 }), 0.36: brado(0), 0.52: brado(0.05), 0.66: brado(-0.02), 0.8: brado(0.02), 1: guarda });
  // sobe a espada e crava no chão com o joelho
  const cravada = (o: Corpo = {}): Pose => k(S([-0.12, -0.2, 0.42], 0.05, 1.2, 1.5), E([0.44, 0.02, 0.02], 1.3), { chest: [0.55, 0.08, 0], spine: [0.24, 0, 0], head: [-0.55, 0, 0], hy: -0.5, hz: 0.12, lL: -1.3, kL: 1.45, lR: 0.3, kR: 1.55, ...o });
  const fenda = c(0.95, {
    0: guarda, 0.12: k(S([-0.4, -0.06, 0.16], -0.3, -0.9, 0.8), ESC, { chest: [0.2, -0.3, 0], hy: -0.24, lL: -0.55, kL: 0.85, lR: 0.05, kR: 0.7 }),
    0.32: k(S([-0.14, 0.52, 0.16], 0.02, -0.4, 1.5), E([0.3, 0.26, 0.3], 0.6, -0.4), { chest: [-0.36, -0.1, 0], spine: [-0.14, 0, 0], head: [0.2, 0, 0], hy: 0.12, lL: -0.85, kL: 1.2, lR: 0.1, kR: 0.7 }),
    0.42: k(S([-0.12, 0.5, 0.28], 0.02, 0.95, 1.5), E([0.36, 0.2, 0.2], 0.9, -0.2), { chest: [-0.2, 0, 0], spine: [-0.06, 0, 0], hy: 0.1, hz: 0.06, lL: -1.0, kL: 1.2, lR: 0.2, kR: 0.9, cape: 0.8 }),
    0.49: cravada({ cape: 1.3 }), 0.56: cravada({ hy: -0.53 }), 0.82: cravada({ cape: 0.3 }),
    1: guarda });
  // a mão do escudo arremessa a corrente, puxa e emenda a pancada
  const recuo = S([-0.44, -0.08, -0.06], -1.0, -0.4);
  const corrente = c(1.0, {
    0: guarda,
    0.11: k(recuo, E([0.4, 0.2, -0.06], 1.5, -0.3), { chest: [-0.06, 0.62, 0], spine: [0, 0.16, 0], head: [0, -0.7, 0], hry: 0.25, hy: -0.14, lL: 0.1, kL: 0.3, lR: -0.3, kR: 0.4 }),
    0.23: k(recuo, E([0.06, 0.14, 0.6], 0, -0.1), { chest: [0.26, -0.56, 0], spine: [0.12, -0.18, 0], head: [-0.2, 0.8, 0], hry: -0.3, hy: -0.24, hz: 0.24, lL: -0.95, kL: 0.8, lR: 0.62, kR: 0.25, cape: 0.8 }),
    0.33: k(recuo, E([0.06, 0.14, 0.58], 0, -0.1), { chest: [0.22, -0.5, 0], spine: [0.1, -0.15, 0], head: [-0.2, 0.7, 0], hry: -0.26, hy: -0.25, hz: 0.22, lL: -0.92, kL: 0.8, lR: 0.6, kR: 0.28 }),
    0.44: k(S([-0.4, 0.12, 0.1], -0.6, -1.0, 0.9), E([0.4, -0.02, 0.06], 1.1), { chest: [-0.2, 0.42, 0], spine: [-0.08, 0.1, 0], head: [0, -0.4, 0], hry: 0.2, hy: -0.28, hz: -0.1, lL: -0.5, kL: 0.8, lR: 0.4, kR: 0.95 }),
    0.55: alto({ hy: 0.12, lL: -0.9, kL: 1.2, lR: 0.2, kR: 1.0 }),
    0.64: baixo({ cape: 1.3 }), 0.7: baixo({ hy: -0.4 }), 0.86: baixo({ cape: 0.3 }),
    1: guarda });
  const furia = c(0.7, { 0: guarda, 0.18: k(S([-0.3, -0.1, 0.34], 0.4, -0.2), E([0.2, -0.06, 0.38], 0), { chest: [0.5, 0, 0], head: [0.2, 0, 0], hy: -0.38, lL: -0.7, kL: 1.0, lR: -0.2, kR: 0.95 }), 0.42: brado(-0.06), 0.62: brado(0.08), 0.84: brado(0.02), 1: brado(0) });
  const ergue = c(0.6, { 0: guarda, 0.5: alto({ hy: -0.18, lL: -0.7, kL: 0.95, lR: 0.35, kR: 0.65 }), 1: alto({ hy: -0.24, lL: -0.8, kL: 1.1, lR: 0.4, kR: 0.8, cape: 0.7 }, -2.8) });

  const H = HUMAN_ANIMS;
  return {
    idle, walk: loco(H.walk, false), run: loco(H.run, true), a1, a2, a3: slam(0.7), q: corte_q, muralha, redemoinho, salto, grito, fenda, corrente, furia, ergue,
    hit: { ...over(H.hit, (t) => { const q = Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.08; return { ...S([-0.4, -0.1 - q, 0.12 - q], -0.4, -0.5), ...E([0.16, 0.04 + q, 0.32 - q], 0.2) }; }), upper: true },
    die: over(H.die, (t) => { const q = Math.min(1, t / 0.7); return { ...S([-0.36 - q * 0.16, -0.12 - q * 0.12, 0.2 - q * 0.1], -0.22 - q * 0.9, -0.72 + q * 0.9), ...E([0.2 + q * 0.3, -q * 0.1, 0.36 - q * 0.3], 0.3 + q * 1.1, -0.06 - q * 0.6) }; }),
    stun: over(H.stun, (t) => ({ ...S([-0.34, -0.34, 0.16 + Math.sin(t * TAU) * 0.03], -0.3, 0.75), ...E([0.3, -0.3, 0.16], 0.7, 0.3) })),
    dash: over(H.dash, () => ({ ...S([-0.46, -0.06, -0.12], -2.5, 0.05), ...E([0.12, 0.06, 0.42], 0.1) })),
  };
}
