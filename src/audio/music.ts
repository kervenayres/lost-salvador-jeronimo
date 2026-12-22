/** Musica generativa em camadas. Composicoes originais; o "Tema da Arca" (MOTIF) reaparece em cada zona no modo dela. */
import { Inst, SUSTAIN, hasSample, sample } from './inst';
import type { Mixer } from './mixer';
import { rng } from './dsp';

/** [grau da escala, tempo de inicio em batidas, duracao]; 4 compassos de 4 */
type Note = [number, number, number];
const MOTIF: Note[] = [
  [0, 0, 1.5], [4, 1.5, 0.5], [3, 2, 1], [2, 3, 1],
  [1, 4, 1.5], [2, 5.5, 0.5], [0, 6, 2],
  [0, 8, 1], [2, 9, 1], [4, 10, 1], [6, 11, 1],
  [5, 12, 1.5], [4, 13.5, 0.5], [4, 14, 2],
];
/** resposta do tema, que fecha na tonica */
const ANSWER: Note[] = [[7, 0, 2], [6, 2, 1], [4, 3, 1], [5, 4, 2], [3, 6, 2], [4, 8, 1.5], [3, 9.5, 0.5], [2, 10, 1], [1, 11, 1], [0, 12, 4]];
const MODES: Record<string, number[]> = { locrio: [0, 1, 3, 5, 6, 8, 10], eolio: [0, 2, 3, 5, 7, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10], dorico: [0, 2, 3, 5, 7, 9, 10], frigio: [0, 1, 3, 5, 7, 8, 10], lidio: [0, 2, 4, 6, 7, 9, 11], harm: [0, 2, 3, 5, 7, 8, 11] };

interface Bar { n: number; chord: number; section: number; inSec: number; heat: number; r: () => number }
interface Play { (inst: Inst, deg: number, beat: number, dur: number, vel: number, o?: { pan?: number; wet?: number; oct?: number }): void; hit(inst: Inst, beat: number, vel: number, o?: { pan?: number; wet?: number; midi?: number; rate?: number }): void }
interface Theme { bpm: number; beats: number; root: number; mode: string; prog: number[]; gain: number; compose(p: Play, b: Bar): void; combat?: boolean }

/** toca as notas do motivo que caem neste compasso (do ciclo de 4) */
function melody(p: Play, b: Bar, m: Note[], inst: Inst, oct: number, vel: number, o: { pan?: number; wet?: number } = {}, stretch = 1) {
  const len = b.n % (4 * stretch), from = len * 4;
  for (const [d, at, du] of m) { const t = at * stretch; if (t >= from && t < from + 4) p(inst, d, t - from, du * stretch * 0.98, vel, { ...o, oct }); }
}
const chordTones = (c: number) => [c, c + 2, c + 4];
/** acorde sustentado (cordas ou coro) */
function padChord(p: Play, b: Bar, inst: Inst, oct: number, vel: number, beats = 4) { chordTones(b.chord).forEach((d, i) => p(inst, d, 0, beats, vel, { oct, pan: (i - 1) * 0.35, wet: 0.45 })); }
function arp(p: Play, b: Bar, pat: number[], step: number, oct: number, vel: number, inst: Inst = 'viola', pan = -0.3) {
  const c = b.chord, t = [c, c + 2, c + 4, c + 7, c + 9, c + 11];
  pat.forEach((k, i) => { if (k >= 0) p(inst, t[k], i * step, step * 2.5, vel * (i % 4 === 0 ? 1.15 : 0.85 + b.r() * 0.15), { oct, pan: pan + (b.r() - 0.5) * 0.2, wet: 0.22 }); });
}
/** toque de berimbau: C chiado, s solto, p preso, + caxixi */
function berimbau(p: Play, b: Bar, pat: string, vel: number, midi: number) {
  const step = 4 / pat.length;
  [...pat].forEach((c, i) => {
    const t = i * step, o = { pan: 0.35, wet: 0.2 };
    if (c === 'c') p.hit('chiado', t, vel * 0.55, { ...o, midi });
    else if (c === 's') p.hit('berimbau', t, vel, { ...o, midi });
    else if (c === 'p') p.hit('preso', t, vel * 0.9, { ...o, midi: midi + 2 });
    if (c === 's' || c === 'p') p.hit('caxixi', t + step * 0.5, vel * 0.3, { pan: 0.45 });
  });
}
function drums(p: Play, inst: Inst, pat: string, vel: number, pan = 0, wet = 0.18, midi = 60) {
  const step = 4 / pat.length; [...pat].forEach((c, i) => { if (c !== '.') p.hit(inst, i * step, vel * (c === 'X' ? 1 : c === 'x' ? 0.65 : 0.35), { pan, wet, midi }); });
}

