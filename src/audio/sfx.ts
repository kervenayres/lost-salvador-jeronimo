/** Efeitos: cada receita gera um buffer (3 variacoes por id, sob demanda). */
import { Buf, TAU, mtof } from './dsp';
type R = (b: Buf, r: () => number) => void;
/** [duracao, pico, receita, reverb, intervalo minimo] */
type Def = [number, number, R, number?, number?];

const notes = (b: Buf, ms: number[], step: number, d: number, a = 0.5) => ms.forEach((m, i) => b.modal(mtof(m), [[1, 1, d * 0.35], [2, 0.3, d * 0.2], [3.01, 0.12, d * 0.1]], i * step, a, d));
const swish = (b: Buf, f0: number, f1: number, d: number, a = 1, t = 0, q = 2.5) => b.noise({ t, d, a, at: d * 0.45, fc: f0, fc1: f1, q, tau: d * 0.25 });
const thud = (b: Buf, f: number, d: number, a = 1, t = 0) => b.tone({ t, f: f * 2.4, f1: f * 0.7, d, a, tau: d * 0.28 });
const metal = (b: Buf, f: number, d: number, a = 1, t = 0) => b.modal(f, [[1, 0.6, d * 0.3], [1.47, 0.5, d * 0.25], [2.09, 0.4, d * 0.18], [2.93, 0.3, d * 0.14], [4.17, 0.22, d * 0.1]], t, a, d);
const crackle = (b: Buf, r: () => number, t: number, d: number, n: number, fc: number, a: number) => { for (let i = 0; i < n; i++) b.noise({ t: t + r() * d, d: 0.012 + r() * 0.02, a: a * (0.3 + r()), fc: fc * (0.5 + r()), q: 3, tau: 0.006 }); };
const growl = (b: Buf, r: () => number, f: number, d: number, a: number, t = 0) => {
  for (const k of [1, 1.013, 1.51]) b.tone({ t, f: f * k * 1.15, f1: f * k * 0.62, d, a: a / 3, wave: 'saw', at: d * 0.12, tau: d * 0.45, vib: 0.07, vibr: 24 + r() * 10, fm: 1.4, fmr: 0.5 });
  b.noise({ t, d, a: a * 0.6, at: d * 0.15, fc: f * 7, fc1: f * 3, q: 1.6, tau: d * 0.35 });
};

