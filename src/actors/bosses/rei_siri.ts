/** Rei Siri, Soberano da Maré Partida: primeiro chefe (Farol da Barra). Ensina cones, linhas, anéis, contra-ataque e quebra. */
import * as THREE from 'three';
import type { Actor, BossDef, Script, Shape } from '../../core/types';
import type { Game } from '../../game/game';
import { TAU } from '../../core/math';
import { modeloReiSiri } from './rei_siri_modelo';

const AGUA = 0x6fd8ff, AREIA = 0xd9b878, ROXO = 0x8a4bff;
const sfx = (g: Game, id: string, x: number, z: number) => g.bus.emit('sfx', { id, x, z });
const rumoJ = (g: Game, a: Actor) => Math.atan2(g.player.a.x - a.x, g.player.a.z - a.z);
const areia = (g: Game, x: number, z: number, n = 18, r = 2) => { const y = g.height(x, z); g.fx.burst({ x, y: y + 0.3, z, color: AREIA, color2: 0x9a7a4a, n, speed: r * 2.2, up: 3, size: 0.9, life: 0.8, kind: 'smoke' }); g.fx.burst({ x, y: y + 0.3, z, color: 0xc9a86a, n, speed: r * 2.5, up: 8, size: 0.25, life: 0.9, grav: 18, kind: 'rock' }); };
const agua = (g: Game, x: number, z: number, n = 14) => { const y = g.height(x, z); g.fx.burst({ x, y: y + 0.3, z, color: 0xd8f6ff, color2: AGUA, n, speed: 4, up: 8, size: 0.35, life: 0.8, grav: 16, kind: 'glow' }); };

/** desfaz estados deixados por um padrão cancelado (quebra ou contra-ataque) */
function arrumar(g: Game, a: Actor) { if (a.model) a.model.root.visible = true; a.data.ghost = false; a.lift = 0; a.statuses = a.statuses.filter((s) => s.id !== 'invuln'); g.stage.cine = null; g.boss.mech = null; }