/** Tudo escuro: tom menor, frigio ou locrio, grave na frente, andamento lento, sinos, coro baixo e tambor de guerra. Nada de ritmo de festa. */
/** chao do tema: nota grave parada, com a segunda menor roçando por cima de vez em quando */
function chao(p: Play, b: Bar, vel: number, atrito = true) {
  p('cordas', b.chord, 0, 4.4, vel, { oct: -2, wet: 0.35 }); p('cordas', b.chord + 4, 0, 4.4, vel * 0.55, { oct: -2, pan: 0.35, wet: 0.4 }); p('baixo', b.chord, 0, 4, vel * 1.7, { oct: -2 });
  if (atrito && b.inSec % 4 === 3) p('cordas', b.chord + 1, 1, 3, vel * 0.3, { oct: 0, pan: -0.5, wet: 0.7 });
}
/** coro de homens, bem baixo */
const lamento = (p: Play, b: Bar, vel: number) => { p('coro', b.chord, 0, 4.2, vel, { oct: -1, pan: -0.3, wet: 0.7 }); p('coro', b.chord + 2, 0, 4.2, vel * 0.7, { oct: -1, pan: 0.35, wet: 0.7 }); p('coro', b.chord + 4, 0, 4.2, vel * 0.6, { oct: -1, wet: 0.8 }); };
/** coisas longe: ferro arrastado, trovao, vozes */
function longe(p: Play, b: Bar, k: number) {
  const pan = b.r() * 1.4 - 0.7; if (b.inSec === 2) p.hit('trovao', 0, 0.34 * k, { pan, wet: 0.5 }); if (b.inSec === 5 && b.r() < 0.8) p.hit('ferro', 1, 0.13 * k, { pan: -pan, midi: 45, wet: 0.8 }); if (b.inSec === 7 && b.r() < 0.7) p.hit('sussurro', 0, 0.12 * k, { pan, wet: 0.8 });
}
const tema = (b: Bar) => (b.inSec < 4 ? MOTIF : ANSWER);

