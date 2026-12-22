/** Nucleo da simulacao. Nao depende de UI nem de audio (eles escutam `bus`). */
import * as THREE from 'three';
import type { Actor, BossDef, CharSave, HeroDef, HitOpts, MobDef, Script, Shape, Stats, StatusId, Vec2 } from '../core/types';
import { Bus } from '../core/events';
import type { Input } from '../core/input';
import { City } from '../map/city';
import { Collision } from '../map/collision';
import { FlowField } from '../map/flow';
import type { World } from '../world/world';
import type { Stage } from '../render/stage';
import type { Fx } from '../vfx/fx';
import { clamp, hypot, wrap } from '../core/math';
import { computeStats, defFactor, mobAtk, mobHp, mobXp, packAtk, PACK_HP, xpNeed, MAX_LEVEL } from './balance';
import { BOSS, HEROES, MOBS } from './registry';
import { Player } from './player';
import { updateMob } from './ai';
import { BossKit } from './bosskit';
import { Spawner } from './spawner';
import { PORTS } from './zones';

export interface Projectile { x: number; y: number; z: number; vx: number; vz: number; vy: number; r: number; t: number; team: 0 | 1; src: Actor; hit: HitOpts; pierce: number; done: Set<number>; homing: number; target: Actor | null; obj: THREE.Object3D | null; wall: boolean; onHit?: (dst: Actor | null, p: Projectile) => void; onStep?: (p: Projectile, dt: number) => void; dead: boolean }
/** objeto do mundo com o qual o jogador interage (tecla G) */
export interface Interact { id: string; x: number; z: number; r: number; label: string; kind: 'npc' | 'port' | 'boss' | 'rift' | 'chest' | 'other'; use: () => void; obj?: THREE.Object3D; hidden?: boolean; update?(dt: number, near: boolean): void }

export class Game {
  bus = new Bus(); col: Collision; flow: FlowField; actors: Actor[] = []; projectiles: Projectile[] = []; interacts: Interact[] = []; time = 0; timeScale = 1; private freeze = 0;
  player!: Player; hero!: HeroDef; save!: CharSave; stats!: Stats; boss = new BossKit(this); spawner = new Spawner(this); paused = false; seed = 7; private scripts: { g: Script; wait: number; owner: Actor | null; dead?: boolean }[] = []; private nid = 1;
  /** atualizadores extras (missoes, fendas...) */
  systems: { update(dt: number): void }[] = [];
  constructor(public city: City, public world: World | null, public stage: Stage, public fx: Fx, public input: Input) { this.col = (world as any)?.col ?? new Collision(city); this.flow = new FlowField(this.col); }
  rand = () => { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; };
  height(x: number, z: number) { return this.city.height(x, z); }

  // ------------------------------------------------------------ roteiros
  run(g: Script, owner: Actor | null = null) { const s: { g: Script; wait: number; owner: Actor | null; dead?: boolean } = { g, wait: 0, owner }; if (this.stepScript(s, 0)) this.scripts.push(s); return s; }
  after(t: number, f: () => void, owner: Actor | null = null) { this.run((function* () { yield t; f(); })(), owner); }
  cancel(owner: Actor) { for (const s of this.scripts) if (s.owner === owner) s.dead = true; }
  private stepScript(s: { g: Script; wait: number; owner: Actor | null; dead?: boolean }, dt: number): boolean { if (s.owner?.dead || s.dead) return false; s.wait -= dt; let n = 0; while (s.wait <= 0) { let r; try { r = s.g.next(); } catch (e) { console.error('[roteiro]', e); return false; } if (r.done) return false; s.wait += Math.max(r.value || 0, 0) || 1e-6; if (!r.value || ++n > 200) { s.wait = Math.max(s.wait, 1e-6); break; } } return true; }

