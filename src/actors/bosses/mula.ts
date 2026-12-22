/** Mula sem Cabeça, Chama de Campo Grande: rápida, galopes, coice, labaredas e os quatro selos. */
import * as THREE from 'three';
import type { Actor, BossDef, Script, Shape } from '../../core/types';
import type { Game } from '../../game/game';
import { TAU } from '../../core/math';
import { modeloMula } from './mula_modelo';

const FOGO = 0xff7a1e, BRASA = 0xff3a0a, OURO = 0xffd060, CIANO = 0x46d5ff;
const sfx = (g: Game, id: string, x: number, z: number) => g.bus.emit('sfx', { id, x, z });
const rumoJ = (g: Game, a: Actor) => Math.atan2(g.player.a.x - a.x, g.player.a.z - a.z);
let J: Game | null = null, M: Actor | null = null;
const _v = new THREE.Vector3();
let acc = 0;
/** brasas saindo do pescoço enquanto ela viver */
function brasas(bn: Record<string, THREE.Bone>, _t: number, dt: number) {
  const g = J, a = M; if (!g || !a || a.dead || !a.model?.root.visible) return;
  acc += dt; if (acc < 0.06) return; acc = 0;
  bn.fogo1.getWorldPosition(_v);
  g.fx.burst({ x: _v.x, y: _v.y, z: _v.z, color: 0xffc44a, color2: BRASA, n: 3, speed: 0.7, up: 3.5, size: 0.3, life: 0.7, grav: -1.5, kind: 'ember' });
  if (g.rand() < 0.2) g.fx.burst({ x: _v.x, y: _v.y + 0.8, z: _v.z, color: 0x2a1a18, n: 1, speed: 0.4, up: 2, size: 0.8, life: 1, kind: 'smoke' });
}