export const THEMES: Record<string, Theme> = {
  titulo: {
    bpm: 54, beats: 4, root: 50, mode: 'harm', prog: [0, 0, 5, 0, 3, 1, 4, 0], gain: 1, compose(p, b) {
      const s = b.section % 4; chao(p, b, 0.24); longe(p, b, 1);
      if (b.inSec % 4 === 0) p('sino', 0, 0, 4, 0.24, { oct: 0, pan: -0.3, wet: 0.8 }); if (b.inSec % 2 === 0) p.hit('taiko', 0, 0.34, { wet: 0.5 });
      if (s >= 1) lamento(p, b, 0.2);
      if (s === 1) melody(p, b, tema(b), 'cordas', 0, 0.2, { pan: 0.2, wet: 0.6 });
      if (s >= 2) { melody(p, b, tema(b), 'trompa', -1, 0.34, { pan: -0.15, wet: 0.55 }); drums(p, 'taiko', 'X.....x.', 0.42, 0, 0.45); }
      if (s === 3) { melody(p, b, tema(b), 'coro', 0, 0.26, { wet: 0.7 }); if (b.inSec === 7) p.hit('prato', 1.4, 0.16, { wet: 0.6 }); }
    },
  },
  barra: {
    bpm: 58, beats: 4, root: 50, mode: 'frigio', prog: [0, 0, 1, 0, 5, 3, 1, 0], gain: 1, combat: true, compose(p, b) {
      const s = b.section % 3; chao(p, b, 0.22); longe(p, b, 0.9);
      if (b.inSec % 2 === 0) berimbau(p, b, 'c.....s...p.....', 0.2, 38); // um berimbau so, grave e distante
      if (s === 0 && b.inSec % 4 === 1) p('piano', b.chord + 7, 2, 3, 0.15, { oct: -1, pan: 0.4, wet: 0.8 });
      if (s >= 1) lamento(p, b, 0.15); if (s === 1) melody(p, b, tema(b), 'piano', -1, 0.27, { pan: 0.15, wet: 0.7 }); if (s === 2) melody(p, b, tema(b), 'cordas', 0, 0.17, { pan: 0.25, wet: 0.6 });
    },
  },
  vitoria: {
    bpm: 52, beats: 4, root: 47, mode: 'harm', prog: [0, 3, 0, 5, 1, 0, 4, 0], gain: 1, combat: true, compose(p, b) {
      const s = b.section % 3; chao(p, b, 0.2); longe(p, b, 1);
      [0, 2, 4, 2].forEach((d, i) => p('piano', b.chord + d, i, 1.6, 0.13, { oct: 0, pan: i % 2 ? 0.45 : -0.45, wet: 0.75 })); // caixinha de musica quebrada
      if (b.inSec % 4 === 3) p('piano', b.chord + 8, 3.5, 1, 0.1, { oct: 1, wet: 0.9 });
      if (s === 1) lamento(p, b, 0.17); if (s === 2) melody(p, b, tema(b), 'coro', 0, 0.2, { wet: 0.8 });
    },
  },
  centro: {
    bpm: 56, beats: 4, root: 48, mode: 'harm', prog: [0, 0, 3, 0, 5, 1, 4, 0], gain: 1, combat: true, compose(p, b) {
      const s = b.section % 3; chao(p, b, 0.24); longe(p, b, 0.7);
      if (b.inSec % 2 === 0) p('sino', 0, 0, 4, 0.27, { oct: 0, pan: -0.35, wet: 0.85 }); if (b.inSec % 4 === 3) p('sino', 1, 2, 4, 0.13, { oct: 0, pan: 0.45, wet: 0.85 }); // sinos de igreja a finados
      drums(p, 'taiko', 'X.......', 0.3, 0, 0.5); lamento(p, b, s === 0 ? 0.13 : 0.2);
      if (s === 1) melody(p, b, tema(b), 'trompa', -1, 0.3, { pan: -0.1, wet: 0.6 }); if (s === 2) melody(p, b, tema(b), 'coro', 0, 0.24, { wet: 0.75 });
    },
  },
  comercio: {
    bpm: 62, beats: 4, root: 45, mode: 'frigio', prog: [0, 0, 1, 0, 3, 1, 5, 0], gain: 1, combat: true, compose(p, b) {
      const s = b.section % 3; chao(p, b, 0.23); longe(p, b, 1.1);
      p.hit('taiko', 0, 0.28, { wet: 0.4 }); p.hit('ferro', 2, 0.07, { midi: 57, pan: 0.5, wet: 0.7 }); // casco batendo no cais
      for (let i = 0; i < 4; i++) p('viola', b.chord + (i === 3 ? 1 : 0), i + 0.5, 0.5, 0.12, { oct: -1, pan: -0.35, wet: 0.4 });
      if (s === 1) melody(p, b, tema(b), 'trompa', 0, 0.22, { pan: 0.15, wet: 0.6 }); if (s === 2) { lamento(p, b, 0.18); melody(p, b, tema(b), 'cordas', 0, 0.16, { pan: 0.3, wet: 0.6 }); }
    },
  },
  dique: {
    bpm: 48, beats: 4, root: 49, mode: 'locrio', prog: [0, 0, 1, 4, 0, 3, 1, 0], gain: 1.15, combat: true, compose(p, b) {
      const s = b.section % 3; chao(p, b, 0.2); longe(p, b, 0.9); lamento(p, b, 0.12);
      for (let i = 0; i < 8; i++) if (b.r() < 0.3) { const d = b.chord + [0, 1, 4, 7, 8][Math.floor(b.r() * 5)], pan = b.r() * 1.4 - 0.7; p('piano', d, i * 0.5, 1.5, 0.14, { oct: 0, pan, wet: 0.8 }); p('piano', d, i * 0.5 + 0.75, 1, 0.06, { oct: 0, pan: -pan, wet: 0.95 }); } // gotas no escuro
      if (s === 1) melody(p, b, MOTIF, 'coro', 0, 0.17, { wet: 0.85 }, 2); if (s === 2 && b.inSec % 4 === 0) p('sino', 4, 0, 4, 0.2, { oct: -1, wet: 0.9 });
    },
  },
  itapagipe: {
    bpm: 60, beats: 4, root: 46, mode: 'harm', prog: [0, 5, 0, 1, 3, 0, 4, 0], gain: 1, combat: true, compose(p, b) {
      const s = b.section % 3; chao(p, b, 0.24); longe(p, b, 0.9); lamento(p, b, 0.2); drums(p, 'taiko', 'X.....x.', 0.36, 0, 0.45);
      if (b.inSec % 4 === 0) p('sino', 0, 0, 4, 0.22, { oct: 0, pan: 0.3, wet: 0.85 });
      if (s === 0) melody(p, b, tema(b), 'trompa', 0, 0.24, { wet: 0.6 }); if (s >= 1) melody(p, b, tema(b), 'coro', 0, 0.28, { wet: 0.7 }); if (s === 2) melody(p, b, tema(b), 'cordas', 0, 0.16, { pan: -0.3, wet: 0.5 });
      if (b.inSec === 0) p.hit('tamtam', 0, 0.13, { wet: 0.6 });
    },
  },
  chefe: {
    bpm: 116, beats: 4, root: 45, mode: 'frigio', prog: [0, 0, 1, 0, 0, 5, 1, 4], gain: 0.9, compose(p, b) {
      const h = b.heat, c = b.chord + (h === 2 ? 1 : 0), m = tema(b); // fase final sobe de tom
      for (let i = 0; i < 8; i++) p('cordas', i % 8 === 7 ? c + 1 : i % 4 === 2 ? c + 4 : c, i * 0.5, 0.22, i % 2 ? 0.2 : 0.32, { oct: -1, pan: -0.25, wet: 0.2 });
      p('cordas', c, 0, 4, 0.24, { oct: -2 }); p('baixo', c, 0, 1.6, 0.5, { oct: -2 }); p('baixo', c, 2, 1.6, 0.42, { oct: -2 });
      drums(p, 'taiko', h ? 'X...X.x.X...X.xX' : 'X.....x.X.......', 0.44, 0, 0.25); drums(p, 'rum', h ? 'x.x.X.x.x.x.X.xx' : '....X.......X.x.', 0.3, -0.3); drums(p, 'surdo', 'X.......X.......', 0.28); if (h) drums(p, 'rumpi', '..x...xx..x..xXx', 0.2, 0.35);
      lamento(p, { ...b, chord: c }, 0.24); if (b.inSec % 2 === 0) { p('coro', c + 7, 0, 1.4, 0.28, { wet: 0.55 }); p('coro', c + 8, 2, 1.4, 0.2, { wet: 0.55, pan: 0.35 }); }
      if (b.section % 2 === 1 || h > 0) melody(p, b, m, 'trompa', -1, 0.4, { wet: 0.4 }); if (h === 2) melody(p, b, m, 'coro', 0, 0.3, { wet: 0.5 });
      if (b.inSec % 4 === 0) p('sino', c, 0, 4, 0.16, { oct: 0, wet: 0.6 }); if (b.inSec === 7) { p.hit('prato', 2.3, 0.2, { rate: 1.5 }); p.hit('trovao', 0, 0.3, { wet: 0.4 }); }
    },
  },
};

