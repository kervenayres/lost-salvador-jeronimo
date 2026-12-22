/** Audio do jogo, 100% sintetizado em WebAudio. So liga depois de um gesto do jogador; em ?bot=1 fica mudo. */
import type { Game } from '../game/game';
import type { SkillDef } from '../core/types';
import { ZONES } from '../game/zones';
import { makeMixer, type Mixer } from './mixer';
import { Music } from './music';
import { SFX, Sfx, ambient } from './sfx';

/** som da habilidade a partir do icone (cada classe tem icones proprios) */
const CAST: Record<string, [string, number?]> = {
  espada: ['corte', 0.9], corte: ['corte', 0.7], escudo: ['escudo'], giro: ['giro'], salto: ['salto'], grito: ['grito_guerra'], terra: ['pesado', 0.85], corrente: ['corrente'],
  flecha: ['arco'], mira: ['carga'], vento: ['esquiva', 0.75], arco: ['arco', 0.8], chuva: ['chuva'], falcao: ['falcao'], armadilha: ['armadilha'], tempestade: ['tempestade'], olho: ['despertar', 1.25],
  orbe: ['arcano', 1.5], fogo: ['fogo'], gelo: ['gelo'], raio: ['raio'], teleporte: ['teleporte'], meteoro: ['meteoro'], arcano: ['arcano', 0.6], sol: ['despertar', 0.85], explosao: ['despertar'],
};
export function install(game: Game, opts: { music: number; sfx: number }) {
  let mv = opts.music, sv = opts.sfx;
  let ctx: AudioContext | null = null, mixer: Mixer, music: Music, sfx: Sfx, timer = 0;
  const bot = new URLSearchParams(location.search).get('bot') === '1';
  let zoneMusic = 'barra', inGame = false, override = '', dead = false, step = 0, lx = 0, lz = 0, lt = 0, ambT = 0, nextGull = 4, nextBell = 8;
  const amb: Record<string, GainNode> = {};

  const want = () => (game.boss?.active ? (game.boss.def?.music ?? 'chefe') : override || (inGame ? zoneMusic : 'titulo'));
  /** volume e panorama pela posicao em relacao ao heroi e ao giro da camera */
  const at = (x?: number, z?: number): [number, number] => {
    const P = game.player?.a; if (!P || x === undefined || z === undefined) return [1, 0];
    const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), f = game.stage.forward({ x: 0, z: 0 });
    return [d > 45 ? 0 : 1 / (1 + (d / 16) ** 2), Math.max(-0.85, Math.min(0.85, (-dx * f.z + dz * f.x) / 18))];
  };
  const fx = (id: string, x?: number, z?: number, vol = 1, pitch = 1) => { if (!ctx || ctx.state !== 'running') return; const [v, p] = at(x, z); sfx.play(id, v * vol, p, pitch); };

  function start() {
    if (bot || ctx) { ctx?.resume().catch(() => {}); return; }
    try { ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
    mixer = makeMixer(ctx, mv, sv); music = new Music(mixer); sfx = new Sfx(ctx, mixer.sfx, mixer.sfxRev);
    ctx.resume().catch(() => {}); timer = window.setInterval(tick, 60);
    // todos os efeitos e lacos de ambiente nascem num worker; se ele falhar, cada som e feito na hora
    const c = ctx, laco = (k: string, d: Float32Array, sr: number) => { const s = c.createBufferSource(), g = c.createGain(), b = c.createBuffer(1, d.length, sr); b.copyToChannel(d as any, 0); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(mixer.sfx); s.start(0, Math.random() * 6); amb[k] = g; };
    const w = new Worker(new URL('./gera.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e) => { const { id, v, d, sr } = e.data; if (id[0] === '@') laco(id.slice(1), d, sr); else sfx.poe(id, v, d, sr); };
    w.onerror = () => { for (const k of ['mar', 'vento', 'cigarra'] as const) if (!amb[k]) laco(k, ambient(22050, k).d, 22050); };
    w.postMessage({ sr: ctx.sampleRate, antes: ['corte', 'hit_corte', 'hit_flecha', 'hit_magia', 'impacto', 'monstro_morre', 'passo_pedra', 'arco', 'arcano', 'esquiva'] });
  }
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    const P = game.player, t = ctx.currentTime;
    music.heat = game.boss?.active ? (game.boss.phase < 0.33 ? 2 : game.boss.phase < 0.66 ? 1 : 0) : 0;
    music.play(want()); music.tick(document.hidden ? 1.6 : 0.3, !!P && !P.a.dead && P.inCombat > 0 && !game.boss?.active);
    if (!P || !inGame) { for (const g of Object.values(amb)) g.gain.setTargetAtTime(0, t, 0.5); return; }
    footsteps(t); if (t > ambT) { ambT = t + 0.6; ambience(t); }
  }
  /** passos: a distancia andada define a cadencia; a superficie, o timbre */
  function footsteps(t: number) {
    const P = game.player, a = P.a, d = Math.hypot(a.x - lx, a.z - lz), dt = t - lt; lx = a.x; lz = a.z; lt = t;
    if (a.dead || dt <= 0 || d > 3 || P.dashT > 0 || a.lift > 0.3 || d / dt < 1) return;
    step += d; const stride = P.mounted ? 2.6 : 1.7; if (step < stride) return; step %= stride;
    const c = game.city, h = c.height(a.x, a.z), wet = c.isWater(a.x, a.z);
    const sand = !wet && h < 3 && [[18, 0], [-18, 0], [0, 18], [0, -18]].some(([x, z]) => c.isWater(a.x + x, a.z + z));
    fx(wet ? 'passo_agua' : P.mounted ? 'passo_casco' : sand ? 'passo_areia' : c.isHistoric(a.x, a.z) ? 'passo_pedra' : 'passo', undefined, undefined, 0.8);
  }
  function ambience(t: number) {
    const a = game.player.a, c = game.city; let mx = 0, my = 0, near = 0;
    for (const [r, w] of [[14, 1], [40, 0.6], [90, 0.3]]) for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2; if (c.isWater(a.x + Math.cos(q) * r, a.z + Math.sin(q) * r)) { near = Math.max(near, w); mx += Math.cos(q) * w; my += Math.sin(q) * w; } }
    const boss = !!game.boss.active, k = boss ? 0.3 : 1, zone = zoneMusic;
    amb.mar?.gain.setTargetAtTime(near * 0.2 * k, t, 0.8);
    amb.vento?.gain.setTargetAtTime((0.07 + Math.min(0.09, c.height(a.x, a.z) / 900)) * k, t, 1);
    amb.cigarra?.gain.setTargetAtTime((zone === 'dique' ? 0.035 : zone === 'vitoria' ? 0.02 : 0) * k, t, 1.5);
    if (boss) return;
    if (near > 0.2 && t > nextGull) { nextGull = t + 5 + Math.random() * 12; sfx.play('gaivota', 0.4 + Math.random() * 0.5, Math.max(-0.8, Math.min(0.8, mx / 4 + Math.random() - 0.5))); }
    if ((zone === 'centro' || zone === 'itapagipe') && t > nextBell) { nextBell = t + 16 + Math.random() * 20; sfx.play('sino_longe', 0.7, Math.random() * 1.4 - 0.7); }
  }

  const gesture = () => { start(); if (ctx?.state === 'running') for (const e of EV) removeEventListener(e, gesture, true); };
  const EV = ['pointerdown', 'keydown', 'mouseup', 'touchend'];
  if (!bot) for (const e of EV) addEventListener(e, gesture, true);

  const B = game.bus, rel = (a: { x: number; z: number }, id: string, vol = 1, pitch = 1) => fx(id, a.x, a.z, vol, pitch);
  const setZone = (id: string) => { const z = ZONES.find((q) => q.id === id); if (z) zoneMusic = z.music; };
  B.on('ready', () => { inGame = true; dead = false; const a = game.player.a; lx = a.x; lz = a.z; });
  B.on('zone', (e) => { setZone(e.id); override = ''; });
  B.on('music', (e) => { override = e.id; });
  B.on('sfx', (e) => fx(e.id, e.x, e.z, e.vol ?? 1, e.pitch ?? 1));
  B.on('cast', ({ me, skill }: { me: { x: number; z: number }; skill: SkillDef }) => { const [id, pitch] = CAST[skill.icon] ?? ['arcano']; rel(me, id, skill.key === 'RMB' ? 0.6 : 0.9, pitch ?? 1); });
  B.on('hit', (e) => {
    if (e.dst === game.player?.a) return rel(e.dst, 'dano');
    const cls = game.save?.cls, id = e.sfx && SFX[e.sfx] ? e.sfx : cls === 'arqueiro' ? 'hit_flecha' : cls === 'mago' ? 'hit_magia' : 'hit_corte';
    rel(e.dst, id, 0.75); if (e.crit) rel(e.dst, 'critico', 0.8);
  });
  B.on('kill', ({ dst }) => { if (dst !== game.player?.a) rel(dst, 'monstro_morre', dst.kind === 'boss' ? 1 : 0.7, Math.max(0.55, Math.min(1.5, 0.6 / (dst.r || 0.5)))); });
  B.on('dash', ({ me }) => rel(me, 'esquiva'));
  B.on('levelup', () => fx('nivel'));
  B.on('gold', () => fx('moeda', undefined, undefined, 0.7));
  B.on('loot', ({ item }) => fx('loot' + item.rarity));
  B.on('equip', () => fx('ui_abre'));
  B.on('hone', ({ ok }) => fx(ok ? 'forja_ok' : 'forja_falha'));
  B.on('potion', () => fx('pocao'));
  B.on('heal', ({ dst, v }) => { if (dst === game.player?.a && v > dst.hpMax * 0.04) fx('cura', undefined, undefined, 0.7); });
  B.on('relic', () => fx('reliquia'));
  B.on('quest', ({ done }) => { if (done) fx('missao'); });
  B.on('port', () => fx('portal'));
  B.on('dialog', () => fx('ui_abre', undefined, undefined, 0.6));
  B.on('panel', ({ open }) => fx(open ? 'ui_abre' : 'ui_clique'));
  B.on('toast', ({ kind }) => { if (kind === 'warn') fx('aviso', undefined, undefined, 0.6); });
  B.on('bossStart', ({ boss }) => { override = ''; rel(boss, 'rugido'); });
  B.on('bossCounter', ({ boss, ok }) => { if (ok) rel(boss, 'contra'); });
  B.on('bossStagger', ({ boss }) => rel(boss, 'quebra'));
  B.on('bossEnd', ({ won }) => { if (won && ctx?.state === 'running') music.sting('triunfo'); });
  B.on('playerDeath', () => { dead = true; if (ctx?.state === 'running') music.sting('morte'); });
  B.on('respawn', () => { if (dead && ctx) music.restore(); dead = false; });

  return {
    setVolume(m: number, s: number) { mv = m; sv = s; mixer?.setVolume(m, s); },
    resume() { if (ctx) ctx.resume().catch(() => {}); else if (navigator.userActivation?.hasBeenActive) start(); },
    /** para inspecao: tema atual e estado do contexto */
    debug: () => ({ state: ctx?.state ?? 'off', theme: music?.current ?? '', timer }),
  };
}