export const SFX: Record<string, Def> = {
  corte: [0.3, 0.55, (b, r) => { swish(b, 900 + r() * 300, 5200, 0.2, 1.2); metal(b, 2300 + r() * 500, 0.22, 0.15, 0.07); }],
  impacto: [0.35, 0.65, (b, r) => { thud(b, 75 + r() * 20, 0.28); b.noise({ d: 0.12, a: 0.9, fc: 1400, fc1: 300, mode: 'lp', tau: 0.03 }); }],
  pesado: [1, 0.85, (b, r) => { thud(b, 48 + r() * 10, 0.9, 1.3); b.noise({ d: 0.7, a: 1, fc: 900, fc1: 90, mode: 'lp', tau: 0.18 }); crackle(b, r, 0.03, 0.4, 14, 1600, 0.35); b.drive(1.6); }, 0.35],
  flecha: [0.32, 0.5, (b, r) => { b.noise({ d: 0.22, a: 1, at: 0.03, fc: 4600 + r() * 500, fc1: 1500, q: 0.8, tau: 0.06 }); thud(b, 70, 0.05, 0.4); }],
  // so batida surda da corda no couro + ar cortado; a corda dedilhada soava como nota desafinada a cada flecha
  arco: [0.3, 0.5, (b, r) => { thud(b, 74 + r() * 5, 0.06, 0.75); b.noise({ d: 0.035, a: 0.9, fc: 1900 + r() * 300, q: 0.8, tau: 0.009 }); b.noise({ t: 0.012, d: 0.16, a: 0.55, at: 0.02, fc: 4200, fc1: 1300, q: 0.7, tau: 0.05 }); }],
  cerveja: [0.9, 0.55, (b) => { b.noise({ d: 0.05, a: 1.2, fc: 2600, q: 1, tau: 0.01 }); b.noise({ t: 0.04, d: 0.7, a: 0.5, at: 0.02, fc: 7000, fc1: 4200, mode: 'hp', tau: 0.2 }); thud(b, 58, 0.18, 0.5, 0.45); }],
  fogo: [0.8, 0.6, (b, r) => { b.noise({ d: 0.75, a: 1.4, at: 0.09, fc: 350, fc1: 1600, q: 0.8, tau: 0.22 }).noise({ d: 0.6, a: 0.7, fc: 250, mode: 'lp', tau: 0.2 }); crackle(b, r, 0.05, 0.65, 30, 3000, 0.5); }, 0.2],
  gelo: [0.8, 0.55, (b, r) => { for (let i = 0; i < 9; i++) b.modal(2200 + r() * 3800, [[1, 0.35, 0.09], [1.34, 0.2, 0.06]], r() * 0.22, 1, 0.35); b.noise({ d: 0.55, a: 0.8, fc: 6500, fc1: 2500, mode: 'hp', tau: 0.14 }); thud(b, 140, 0.15, 0.5); }, 0.35],
  raio: [0.6, 0.85, (b, r) => { b.noise({ d: 0.1, a: 2, fc: 3500, mode: 'hp', tau: 0.02 }); for (let i = 0; i < 12; i++) b.tone({ t: i * 0.022 + r() * 0.01, f: 300 + r() * 2600, f1: 100 + r() * 500, d: 0.03, a: 0.5 * Math.exp(-i / 6), wave: 'sq', tau: 0.02 }); b.noise({ t: 0.08, d: 0.5, a: 0.9, fc: 500, fc1: 90, mode: 'lp', tau: 0.14 }); }, 0.3],
  arcano: [0.6, 0.5, (b, r) => { const f = 330 * (1 + r() * 0.12); b.tone({ f, f1: f * 2.1, d: 0.45, a: 0.6, fm: 2.4, fmr: 1.5, tau: 0.18, at: 0.02 }).tone({ f: f * 1.5, f1: f * 3, d: 0.4, a: 0.25, tau: 0.14, vib: 0.02, vibr: 14 }); swish(b, 1200, 4500, 0.35, 0.4); }, 0.4],
  explosao: [1.3, 0.85, (b, r) => { thud(b, 42 + r() * 10, 1.1, 1.4); b.noise({ d: 1.25, a: 1.5, fc: 2600, fc1: 80, mode: 'lp', tau: 0.3 }); crackle(b, r, 0.06, 0.6, 22, 2000, 0.45); b.drive(1.8); }, 0.35],
  grito_guerra: [1.1, 0.7, (b, r) => { const f = 150 * (1 + r() * 0.08); for (const k of [1, 1.01, 2.0]) b.tone({ f: f * k * 0.85, f1: f * k * 1.05, d: 0.9, a: 0.3, wave: 'saw', at: 0.07, tau: 0.5, vib: 0.02 }); b.noise({ d: 0.9, a: 1, at: 0.06, fc: 750, q: 4, tau: 0.3 }).noise({ d: 0.9, a: 0.5, at: 0.06, fc: 1200, q: 6, tau: 0.3 }); thud(b, 60, 0.5, 0.8); b.drive(2); }, 0.45],
  passo: [0.14, 0.22, (b, r) => { thud(b, 70 + r() * 25, 0.08, 0.6); b.noise({ d: 0.09, a: 0.8, fc: 900 + r() * 700, q: 1.2, tau: 0.018 }); }, 0.05, 0.12],
  passo_pedra: [0.13, 0.24, (b, r) => { thud(b, 90 + r() * 30, 0.06, 0.45); b.noise({ d: 0.05, a: 1, fc: 2400 + r() * 1400, q: 2, tau: 0.009 }); }, 0.08, 0.12],
  passo_areia: [0.2, 0.2, (b, r) => { b.noise({ d: 0.18, a: 1, at: 0.035, fc: 3200 + r() * 800, fc1: 1500, q: 0.8, tau: 0.04 }); thud(b, 65, 0.07, 0.25); }, 0.03, 0.12],
  passo_agua: [0.3, 0.3, (b, r) => { b.noise({ d: 0.26, a: 1, at: 0.015, fc: 1100 + r() * 500, fc1: 2800, q: 1.3, tau: 0.06 }); for (let i = 0; i < 3; i++) b.tone({ t: 0.04 + r() * 0.12, f: 400 + r() * 500, f1: 1100 + r() * 600, d: 0.05, a: 0.15, tau: 0.02 }); }, 0.1, 0.12],
  passo_casco: [0.18, 0.35, (b, r) => { for (const t of [0, 0.075]) { b.modal(420 + r() * 90, [[1, 0.6, 0.02], [2.4, 0.3, 0.012]], t, 1, 0.08); thud(b, 80, 0.06, 0.5, t); } }, 0.1, 0.15],
  esquiva: [0.35, 0.4, (b, r) => { swish(b, 500 + r() * 200, 2600, 0.28, 1.3, 0, 1.6); thud(b, 60, 0.09, 0.3); }],
  cura: [1, 0.45, (b) => { notes(b, [72, 76, 79, 84], 0.09, 0.7, 0.4); b.noise({ d: 0.8, a: 0.12, at: 0.3, fc: 7000, q: 3, tau: 0.3 }); }, 0.5, 0.5],
  pocao: [0.7, 0.45, (b, r) => { for (let i = 0; i < 4; i++) b.tone({ t: i * 0.09, f: 260 + i * 60 + r() * 30, f1: 620 + i * 90, d: 0.08, a: 0.7, tau: 0.04 }); notes(b, [79, 86], 0.07, 0.3, 0.12); }],
  nivel: [2.2, 0.75, (b) => { notes(b, [62, 69, 74, 78, 81, 86], 0.11, 1.4, 0.45); for (const m of [50, 57, 62, 66]) b.tone({ t: 0.5, f: mtof(m), d: 1.6, a: 0.2, wave: 'tri', at: 0.15, tau: 0.8, vib: 0.006 }); thud(b, 55, 0.6, 0.6, 0.5); b.noise({ t: 0.4, d: 1.4, a: 0.1, at: 0.2, fc: 7500, q: 2, tau: 0.5 }); }, 0.5, 1],
  moeda: [0.4, 0.4, (b, r) => { const f = 1900 + r() * 300; metal(b, f, 0.2, 0.6); metal(b, f * 1.33, 0.3, 0.6, 0.07); }, 0.15, 0.09],
  item: [0.8, 0.45, (b) => { notes(b, [76, 83, 88], 0.07, 0.6, 0.4); }, 0.4],
  loot0: [0.35, 0.35, (b) => { notes(b, [72], 0, 0.3); thud(b, 100, 0.08, 0.4); }, 0.2],
  loot1: [0.5, 0.4, (b) => notes(b, [72, 79], 0.08, 0.4), 0.3],
  loot2: [0.8, 0.45, (b) => notes(b, [74, 78, 81], 0.085, 0.6), 0.4],
  loot3: [1.3, 0.55, (b) => { notes(b, [69, 74, 78, 81, 86], 0.09, 0.9, 0.4); thud(b, 60, 0.3, 0.5); }, 0.5],
  loot4: [2.6, 0.75, (b) => { thud(b, 45, 0.9, 1); notes(b, [62, 69, 74, 78, 81, 86, 90], 0.12, 1.8, 0.4); metal(b, 440, 2.4, 0.2, 0.05); b.noise({ d: 2.2, a: 0.12, at: 0.6, fc: 8000, q: 2, tau: 0.7 }); }, 0.6],
  porta: [1.1, 0.5, (b, r) => { b.tone({ f: 130, f1: 90, d: 0.8, a: 0.3, wave: 'saw', fm: 3, fmr: 0.37, vib: 0.1, vibr: 11 + r() * 5, tau: 0.5, at: 0.1 }).noise({ d: 0.8, a: 0.5, at: 0.1, fc: 500, q: 2, tau: 0.4 }); thud(b, 55, 0.3, 1, 0.75); }, 0.4],
  portal: [1.4, 0.55, (b, r) => { for (let i = 0; i < 5; i++) b.tone({ t: i * 0.04, f: 180 * (i + 1), f1: 180 * (i + 1) * 2.2, d: 1.1, a: 0.3 / (i + 1) ** 0.5, at: 0.4, tau: 0.35, vib: 0.015, vibr: 7 + r() * 4 }); swish(b, 300, 5000, 1.2, 0.8); notes(b, [86, 93], 0.1, 0.6, 0.15); }, 0.6],
  contra: [1.2, 0.85, (b) => { thud(b, 55, 0.6, 1.2); metal(b, 620, 1.1, 0.9); metal(b, 930, 0.9, 0.5, 0.01); b.noise({ d: 0.2, a: 1.4, fc: 4500, mode: 'hp', tau: 0.04 }); notes(b, [81, 88, 93], 0.03, 0.8, 0.25); }, 0.45, 0.3],
  quebra: [1.6, 0.85, (b, r) => { thud(b, 40, 1.2, 1.3); b.noise({ d: 0.4, a: 1.4, fc: 3000, fc1: 300, mode: 'lp', tau: 0.08 }); for (let i = 0; i < 16; i++) b.modal(900 + r() * 4200, [[1, 0.25, 0.08], [1.41, 0.15, 0.05]], 0.02 + r() * 0.45, 1, 0.3); notes(b, [50, 57], 0.02, 1.4, 0.4); }, 0.5, 0.4],
  aviso: [0.6, 0.5, (b) => { for (const t of [0, 0.19]) { b.tone({ t, f: 587, d: 0.17, a: 0.5, wave: 'tri', tau: 0.08 }).tone({ t, f: 622, d: 0.17, a: 0.4, wave: 'tri', tau: 0.08 }); thud(b, 90, 0.1, 0.5, t); } }, 0.3, 0.6],
  monstro_morre: [0.9, 0.55, (b, r) => { growl(b, r, 140 + r() * 60, 0.55, 1); thud(b, 60, 0.25, 0.6, 0.3); b.noise({ t: 0.25, d: 0.6, a: 0.4, fc: 3500, fc1: 500, q: 1, tau: 0.18 }); }, 0.3, 0.07],
  rugido: [2.2, 0.85, (b, r) => { growl(b, r, 85 + r() * 15, 1.9, 1.4); growl(b, r, 57, 2, 0.9, 0.08); thud(b, 38, 1.2, 0.8); b.drive(1.8); }, 0.6, 1],
  agua: [0.9, 0.5, (b, r) => { b.noise({ d: 0.8, a: 1.3, at: 0.05, fc: 700, fc1: 2600, q: 0.9, tau: 0.2 }).noise({ d: 0.5, a: 0.6, fc: 400, mode: 'lp', tau: 0.12 }); for (let i = 0; i < 9; i++) b.tone({ t: 0.05 + r() * 0.5, f: 300 + r() * 600, f1: 1000 + r() * 900, d: 0.06, a: 0.18, tau: 0.025 }); }, 0.3],
  sino: [2.8, 0.5, (b) => { b.modal(392, [[0.5, 0.3, 1.2], [1, 1, 0.8], [1.19, 0.45, 0.65], [1.5, 0.3, 0.5], [2, 0.45, 0.4], [2.74, 0.22, 0.25], [3.76, 0.12, 0.15]]); }, 0.55, 0.15],
  tiro: [0.8, 0.75, (b, r) => { b.noise({ d: 0.09, a: 2.5, fc: 2500, mode: 'lp', tau: 0.018 }); thud(b, 65 + r() * 15, 0.3, 1.2); b.noise({ t: 0.03, d: 0.7, a: 0.6, fc: 900, fc1: 200, mode: 'lp', tau: 0.18 }); b.drive(2.2); }, 0.4],
  osso: [0.45, 0.5, (b, r) => { for (let i = 0; i < 7; i++) b.modal(500 + r() * 1400, [[1, 0.6, 0.018], [2.7, 0.35, 0.01]], r() * 0.28, 1, 0.08); thud(b, 90, 0.1, 0.4); }],
  negado: [0.25, 0.3, (b) => { for (const t of [0, 0.1]) b.tone({ t, f: 150, f1: 120, d: 0.08, a: 0.7, wave: 'sq', tau: 0.05 }); }, 0, 0.3],
  ui_clique: [0.07, 0.25, (b, r) => { b.tone({ f: 1100 + r() * 100, f1: 700, d: 0.05, a: 0.7, tau: 0.012 }).noise({ d: 0.02, a: 0.5, fc: 4000, tau: 0.004 }); }, 0, 0.04],
  ui_abre: [0.4, 0.3, (b) => { swish(b, 700, 3000, 0.18, 0.5); notes(b, [74, 81], 0.05, 0.3, 0.35); }, 0.15, 0.12],
  missao: [1.6, 0.55, (b) => { notes(b, [62, 69, 67], 0.16, 0.9, 0.5); notes(b, [74], 0, 0.1, 0); b.modal(mtof(74), [[1, 0.6, 0.45], [2, 0.2, 0.25]], 0.5, 1, 1.05); thud(b, 70, 0.3, 0.5); }, 0.45, 0.4],
  // ---- combate do heroi
  hit_corte: [0.25, 0.5, (b, r) => { thud(b, 100 + r() * 30, 0.14, 0.8); b.noise({ d: 0.1, a: 1.2, fc: 3200 + r() * 1200, fc1: 900, q: 1.2, tau: 0.025 }); metal(b, 1700 + r() * 600, 0.16, 0.18); }, 0.1, 0.05],
  hit_flecha: [0.18, 0.45, (b, r) => { thud(b, 130 + r() * 40, 0.1, 0.9); b.noise({ d: 0.05, a: 1.2, fc: 2200 + r() * 900, q: 2, tau: 0.01 }); }, 0.08, 0.05],
  hit_magia: [0.3, 0.45, (b, r) => { const f = 500 + r() * 300; b.tone({ f: f * 1.6, f1: f * 0.4, d: 0.2, a: 0.7, fm: 2, fmr: 2.7, tau: 0.06 }).noise({ d: 0.16, a: 0.6, fc: 4000, fc1: 1200, tau: 0.04 }); }, 0.2, 0.05],
  critico: [0.45, 0.65, (b, r) => { thud(b, 70, 0.25, 1); metal(b, 1250 + r() * 200, 0.4, 0.55); b.noise({ d: 0.07, a: 1.2, fc: 5000, mode: 'hp', tau: 0.015 }); }, 0.25, 0.08],
  dano: [0.35, 0.6, (b, r) => { thud(b, 68 + r() * 20, 0.25, 1); b.noise({ d: 0.14, a: 0.9, fc: 800, mode: 'lp', tau: 0.04 }).tone({ f: 190, f1: 120, d: 0.18, a: 0.25, wave: 'saw', tau: 0.08 }); }, 0.1, 0.12],
  // ---- habilidades
  carga: [0.8, 0.4, (b) => { b.tone({ f: 220, f1: 880, d: 0.75, a: 0.5, at: 0.6, tau: 2, fm: 1, fmr: 2 }); swish(b, 600, 5000, 0.75, 0.6); }, 0.3],
  chuva: [1.6, 0.55, (b, r) => { for (let i = 0; i < 16; i++) { const t = r() * 1.1; swish(b, 5000, 1800, 0.16, 0.5, t, 6); thud(b, 120 + r() * 60, 0.07, 0.35, t + 0.13); } }, 0.25],
  falcao: [1.1, 0.45, (b) => { for (const [t, d] of [[0, 0.45], [0.48, 0.55]]) { b.tone({ t, f: 2900, f1: 1900, d, a: 0.6, at: 0.04, tau: d * 0.6, vib: 0.03, vibr: 33, fm: 0.8, fmr: 1.01 }); b.noise({ t, d, a: 0.3, fc: 2600, q: 5, tau: d * 0.5 }); } }, 0.6],
  armadilha: [0.7, 0.5, (b, r) => { for (let i = 0; i < 5; i++) b.modal(700 + r() * 900, [[1, 0.5, 0.025], [2.3, 0.3, 0.015]], i * 0.045, 1, 0.1); metal(b, 900, 0.35, 0.5, 0.26); thud(b, 90, 0.2, 0.8, 0.26); }, 0.2],
  tempestade: [1.8, 0.6, (b, r) => { b.noise({ d: 1.75, a: 1.4, at: 0.4, fc: 350, fc1: 1500, q: 2.2, tau: 0.7 }).noise({ d: 1.75, a: 0.8, at: 0.6, fc: 1800, fc1: 500, q: 3, tau: 0.6 }); thud(b, 45, 0.9, 0.7); crackle(b, r, 0.3, 1, 14, 2500, 0.3); }, 0.4],
  despertar: [3, 0.85, (b, r) => { for (const m of [38, 50, 57, 62, 65]) for (const k of [0.997, 1.003]) b.tone({ f: mtof(m) * k, d: 2.8, a: 0.14, wave: 'saw', at: 0.9, tau: 1.2, vib: 0.005 }); swish(b, 200, 6000, 1.1, 1.2, 0, 1.4); thud(b, 36, 1.8, 1.6, 0.9); b.noise({ t: 0.9, d: 1.8, a: 1, fc: 3000, fc1: 100, mode: 'lp', tau: 0.45 }); metal(b, 310 + r() * 20, 1.8, 0.35, 0.9); b.drive(1.5); }, 0.55],
  escudo: [0.9, 0.55, (b) => { metal(b, 290, 0.8, 0.7); thud(b, 70, 0.3, 1); b.tone({ f: 145, d: 0.7, a: 0.3, wave: 'tri', at: 0.05, tau: 0.3, vib: 0.01 }); }, 0.3],
  giro: [1.3, 0.55, (b, r) => { for (let i = 0; i < 4; i++) { swish(b, 600 + r() * 200, 3200, 0.34, 1.1, i * 0.27, 2); metal(b, 2100, 0.15, 0.08, i * 0.27 + 0.14); } }, 0.2],
  salto: [0.6, 0.5, (b) => { swish(b, 250, 1900, 0.5, 1.3, 0, 1.5); b.tone({ f: 130, f1: 300, d: 0.45, a: 0.25, wave: 'tri', at: 0.2, tau: 0.3 }); }],
  corrente: [0.9, 0.55, (b, r) => { for (let i = 0; i < 14; i++) metal(b, 1300 + r() * 1800, 0.12, 0.35, i * 0.042 + r() * 0.02); swish(b, 500, 2500, 0.5, 0.5); thud(b, 65, 0.25, 0.9, 0.62); }, 0.2],
  meteoro: [1.4, 0.6, (b, r) => { for (let i = 0; i < 4; i++) b.tone({ t: i * 0.2, f: 2400 - r() * 600, f1: 260, d: 0.55, a: 0.22, at: 0.1, tau: 0.5 }); swish(b, 3500, 300, 1.1, 0.8); thud(b, 46, 0.7, 1.2, 0.65); b.noise({ t: 0.65, d: 0.7, a: 0.9, fc: 1800, fc1: 100, mode: 'lp', tau: 0.18 }); }, 0.45],
  teleporte: [0.6, 0.5, (b) => { b.tone({ f: 300, f1: 2400, d: 0.2, a: 0.5, fm: 1.5, fmr: 1.5, tau: 0.2 }).tone({ t: 0.22, f: 2000, f1: 260, d: 0.3, a: 0.45, tau: 0.12 }); swish(b, 800, 4800, 0.5, 0.6); }, 0.4],
  // ---- eventos
  forja_ok: [1.5, 0.65, (b) => { for (const t of [0, 0.17, 0.34]) metal(b, 780, 0.25, 0.5, t); notes(b, [74, 81, 86, 90], 0.08, 0.8, 0.4); }, 0.4],
  forja_falha: [1, 0.55, (b) => { metal(b, 780, 0.25, 0.5); metal(b, 510, 0.5, 0.6, 0.17); b.tone({ t: 0.3, f: 220, f1: 110, d: 0.55, a: 0.5, wave: 'tri', tau: 0.25 }); }, 0.3],
  reliquia: [3.2, 0.75, (b) => { notes(b, [50, 62, 69, 74, 78, 81], 0.18, 2.2, 0.4); thud(b, 42, 1.4, 0.8); for (const m of [62, 69, 78]) b.tone({ t: 0.9, f: mtof(m), d: 2.2, a: 0.14, at: 0.5, tau: 1, vib: 0.008 }); b.noise({ t: 0.3, d: 2.6, a: 0.1, at: 1, fc: 8000, q: 2, tau: 0.8 }); }, 0.7],
  // ---- ambiente
  gaivota: [1.3, 0.28, (b, r) => { let t = 0; const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const d = 0.16 + r() * 0.14, f = 1100 + r() * 250; b.tone({ t, f, f1: f * 1.45, d: d * 0.4, a: 0.6, tau: d, fm: 1.2, fmr: 2.01 }).tone({ t: t + d * 0.4, f: f * 1.45, f1: f * 0.9, d: d * 0.8, a: 0.55, tau: d * 0.5, fm: 1.2, fmr: 2.01 }); t += d * 1.35; } }, 0.45],
  sino_longe: [3.6, 0.3, (b, r) => { const f = [294, 330, 392][Math.floor(r() * 3)]; for (const t of [0, 1.1]) b.modal(f, [[0.5, 0.3, 1], [1, 1, 0.7], [1.19, 0.4, 0.55], [2, 0.3, 0.3]], t, 0.6, 2.5); }, 0.9],
};
/** lacos de ambiente (mar, vento, cigarras): 8 s, emendados */
export function ambient(sr: number, kind: 'mar' | 'vento' | 'cigarra'): Buf {
  const dur = 9, b = new Buf(sr, dur, kind.length * 77);
  if (kind === 'mar') for (let i = 0; i < 3; i++) { const t = i * 3 + 0.1 * i; b.noise({ t, d: Math.min(3.4, dur - t), a: 1, at: 1.3, fc: 260, fc1: 1500, q: 0.6, mode: 'lp', tau: 0.8 }).noise({ t: t + 1, d: Math.min(2.3, dur - t - 1), a: 0.18, at: 0.3, fc: 3500, q: 0.7, tau: 0.6 }); }
  if (kind === 'mar') b.noise({ d: dur, a: 0.14, at: 0.01, fc: 500, mode: 'lp', tau: 1e9 });
  if (kind === 'vento') b.noise({ d: dur, a: 0.6, at: 0.01, fc: 380, q: 0.9, tau: 1e9 }).noise({ t: 1, d: 4, a: 0.5, at: 2, fc: 500, fc1: 900, q: 3, tau: 1 }).noise({ t: 5, d: 3.5, a: 0.4, at: 1.8, fc: 800, fc1: 400, q: 3, tau: 1 });
  if (kind === 'cigarra') { b.noise({ d: dur, a: 1, at: 0.01, fc: 5200, q: 9, tau: 1e9 }); for (let i = 0; i < b.d.length; i++) { const t = i / sr, sw = 0.45 + 0.55 * Math.max(0, Math.sin((TAU * 2 * t) / dur)) ** 2; b.d[i] *= sw * (0.55 + 0.45 * Math.sin(TAU * 68 * t)); } }
  // emenda: cruza o fim com o comeco
  const x = Math.floor(sr), n = b.d.length - x, d = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = i / x; d[i] = i < x ? b.d[i] * Math.sqrt(k) + b.d[n + i] * Math.sqrt(1 - k) : b.d[i]; }
  let m = 0, mean = 0; for (const v of d) mean += v / n; for (let i = 0; i < n; i++) { d[i] -= mean; m = Math.max(m, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] *= 0.8 / m;
  b.d = d; return b;
}