/** um tema tocando: proprio ganho (para cruzar sem corte), relogio de compassos e camada de combate */
class Deck {
  out: GainNode; wet: GainNode; fight: GainNode; fightWet: GainNode; private next: number; private n = 0; private r = rng(1549); private pans = new Map<string, GainNode>(); stopped = 0;
  /** amostras que o tema vai usar (ensaio mudo das primeiras secoes), para gerar aos poucos */
  needs(): [Inst, number][] {
    const th = this.th, sc = MODES[th.mode], seen = new Map<string, [Inst, number]>(), r = rng(7);
    const add = (inst: Inst, midi: number) => { if (!hasSample(this.mx.ctx, inst, midi)) seen.set(inst + midi, [inst, midi]); };
    const p = ((inst, d, _b, _du, _v, o = {}) => add(inst, th.root + 12 * ((o.oct ?? 0) + Math.floor(d / 7)) + sc[((d % 7) + 7) % 7])) as Play;
    p.hit = (inst, _b, _v, o = {}) => add(inst, o.midi ?? 60);
    for (let n = 0; n < 32; n++) th.compose(p, { n, chord: th.prog[n % th.prog.length], section: Math.floor(n / 8), inSec: n % 8, heat: 0, r });
    if (th.combat) { for (const i of ['surdo', 'rumpi', 'rum', 'taiko'] as Inst[]) add(i, 60); p('cordas', 0, 0, 1, 1, { oct: -1 }); p('cordas', 1, 0, 1, 1, { oct: -1 }); p('trompa', 0, 0, 1, 1, { oct: -1 }); }
    return [...seen.values()];
  }
  constructor(private mx: Mixer, readonly id: string, private th: Theme, at: number, fadeIn: number) {
    const c = mx.ctx; this.out = c.createGain(); this.wet = c.createGain(); this.fight = c.createGain(); this.fightWet = c.createGain(); this.next = at + 0.08;
    for (const g of [this.out, this.wet]) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(th.gain, at + fadeIn); }
    this.fight.gain.value = 0; this.fightWet.gain.value = 0; this.out.connect(mx.music); this.wet.connect(mx.musicRev); this.fight.connect(this.out); this.fightWet.connect(this.wet);
  }
  /** pista por panorama e quantidade de reverb, reaproveitada */
  private lane(pan: number, wet: number, fight: boolean) {
    const p = Math.round(pan * 5) / 5, w = Math.round(wet * 5) / 5, key = `${p}/${w}/${fight}`; let g = this.pans.get(key); if (g) return g;
    const c = this.mx.ctx, sp = c.createStereoPanner(), send = c.createGain(); g = c.createGain(); sp.pan.value = p; send.gain.value = w;
    g.connect(sp); sp.connect(fight ? this.fight : this.out); sp.connect(send); send.connect(fight ? this.fightWet : this.wet); this.pans.set(key, g); return g;
  }
  private voice(inst: Inst, midi: number, t: number, dur: number, vel: number, pan: number, wet: number, fight: boolean, rate = 1) {
    const c = this.mx.ctx, buf = sample(c, inst, midi), s = c.createBufferSource(), g = c.createGain(), sus = SUSTAIN[inst]; s.buffer = buf; s.playbackRate.value = rate;
    t = Math.max(t, c.currentTime);
    if (sus) {
      const at = Math.min(sus.at, dur * 0.5); s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + at); g.gain.setValueAtTime(vel, t + Math.max(at, dur)); g.gain.linearRampToValueAtTime(0, t + Math.max(at, dur) + sus.rel);
      s.start(t, (midi % 7) * 0.37); s.stop(t + Math.max(at, dur) + sus.rel + 0.02);
    } else { g.gain.setValueAtTime(vel, t); s.start(t); }
    s.connect(g); g.connect(this.lane(pan, wet, fight));
  }
  private player(t0: number, fight: boolean): Play {
    const th = this.th, spb = 60 / th.bpm, sc = MODES[th.mode];
    const pitch = (d: number, oct: number) => th.root + 12 * (oct + Math.floor(d / 7)) + sc[((d % 7) + 7) % 7];
    const jit = () => (this.r() - 0.5) * 0.008;
    const p = ((inst, deg, beat, dur, vel, o = {}) => this.voice(inst, pitch(deg, o.oct ?? 0), t0 + beat * spb + jit(), dur * spb, vel * (0.93 + this.r() * 0.14), o.pan ?? 0, o.wet ?? 0.25, fight)) as Play;
    p.hit = (inst, beat, vel, o = {}) => this.voice(inst, o.midi ?? 60, t0 + beat * spb + jit(), 1, vel * (0.9 + this.r() * 0.2), o.pan ?? 0, o.wet ?? 0.18, fight, (o.rate ?? 1) * (0.99 + this.r() * 0.02));
    return p;
  }
  /** agenda tudo que comeca antes de `until` (um tempo por vez, para o combate entrar rapido) */
  private queue: { t: number; fn: () => void }[] = [];
  schedule(until: number, heat: number, fighting: boolean) {
    const th = this.th, spb = 60 / th.bpm;
    while (this.next < until) {
      const n = this.n++, b: Bar = { n, chord: th.prog[n % th.prog.length], section: Math.floor(n / 8), inSec: n % 8, heat, r: this.r };
      th.compose(this.player(this.next, false), b); this.next += th.beats * spb;
      if (th.combat) for (let q = 0; q < th.beats; q++) { // percussao de combate, decidida a cada tempo
        const bar = this.next - th.beats * spb, t = bar + q * spb;
        this.queue.push({ t, fn: () => this.combatBeat(this.player(bar, true), q, n) });
      }
    }
    while (this.queue.length && this.queue[0].t < until) { const e = this.queue.shift()!; if (fighting) e.fn(); }
  }
  private combatBeat(p: Play, q: number, n: number) {
    const at = (pat: string, inst: Inst, vel: number, pan: number) => { for (let i = 0; i < 4; i++) { const c = pat[q * 4 + i]; if (c !== '.') p.hit(inst, q + i / 4, vel * (c === 'X' ? 1 : 0.6), { pan }); } };
    at('X.....x.X.......', 'taiko', 0.42, 0); at('....x.......x.x.', 'rum', 0.3, -0.3); at('x..x..x...x..x..', 'surdo', 0.2, 0.25); if (q % 2 === 0) p('cordas', 0, q, 0.3, 0.26, { oct: -1, pan: -0.2 }); p('cordas', q === 3 ? 1 : 0, q + 0.5, 0.25, 0.18, { oct: -1, pan: 0.2 });
    if (n % 4 === 3) at('........x.x.xxXX', 'rumpi', 0.22, 0.4); if (n % 4 === 0 && q === 0) p('trompa', 0, 0, 2.5, 0.24, { oct: -1, wet: 0.5 });
  }
  setFight(on: boolean) { const t = this.mx.ctx.currentTime; for (const g of [this.fight, this.fightWet]) g.gain.setTargetAtTime(on ? 1 : 0, t, on ? 0.12 : 0.8); }
  stop(fade: number) {
    const t = this.mx.ctx.currentTime; this.stopped = t + fade + 3.5;
    for (const g of [this.out, this.wet]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); }
  }
  dispose() { this.out.disconnect(); this.wet.disconnect(); this.fight.disconnect(); this.fightWet.disconnect(); }
}

