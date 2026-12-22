/** Cuca, a Bruxa do Dique (nível 24). */
import * as THREE from 'three';
import type { Actor, BossDef, MobDef, Script, Shape } from '../../core/types';
import type { Game } from '../../game/game';
import { Kit } from '../../world/kit';
import { matWorld } from '../../render/materials';
import { TAU, hypot } from '../../core/math';
import { cucaModelo } from './cuca_modelo';
import { arremesso, ativo, bate, boom, cinematica, circ, dano, dentro, escolher, estatico, olhar, som, tubo, vigiar } from './cuca_comum';

const VERDE = 0x55ff66, ROXO = 0x9a4bff, FUMACA = 0x3d5a48, AGUA = 0x3fc7b0;
const V = new THREE.Vector3();

// ---------------------------------------------------------------- lampiões da canção de ninar
function lampiaoModelo() {
  const k = new Kit();
  k.cyl(0.55, 0.4, 0.25, '#4a4038', [0, 0, 0], { seg: 8 }); tubo(k, [0, 0.2, 0], [0.1, 1.6, 0], 0.1, 0.07, '#5d3b22'); tubo(k, [0.1, 1.6, 0], [-0.3, 1.95, 0], 0.07, 0.04, '#5d3b22'); tubo(k, [-0.3, 1.95, 0], [-0.3, 1.7, 0], 0.012, 0.012, '#2a2d33');
  k.sphere(0.34, '#c9a6ff', [-0.3, 1.32, 0], { seg: 12, s: [1, 1.1, 1], glow: 0.8 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; tubo(k, [-0.3 + Math.cos(a) * 0.36, 1.32, Math.sin(a) * 0.36], [-0.3, 1.74, 0], 0.025, 0.025, '#2a2d33'); tubo(k, [-0.3 + Math.cos(a) * 0.36, 1.32, Math.sin(a) * 0.36], [-0.3, 0.9, 0], 0.025, 0.025, '#2a2d33'); }
  return estatico(k.mesh(matWorld), 2.2);
}
const LAMPIAO: MobDef = { id: 'cuca_lampiao', name: 'Lampião da Canção', desc: '', tier: 'normal', hp: 1, atk: 0, def: 0, speed: 0, r: 0.7, xp: 0, aggro: 0, model: lampiaoModelo, attacks: [] };

/** canção de ninar: roteiro independente (continua mesmo se ela for quebrada), com duração finita */
function* ninar(g: Game, a: Actor): Script {
  const c = g.boss.center, P = g.player.a, DUR = 15, ang = g.rand() * TAU, L: Actor[] = [];
  for (let i = 0; i < 3; i++) { const t = ang + (i * TAU) / 3, x = c.x + Math.sin(t) * 11, z = c.z + Math.cos(t) * 11, hp = P.atk * 2.6;
    L.push(g.add({ kind: 'mob', name: LAMPIAO.name, x, z, r: 0.7, hp, hpMax: hp, speed: 0, level: a.level, def_: LAMPIAO, model: lampiaoModelo(), data: { cds: {}, home: { x, z }, state: 'idle', summon: true, busy: 1e9 } }));
    g.fx.pillar(x, z, 0.8, 7, 0xb98aff, 1.2); }
  g.boss.announce('Canção de ninar! Quebre os 3 lampiões antes de adormecer', DUR);
  som(g, 'sino', a); let t = 0, nota = 0, ultimo = false;
  while (t < DUR && ativo(g, a)) {
    const vivos = L.filter((l) => !l.dead); if (!vivos.length) break;
    const v = 0.08 + 0.5 * (t / DUR); P.statuses = P.statuses.filter((s) => s.id !== 'slow' || s.v > 0.69); g.status(P, 'slow', 0.3, v, a);
    nota -= 0.2; if (nota <= 0) { nota = 1.4; g.fx.ring(a.x, a.z, 16, 0xb98aff, 1.3, 0.08); som(g, 'sino', a); for (const l of vivos) { l.x = l.data.home.x; l.z = l.data.home.z; g.fx.beam({ x: l.x, y: l.y + 1.3, z: l.z }, { x: P.x, y: P.y + 1.2, z: P.z }, 0xb98aff, 0.05 + 0.1 * (t / DUR), 0.35); } }
    if (!ultimo && t > DUR - 2) { ultimo = true; g.boss.announce('Os olhos pesam…', 2); g.fx.telegraph({ kind: 'ring', x: c.x, z: c.z, r0: c.r - 2, r: c.r }, 2, 0x8a4bff); }
    yield 0.2; t += 0.2;
  }
  const faltam = L.filter((l) => !l.dead);
  if (!faltam.length && ativo(g, a)) { g.boss.announce('A canção se quebrou!', 2); P.statuses = P.statuses.filter((s) => s.id !== 'slow'); g.boss.breakNow(3.5); }
  else if (ativo(g, a)) { g.boss.announce('Você adormeceu…', 2); boom(g, P.x, P.z, 3, ROXO, 0.6); g.damage(a, P, { mult: dano(a, 0.33) }); if (!P.dead) g.status(P, 'stun', 1.5, 0, a); }
  for (const l of faltam) if (g.actors.includes(l)) { g.fx.burst({ x: l.x, y: l.y + 1.3, z: l.z, color: 0xb98aff, n: 14 }); g.remove(l); }
  a.data.ninando = false;
}

/** poça de veneno: independente, dura `dur` */
function poca(g: Game, a: Actor, x: number, z: number, r: number, dur: number) {
  g.fx.decal('poison', x, z, r, dur);
  g.run((function* () { for (let t = 0; t < dur && ativo(g, a); t += 0.5) { const P = g.player.a; if (hypot(P.x - x, P.z - z) < r * 0.9) g.damage(a, P, { mult: dano(a, 0.022), noFx: true, color: 0x7bd83a }); if (g.rand() < 0.7) g.fx.burst({ x, y: g.height(x, z) + 0.2, z, color: VERDE, n: 3, speed: 0.6, up: 2, size: 0.3, life: 0.8, spread: r * 0.8 }); yield 0.5; } })(), null);
}

// ---------------------------------------------------------------- padrões
function* frascos(g: Game, a: Actor, f2: boolean): Script {
  const P = g.player.a, n = f2 ? 7 : 5;
  yield* g.boss.face(0.3);
  a.model?.play('lancar', { dur: 1.1 }); yield 0.45;
  for (let i = 0; i < n; i++) {
    const t = g.rand() * TAU, d = i === 0 ? 0 : 2.5 + g.rand() * 5.5, p = dentro(g, P.x + Math.sin(t) * d, P.z + Math.cos(t) * d);
    g.telegraph(circ(p.x, p.z, 2.4), 1.15, undefined, { owner: a }); arremesso(g, a.model!.anchor('handL', V), p, 1.15, VERDE, 0.3, 7);
    g.after(1.15, () => { boom(g, p.x, p.z, 2.4, VERDE, 0.15); som(g, 'explosao', p); bate(g, a, circ(p.x, p.z, 2.4), 0.09, { color: VERDE }); poca(g, a, p.x, p.z, 2.2, 6); }, a);
    yield 0.14;
  }
  yield 1.2;
}
function* garras(g: Game, a: Actor, f2: boolean): Script {
  yield* g.boss.chase(4.5, 1.6, 1.3);
  const n = f2 ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const P = g.player.a, ult = i === n - 1, w = ult ? 0.85 : 0.68; a.yaw = olhar(a, P);
    const s: Shape = { kind: 'cone', x: a.x, z: a.z, yaw: a.yaw, r: ult ? 7.5 : 6.2, angle: ult ? 2.5 : 1.9 };
    a.model?.play(i % 2 ? 'garraL' : 'garraR', { dur: w / 0.5 }); g.telegraph(s, w, undefined, { owner: a }); yield w;
    g.fx.slash({ x: a.x, y: a.y + 1.6, z: a.z, yaw: a.yaw, r: s.r, arc: s.angle, color: ult ? ROXO : VERDE, dur: 0.25, dir: i % 2 ? -1 : 1 }); som(g, 'pesado', a); g.fx.shake(0.2);
    bate(g, a, s, ult ? 0.14 : 0.09, { knock: ult ? 9 : 3 });
    const d = Math.min(2.4, Math.max(0, hypot(P.x - a.x, P.z - a.z) - 3));
    for (let t = 0; t < 0.24; t += 0.03) { g.col.move(a, Math.sin(a.yaw) * d / 8, Math.cos(a.yaw) * d / 8, 1.2); yield 0.03; }
  }
  yield 0.5;
}
function* rabada(g: Game, a: Actor): Script {
  yield* g.boss.chase(4, 1.2, 1.2);
  // vira de costas: a cauda varre o lado onde o herói está
  const yaw = olhar(a, g.player.a), s: Shape = { kind: 'cone', x: a.x, z: a.z, yaw, r: 9, angle: 3.7 };
  a.yaw = yaw + Math.PI; a.model?.play('rabada', { dur: 2 }); g.telegraph(s, 1.05, undefined, { owner: a }); yield 1.05;
  g.fx.slash({ x: a.x, y: a.y + 0.9, z: a.z, yaw, r: 9, arc: 3.7, color: 0x9adf5a, dur: 0.35, width: 0.4 }); som(g, 'pesado', a); g.fx.shake(0.45);
  bate(g, a, s, 0.13, { knock: 14 });
  yield 1.0; a.yaw = olhar(a, g.player.a);
}
function* runa(g: Game, a: Actor, f2: boolean): Script {
  for (let i = 0; i < (f2 ? 2 : 1); i++) {
    const P = g.player.a, x = P.x, z = P.z; yield* g.boss.face(0.1);
    a.model?.play('feitico', { dur: 1.8 }); g.fx.decal('rune', x, z, 3, 2.8, ROXO); g.fx.telegraph(circ(x, z, 3), 0.85, ROXO); yield 0.85;
    if (hypot(P.x - x, P.z - z) < 3.3) { g.status(P, 'slow', 1.1, 0.7, a); g.boss.announce('Presa rúnica! Esquive!', 1.4); g.fx.pillar(x, z, 1, 3, ROXO, 0.8); }
    g.telegraph(circ(x, z, 4.6), 1.35, undefined, { owner: a }); yield 1.35;
    boom(g, x, z, 4.6, ROXO, 0.45); som(g, 'explosao', { x, z }); bate(g, a, circ(x, z, 4.6), 0.18, { knock: 8 });
    yield 0.35;
  }
  yield 0.6;
}
function* canto(g: Game, a: Actor): Script {
  yield* g.boss.face(0.4);
  a.model?.play('cantar', { loop: true }); g.boss.announce('Canto do feitiço: contra-ataque o brilho azul!', 1.8); som(g, 'sino', a);
  if (yield* g.boss.counterWindow(1.5)) return;
  const s = circ(a.x, a.z, 9.5); g.telegraph(s, 0.8, undefined, { owner: a }); a.model?.play('feitico', { dur: 1.6 }); yield 0.8;
  boom(g, a.x, a.z, 9.5, VERDE, 0.6); som(g, 'explosao', a); bate(g, a, s, 0.22, { knock: 12 });
  for (let i = 0; i < 4; i++) { const t = (i / 4) * TAU + 0.6, p = dentro(g, a.x + Math.sin(t) * 6, a.z + Math.cos(t) * 6); poca(g, a, p.x, p.z, 1.8, 5); }
  yield 1.0;
}
function* ilusoes(g: Game, a: Actor): Script {
  const c = g.boss.center, ang = g.rand() * TAU, qual = Math.floor(g.rand() * 3);
  const pts = [0, 1, 2].map((i) => ({ x: c.x + Math.sin(ang + (i * TAU) / 3) * 10.5, z: c.z + Math.cos(ang + (i * TAU) / 3) * 10.5 }));
  const fuma = (p: { x: number; z: number }) => g.fx.burst({ x: p.x, y: g.height(p.x, p.z) + 1.5, z: p.z, color: FUMACA, n: 36, speed: 4, up: 3, size: 1.5, life: 1, kind: 'smoke', spread: 1.5 });
  a.model?.play('feitico', { dur: 0.9 }); fuma(a); som(g, 'portal', a); yield 0.4;
  const falsas: Actor[] = [];
  pts.forEach((p, i) => {
    fuma(p); if (i === qual) { a.x = p.x; a.z = p.z; a.yaw = olhar(a, g.player.a); return; }
    const m = cucaModelo(); m.root.traverse((o: any) => { if (o.isMesh) o.castShadow = false; });
    falsas.push(g.add({ kind: 'npc', name: '', x: p.x, z: p.z, r: 1.4, yaw: Math.atan2(g.player.a.x - p.x, g.player.a.z - p.z), model: m }));
  });
  const some = () => { for (const f of falsas) if (g.actors.includes(f)) { fuma(f); g.remove(f); } };
  // independente: some mesmo se o roteiro dela for cancelado
  g.run((function* () { for (let t = 0; t < 4 && ativo(g, a) && g.boss.staggered <= 0; t += 0.1) yield 0.1; some(); })(), null);
  g.boss.announce('Só a verdadeira projeta sombra e brilha', 2.5);
  for (let t = 0; t < 1.2; t += 0.3) { g.fx.ring(a.x, a.z, 2.6, 0xffc44a, 0.35, 0.12); g.fx.light(a.x, a.y + 4, a.z, 0xffb31f, 25, 0.35, 9); yield 0.3; }
  const todas = [a, ...falsas], linhas: Shape[] = todas.map((q) => ({ kind: 'rect', x: q.x, z: q.z, yaw: olhar(q, g.player.a), len: 24, wid: 2.6 }));
  todas.forEach((q, i) => { q.yaw = (linhas[i] as any).yaw; q.model?.play('lancar', { dur: 2 }); g.telegraph(linhas[i], 1.0, undefined, { owner: a }); });
  yield 1.0;
  { const P = g.player.a, s = linhas.find((q) => g.inShape(q, P.x, P.z, P.r)); if (s) bate(g, a, s, 0.13); }
  for (const s of linhas) { const r = s as Extract<Shape, { kind: 'rect' }>, y = g.height(r.x, r.z) + 1.2; g.fx.beam({ x: r.x, y, z: r.z }, { x: r.x + Math.sin(r.yaw) * r.len, y, z: r.z + Math.cos(r.yaw) * r.len }, VERDE, 1.6, 0.35); }
  som(g, 'arcano', a); g.fx.shake(0.3); yield 0.5; some(); yield 0.8;
}
function* mare(g: Game, a: Actor): Script {
  const c = g.boss.center;
  a.model?.play('cantar', { loop: true }); g.boss.announce('As águas do Dique sobem em anéis!', 2.5); som(g, 'agua', a);
  for (let onda = 0; onda < 3; onda++) {
    const aneis: Shape[] = (onda % 2 ? [[4, 8], [12, 16]] : [[0, 4], [8, 12], [16, 20]]).map(([r0, r]) => ({ kind: 'ring', x: c.x, z: c.z, r0, r }));
    for (const s of aneis) g.telegraph(s, 1.3, undefined, { owner: a });
    yield 1.3;
    for (const s of aneis) { const q = s as Extract<Shape, { kind: 'ring' }>, m = (q.r0 + q.r) / 2 + 0.5; g.fx.ring(c.x, c.z, q.r, AGUA, 0.45, 0.08); const gotas = Math.round(4 + m); for (let i = 0; i < gotas; i++) { const t = (i / gotas) * TAU, x = c.x + Math.sin(t) * m, z = c.z + Math.cos(t) * m; g.fx.burst({ x, y: g.height(x, z) + 0.2, z, color: AGUA, n: 2, speed: 1.2, up: 6, size: 0.28, life: 0.5 }); } }
    // um acerto por onda, mesmo na borda entre dois anéis
    const P = g.player.a, s = aneis.find((q) => g.inShape(q, P.x, P.z)); if (s) bate(g, a, s, 0.13);
    som(g, 'agua', c); g.fx.shake(0.3); yield 0.35;
  }
  a.model?.stop(0.3); yield 0.8;
}
function* fase2(g: Game, a: Actor): Script {
  a.data.f2 = true; g.status(a, 'invuln', 2.4);
  yield* g.boss.leap(g.boss.center.x, g.boss.center.z, 0.8, 5);
  boom(g, a.x, a.z, 6, AGUA, 0.8); a.model?.play('roar'); som(g, 'rugido', a); som(g, 'agua', a); g.boss.announce('O Dique desperta!', 2.5); yield 1.5;
  a.statuses = a.statuses.filter((s) => s.id !== 'invuln'); g.boss.summon('jacare', 2, 9); yield 0.3;
  yield* mare(g, a);
}