  // ------------------------------------------------------------ atores
  add(a: Partial<Actor> & { kind: Actor['kind']; x: number; z: number }): Actor { const o: Actor = { id: this.nid++, team: 1, name: '', y: this.height(a.x, a.z), yaw: 0, r: 0.45, vx: 0, vz: 0, lift: 0, hp: 1, hpMax: 1, atk: 1, def: 0, speed: 4, level: 1, dead: false, deadT: 0, statuses: [], model: null, data: {}, ...a }; this.actors.push(o); if (o.model) { this.stage.scene.add(o.model.root); this.sync(o); } return o; }
  remove(a: Actor) { const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); a.model?.dispose(); a.model = null; a.dead = true; this.cancel(a); }
  private sync(a: Actor) { const m = a.model; if (!m) return; m.root.position.set(a.x, a.y + a.lift, a.z); m.root.rotation.y = a.yaw; }
  spawnMob(id: string, x: number, z: number, level: number, o: { elite?: boolean; hpMul?: number } = {}): Actor | null {
    const d = MOBS[id]; if (!d) return null; const p = this.col.nearestFree(x, z, d.r, 12); if (!p) return null; let model = null; try { model = d.model(); } catch (e) { console.error('[modelo ' + id + ']', e); return null; }
    const hp = mobHp(d.hp, level) * PACK_HP * (o.hpMul ?? 1); return this.add({ kind: 'mob', name: d.name, x: p.x, z: p.z, yaw: this.rand() * 6.28, r: d.r, hp, hpMax: hp, atk: mobAtk(d.atk, level) * packAtk(level), def: d.def + level * 1.5, speed: d.speed, level, def_: d, model, data: { cds: {}, home: { ...p }, state: 'idle' } });
  }
  spawnBoss(id: string, x: number, z: number, level: number): Actor | null {
    const d = BOSS[id]; if (!d) return null; const model = d.model(), hp = mobHp(d.hp, level); const a = this.add({ kind: 'boss', name: d.name, x, z, r: d.r, hp, hpMax: hp, atk: mobAtk(d.atk, level), def: d.def + level * 1.5, speed: d.speed, level, def_: d, model, data: { cds: {}, stagger: d.stagger, staggerMax: d.stagger } }); this.boss.start(a, d); return a;
  }
  enter(save: CharSave) { // coloca o personagem no mundo
    if (this.boss.active) this.boss.end(false); this.col.arena = null;
    if (this.player) this.remove(this.player.a); for (const a of [...this.actors]) if (a.kind !== 'npc') this.remove(a); this.projectiles.forEach((p) => p.obj?.removeFromParent()); this.projectiles = []; this.scripts = [];
    save.ports = PORTS.map((p) => p.id); // todos os Marcos já servem para viajar
    this.save = save; this.hero = HEROES[save.cls]; this.stats = computeStats(this.hero, save); const p = this.col.nearestFree(save.pos.x, save.pos.z, 0.5) ?? save.pos; this.player = new Player(this, p); this.refreshStats(true); this.stage.focus.set(p.x, this.height(p.x, p.z), p.z);
  }
  refreshStats(full = false) { const s = (this.stats = computeStats(this.hero, this.save)), a = this.player.a, k = full ? 1 : a.hp / a.hpMax; a.hpMax = s.hp; a.hp = s.hp * k; a.atk = s.atk; a.def = s.def; a.speed = s.speed; a.level = this.save.level; this.player.mpMax = s.mp; if (full) this.player.mp = s.mp; }
  teleport(x: number, z: number) { const p = this.col.nearestFree(x, z, 0.5) ?? { x, z }, a = this.player.a; a.x = p.x; a.z = p.z; a.y = this.height(p.x, p.z); a.vx = a.vz = 0; this.spawner.clear(); this.save.pos = { x: p.x, z: p.z }; }

  // ------------------------------------------------------------ consultas
  inShape(s: Shape, x: number, z: number, r = 0): boolean { const dx = x - s.x, dz = z - s.z; if (s.kind === 'circle') return dx * dx + dz * dz <= (s.r + r) ** 2; if (s.kind === 'ring') { const d = hypot(dx, dz); return d <= s.r + r && d >= s.r0 - r; } if (s.kind === 'cone') { const d = hypot(dx, dz); if (d > s.r + r) return false; if (d < r + 0.3) return true; return Math.abs(wrap(Math.atan2(dx, dz) - s.yaw)) <= s.angle / 2 + Math.atan2(r, d); } const f = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw), q = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw); return f >= -r && f <= s.len + r && Math.abs(q) <= s.wid / 2 + r; }
  foes(of: Actor) { return this.actors.filter((a) => !a.dead && a.kind !== 'npc' && a.team !== of.team); }
  nearest(from: Vec2, of: Actor, max = 30, skip?: Set<number>): Actor | null { let b: Actor | null = null, d = max; for (const a of this.foes(of)) { if (skip?.has(a.id)) continue; const e = hypot(a.x - from.x, a.z - from.z) - a.r; if (e < d) { d = e; b = a; } } return b; }
  has(a: Actor, id: StatusId) { return a.statuses.some((s) => s.id === id); }
  stat(a: Actor, id: StatusId) { let v = 0; for (const s of a.statuses) if (s.id === id) v = Math.max(v, s.v); return v; }

  // ------------------------------------------------------------ dano
  /** acerta todos os inimigos de `src` dentro da forma. Devolve quem foi atingido. */
  hit(src: Actor, s: Shape, o: HitOpts): Actor[] { const out: Actor[] = []; for (const a of this.foes(src)) if (this.inShape(s, a.x, a.z, a.r)) { this.damage(src, a, { knockFrom: { x: s.kind === 'circle' || s.kind === 'ring' ? s.x : src.x, z: s.kind === 'circle' || s.kind === 'ring' ? s.z : src.z }, ...o }); out.push(a); } return out; }
  damage(src: Actor, dst: Actor, o: HitOpts): number {
    if (dst.dead || dst.kind === 'npc') return 0; if (this.has(dst, 'invuln')) { return 0; }
    const isP = src === this.player?.a, crit = this.rand() < (isP ? this.stats.crit : 0.05) + (o.crit ?? 0) + (this.has(src, 'furia') ? 0.1 : 0) + (this.has(dst, 'mark') ? 0.15 : 0); let d = src.atk * o.mult * defFactor(dst.def) * (0.92 + this.rand() * 0.16) * (1 + this.stat(src, 'power') + this.stat(src, 'furia')) * (this.has(dst, 'furia') ? 1.1 : 1) * (1 - Math.min(0.8, this.stat(dst, 'armor'))) * (this.has(dst, 'mark') ? 1.15 : 1); if (crit) d *= isP ? this.stats.critDmg : 1.5; if (dst.data.vuln) d *= dst.data.vuln;
    d = Math.max(1, Math.round(d)); const sh = dst.statuses.find((s) => s.id === 'shield'); let real = d; if (sh) { const ab = Math.min(sh.v, real); sh.v -= ab; real -= ab; if (sh.v <= 0) sh.t = 0; } dst.hp -= real; dst.data.lastHit = this.time; if (dst.kind === 'mob') dst.data.state = 'fight';
    const from = o.knockFrom ?? src, kx = dst.x - from.x, kz = dst.z - from.z, l = hypot(kx, kz) || 1; if (o.knock && dst.kind !== 'boss' && !(dst.def_ as MobDef)?.tier?.startsWith('elite')) { dst.vx += (kx / l) * o.knock; dst.vz += (kz / l) * o.knock; }
    if (dst.kind === 'boss') this.boss.onHit(dst, o); else if (dst.kind === 'mob' && (o.mult > 0.9 || o.knock) && (dst.def_ as MobDef).tier !== 'elite') dst.data.flinch = 0.22; dst.model?.flash(dst === this.player?.a ? 0xff3322 : 0xffffff, 0.12); if (dst.kind === 'mob' && !(dst.data.busy > 0)) dst.model?.play('hit');
    if (!o.noFx) this.fx.impact(dst.x, dst.y + (dst.model?.height ?? 1.6) * 0.55, dst.z, o.color ?? 0xffe0b0, crit, Math.atan2(kx, kz)); if (o.hitstop && isP) this.freeze = Math.max(this.freeze, o.hitstop);
    if (o.status) this.status(dst, o.status.id, o.status.dur, o.status.v ?? 0, src); this.bus.emit('hit', { src, dst, dmg: d, crit, color: o.color, sfx: o.sfx }); if (isP) this.player.onHit(d); if (dst.hp <= 0) this.kill(src, dst); return d;
  }
  heal(dst: Actor, v: number) { if (dst.dead) return; v = Math.min(v, dst.hpMax - dst.hp); if (v <= 0) return; dst.hp += v; this.bus.emit('heal', { dst, v: Math.round(v) }); }
  status(dst: Actor, id: StatusId, dur: number, v = 0, src?: Actor) { if (dst.kind === 'boss' && (id === 'freeze' || id === 'stun' || id === 'slow' || id === 'chill')) return; if (this.has(dst, 'invuln') && src && src.team !== dst.team) return; const e = dst.statuses.find((s) => s.id === id); if (e) { e.t = Math.max(e.t, dur); e.dur = Math.max(e.dur, dur); e.v = Math.max(e.v, v); return; } dst.statuses.push({ id, t: dur, dur, v, src, tick: 0.5 }); }
  kill(src: Actor, dst: Actor) {
    if (dst.dead) return; dst.dead = true; dst.hp = 0; dst.deadT = 0; dst.statuses = []; this.cancel(dst); dst.model?.play('die', { hold: true }); this.bus.emit('kill', { src, dst });
    if (dst === this.player.a) { this.bus.emit('playerDeath', {}); return; } const d = dst.def_; (d as MobDef)?.onDeath?.(this, dst); if (d) { this.save.kills++; this.gainXp(mobXp(d.xp, dst.level) * (dst.kind === 'mob' ? 0.85 : 1)); } if (dst.kind === 'boss') this.boss.end(true);
  }
  gainXp(v: number) { const s = this.save; if (s.level >= MAX_LEVEL) return; const gap = 1; v = Math.round(v * gap); s.xp += v; this.bus.emit('xp', { v }); while (s.level < MAX_LEVEL && s.xp >= xpNeed(s.level)) { s.xp -= xpNeed(s.level); s.level++; s.skillPts++; this.refreshStats(true); this.fx.levelup(this.player.a); this.bus.emit('levelup', { level: s.level }); } if (s.level >= MAX_LEVEL) s.xp = 0; }
  gold(v: number) { this.save.gold += v; if (v > 0) this.bus.emit('gold', { v }); }
  respawn() { const p = this.player; let best = { x: this.save.pos.x, z: this.save.pos.z }, d = 1e18; for (const q of this.spawner.ports()) { const e = (q.x - p.a.x) ** 2 + (q.z - p.a.z) ** 2; if (e < d) { d = e; best = q; } } if (this.boss.active) this.boss.end(false); this.teleport(best.x, best.z); p.revive(); this.bus.emit('respawn', {}); }

  // ------------------------------------------------------------ telegrafos e projeteis
  /** area de aviso no chao; ao encher, chama `then`. Vermelha para inimigos. */
  telegraph(s: Shape, dur: number, then?: () => void, o: { owner?: Actor; color?: number } = {}) { const h = this.fx.telegraph(s, dur, o.color ?? 0xff3b22); const own = o.owner ?? null; this.run((function* () { yield dur; then?.(); })(), own); return h; }
  projectile(o: { src: Actor; x?: number; z?: number; y?: number; yaw: number; speed: number; r?: number; life?: number; hit: HitOpts; pierce?: number; homing?: number; target?: Actor | null; obj?: THREE.Object3D | null; wall?: boolean; vy?: number; onHit?: Projectile['onHit']; onStep?: Projectile['onStep'] }): Projectile {
    const s = o.src, p: Projectile = { x: o.x ?? s.x, z: o.z ?? s.z, y: o.y ?? s.y + 1.1, vx: Math.sin(o.yaw) * o.speed, vz: Math.cos(o.yaw) * o.speed, vy: o.vy ?? 0, r: o.r ?? 0.35, t: o.life ?? 1.6, team: s.team, src: s, hit: o.hit, pierce: o.pierce ?? 0, done: new Set(), homing: o.homing ?? 0, target: o.target ?? null, obj: o.obj ?? null, wall: o.wall ?? true, onHit: o.onHit, onStep: o.onStep, dead: false };
    if (p.obj) { p.obj.position.set(p.x, p.y, p.z); p.obj.rotation.y = o.yaw; this.stage.scene.add(p.obj); } this.projectiles.push(p); return p;
  }
  private stepProjectiles(dt: number) {
    for (const p of this.projectiles) {
      if (p.homing) { if (!p.target || p.target.dead) p.target = this.nearest(p, p.src, 14, p.done); if (p.target) { const sp = hypot(p.vx, p.vz), a = Math.atan2(p.vx, p.vz), b = Math.atan2(p.target.x - p.x, p.target.z - p.z), c = a + clamp(wrap(b - a), -p.homing * dt, p.homing * dt); p.vx = Math.sin(c) * sp; p.vz = Math.cos(c) * sp; } }
      const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt; let wall = false; if (p.wall) { const k = this.col.ray(p.x, p.z, nx, nz); if (k < 1) wall = true; } p.x = nx; p.z = nz; p.y += p.vy * dt; const g = this.height(nx, nz); if (!p.vy) p.y += (g + 1.1 - p.y) * Math.min(1, dt * 10); p.t -= dt; p.onStep?.(p, dt);
      if (!wall) for (const a of this.actors) { if (a.dead || a.kind === 'npc' || a.team === p.team || p.done.has(a.id)) continue; if ((a.x - p.x) ** 2 + (a.z - p.z) ** 2 < (a.r + p.r) ** 2) { p.done.add(a.id); if (this.has(a, 'invuln')) continue; this.damage(p.src, a, { knockFrom: { x: p.x - p.vx, z: p.z - p.vz }, ...p.hit }); p.onHit?.(a, p); if (p.pierce-- <= 0) { p.dead = true; break; } } }
      if (wall || p.t <= 0 || (p.vy < 0 && p.y < g)) { if (!p.dead) p.onHit?.(null, p); p.dead = true; } if (p.obj) { p.obj.position.set(p.x, p.y, p.z); p.obj.rotation.y = Math.atan2(p.vx, p.vz); if (p.dead) { p.obj.removeFromParent(); this.fx.release(p.obj); } }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  // ------------------------------------------------------------ passo
  step(dt: number) {
    if (this.paused) return; if (this.freeze > 0) { this.freeze -= dt; dt *= 0.05; } dt *= this.timeScale; this.time += dt; this.save.time += dt; const P = this.player.a;
    this.world?.update(P.x, P.z, this.time, dt); this.world || this.col.ensure(P.x, P.z); this.player.update(dt); this.flow.update(dt, P.x, P.z);
    { const L = this.scripts, n = L.length; for (let i = 0; i < n; i++) { const s = L[i]; if (!s.dead && !this.stepScript(s, dt)) s.dead = true; } if (L === this.scripts) this.scripts = L.filter((s) => !s.dead); }
    for (const a of [...this.actors]) {
      if (a.dead) { a.deadT += dt; if (a !== P && a.deadT > (a.kind === 'boss' ? 6 : 1.6)) { if (a.model) a.model.root.position.y -= dt * 0.9; if (a.deadT > (a.kind === 'boss' ? 9 : 2.6)) { this.remove(a); continue; } a.model?.update(dt); } else { a.model?.update(dt); this.sync(a); } continue; }
      for (const s of a.statuses) { s.t -= dt; s.tick -= dt; if (s.tick <= 0) { s.tick += 0.5; if ((s.id === 'burn' || s.id === 'bleed' || s.id === 'poison') && s.src) this.damage(s.src, a, { mult: s.v || 0.12, noFx: true, color: s.id === 'burn' ? 0xff7a2a : s.id === 'poison' ? 0x7bd83a : 0xd8323a }); else if (s.id === 'regen') this.heal(a, a.hpMax * (s.v || 0.02)); } if (a.dead) break; } if (a.dead) continue; a.statuses = a.statuses.filter((s) => s.t > 0);
      if (a.kind === 'mob') updateMob(this, a, dt); if (Math.abs(a.vx) + Math.abs(a.vz) > 0.05) { this.col.move(a, a.vx * dt, a.vz * dt, a.r); const k = Math.exp(-7 * dt); a.vx *= k; a.vz *= k; } else a.vx = a.vz = 0;
      const g = this.height(a.x, a.z); a.y += (g - a.y) * Math.min(1, dt * 16); a.model?.update(dt); this.sync(a);
    }
    this.separate(); this.stepProjectiles(dt); this.boss.update(dt); this.spawner.update(dt); for (const s of this.systems) s.update(dt);
    for (const i of this.interacts) i.update?.(dt, hypot(i.x - P.x, i.z - P.z) < i.r); this.fx.update(dt);
  }
  /** interacao mais proxima ao alcance */
  get near(): Interact | null { const P = this.player.a; let b: Interact | null = null, d = 1e9; for (const i of this.interacts) { if (i.hidden) continue; const e = hypot(i.x - P.x, i.z - P.z); if (e < i.r && e < d) { d = e; b = i; } } return b; }
  private separate() { const L = this.actors; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.dead || a.lift > 1) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.dead || b.lift > 1) continue; const dx = b.x - a.x, dz = b.z - a.z, R = (a.r + b.r) * 0.92, d2 = dx * dx + dz * dz; if (d2 >= R * R || d2 < 1e-6) continue; const d = Math.sqrt(d2), o = (R - d) * 0.5, wa = a.kind === 'boss' || a.kind === 'npc' ? 0 : b.kind === 'boss' || b.kind === 'npc' ? 2 : a.kind === 'player' ? 0.5 : 1, wb = 2 - wa; const ux = dx / d, uz = dz / d; if (this.player.dashT > 0 && (a.kind === 'player' || b.kind === 'player')) continue; if (wa && (b.kind !== 'boss' || !b.data.ghost)) this.col.move(a, -ux * o * wa, -uz * o * wa, a.r); if (wb && b.kind !== 'boss' && b.kind !== 'npc') this.col.move(b, ux * o * wb, uz * o * wb, b.r); } } }
}
export type { BossDef };