function* pincadas(g: Game, a: Actor): Script {
  yield* g.boss.chase(3.5, 2);
  const golpes = [['pincaL', 0.85, 2.0, 7.5, 1.7], ['pincaR', 0.7, 1.8, 7, 1.7], ['pinca2', 0.95, 2.4, 8.5, 2.2]] as const;
  for (const [anim, t, mult, r, ang] of golpes) {
    a.yaw = rumoJ(g, a); const s: Shape = { kind: 'cone', x: a.x, z: a.z, yaw: a.yaw, r, angle: ang };
    a.model?.play(anim, { dur: t / 0.5 });
    yield* g.boss.strike(s, t, { mult, knock: 6 }, () => { sfx(g, 'pesado', a.x, a.z); const x = a.x + Math.sin(a.yaw) * r * 0.65, z = a.z + Math.cos(a.yaw) * r * 0.65; areia(g, x, z, 14); g.fx.slash({ x: a.x, y: a.y + 1.2, z: a.z, yaw: a.yaw, r: r * 0.85, arc: ang, color: AGUA, dur: 0.28, width: 0.4 }); g.fx.shake(0.3); });
    yield 0.25;
  }
}
function* investida(g: Game, a: Actor): Script {
  yield* g.boss.face(0.4);
  const vezes = g.boss.phase < 0.55 ? 2 : 1;
  for (let v = 0; v < vezes; v++) {
    a.yaw = rumoJ(g, a); const yaw = a.yaw, c = g.boss.center;
    const len = Math.min(22, Math.max(12, Math.hypot(g.player.a.x - a.x, g.player.a.z - a.z) + 7)), s: Shape = { kind: 'rect', x: a.x, z: a.z, yaw, len, wid: 5.6 };
    g.telegraph(s, v ? 0.9 : 1.5, undefined, { owner: a }); a.model?.play('armar', { dur: 1, hold: true }); sfx(g, 'aviso', a.x, a.z);
    if (v) yield 0.9; else { if (yield* g.boss.counterWindow(1.15)) return; yield 0.35; }
    a.model?.play('investida', { loop: true }); sfx(g, 'pesado', a.x, a.z); g.hit(a, s, { mult: 2.6, knock: 14 });
    let x = a.x + Math.sin(yaw) * len, z = a.z + Math.cos(yaw) * len; const d = Math.hypot(x - c.x, z - c.z), m = c.r - 3; if (d > m) { x = c.x + ((x - c.x) / d) * m; z = c.z + ((z - c.z) / d) * m; }
    const sx = a.x, sz = a.z; for (let i = 1; i <= 4; i++) g.after(i * 0.11, () => { const k = i / 4; areia(g, sx + (x - sx) * k, sz + (z - sz) * k, 10); }, a);
    yield* g.boss.leap(x, z, 0.48, 0); a.model?.stop(0.2); g.fx.shake(0.45); areia(g, a.x, a.z, 20, 3); yield 0.35;
  }
}
function cair(g: Game, x: number, z: number, dur: number) {
  const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), new THREE.MeshStandardMaterial({ color: g.rand() < 0.5 ? 0x8ad8f0 : 0x6d7a80, emissive: 0x124a66, roughness: 0.3, flatShading: true }));
  const y = g.height(x, z); g.fx.object(o, dur, (k) => { o.position.set(x, y + 0.5 + (1 - k * k) * 15, z); o.rotation.set(k * 5, k * 3, 0); });
}
function* chuva(g: Game, a: Actor): Script {
  a.model?.play('chuva'); sfx(g, 'rugido', a.x, a.z);
  const c = g.boss.center, n = g.boss.phase < 0.55 ? 18 : 13;
  for (let i = 0; i < n; i++) {
    const P = g.player.a, mira = i % 4 === 0, t = g.rand() * TAU, d = Math.sqrt(g.rand()) * (c.r - 3), x = mira ? P.x : c.x + Math.sin(t) * d, z = mira ? P.z : c.z + Math.cos(t) * d, s: Shape = { kind: 'circle', x, z, r: 2.4 };
    cair(g, x, z, 1.25);
    g.telegraph(s, 1.25, () => { g.hit(a, s, { mult: 1.6, knock: 3 }); agua(g, x, z); areia(g, x, z, 6, 1); g.fx.ring(x, z, 2.6, AGUA, 0.35); g.fx.decal('water', x, z, 2.2, 2.5); sfx(g, 'agua', x, z); }, { owner: a });
    yield 0.16;
  }
  yield 1.2;
}
function* giro(g: Game, a: Actor): Script {
  yield* g.boss.chase(2.5, 1.8, 1.2);
  const voltas = g.boss.phase < 0.55 ? 2 : 1;
  a.model?.play('preparaGiro', { dur: 1.2, hold: true }); g.boss.announce('Cole no casco!', 2);
  const s: Shape = { kind: 'ring', x: a.x, z: a.z, r0: 4, r: 10 };
  yield* g.boss.strike(s, 1.3, { mult: 2.8, knock: 10 }, () => { a.model?.play('giro'); sfx(g, 'corte', a.x, a.z); for (let i = 0; i < 4; i++) g.fx.slash({ x: a.x, y: a.y + 1.1, z: a.z, yaw: i * 1.57, r: 8.5 - (i % 2) * 2, arc: 3.4, color: AGUA, dur: 0.4, width: 0.45, delay: i * 0.08 }); for (let i = 0; i < 12; i++) areia(g, a.x + Math.sin(i * 0.52) * 7, a.z + Math.cos(i * 0.52) * 7, 4, 1); g.fx.shake(0.45); });
  yield 0.6;
  if (voltas > 1) { const c2: Shape = { kind: 'circle', x: a.x, z: a.z, r: 4.6 }; a.model?.play('onda', { dur: 1.45 }); yield* g.boss.strike(c2, 1.0, { mult: 2.4, knock: 9 }, () => { sfx(g, 'pesado', a.x, a.z); g.fx.ring(a.x, a.z, 4.8, AGUA, 0.4, 0.3); areia(g, a.x, a.z, 24, 3); }); }
}
function* mergulho(g: Game, a: Actor): Script {
  a.model?.play('mergulho', { dur: 0.9, hold: true }); sfx(g, 'pesado', a.x, a.z); areia(g, a.x, a.z, 26, 3);
  yield 0.45; areia(g, a.x, a.z, 20, 2.5); g.status(a, 'invuln', 8); a.data.ghost = true; yield 0.45; if (a.model) a.model.root.visible = false;
  g.fx.decal('crack', a.x, a.z, 3, 3, ROXO);
  // rastro de areia perseguindo o herói
  let x = a.x, z = a.z;
  for (let t = 0; t < 1.6; t += 0.1) { const P = g.player.a, dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz) || 1, v = Math.min(d, 1.1); x += (dx / d) * v; z += (dz / d) * v; areia(g, x, z, 4, 0.7); yield 0.1; }
  const c = g.boss.center, d = Math.hypot(g.player.a.x - c.x, g.player.a.z - c.z), m = c.r - 3, k = d > m ? m / d : 1; x = c.x + (g.player.a.x - c.x) * k; z = c.z + (g.player.a.z - c.z) * k;
  const s: Shape = { kind: 'circle', x, z, r: 5 };
  g.telegraph(s, 1.15, undefined, { owner: a }); sfx(g, 'aviso', x, z); yield 0.85; a.x = x; a.z = z; if (a.model) a.model.root.visible = true; a.model?.play('emergir', { dur: 1 }); yield 0.3;
  a.statuses = a.statuses.filter((q) => q.id !== 'invuln'); a.data.ghost = false; g.hit(a, s, { mult: 3, knock: 12 }); areia(g, x, z, 40, 4); g.fx.ring(x, z, 6, AREIA, 0.45, 0.35); g.fx.decal('crack', x, z, 4.5, 4, ROXO); g.fx.shake(0.65); sfx(g, 'explosao', x, z);
  yield 1;
}
function* mare(g: Game, a: Actor): Script {
  const c = g.boss.center; yield* g.boss.leap(c.x, c.z, 0.9, 4); areia(g, a.x, a.z, 24, 3); yield* g.boss.face(0.3);
  g.boss.announce('Maré partida! Fique entre as ondas', 3.5);
  const yaw = rumoJ(g, a) + (g.rand() < 0.5 ? 1.5708 : 0.7854), fx = Math.sin(yaw), fz = Math.cos(yaw);
  const passo = g.rand() < 0.5 ? 0 : 1;
  for (let w = 0; w < 3; w++) {
    const faixas: Shape[] = [];
    for (let i = -5; i <= 5; i++) { if (((i + w + passo) & 1) !== 0) continue; const o = i * 4.4; if (Math.abs(o) >= c.r - 0.5) continue; const L = Math.sqrt(c.r * c.r - o * o); faixas.push({ kind: 'rect', x: c.x + fz * o - fx * L, z: c.z - fx * o - fz * L, yaw, len: L * 2, wid: 4.2 }); }
    a.model?.play('onda', { dur: 1.9 }); for (const s of faixas) g.telegraph(s, 1.35, undefined, { owner: a }); sfx(g, 'aviso', a.x, a.z);
    yield 1.35;
    let pegou = false;
    for (const s of faixas) if (s.kind === 'rect') { if (!pegou && g.inShape(s, g.player.a.x, g.player.a.z)) { g.hit(a, s, { mult: 2.2, knock: 5 }); pegou = true; } for (let d = 1; d < s.len; d += 3) g.after((d / s.len) * 0.3, () => { agua(g, s.x + fx * d, s.z + fz * d, 7); g.fx.decal('water', s.x + fx * d, s.z + fz * d, 2, 1.2); }); }
    sfx(g, 'agua', c.x, c.z); g.fx.shake(0.35); yield 0.45;
  }
  yield 0.5;
}
function* ninhada(g: Game, a: Actor): Script {
  a.model?.play('rugido'); sfx(g, 'rugido', a.x, a.z); g.boss.announce('A ninhada atende ao rei!', 2.5); yield 0.6; g.fx.shake(0.4); g.boss.summon('siri', 3, 7); yield 0.9;
}
function* carapaca(g: Game, a: Actor): Script {
  const c = g.boss.center; yield* g.boss.leap(c.x, c.z, 0.8, 4); areia(g, a.x, a.z, 24, 3); g.fx.shake(0.4);
  a.data.stagger = a.data.staggerMax * 0.55; g.boss.announce('Quebre a carapaça!', 10); a.model?.play('carga', { loop: true }); sfx(g, 'rugido', a.x, a.z);
  const s: Shape = { kind: 'circle', x: a.x, z: a.z, r: 15 }; g.telegraph(s, 10, undefined, { owner: a });
  for (let t = 0; t < 10; t += 0.25) { const k = t / 10; g.fx.burst({ x: a.x, y: a.y + 2, z: a.z, color: 0xc9a0ff, color2: ROXO, n: 3 + Math.round(k * 12), speed: 2 + k * 4, up: 2 + k * 5, size: 0.3, life: 0.7, spread: 3, kind: 'ember' }); if (t % 1 === 0) { g.fx.ring(a.x, a.z, 4 + k * 10, ROXO, 0.6); g.fx.light(a.x, a.y + 3, a.z, ROXO, 25 + k * 60, 0.5, 18); sfx(g, 'arcano', a.x, a.z); } yield 0.25; }
  g.hit(a, s, { mult: 9, knock: 16 }); g.fx.shake(1); g.fx.punch(1); sfx(g, 'explosao', a.x, a.z); g.fx.pillar(a.x, a.z, 4, 18, ROXO, 1); g.fx.ring(a.x, a.z, 15, ROXO, 0.7, 0.5);
  for (let i = 0; i < 24; i++) { const r = 4 + (i % 3) * 4.5, x = a.x + Math.sin(i * 0.81) * r, z = a.z + Math.cos(i * 0.81) * r; g.after(r * 0.025, () => { g.fx.pillar(x, z, 0.8, 4, ROXO, 0.5); areia(g, x, z, 6, 1); }); }
  g.boss.mech = null; a.data.stagger = a.data.staggerMax; a.model?.stop(0.3); yield 1.5;
}