const labaredas = (g: Game, x: number, z: number, r = 1.5, h = 3.5) => { g.fx.pillar(x, z, r * 0.55, h, FOGO, 0.5); g.fx.burst({ x, y: g.height(x, z) + 0.3, z, color: 0xffd060, color2: BRASA, n: 14, speed: r * 2, up: 7, size: 0.35, life: 0.7, kind: 'ember' }); };
function arrumar(g: Game, a: Actor) { J = g; M = a; a.data.ghost = false; a.lift = 0; g.stage.cine = null; g.boss.mech = null; }
/** ponto limitado à arena */
function dentro(g: Game, x: number, z: number, folga = 2.5) { const c = g.boss.center, d = Math.hypot(x - c.x, z - c.z), m = c.r - folga; return d > m ? { x: c.x + ((x - c.x) / d) * m, z: c.z + ((z - c.z) / d) * m } : { x, z }; }
/** chão em chamas: queima quem ficar em cima. Duração finita, independente do padrão atual. */
function rastro(g: Game, a: Actor, pontos: { x: number; z: number }[], dur = 3.5, r = 1.5) {
  for (const p of pontos) g.fx.decal('scorch', p.x, p.z, r + 0.4, dur, BRASA);
  g.run((function* () {
    for (let t = 0; t < dur; t += 0.25) {
      if (a.dead || g.boss.active !== a) return;
      for (const p of pontos) if (g.rand() < 0.45) g.fx.burst({ x: p.x, y: g.height(p.x, p.z) + 0.2, z: p.z, color: 0xffc04a, color2: BRASA, n: 4, speed: 0.8, up: 4, size: 0.4, life: 0.6, grav: -1, spread: 1.4, kind: 'ember' });
      const P = g.player.a; if (t >= 0.5 && (t * 4) % 2 === 0 && pontos.some((p) => Math.hypot(P.x - p.x, P.z - p.z) < r)) g.hit(a, { kind: 'circle', x: P.x, z: P.z, r: 0.1 }, { mult: 0.45, color: FOGO, sfx: 'fogo' });
      yield 0.25;
    }
  })());
}
/** disparada em linha reta de onde está até (x,z) */
function* disparar(g: Game, a: Actor, x: number, z: number, wid: number, mult: number): Script {
  const sx = a.x, sz = a.z, len = Math.hypot(x - sx, z - sz), dur = len / 34;
  a.yaw = Math.atan2(x - sx, z - sz); a.model?.play('galope', { loop: true }); sfx(g, 'fogo', sx, sz);
  g.hit(a, { kind: 'rect', x: sx, z: sz, yaw: a.yaw, len: len + 1, wid }, { mult, knock: 12 });
  const pts: { x: number; z: number }[] = []; for (let d = 1.5; d < len; d += 2.6) pts.push({ x: sx + ((x - sx) * d) / len, z: sz + ((z - sz) * d) / len });
  pts.forEach((p, i) => g.after((i / pts.length) * dur, () => { labaredas(g, p.x, p.z, 1.4, 2.5); }, a));
  yield* g.boss.leap(x, z, dur, 0); a.model?.stop(0.15); g.fx.shake(0.35); rastro(g, a, pts);
}
function* galopada(g: Game, a: Actor): Script {
  const vezes = g.boss.phase < 0.5 ? 3 : 2;
  for (let v = 0; v < vezes; v++) {
    yield* g.boss.face(0.2, 12); const P = g.player.a, yaw = rumoJ(g, a), d = Math.hypot(P.x - a.x, P.z - a.z) + 9, f = dentro(g, a.x + Math.sin(yaw) * d, a.z + Math.cos(yaw) * d);
    a.yaw = Math.atan2(f.x - a.x, f.z - a.z); const len = Math.hypot(f.x - a.x, f.z - a.z);
    g.telegraph({ kind: 'rect', x: a.x, z: a.z, yaw: a.yaw, len: len + 1, wid: 4.6 }, v ? 0.75 : 1.05, undefined, { owner: a }); a.model?.play('preparar', { dur: v ? 0.75 : 1.05, hold: true }); sfx(g, 'aviso', a.x, a.z);
    yield v ? 0.75 : 1.05; yield* disparar(g, a, f.x, f.z, 4.6, 2.2); yield 0.2;
  }
  yield 0.3;
}
/** fase 2: atravessa a arena em X */
function* emX(g: Game, a: Actor): Script {
  const c = g.boss.center, giro = g.rand() < 0.5 ? 0 : 0.7854, R = c.r - 2.6;
  g.boss.announce('Galope em cruz!', 3);
  for (let i = 0; i < 2; i++) {
    const t = giro + i * 1.5708 + 0.7854, p0 = { x: c.x + Math.sin(t) * R, z: c.z + Math.cos(t) * R }, p1 = { x: c.x - Math.sin(t) * R, z: c.z - Math.cos(t) * R };
    labaredas(g, a.x, a.z, 2, 5); a.x = p0.x; a.z = p0.z; a.yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z); labaredas(g, a.x, a.z, 2, 5); sfx(g, 'portal', a.x, a.z);
    g.telegraph({ kind: 'rect', x: p0.x, z: p0.z, yaw: a.yaw, len: R * 2 + 1, wid: 5 }, 1.1, undefined, { owner: a }); a.model?.play('preparar', { dur: 1.1, hold: true });
    yield 1.1; yield* disparar(g, a, p1.x, p1.z, 5, 2.3); yield 0.25;
  }
  yield 0.5;
}
function* coice(g: Game, a: Actor): Script {
  yield* g.boss.chase(2, 1.4, 1.3);
  const alvo = rumoJ(g, a); a.yaw = alvo + Math.PI; a.model?.play('coice', { dur: 1.55 });
  const s: Shape = { kind: 'cone', x: a.x, z: a.z, yaw: alvo, r: 8, angle: 1.7 };
  yield* g.boss.strike(s, 0.85, { mult: 2.6, knock: 16 }, () => { sfx(g, 'pesado', a.x, a.z); g.fx.slash({ x: a.x, y: a.y + 1.2, z: a.z, yaw: alvo, r: 7, arc: 1.7, color: FOGO, dur: 0.3, width: 0.45 }); for (let d = 3; d < 8; d += 2) labaredas(g, a.x + Math.sin(alvo) * d, a.z + Math.cos(alvo) * d, 1, 2); g.fx.shake(0.35); });
  yield 0.6;
}
function* empinada(g: Game, a: Actor): Script {
  yield* g.boss.chase(3, 1.6, 1.2); yield* g.boss.face(0.25, 10);
  a.model?.play('empinar', { dur: 0.8, hold: true }); sfx(g, 'rugido', a.x, a.z); g.telegraph({ kind: 'circle', x: a.x, z: a.z, r: 4.8 }, 1.45, undefined, { owner: a });
  if (yield* g.boss.counterWindow(1.1)) return;
  yield 0.35;
  const aneis: Shape[] = [{ kind: 'circle', x: a.x, z: a.z, r: 4.8 }, { kind: 'ring', x: a.x, z: a.z, r0: 5.4, r: 10 }, { kind: 'ring', x: a.x, z: a.z, r0: 10.6, r: 15 }];
  for (let i = 0; i < 3; i++) {
    const s = aneis[i];
    if (i) { g.telegraph(s, 0.8, undefined, { owner: a }); a.model?.play('empinar', { dur: 0.5, hold: true }); yield 0.6; a.model?.play('pisao', { dur: 0.8 }); yield 0.2; } else { a.model?.play('pisao', { dur: 0.8 }); yield 0.05; }
    g.hit(a, s, { mult: 2.3, knock: 7 }); sfx(g, 'pesado', a.x, a.z); g.fx.shake(0.45);
    const r = s.kind === 'circle' ? 3 : s.kind === 'ring' ? (s.r0 + s.r) / 2 : 5, n = Math.round(r * 1.6);
    for (let k = 0; k < n; k++) labaredas(g, a.x + Math.sin((k / n) * TAU) * r, a.z + Math.cos((k / n) * TAU) * r, 1, 2.2);
    g.fx.ring(a.x, a.z, s.kind === 'circle' || s.kind === 'ring' ? s.r : 5, FOGO, 0.4, 0.3); g.fx.decal('crack', a.x, a.z, 3.5, 3, BRASA);
  }
  yield 0.8;
}
function* labareda(g: Game, a: Actor): Script {
  yield* g.boss.chase(5, 1.5); yield* g.boss.face(0.3, 10);
  const base = rumoJ(g, a), dir = g.rand() < 0.5 ? 1 : -1, n = g.boss.phase < 0.5 ? 7 : 5; a.yaw = base; a.model?.play('labareda', { dur: 1.1 + n * 0.34 }); sfx(g, 'aviso', a.x, a.z);
  const cones: Shape[] = [];
  for (let i = 0; i < n; i++) cones.push({ kind: 'cone', x: a.x, z: a.z, yaw: base + dir * (i - (n - 1) / 2) * 0.55, r: 12, angle: 0.65 });
  for (let i = 0; i < n; i++) {
    const s = cones[i];
    g.telegraph(s, 0.95, () => { if (s.kind !== 'cone') return; a.yaw = s.yaw; g.hit(a, s, { mult: 1.5, status: { id: 'burn', dur: 2, v: a.atk * 0.12 } }); sfx(g, 'fogo', a.x, a.z); for (let k = 0; k < 3; k++) g.fx.burst({ x: a.x + Math.sin(s.yaw) * 2, y: a.y + 2.4, z: a.z + Math.cos(s.yaw) * 2, color: 0xffd060, color2: BRASA, n: 14, speed: 13 + k * 5, up: 0.5, size: 0.7, life: 0.55, grav: 2, yaw: s.yaw, spread: 0.55, kind: 'glow' }); for (let d = 4; d < 12; d += 3.5) g.fx.decal('scorch', a.x + Math.sin(s.yaw) * d, a.z + Math.cos(s.yaw) * d, 1.6, 2, BRASA); g.fx.light(a.x + Math.sin(s.yaw) * 5, a.y + 2, a.z + Math.cos(s.yaw) * 5, FOGO, 50, 0.3, 14); }, { owner: a });
    yield 0.34;
  }
  yield 1;
}
function* circulos(g: Game, a: Actor): Script {
  a.model?.play('rugido', { dur: 1.4 }); sfx(g, 'rugido', a.x, a.z);
  const n = g.boss.phase < 0.5 ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const p = dentro(g, g.player.a.x, g.player.a.z, 1), s: Shape = { kind: 'circle', x: p.x, z: p.z, r: 2.7 };
    g.telegraph(s, 0.95, () => { g.hit(a, s, { mult: 1.9, knock: 3 }); labaredas(g, p.x, p.z, 2.4, 6); g.fx.decal('scorch', p.x, p.z, 2.8, 2.5, BRASA); g.fx.shake(0.15); sfx(g, 'fogo', p.x, p.z); }, { owner: a });
    yield 0.5;
  }
  yield 0.9;
}
function* xadrez(g: Game, a: Actor): Script {
  const c = g.boss.center; yield* g.boss.leap(c.x, c.z, 0.7, 3); g.boss.announce('Fogo em xadrez: troque de casa!', 4); a.model?.play('rugido'); sfx(g, 'rugido', a.x, a.z);
  const L = 6.2, par = g.rand() < 0.5 ? 0 : 1;
  for (let v = 0; v < 2; v++) {
    const casas: Shape[] = [];
    for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) { if (((i + j + v + par) & 1) !== 0) continue; const x = c.x + (i + 0.5) * L, z = c.z + (j + 0.5) * L; if (Math.hypot(x - c.x, z - c.z) < c.r - 1) casas.push({ kind: 'rect', x, z: z - L / 2 + 0.2, yaw: 0, len: L - 0.4, wid: L - 0.4 }); }
    const dur = v ? 1.25 : 1.6; for (const s of casas) g.telegraph(s, dur, undefined, { owner: a }); sfx(g, 'aviso', a.x, a.z);
    yield dur;
    let pegou = false;
    for (const s of casas) { if (!pegou && g.inShape(s, g.player.a.x, g.player.a.z)) { g.hit(a, s, { mult: 2.6 }); pegou = true; } labaredas(g, s.x, s.z + L / 2, 2.4, 6); g.fx.decal('scorch', s.x, s.z + L / 2, 3, 1.2, BRASA); }
    g.fx.shake(0.45); sfx(g, 'fogo', c.x, c.z); yield 0.35;
  }
  yield 0.8;
}
/** mecânica: pisar nos quatro selos; todos acesos derrubam a mula. Se falhar, só quem está num selo escapa. */
function* selos(g: Game, a: Actor): Script {
  const c = g.boss.center; yield* g.boss.leap(c.x, c.z, 0.7, 3); a.model?.play('rugido'); sfx(g, 'rugido', a.x, a.z); g.fx.shake(0.6);
  const DUR = 14, R = 2.4, giro = g.rand() < 0.5 ? 0 : 0.7854;
  g.boss.announce('Pise nos 4 selos antes que o fogo tome tudo!', DUR);
  const S = [0, 1, 2, 3].map((i) => { const t = giro + i * 1.5708, x = c.x + Math.sin(t) * 9.5, z = c.z + Math.cos(t) * 9.5; const tele = g.telegraph({ kind: 'circle', x, z, r: R }, DUR, undefined, { owner: a, color: CIANO }); g.fx.decal('rune', x, z, R, DUR, CIANO); return { x, z, on: false, tele }; });
  let n = 0; a.data.selos = S;
  for (let t = 0, k = 0; t < DUR; t += 0.1, k++) {
    a.data.stagger = a.data.staggerMax; // não cai durante a mecânica
    for (const s of S) {
      if (!s.on && Math.hypot(g.player.a.x - s.x, g.player.a.z - s.z) < R) { s.on = true; n++; g.fx.decal('rune', s.x, s.z, R, DUR - t + 1, OURO); g.fx.pillar(s.x, s.z, 1.4, 8, OURO, 0.9); g.fx.ring(s.x, s.z, R + 1, OURO, 0.5); sfx(g, 'sino', s.x, s.z); }
      if (k % 4 === 0) g.fx.burst({ x: s.x, y: g.height(s.x, s.z) + 0.2, z: s.z, color: s.on ? 0xfff0b0 : 0xbff0ff, color2: s.on ? OURO : CIANO, n: 6, speed: 0.5, up: 3.5, size: 0.25, life: 0.9, grav: -0.5, spread: 3.6, kind: 'ember' });
    }
    if (n === 4) { g.boss.mech = null; for (const s of S) { s.tele.cancel(); g.fx.beam({ x: s.x, y: g.height(s.x, s.z) + 0.6, z: s.z }, { x: a.x, y: a.y + 2.8, z: a.z }, OURO, 0.5, 0.6); } g.fx.pillar(a.x, a.z, 2.5, 14, OURO, 1); sfx(g, 'quebra', a.x, a.z); g.boss.breakNow(5); return; }
    if (k % 30 === 15 && t < DUR - 4) { const p = { x: g.player.a.x, z: g.player.a.z }, s: Shape = { kind: 'circle', x: p.x, z: p.z, r: 2.2 }; g.telegraph(s, 1.1, () => { g.hit(a, s, { mult: 1.4 }); labaredas(g, p.x, p.z, 2, 4); }, { owner: a }); }
    if (Math.abs(t - (DUR - 3)) < 0.05) { g.telegraph({ kind: 'circle', x: c.x, z: c.z, r: c.r }, 3, undefined, { owner: a }); sfx(g, 'aviso', a.x, a.z); }
    yield 0.1;
  }
  const P = g.player.a, salvo = S.some((s) => Math.hypot(P.x - s.x, P.z - s.z) < R);
  if (!salvo) g.hit(a, { kind: 'circle', x: c.x, z: c.z, r: c.r + 2 }, { mult: 9.5, knock: 10 });
  for (let i = 0; i < 18; i++) { const r = 4 + (i % 3) * 5.5, x = c.x + Math.sin(i * 2.4) * r, z = c.z + Math.cos(i * 2.4) * r; if (!S.some((s) => Math.hypot(x - s.x, z - s.z) < R + 0.8)) g.after(r * 0.02, () => labaredas(g, x, z, 1.3, 3)); }
  g.fx.pillar(c.x, c.z, 1.2, 14, FOGO, 0.8); g.fx.ring(c.x, c.z, c.r, BRASA, 0.8, 0.1); g.fx.shake(1); g.fx.punch(0.35); sfx(g, 'explosao', c.x, c.z); g.boss.mech = null; a.data.stagger = a.data.staggerMax; yield 1.6;
}

