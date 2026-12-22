/** Estado e ferramentas de luta contra chefe: arena, barras, quebra (stagger) e contra-ataque (brilho azul). */
import type { Actor, BossDef, HitOpts, Script, Shape } from '../core/types';
import type { Game } from './game';
import { dampAngle, hypot } from '../core/math';
export class BossKit {
  active: Actor | null = null; def: BossDef | null = null; private counterT = 0; private countered = false; staggered = 0; private back: { x: number; z: number } | null = null; mech: { text: string; t: number; dur: number } | null = null;
  constructor(private g: Game) {}
  start(a: Actor, d: BossDef) { const g = this.g; this.active = a; this.def = d; this.counterT = this.staggered = 0; g.col.arena = { x: a.x, z: a.z, r: d.arena }; g.spawner.clear(a); g.fx.arena(a.x, a.z, d.arena, true); g.bus.emit('bossStart', { boss: a, def: d }); a.yaw = Math.atan2(g.player.a.x - a.x, g.player.a.z - a.z); const self = this; g.run((function* () { if (d.intro) { g.status(a, 'invuln', 30); yield* d.intro(g, a); a.statuses = []; } while (!a.dead && self.active === a) { if (self.staggered > 0) { yield 0.1; continue; } yield* d.brain(g, a); yield 0.05; } })(), a); }
  end(won: boolean) { const a = this.active, g = this.g; if (!a) return; this.active = null; this.mech = null; g.fx.arena(a.x, a.z, this.def!.arena, false); g.col.arena = null; g.fx.clearTelegraphs(); g.bus.emit('bossEnd', { boss: a, won }); if (!won) g.remove(a); for (const m of [...g.actors]) if (m.data.summon && !m.dead) g.kill(g.player.a, m); }
  /** centro da arena */
  get center() { const c = this.g.col.arena; return c ?? { x: this.active!.x, z: this.active!.z, r: 18 }; }
  get phase() { const a = this.active; return a ? a.hp / a.hpMax : 1; }
  update(dt: number) { if (this.counterT > 0) this.counterT -= dt; if (this.mech) { this.mech.t -= dt; if (this.mech.t <= 0) this.mech = null; } const a = this.active; if (!a) return; if (this.staggered > 0) { this.staggered -= dt; if (this.staggered <= 0) { a.data.stagger = a.data.staggerMax; a.data.vuln = 1; a.model?.stop(0.3); } } }
  onHit(a: Actor, o: HitOpts) { if (o.counter && this.counterT > 0) { this.counterT = 0; this.countered = true; this.g.fx.counter(a); this.g.bus.emit('bossCounter', { boss: a, ok: true }); } if (this.staggered > 0) return; a.data.stagger -= (o.stagger ?? o.mult * 2.2); if (a.data.stagger <= 0) this.breakNow(3.2); }
  /** derruba o chefe por `t` segundos: cancela o padrao atual e recebe +30% de dano */
  breakNow(t: number) { const a = this.active, g = this.g; if (!a || a.dead) return; a.data.stagger = 0; this.staggered = t; a.data.vuln = 1.3; g.cancel(a); g.fx.clearTelegraphs(); a.lift = 0; a.model?.play('stun', { loop: true }); g.fx.shake(0.5); g.bus.emit('bossStagger', { boss: a }); const d = this.def!, self = this; g.run((function* () { yield t; while (!a.dead && self.active === a) { if (self.staggered > 0) { yield 0.1; continue; } yield* d.brain(g, a); yield 0.05; } })(), a); }
  /** brilha azul por `dur`; devolve true se o jogador contra-atacou (o chefe cai sozinho nesse caso) */
  *counterWindow(dur: number): Generator<number, boolean, void> { const a = this.active!; this.counterT = dur; this.countered = false; a.model?.flash(0x2f8bff, dur); this.g.fx.counterGlow(a, dur); for (let t = 0; t < dur; t += 0.05) { yield 0.05; if (this.countered) { this.breakNow(2.6); return true; } } this.g.bus.emit('bossCounter', { boss: a, ok: false }); return false; }
  /** anuncia mecanica na tela ("Fique perto do chefe!") */
  announce(text: string, dur = 3) { this.mech = { text, t: dur, dur }; }
  /** anda ate ficar a `range` do jogador, no maximo `max` s */
  *chase(range: number, max = 2.5, speedMul = 1): Script { const g = this.g, a = this.active!; for (let t = 0; t < max; t += 1 / 30) { const P = g.player.a, dx = P.x - a.x, dz = P.z - a.z, d = hypot(dx, dz); a.yaw = dampAngle(a.yaw, Math.atan2(dx, dz), 5, 1 / 30); if (d < range + a.r) break; const s = a.speed * speedMul; g.col.move(a, (dx / d) * s / 30, (dz / d) * s / 30, Math.min(a.r, 1.2)); a.model?.setMove(s); yield 1 / 30; } a.model?.setMove(0); }
  *face(t: number, k = 6): Script { const g = this.g, a = this.active!; for (let q = 0; q < t; q += 1 / 30) { a.yaw = dampAngle(a.yaw, Math.atan2(g.player.a.x - a.x, g.player.a.z - a.z), k, 1 / 30); yield 1 / 30; } }
  /** desloca ate o ponto em `dur` s, com arco de altura `h` */
  *leap(x: number, z: number, dur: number, h = 4): Script { const g = this.g, a = this.active!, sx = a.x, sz = a.z, c = this.center, d = hypot(x - c.x, z - c.z), m = c.r - 2; if (d > m) { x = c.x + ((x - c.x) / d) * m; z = c.z + ((z - c.z) / d) * m; } a.data.ghost = true; for (let t = 0; t < dur; t += 1 / 60) { const k = Math.min(1, t / dur); a.x = sx + (x - sx) * k; a.z = sz + (z - sz) * k; a.lift = Math.sin(k * Math.PI) * h; yield 1 / 60; } a.x = x; a.z = z; a.lift = 0; a.data.ghost = false; const o = g.col.resolve(a.x, a.z, Math.min(a.r, 1.2), { x: 0, z: 0, blocked: false }); a.x = o.x; a.z = o.z; }
  /** telegrafo + dano. Espera o tempo do aviso. */
  *strike(s: Shape, windup: number, o: HitOpts, fx?: (s: Shape) => void): Script { const g = this.g, a = this.active!; g.telegraph(s, windup, undefined, { owner: a }); yield windup; fx?.(s); g.hit(a, s, o); }
  /** invoca mobs que somem com o chefe */
  summon(id: string, n: number, r = 8) { const g = this.g, a = this.active!; for (let i = 0; i < n; i++) { const t = (i / n) * 6.28 + g.rand(), m = g.spawnMob(id, a.x + Math.cos(t) * r, a.z + Math.sin(t) * r, a.level); if (m) { m.data.summon = true; m.data.state = 'fight'; m.data.leash = true; g.fx.spawn(m.x, m.z, 0x9a5cff); } } }
  pick<T>(...a: [T, number][]): T { let w = 0; for (const q of a) w += q[1]; let r = this.g.rand() * w; for (const q of a) if ((r -= q[1]) <= 0) return q[0]; return a[0][0]; }
}
