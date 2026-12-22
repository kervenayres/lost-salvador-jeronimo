/** Ferramentas de sintese em amostras: tudo vira AudioBuffer uma vez so; tocar custa 1 fonte + 1 ganho. */
export const TAU = Math.PI * 2;
export const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
export function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export type Wave = 'sin' | 'tri' | 'saw' | 'sq';
export interface ToneO { f: number; f1?: number; t?: number; d: number; a?: number; at?: number; tau?: number; wave?: Wave; fm?: number; fmr?: number; vib?: number; vibr?: number }
export interface NoiseO { t?: number; d: number; a?: number; at?: number; tau?: number; fc?: number; fc1?: number; q?: number; mode?: 'lp' | 'bp' | 'hp' }

export class Buf {
  d: Float32Array<ArrayBuffer>; r: () => number;
  constructor(public sr: number, public dur: number, seed = 1) { this.d = new Float32Array(Math.ceil(sr * dur)); this.r = rng(seed * 2654435761 + 17); }
  private span(t: number, d: number) { const i0 = Math.max(0, Math.floor(t * this.sr)); return [i0, Math.min(this.d.length, i0 + Math.floor(d * this.sr))]; }
  /** envelope: ataque linear `at`, queda exponencial `tau`, sempre fecha em zero no fim */
  private env(k: number, d: number, at: number, tau: number) { return Math.min(1, k / at) * Math.exp(-Math.max(0, k - at) / tau) * Math.min(1, (d - k) / Math.min(0.02, d * 0.25)); }
  /** oscilador com varredura exponencial de f ate f1 */
  tone(o: ToneO) {
    const { f, f1 = o.f, t = 0, d, a = 1, at = 0.004, tau = d / 3, wave = 'sin', fm = 0, fmr = 2, vib = 0, vibr = 6 } = o, [i0, i1] = this.span(t, d); let p = 0, pm = 0;
    for (let i = i0; i < i1; i++) {
      const k = (i - i0) / this.sr, fr = f * Math.pow(f1 / f, k / d) * (1 + vib * Math.sin(TAU * vibr * k)); p += fr / this.sr; pm += (fr * fmr) / this.sr;
      const x = p - Math.floor(p), m = fm ? fm * Math.sin(TAU * pm) * Math.exp(-k / tau) : 0;
      const v = wave === 'sin' ? Math.sin(TAU * p + m) : wave === 'tri' ? 1 - 4 * Math.abs(x - 0.5) : wave === 'saw' ? 2 * x - 1 : x < 0.5 ? 0.7 : -0.7;
      this.d[i] += v * a * this.env(k, d, at, tau);
    }
    return this;
  }
  /** ruido por filtro de estado variavel (TPT), com varredura de corte */
  noise(o: NoiseO) {
    const { t = 0, d, a = 1, at = 0.003, tau = d / 3, fc = 2000, fc1 = fc, q = 1, mode = 'bp' } = o, [i0, i1] = this.span(t, d); let s1 = 0, s2 = 0, g = 0; const R = 1 / q;
    for (let i = i0; i < i1; i++) {
      const k = (i - i0) / this.sr; if (((i - i0) & 31) === 0) g = Math.tan(Math.PI * Math.min(0.45, (fc * Math.pow(fc1 / fc, k / d)) / this.sr));
      const x = this.r() * 2 - 1, hp = (x - (R + g) * s1 - s2) / (1 + g * (g + R)), bp = g * hp + s1; s1 = g * hp + bp; const lp = g * bp + s2; s2 = g * bp + lp;
      this.d[i] += (mode === 'lp' ? lp : mode === 'hp' ? hp : bp * R) * a * this.env(k, d, at, tau);
    }
    return this;
  }
  /** parciais livres (sinos, metal, couro): [razao, amplitude, tau] */
  modal(f: number, parts: number[][], t = 0, a = 1, d = this.dur - t) { for (const [r, am, tau] of parts) if (f * r < this.sr * 0.45) this.tone({ f: f * r, t, d, a: a * am, tau, at: 0.002 }); return this; }
  /** corda dedilhada (Karplus-Strong) com ajuste fracionario de afinacao */
  pluck(f: number, t: number, a: number, bright = 0.5, decay = 0.996, d = this.dur - t) {
    const per = this.sr / f - 0.5, n = Math.floor(per), frac = per - n, line = new Float32Array(n + 1); let lp = 0, mean = 0;
    for (let i = 0; i <= n; i++) { lp += (this.r() * 2 - 1 - lp) * bright; line[i] = lp; mean += lp; }
    for (let i = 0; i <= n; i++) line[i] -= mean / (n + 1);
    const [i0, i1] = this.span(t, d), L = n + 1; let w = 0, prev = 0, ap = 0, apx = 0; const c = (1 - frac) / (1 + frac);
    for (let i = i0; i < i1; i++) {
      const x = line[w]; const y = c * x + apx - c * ap; apx = x; ap = y; // passa-tudo de afinacao
      line[w] = decay * 0.5 * (y + prev); prev = y; w = (w + 1) % L;
      this.d[i] += x * a * Math.min(1, (i1 - i) / (this.sr * 0.05));
    }
    return this;
  }
  drive(k: number) { for (let i = 0; i < this.d.length; i++) this.d[i] = Math.tanh(this.d[i] * k); return this; }
  /** tira DC, normaliza o pico e suaviza as bordas */
  finish(peak = 0.9) {
    const d = this.d; let x1 = 0, y1 = 0, m = 0; const R = 1 - (TAU * 18) / this.sr;
    for (let i = 0; i < d.length; i++) { const y = d[i] - x1 + R * y1; x1 = d[i]; y1 = y; d[i] = y; }
    const fi = Math.min(d.length, 32), fo = Math.min(d.length, Math.floor(this.sr * 0.012));
    for (let i = 0; i < fi; i++) d[i] *= i / fi; for (let i = 0; i < fo; i++) d[d.length - 1 - i] *= i / fo;
    for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / m;
    return this;
  }
  toBuffer(ctx: BaseAudioContext) { const b = ctx.createBuffer(1, this.d.length, this.sr); b.copyToChannel(this.d, 0); return b; }
}
