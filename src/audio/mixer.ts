/** Mesa: barramentos de musica e efeitos, reverb por convolucao gerada aqui, compressor e limitador no master. */
import { rng } from './dsp';
export interface Mixer { ctx: BaseAudioContext; music: GainNode; sfx: GainNode; musicRev: GainNode; sfxRev: GainNode; setVolume(m: number, s: number): void }

function impulse(ctx: BaseAudioContext, dur = 2.4) {
  const sr = ctx.sampleRate, n = Math.floor(sr * dur), b = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c), r = rng(99 + c * 31); let lp = 0;
    for (let i = 0; i < n; i++) { const t = i / sr, k = 0.75 - 0.6 * (t / dur); lp += (r() * 2 - 1 - lp) * k; d[i] = lp * Math.exp(-t / 0.55) * Math.min(1, t / 0.012) * (1 - i / n); }
    for (let e = 0; e < 7; e++) d[Math.floor(sr * (0.011 + 0.06 * r()))] += (r() - 0.5) * 1.4; // primeiras reflexoes
  }
  return b;
}
const SFX_GAIN = 1.6;
export function makeMixer(ctx: BaseAudioContext, mv = 0.6, sv = 0.8): Mixer {
  const G = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const master = G(0.8), comp = ctx.createDynamicsCompressor(), hp = ctx.createBiquadFilter(), lim = ctx.createWaveShaper();
  hp.type = 'highpass'; hp.frequency.value = 28; comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 3.5; comp.attack.value = 0.006; comp.release.value = 0.22;
  // linear ate 0.7, depois curva suave que nunca passa de 0.95
  const curve = new Float32Array(2049); for (let i = 0; i < curve.length; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
  const pre = G(0.5); lim.curve = curve; // entrada do shaper cobre [-2, 2]
  master.connect(hp); hp.connect(comp); comp.connect(pre); pre.connect(lim); lim.connect(ctx.destination);
  const conv = ctx.createConvolver(); conv.buffer = impulse(ctx); const wet = G(0.85); conv.connect(wet); wet.connect(master);
  const music = G(mv), sfx = G(sv * SFX_GAIN), musicRev = G(mv), sfxRev = G(sv * SFX_GAIN); music.connect(master); sfx.connect(master); musicRev.connect(conv); sfxRev.connect(conv);
  return {
    ctx, music, sfx, musicRev, sfxRev,
    setVolume(m, s) { const t = ctx.currentTime, set = (g: GainNode, v: number) => g.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), t, 0.05); set(music, m); set(musicRev, m); set(sfx, s * SFX_GAIN); set(sfxRev, s * SFX_GAIN); },
  };
}