export const boss: BossDef = {
  id: 'rei_siri', name: 'Rei Siri', title: 'Soberano da Maré Partida', desc: 'O senhor dos siris, inchado pelo Caos sob o Farol da Barra.',
  hp: 3700, atk: 18, def: 10, speed: 4.4, r: 2.3, xp: 550, aggro: 30, bars: 20, stagger: 105, arena: 19, music: 'chefe',
  model: modeloReiSiri,
  *intro(g, a) {
    const y = g.height(a.x, a.z), yaw = a.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw);
    const cine = { pos: new THREE.Vector3(a.x + fx * 13 + fz * 3, y + 6, a.z + fz * 13 - fx * 3), look: new THREE.Vector3(a.x, y + 1.8, a.z), w: 0 };
    g.stage.cine = cine; a.model?.play('mergulho', { dur: 0.01, hold: true, fade: 0.001 });
    for (let t = 0; t < 0.7; t += 0.05) { cine.w = Math.min(1, t / 0.6); g.fx.shake(0.12); if (((t * 20) | 0) % 2 === 0) areia(g, a.x + (g.rand() - 0.5) * 5, a.z + (g.rand() - 0.5) * 4, 6, 1.5); yield 0.05; }
    cine.w = 1; a.model?.play('emergir', { dur: 1.1 }); areia(g, a.x, a.z, 60, 4.5); agua(g, a.x, a.z, 40); g.fx.shake(0.7); sfx(g, 'explosao', a.x, a.z); g.fx.decal('crack', a.x, a.z, 5, 6, ROXO);
    yield 0.8; a.model?.play('rugido', { dur: 1.3 }); yield 0.25; sfx(g, 'rugido', a.x, a.z); g.fx.shake(0.8); g.fx.ring(a.x, a.z, 12, AGUA, 0.8, 0.3); g.fx.punch(0.7);
    yield 0.65; for (let t = 0; t < 0.4; t += 0.05) { cine.w = 1 - t / 0.4; yield 0.05; }
    g.stage.cine = null;
  },
  *brain(g, a) {
    arrumar(g, a);
    const f = g.boss.phase, d = a.data; d.quebraEm ??= g.time + 70;
    if (f < 0.55 && !d.fase2) { d.fase2 = true; a.model?.play('rugido'); sfx(g, 'rugido', a.x, a.z); g.fx.shake(0.8); g.fx.ring(a.x, a.z, 14, ROXO, 0.9, 0.4); g.fx.pillar(a.x, a.z, 2.5, 12, ROXO, 1.2); g.boss.announce('A maré se parte!', 2); yield 1.5; yield* ninhada(g, a); d.last = 'mare'; yield* mare(g, a); }
    else if ((f < 0.78 && !d.q1) || (f < 0.3 && !d.q2) || g.time > d.quebraEm) { if (f < 0.3) d.q2 = true; d.q1 = true; d.quebraEm = g.time + 60; d.last = 'carapaca'; yield* carapaca(g, a); }
    else {
      const P = g.player.a, dist = Math.hypot(P.x - a.x, P.z - a.z) - a.r, f2 = f < 0.55, vivos = g.actors.some((m) => m.data.summon && !m.dead);
      const ops = ([['pincadas', dist < 8 ? 4 : 2], ['investida', dist > 6 ? 3.5 : 2], ['chuva', 2], ['giro', dist < 7 ? 2.5 : 1.2], ['mergulho', dist > 9 ? 3 : 1.5], ['mare', f2 ? 2.5 : 0], ['ninhada', f2 && !vivos && g.time > (d.ninhoEm ?? 0) ? 1 : 0]] as [string, number][]).filter(([n, w]) => w > 0 && n !== d.last);
      // o primeiro de cada tipo sai em ordem, para ensinar
      const ordem = ['pincadas', 'investida', 'chuva', 'giro', 'mergulho']; d.n ??= 0;
      const p = d.n < ordem.length ? ordem[d.n++] : g.boss.pick(...ops); d.last = p;
      if (p === 'ninhada') d.ninhoEm = g.time + 40;
      yield* ({ pincadas, investida, chuva, giro, mergulho, mare, ninhada } as Record<string, (g: Game, a: Actor) => Script>)[p](g, a);
    }
    yield* g.boss.face(0.6 + g.rand() * 0.5, 3);
  },
  onDeath(g, a) {
    arrumar(g, a); const x = a.x, z = a.z; sfx(g, 'rugido', x, z); g.fx.shake(0.8);
    g.run((function* () {
      for (let i = 0; i < 14; i++) { const t = i * 2.4, r = 0.5 + (i % 3) * 0.8, px = x + Math.sin(t) * r, pz = z + Math.cos(t) * r; g.fx.burst({ x: px, y: g.height(x, z) + 2.2, z: pz, color: 0xd9b8ff, color2: ROXO, n: 22, speed: 8, up: 6, size: 0.35, life: 0.8, grav: 8, kind: 'spark' }); g.fx.light(px, g.height(x, z) + 3, pz, ROXO, 50, 0.3, 14); g.fx.shake(0.25); sfx(g, i % 3 ? 'impacto' : 'quebra', px, pz); yield 0.12; }
      g.fx.pillar(x, z, 0.9, 16, 0x1f8fc0, 1.2); g.fx.ring(x, z, 16, AGUA, 1, 0.07); agua(g, x, z, 36); areia(g, x, z, 30, 5); g.fx.shake(1); g.fx.punch(0.35); sfx(g, 'explosao', x, z); g.fx.decal('water', x, z, 6, 8);
    })());
  },
};
