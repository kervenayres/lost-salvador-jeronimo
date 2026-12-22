/** Instrumentos (todos sintetizados): berimbau, caxixi, atabaques, agogo, pandeiro, viola, baixo, piano, sinos, cordas, coro, trompa. */
import { Buf, TAU, mtof, rng } from './dsp';

export type Inst = 'berimbau' | 'preso' | 'chiado' | 'viola' | 'baixo' | 'piano' | 'sino' | 'cordas' | 'coro' | 'trompa' | 'rum' | 'rumpi' | 'le' | 'tapa' | 'surdo' | 'agogo' | 'pandeiro' | 'platinela' | 'caxixi' | 'tamtam' | 'prato' | 'taiko' | 'trovao' | 'ferro' | 'sussurro';
export const SUSTAIN: Partial<Record<Inst, { at: number; rel: number }>> = { cordas: { at: 0.45, rel: 0.7 }, coro: { at: 0.55, rel: 0.9 }, trompa: { at: 0.09, rel: 0.3 } };
const PSR = 24000, LOOP = 3; // amostragem e duracao do laco dos sons sustentados

/** corpo do berimbau: arame + cabaca (ressonancia que abre e fecha) + estalo da baqueta */
function berimbau(sr: number, f: number, d: number, buzz: boolean) {
  const b = new Buf(sr, d, Math.round(f));
  for (let h = 1; h <= 14; h++) {
    const fr = f * h * (1 + 0.0006 * h * h); if (fr > sr * 0.4) break; let p = 0, amp = 0; const tau = (d * 0.45) / (1 + 0.28 * h), inc = fr / sr;
    for (let i = 0; i < b.d.length; i++) {
      if ((i & 63) === 0) { const t = i / sr, form = 320 + 900 * Math.exp(-t / 0.16) + 120 * Math.sin(TAU * 5 * t); amp = (0.25 / h + Math.exp(-(((fr - form) / 260) ** 2))) * Math.exp(-t / tau); }
      p += inc; b.d[i] += Math.sin(TAU * p + (buzz ? 2.2 * Math.sin(TAU * p * 3.03) : 0)) * amp * (i < 96 ? i / 96 : 1);
    }
  }
  b.noise({ d: 0.03, a: buzz ? 2 : 1.2, fc: 2600, q: 1.5, tau: 0.008 }); if (buzz) b.noise({ d: d * 0.8, a: 0.6, fc: 3800, q: 2, tau: d * 0.3 });
  return b.finish(0.85);
}
/** tabela de onda com formantes: base do coro, das cordas e da trompa */
function pad(kind: 'cordas' | 'coro' | 'trompa', f: number) {
  const N = 2048, table = new Float32Array(N + 1), r = rng(Math.round(f * 13));
  for (let h = 1; h * f < PSR * 0.42 && h <= 48; h++) {
    const fr = h * f, F = (c: number, w: number, g: number) => g * Math.exp(-(((fr - c) / w) ** 2));
    const amp = kind === 'coro' ? (F(550, 130, 1) + F(900, 160, 0.7) + F(2500, 300, 0.16) + F(3300, 350, 0.08) + 0.18 / (h * h)) / Math.pow(h, 0.25)
      : kind === 'trompa' ? (1 / h) * (0.35 + F(520, 420, 1) + F(1300, 500, 0.4)) : (1 / h) / (1 + (fr / 2200) ** 2);
    const ph = r() * TAU; for (let i = 0; i < N; i++) table[i] += amp * Math.sin((TAU * h * i) / N + ph);
  }
  table[N] = table[0];
  const len = PSR * LOOP, out = [new Float32Array(len), new Float32Array(len)];
  const dets = kind === 'trompa' ? [-3, 3] : kind === 'coro' ? [-11, -3, 4, 12] : [-9, -2, 3, 10];
  dets.forEach((cents, v) => {
    // cada voz fecha um numero inteiro de ciclos no laco: sem estalo na emenda
    const cyc = Math.max(1, Math.round(f * Math.pow(2, cents / 1200) * LOOP)), vc = Math.round((4.6 + r() * 1.2) * LOOP), depth = kind === 'trompa' ? 0.06 : 0.22, ph0 = r(), vph = r() * TAU;
    const pan = dets.length > 1 ? v / (dets.length - 1) : 0.5, gl = Math.cos((0.15 + 0.7 * pan) * Math.PI / 2), gr = Math.sin((0.15 + 0.7 * pan) * Math.PI / 2);
    for (let i = 0; i < len; i++) {
      const u = i / len; let p = cyc * u + depth * Math.sin(TAU * vc * u + vph) + ph0; p -= Math.floor(p); const x = p * N, j = x | 0, s = table[j] + (table[j + 1] - table[j]) * (x - j);
      out[0][i] += s * gl; out[1][i] += s * gr;
    }
  });
  let m = 0; for (const c of out) for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(c[i])); for (const c of out) for (let i = 0; i < len; i++) c[i] *= 0.7 / m;
  return out;
}
const DRUM: Record<string, [number, number]> = { rum: [82, 0.75], rumpi: [128, 0.5], le: [185, 0.38] };
function render(sr: number, inst: Inst, midi: number): Buf {
  const f = mtof(midi), seed = midi * 7 + inst.length;
  if (inst in DRUM) {
    const [hz, d] = DRUM[inst], b = new Buf(sr, d, seed); // couro: tom que cai + modos da membrana + mao
    b.tone({ f: hz * 1.7, f1: hz * 0.92, d, a: 1, tau: d * 0.3 }).modal(hz, [[1.59, 0.35, d * 0.16], [2.14, 0.22, d * 0.11], [2.65, 0.12, d * 0.07]]);
    b.noise({ d: 0.05, a: 0.7, fc: hz * 9, q: 0.8, tau: 0.012 }); return b.drive(1.3).finish(0.95);
  }
  switch (inst) {
    case 'tapa': return new Buf(sr, 0.22, seed).noise({ d: 0.12, a: 1, fc: 1500, q: 1.2, tau: 0.028 }).tone({ f: 340, f1: 250, d: 0.14, a: 0.5, tau: 0.035 }).finish(0.9);
    case 'surdo': return new Buf(sr, 0.9, seed).tone({ f: 110, f1: 42, d: 0.9, a: 1, tau: 0.22 }).noise({ d: 0.04, a: 0.5, fc: 900, mode: 'lp', tau: 0.01 }).drive(1.6).finish(0.95);
    case 'agogo': return new Buf(sr, 0.55, seed).modal(f, [[1, 1, 0.16], [1.52, 0.5, 0.11], [2.41, 0.4, 0.08], [3.9, 0.2, 0.04]]).noise({ d: 0.012, a: 0.5, fc: 5000, tau: 0.004 }).finish(0.8);
    case 'pandeiro': return new Buf(sr, 0.3, seed).tone({ f: 190, f1: 120, d: 0.2, a: 1, tau: 0.05 }).noise({ d: 0.2, a: 0.25, fc: 8500, q: 1.5, tau: 0.045 }).finish(0.85);
    case 'platinela': { const b = new Buf(sr, 0.2, seed); b.noise({ d: 0.18, a: 1, fc: 8200, q: 2, tau: 0.04 }).modal(5200, [[1, 0.12, 0.05], [1.37, 0.1, 0.04], [1.71, 0.08, 0.03]]); return b.finish(0.7); }
    case 'caxixi': { const b = new Buf(sr, 0.16, seed); for (let k = 0; k < 4; k++) b.noise({ t: k * 0.008, d: 0.09, a: 0.7, at: 0.012, fc: 5200 + k * 500, q: 1.2, tau: 0.025 }); return b.finish(0.7); }
    case 'tamtam': return new Buf(sr, 4, seed).modal(73, [[1, 1, 1.6], [1.47, 0.8, 1.4], [2.09, 0.7, 1.2], [2.56, 0.5, 1], [3.6, 0.4, 0.8], [4.95, 0.3, 0.6], [6.8, 0.2, 0.4]]).noise({ d: 3.5, a: 0.5, at: 0.05, fc: 1800, fc1: 600, q: 0.7, tau: 0.8 }).finish(0.8);
    // familia sombria
    case 'taiko': return new Buf(sr, 1.8, seed).tone({ f: 96, f1: 34, d: 1.8, a: 1, tau: 0.42 }).tone({ f: 61, f1: 40, d: 1.2, a: 0.6, tau: 0.3 }).noise({ d: 0.09, a: 0.9, fc: 420, mode: 'lp', tau: 0.03 }).drive(1.8).finish(0.95);
    case 'trovao': { const b = new Buf(sr, 5, seed); for (let i = 0; i < 6; i++) b.noise({ t: i * 0.35 * (0.6 + b.r()), d: 2.6, a: 0.5 + b.r() * 0.6, at: 0.15 + b.r() * 0.4, fc: 160 + b.r() * 120, fc1: 45, mode: 'lp', q: 0.8, tau: 0.8 }); return b.drive(1.2).finish(0.85); }
    case 'ferro': return new Buf(sr, 4.5, seed).modal(f, [[1, 0.6, 1.5], [1.063, 0.6, 1.4], [1.414, 0.5, 1.2], [2.12, 0.35, 0.9], [2.97, 0.25, 0.7], [4.3, 0.12, 0.5]]).noise({ d: 3.6, a: 0.35, at: 1.1, fc: 900, fc1: 2600, q: 6, tau: 0.8 }).finish(0.7);
    case 'sussurro': { const b = new Buf(sr, 3.4, seed); for (let i = 0; i < 9; i++) b.noise({ t: i * 0.3 + b.r() * 0.1, d: 0.4 + b.r() * 0.3, a: 0.5 + b.r() * 0.5, at: 0.1, fc: 900 + b.r() * 1900, fc1: 700 + b.r() * 900, q: 4, tau: 0.12 }); return b.finish(0.6); }
    case 'prato': return new Buf(sr, 2.6, seed).noise({ d: 2.6, a: 1, at: 1.5, fc: 3500, fc1: 8000, mode: 'hp', tau: 0.35 }).finish(0.6);
    case 'berimbau': return berimbau(sr, f, 1.1, false);
    case 'preso': return berimbau(sr, f, 0.6, false);
    case 'chiado': return berimbau(sr, f, 0.28, true);
    case 'viola': { // duas cordas por ordem, levemente desafinadas
      const b = new Buf(sr, 1.9, seed); b.pluck(f, 0, 0.6, 0.55, f > 300 ? 0.996 : 0.998).pluck(f * 1.0038, 0.004, 0.45, 0.4, 0.996);
      b.tone({ f, d: 1.2, a: 0.22, tau: 0.3 }); return b.finish(0.8);
    }
    case 'baixo': return new Buf(sr, 1.4, seed).tone({ f, d: 1.4, a: 1, tau: 0.55, at: 0.012 }).tone({ f: f * 2, d: 0.9, a: 0.35, tau: 0.22 }).tone({ f: f * 3, d: 0.5, a: 0.12, tau: 0.1 }).pluck(f, 0, 0.2, 0.2, 0.996).finish(0.85);
    case 'piano': return new Buf(sr, 2.4, seed).tone({ f, d: 2.4, a: 1, tau: 0.7, fm: 1.1, fmr: 1 }).tone({ f: f * 1.002, d: 2, a: 0.4, tau: 0.5, fm: 0.5, fmr: 4 }).finish(0.75);
    default: return new Buf(sr, 3.6, seed).modal(f, [[0.5, 0.35, 1.6], [1, 1, 1.1], [1.19, 0.45, 0.9], [1.5, 0.3, 0.7], [2, 0.5, 0.6], [2.74, 0.25, 0.35], [3.76, 0.15, 0.22]]).finish(0.8); // sino
  }
}
const caches = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>();
export const hasSample = (ctx: BaseAudioContext, inst: Inst, midi = 60) => !!caches.get(ctx)?.has(inst + midi);
export function sample(ctx: BaseAudioContext, inst: Inst, midi = 60): AudioBuffer {
  let c = caches.get(ctx); if (!c) caches.set(ctx, (c = new Map()));
  const key = inst + midi; let b = c.get(key); if (b) return b;
  if (SUSTAIN[inst]) { const ch = pad(inst as 'coro', mtof(midi)); b = ctx.createBuffer(2, ch[0].length, PSR); b.copyToChannel(ch[0], 0); b.copyToChannel(ch[1], 1); }
  else b = render(ctx.sampleRate, inst, midi).toBuffer(ctx);
  c.set(key, b); return b;
}