export const boss: BossDef = {
  id: 'cuca', name: 'Cuca', title: 'Bruxa do Dique', desc: 'Jacaroa anciã que embala quem se aproxima do Dique até nunca mais acordar.',
  hp: 4800, atk: 21, def: 14, speed: 4.6, r: 1.7, xp: 1400, aggro: 40, stagger: 140, bars: 60, arena: 20, music: 'boss',
  model: cucaModelo,
  *intro(g, a) {
    vigiar(g, a, (venceu) => {
      g.stage.cine = null;
      for (const m of [...g.actors]) if (m.def_ === LAMPIAO) g.remove(m);
      if (venceu) g.run((function* () { for (let i = 0; i < 12; i++) { g.fx.burst({ x: a.x, y: a.y + 1.5, z: a.z, color: i % 2 ? VERDE : ROXO, n: 30, speed: 5, up: 8, size: 0.5, life: 1.2, spread: 1.5 }); g.fx.shake(0.15); if (i % 3 === 0) g.fx.ring(a.x, a.z, 4 + i, VERDE, 0.7); yield 0.22; } boom(g, a.x, a.z, 9, 0xaaffcc, 0.9); g.fx.pillar(a.x, a.z, 2.5, 18, 0x9affd0, 2); som(g, 'sino', a); })(), null);
    });
    a.model?.play('cantar', { loop: true });
    g.fx.burst({ x: a.x, y: a.y + 1, z: a.z, color: FUMACA, n: 60, speed: 6, up: 2, size: 1.8, life: 1.6, kind: 'smoke', spread: 3 });
    yield* cinematica(g, a, 4.4, 3.2, 1.4, VERDE);
  },
  *brain(g, a) {
    a.data.ghost = false;
    const f2 = !!a.data.f2, hp = g.boss.phase;
    if (!f2 && hp < 0.5) { yield* fase2(g, a); return; }
    // canção de ninar aos 72% e 30%
    const marca = a.data.canto ?? 0;
    if ((marca === 0 && hp < 0.72) || (marca === 1 && hp < 0.3) || a.data.force === 'ninar') {
      a.data.force = undefined; a.data.canto = marca + 1; a.data.ninando = true; (a.data.log ??= []).push('ninar');
      a.model?.play('cantar', { loop: true }); g.run(ninar(g, a), null); yield 1.4; a.model?.stop(0.3); return;
    }
    const perto = hypot(g.player.a.x - a.x, g.player.a.z - a.z) < 9;
    const ops: [string, number][] = [['frascos', perto ? 2 : 3], ['garras', 3], ['rabada', perto ? 2.5 : 1], ['runa', 2], ['canto', 1.8]];
    if (!a.data.ninando) ops.push(['ilusoes', 1.6]);
    if (f2 && !a.data.ninando) ops.push(['mare', 1.8]);
    switch (escolher(g, a, ops)) {
      case 'frascos': yield* frascos(g, a, f2); break;
      case 'garras': yield* garras(g, a, f2); break;
      case 'rabada': yield* rabada(g, a); break;
      case 'runa': yield* runa(g, a, f2); break;
      case 'canto': yield* canto(g, a); break;
      case 'ilusoes': yield* ilusoes(g, a); break;
      case 'mare': yield* mare(g, a); break;
    }
    if (f2 && g.rand() < 0.12 && g.actors.filter((m) => !m.dead && m.data.summon && m.def_ !== LAMPIAO).length === 0) { a.model?.play('roar'); g.boss.summon('jacare', 2, 9); yield 1; }
    a.model?.stop(0.25);
    yield* g.boss.chase(6, f2 ? 0.5 : 0.8);
    yield f2 ? 0.45 : 0.7;
  },
};