export class Music {
  private deck: Deck | null = null; private old: Deck[] = []; private fightOn = false; private hold = 0; private duckBus: GainNode; private duckRev: GainNode; private mx: Mixer;
  heat = 0;
  constructor(base: Mixer) {
    const c = base.ctx; this.duckBus = c.createGain(); this.duckRev = c.createGain(); this.duckBus.connect(base.music); this.duckRev.connect(base.musicRev);
    this.mx = { ...base, music: this.duckBus, musicRev: this.duckRev }; this.stingMix = base;
  }
  private stingMix: Mixer;
  get current() { return this.deck?.id ?? ''; }
  private warm: [Inst, number][] = [];
  /** gera amostras pendentes dentro de um orcamento de tempo (sem travar o quadro) */
  private prepare(ms: number) { const t0 = performance.now(); while (this.warm.length && performance.now() - t0 < ms) { const [i, m] = this.warm.shift()!; sample(this.mx.ctx, i, m); } }
  play(id: string, fade = 2.5) {
    const key = THEMES[id] ? id : 'chefe'; if (this.deck?.id === key) return; const t = this.mx.ctx.currentTime;
    if (this.deck) { this.deck.stop(fade); this.old.push(this.deck); }
    // comeca um pouco depois, enquanto as primeiras amostras ficam prontas
    this.deck = new Deck(this.mx, key, THEMES[key], t + (this.deck ? 0.9 : 0.3), this.deck ? fade * 0.7 : 1.2); this.warm = this.deck.needs(); this.fightOn = false;
  }
  /** chamar periodicamente */
  tick(lookahead: number, fighting: boolean) {
    const t = this.mx.ctx.currentTime, d = this.deck; if (!d) return;
    this.prepare(12);
    if (fighting) this.hold = t + 1.5; const on = t < this.hold;
    if (on !== this.fightOn) { this.fightOn = on; d.setFight(on); }
    d.schedule(t + lookahead, this.heat, on);
    this.old = this.old.filter((o) => { if (t < o.stopped) return true; o.dispose(); return false; });
  }
  private duck(level: number, back: number) {
    const t = this.mx.ctx.currentTime;
    for (const g of [this.duckBus, this.duckRev]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(level, t + 0.4); if (back) { g.gain.setValueAtTime(level, t + back); g.gain.linearRampToValueAtTime(1, t + back + 2.5); } }
  }
  restore() { this.duck(1, 0); }
  /** frase curta por cima do tema: 'triunfo' ou 'morte' */
  sting(kind: 'triunfo' | 'morte') {
    const c = this.mx.ctx, t = c.currentTime + 0.15, m = this.stingMix, wet = c.createGain(); wet.gain.value = 0.5; wet.connect(m.musicRev);
    const n = (inst: Inst, midi: number, at: number, dur: number, vel: number) => {
      const s = c.createBufferSource(), g = c.createGain(), sus = SUSTAIN[inst]; s.buffer = sample(c, inst, midi); s.connect(g); g.connect(m.music); g.connect(wet);
      if (sus) { s.loop = true; g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(vel, t + at + Math.min(sus.at, 0.12)); g.gain.setValueAtTime(vel, t + at + dur); g.gain.linearRampToValueAtTime(0, t + at + dur + sus.rel); s.start(t + at); s.stop(t + at + dur + sus.rel + 0.05); }
      else { g.gain.value = vel; s.start(t + at); }
    };
    if (kind === 'triunfo') { // cabeca do tema em re menor
      this.duck(0.08, 6);
      [[50, 0, 0.6], [57, 0.6, 0.2], [56, 0.8, 0.4], [53, 1.2, 0.4], [57, 1.6, 0.4], [62, 2, 2.6]].forEach(([p, a, d]) => { n('trompa', p, a, d, 0.34); n('sino', p + 12, a, d, 0.12); });
      for (const p of [38, 50, 57, 53]) n('coro', p, 2, 2.8, 0.26); for (const p of [38, 50, 57]) n('cordas', p, 0, 4.8, 0.2);
      n('surdo', 60, 0, 1, 0.5); n('surdo', 60, 2, 1, 0.6); n('tamtam', 60, 2, 1, 0.3); for (let i = 0; i < 6; i++) n('rumpi', 60, 1.55 + i * 0.075, 1, 0.2 + i * 0.04);
    } else { // lamento
      this.duck(0.1, 0);
      [[69, 0, 1], [67, 1.1, 0.8], [65, 2, 0.8], [64, 2.9, 1], [62, 4, 2.5]].forEach(([p, a, d]) => n('coro', p, a, d, 0.3));
      for (const p of [38, 45, 53]) n('cordas', p, 0, 6, 0.22); n('sino', 50, 0, 3, 0.3); n('sino', 50, 3, 3, 0.2); n('surdo', 60, 0, 1, 0.55); n('berimbau', 50, 4.2, 1, 0.3);
    }
  }
}