/** uma variacao (v = 0, 1, 2) de um efeito, ja com o volume acertado */
export function receita(sr: number, id: string, v: number): Buf { const [d, peak, fn] = SFX[id], x = new Buf(sr, d, v * 101 + id.length * 13 + id.charCodeAt(0)); fn(x, x.r); return x.finish(peak); }

export class Sfx {
  private cache = new Map<string, AudioBuffer>(); private live: { id: string; end: number }[] = []; private last: Record<string, number> = {};
  constructor(private ctx: BaseAudioContext, private out: AudioNode, private rev: AudioNode) {}
  buffer(id: string, v: number) {
    const key = id + v; let b = this.cache.get(key); if (b) return b;
    b = receita(this.ctx.sampleRate, id, v).toBuffer(this.ctx); this.cache.set(key, b); return b;
  }
  /** recebe um efeito pronto do gera.worker */
  poe(id: string, v: number, d: Float32Array, sr: number) { const b = this.ctx.createBuffer(1, d.length, sr); b.copyToChannel(d as any, 0); this.cache.set(id + v, b); }
  /** variacao sorteada, de preferencia uma que ja esteja pronta */
  private sorteia(id: string) { const v = Math.floor(Math.random() * 3); for (let i = 0; i < 3; i++) if (this.cache.has(id + ((v + i) % 3))) return (v + i) % 3; return v; }
  /** vol e pan ja calculados pela posicao; devolve false se foi descartado */
  play(id: string, vol = 1, pan = 0, pitch = 1, at = this.ctx.currentTime) {
    const def = SFX[id]; if (!def || vol < 0.02) return false;
    if (at - (this.last[id] ?? -9) < (def[4] ?? 0.07)) return false;
    this.live = this.live.filter((l) => l.end > at); if (this.live.length >= 24 || this.live.filter((l) => l.id === id).length >= 4) return false;
    this.last[id] = at;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.buffer(id, this.sorteia(id));
    const rate = pitch * (id.startsWith('loot') || id === 'nivel' || id === 'missao' || id === 'reliquia' ? 1 : 0.94 + Math.random() * 0.12);
    s.playbackRate.value = rate; g.gain.value = vol; p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(g); g.connect(p); p.connect(this.out);
    const send = def[3] ?? 0.12; if (send > 0) { const w = c.createGain(); w.gain.value = send; p.connect(w); w.connect(this.rev); }
    s.start(at); this.live.push({ id, end: at + s.buffer.duration / rate }); return true;
  }
}