export const boss: BossDef = {
  id: 'mula', name: 'Mula sem Cabeça', title: 'Chama de Campo Grande', desc: 'Maldição em forma de corcel: onde pisa, o chão vira brasa.',
  hp: 3500, atk: 18, def: 10, speed: 6.4, r: 1.9, xp: 650, aggro: 30, bars: 24, stagger: 115, arena: 19, music: 'chefe',
  model: () => modeloMula(brasas),
  *intro(g, a) {
    J = g; M = a; const y = g.height(a.x, a.z), fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
    const cine = { pos: new THREE.Vector3(a.x + fx * 10 + fz * 7, y + 3.5, a.z + fz * 10 - fx * 7), look: new THREE.Vector3(a.x, y + 2.6, a.z), w: 0 };
    g.stage.cine = cine; if (a.model) a.model.root.visible = false;
    for (let i = 0; i < 12; i++) { cine.w = Math.min(1, i / 10); const t = i * 0.55, r = 4 - i * 0.28; labaredas(g, a.x + Math.sin(t) * r, a.z + Math.cos(t) * r, 1, 3); g.fx.shake(0.1); yield 0.06; }
    cine.w = 1; if (a.model) a.model.root.visible = true; labaredas(g, a.x, a.z, 3, 7); g.fx.decal('scorch', a.x, a.z, 6, 6, BRASA); sfx(g, 'explosao', a.x, a.z); g.fx.shake(0.7);
    a.model?.play('rugido', { dur: 1.4 }); yield 0.4; sfx(g, 'rugido', a.x, a.z); g.fx.ring(a.x, a.z, 12, FOGO, 0.8, 0.35); g.fx.punch(0.7); g.fx.shake(0.8);
    yield 0.75; for (let t = 0; t < 0.4; t += 0.05) { cine.w = 1 - t / 0.4; yield 0.05; }
    g.stage.cine = null;
  },
  *brain(g, a) {
    arrumar(g, a); if (a.model) a.model.root.visible = true;
    const f = g.boss.phase, d = a.data; d.seloEm ??= g.time + 80;
    if (f < 0.5 && !d.fase2) { d.fase2 = true; a.model?.play('rugido'); sfx(g, 'rugido', a.x, a.z); g.fx.shake(0.9); g.fx.ring(a.x, a.z, 15, BRASA, 0.9, 0.5); labaredas(g, a.x, a.z, 5, 16); g.boss.announce('A chama se descontrola!', 2); yield 1.5; d.last = 'xadrez'; yield* xadrez(g, a); }
    else if ((f < 0.72 && !d.s1) || (f < 0.28 && !d.s2) || g.time > d.seloEm) { if (f < 0.28) d.s2 = true; d.s1 = true; d.seloEm = g.time + 70; d.last = 'selos'; yield* selos(g, a); }
    else {
      const P = g.player.a, dist = Math.hypot(P.x - a.x, P.z - a.z) - a.r, f2 = f < 0.5;
      const ops = ([['galopada', dist > 7 ? 4 : 2], ['coice', dist < 5 ? 3 : 1.5], ['empinada', 2.5], ['labareda', 2], ['circulos', dist > 8 ? 2.5 : 1.5], ['xadrez', f2 ? 1.6 : 0], ['emX', f2 ? 2 : 0]] as [string, number][]).filter(([n, w]) => w > 0 && n !== d.last);
      const ordem = ['galopada', 'empinada', 'coice', 'labareda', 'circulos']; d.n ??= 0;
      const p = d.n < ordem.length ? ordem[d.n++] : g.boss.pick(...ops); d.last = p;
      yield* ({ galopada, coice, empinada, labareda, circulos, xadrez, emX } as Record<string, (g: Game, a: Actor) => Script>)[p](g, a);
    }
    yield* g.boss.face(0.6 + g.rand() * 0.4, 5);
  },
  onDeath(g, a) {
    const x = a.x, z = a.z; g.stage.cine = null; g.boss.mech = null; sfx(g, 'rugido', x, z); g.fx.shake(0.8);
    g.run((function* () {
      for (let i = 0; i < 12; i++) { const t = i * 2.4, r = 1 + (i % 3); labaredas(g, x + Math.sin(t) * r, z + Math.cos(t) * r, 1.2, 3 + i * 0.4); g.fx.shake(0.2); sfx(g, i % 3 ? 'fogo' : 'impacto', x, z); yield 0.14; }
      g.fx.pillar(x, z, 0.9, 18, 0xd9a836, 1.2); g.fx.ring(x, z, 18, OURO, 1.1, 0.07); g.fx.burst({ x, y: g.height(x, z) + 2, z, color: 0xd9a836, color2: FOGO, n: 60, speed: 12, up: 10, size: 0.2, life: 1.6, grav: 3, kind: 'ember' }); g.fx.shake(1); g.fx.punch(0.35); sfx(g, 'explosao', x, z); g.fx.decal('scorch', x, z, 7, 9, BRASA);
      yield 0.6; g.fx.burst({ x, y: g.height(x, z) + 1, z, color: 0x241a1a, n: 30, speed: 3, up: 2.5, size: 1.6, life: 2, kind: 'smoke' });
    })());
  },
};
