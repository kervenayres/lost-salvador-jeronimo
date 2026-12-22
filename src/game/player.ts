/** Controle do personagem: WASD, mira no mouse, ataque no botao direito, 8 habilidades, esquiva, pocao, montaria. */
import type { Actor, SkillCtx, SkillDef } from '../core/types';
import type { Game } from './game';
import { clamp, dampAngle, hypot } from '../core/math';
/** altura da mira na tela (NDC) quando a camera livre esta ligada */
export const MIRA_Y = 0.24;
/** Cerveja: agressividade por 2 min (dano +25%, critico +10%, golpes voltam 12% antes) em troca de apanhar 10% mais */
export function bebeCerveja(g: Game) { const P = g.player.a; P.statuses = P.statuses.filter((s) => s.id !== 'furia'); g.status(P, 'furia', 120, 0.25); g.bus.emit('sfx', { id: 'cerveja' }); g.fx.burst({ x: P.x, y: P.y + 1.5, z: P.z, color: 0xffc23a, n: 26, speed: 2.6, up: 2, life: 0.7, size: 0.22 }); g.fx.ring(P.x, P.z, 2.6, 0xff5a2a, 0.5); g.bus.emit('toast', { text: 'Agressividade! Dano +25%, crítico +10%, mas você apanha 10% mais', kind: 'good' }); }
export const SKILL_KEYS = ['Q', 'E', 'R', 'F', 'Z', 'X', 'C', 'V'];
export const DASH_MAX = 3, DASH_CD = 3.5;
export class Player {
  a: Actor; mp = 100; mpMax = 100; cds: Record<string, number> = {}; lockT = 0; lockMul = 0; aim = { x: 0, z: 0, yaw: 0, dist: 1 }; dashT = 0; dashes = DASH_MAX; dashCd = 0; private dx = 0; private dz = 1; potionCd = 0; mounted = false; mountT = 0; combo = 0; private comboT = 0; private queued: SkillDef | null = null; private qT = 0; current: SkillDef | null = null; inCombat = 0;
  /** entrada virtual do robo testador / controle automatico: substitui teclado e mouse */
  bot: { mx: number; mz: number; aim?: { x: number; z: number }; keys: Set<string> } | null = null;
  constructor(public g: Game, p: { x: number; z: number }) { const h = g.hero; this.a = g.add({ kind: 'player', team: 0, name: g.save.name, x: p.x, z: p.z, r: 0.42, model: h.model(), speed: h.base.speed, data: {} }); }
  private down(k: string) { return this.bot ? this.bot.keys.has(k) : !this.g.input.blocked && this.g.input.down(k); }
  private hitKey(k: string) { return this.bot ? this.bot.keys.has(k) : !this.g.input.blocked && this.g.input.hit(k); }
  skill(key: string) { return this.g.hero.skills.find((s) => s.key === key); }
  level(id: string) { return this.g.save.skillLv[id] ?? 1; }
  unlocked(s: SkillDef) { return this.g.save.level >= s.unlock; }
  cdOf(s: SkillDef) { return s.cd * (this.g.has(this.a, 'furia') ? 0.88 : 1) * (1 - this.g.stats.haste) * (1 - 0.03 * (this.level(s.id) - 1)); }
  canCast(s: SkillDef) { return !this.a.dead && this.unlocked(s) && !(this.cds[s.id] > 0) && this.mp >= s.cost; }
  /** dano causado devolve um pouco de recurso */
  onHit(_d: number) { this.inCombat = 5; this.mp = Math.min(this.mpMax, this.mp + 0.5); }
  update(dt: number) {
    const g = this.g, a = this.a, inp = g.input; for (const k in this.cds) if (this.cds[k] > 0) this.cds[k] -= dt; this.potionCd -= dt; this.comboT -= dt; this.inCombat -= dt; this.qT -= dt; if (this.dashes < DASH_MAX) { this.dashCd -= dt; if (this.dashCd <= 0) { this.dashes++; this.dashCd = DASH_CD; } }
    if (a.dead) return; this.mp = Math.min(this.mpMax, this.mp + dt * (4 + this.mpMax * 0.035)); if (this.inCombat < 0) a.hp = Math.min(a.hpMax, a.hp + dt * a.hpMax * 0.02);
    if (this.bot?.aim) { this.aim.x = this.bot.aim.x; this.aim.z = this.bot.aim.z; } else if (!this.bot) g.stage.pick(inp.preso ? 0 : inp.mx, inp.preso ? MIRA_Y : inp.my, (x, z) => g.height(x, z), this.aim); this.aim.yaw = Math.atan2(this.aim.x - a.x, this.aim.z - a.z); this.aim.dist = hypot(this.aim.x - a.x, this.aim.z - a.z);
    let mx = 0, mz = 0; if (this.bot) { mx = this.bot.mx; mz = this.bot.mz; } else { const f = g.stage.forward({ x: 0, z: 0 }), W = +this.down('W') - +this.down('S'), D = +this.down('D') - +this.down('A'); mx = f.x * W - f.z * D; mz = f.z * W + f.x * D; } const ml = hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    const stunned = g.has(a, 'stun') || g.has(a, 'freeze'); this.lockT -= dt; if (this.lockT <= 0) this.current = null;
    if ((this.hitKey('ShiftLeft') || this.hitKey('ShiftRight')) && this.dashes > 0 && this.dashT <= 0 && !stunned) { const l = ml > 0.1; this.dx = l ? mx / (ml > 1 ? 1 : ml) : Math.sin(this.aim.yaw); this.dz = l ? mz / (ml > 1 ? 1 : ml) : Math.cos(this.aim.yaw); this.dashT = 0.3; if (this.dashes === DASH_MAX) this.dashCd = DASH_CD; this.dashes--; this.lockT = 0; g.cancel(a); g.status(a, 'invuln', 0.32); a.model?.play('dash', { dur: 0.36 }); a.yaw = Math.atan2(this.dx, this.dz); this.dismount(); g.bus.emit('dash', { me: a }); g.fx.dash(a, this.dx, this.dz); }
    if (this.hitKey('1')) this.potion(); if (this.hitKey('2')) this.cerveja();
    // tecla apertada durante a esquiva fica guardada e sai logo depois
    if (this.dashT > 0) for (const s of g.hero.skills) if (s.key !== 'RMB' && this.hitKey(s.key)) { this.queued = s; this.qT = 0.4; }
    if (this.dashT > 0) { this.dashT -= dt; const s = 17 * clamp(this.dashT / 0.3 + 0.25); g.col.move(a, this.dx * s * dt, this.dz * s * dt, a.r); a.model?.setMove(0); return; }
    if (!stunned) {
      for (const s of g.hero.skills) { const press = s.key === 'RMB' ? this.down('RMB') || this.down('LMB') : this.hitKey(s.key); if (press && (s.key !== 'RMB' || this.lockT <= 0)) { if (s.key === 'RMB' && !this.canCast(s)) continue; this.queued = s; this.qT = 0.25; } }
      if (this.queued && this.qT > 0 && this.lockT <= 0) { const s = this.queued; if (this.canCast(s)) { this.cast(s); this.queued = null; } else if (s.key !== 'RMB' && this.hitKey(s.key)) g.bus.emit('sfx', { id: 'negado' }); }
      if (this.hitKey('T')) this.mounted ? this.dismount() : this.mount(); if (this.hitKey('G')) { const n = g.near; if (n) n.use(); }
    }
    const lock = this.lockT > 0, sp = a.speed * (this.mounted ? 2.1 : 1) * (1 + g.stat(a, 'haste')) * (1 - Math.min(0.7, g.stat(a, 'slow'))) * (lock ? this.lockMul : 1) * (stunned ? 0 : 1); if (ml > 0.05 && sp > 0) { g.col.move(a, mx * sp * dt, mz * sp * dt, a.r); if (!lock) a.yaw = dampAngle(a.yaw, Math.atan2(mx, mz), 16, dt); }
    const v = ml > 0.05 ? sp * Math.min(1, ml) : 0, fy = Math.atan2(mx, mz) - a.yaw; a.model?.setMove(v, Math.cos(fy), -Math.sin(fy)); g.save.pos.x = a.x; g.save.pos.z = a.z;
  }
  cast(s: SkillDef) {
    const g = this.g, a = this.a; this.dismount(); this.mp -= s.cost; this.cds[s.id] = s.key === 'RMB' ? s.cd : this.cdOf(s); this.lockT = s.lock / (1 + g.stat(a, 'haste') * 0.5); this.lockMul = s.moveMul ?? 0; this.current = s; if (this.aim.dist > 0.3) a.yaw = this.aim.yaw; if (s.key === 'RMB') { this.combo = this.comboT > 0 ? this.combo + 1 : 0; this.comboT = s.cd + 0.7; }
    const c: SkillCtx = { game: g, me: a, aim: { ...this.aim }, level: this.level(s.id), held: () => this.down(s.key) || (s.key === 'RMB' && this.down('LMB')) }; if (c.aim.dist > s.range) { const k = s.range / c.aim.dist; c.aim.x = a.x + (c.aim.x - a.x) * k; c.aim.z = a.z + (c.aim.z - a.z) * k; c.aim.dist = s.range; } g.bus.emit('cast', { me: a, skill: s }); g.run(s.run(c), a);
  }
  potion() { const g = this.g; if (this.potionCd > 0 || g.save.potions <= 0 || this.a.hp >= this.a.hpMax) return; g.save.potions--; this.potionCd = 8; g.heal(this.a, this.a.hpMax * 0.45); g.fx.heal(this.a); g.bus.emit('potion', {}); }
  cerveja() { const g = this.g, n = g.save.cervejas ?? 0; if (this.a.dead) return; if (n <= 0) { g.bus.emit('toast', { text: 'Sem Cerveja. Procure um vendedor com isopor perto dos Marcos', kind: 'warn' }); return; } if ((this.a.statuses.find((s) => s.id === 'furia')?.t ?? 0) > 100) return; g.save.cervejas = n - 1; bebeCerveja(g); }
  mount() { if (this.inCombat > 0) { this.g.bus.emit('toast', { text: 'Não dá para montar em combate', kind: 'warn' }); return; } this.mounted = true; this.a.data.mounted = true; this.g.bus.emit('mount', { on: true }); }
  dismount() { if (!this.mounted) return; this.mounted = false; this.a.data.mounted = false; this.g.bus.emit('mount', { on: false }); }
  revive() { const a = this.a; a.dead = false; a.hp = a.hpMax; a.statuses = []; this.mp = this.mpMax; this.lockT = this.dashT = 0; this.dashes = DASH_MAX; a.model?.stop(0.1); this.g.status(a, 'invuln', 2); this.g.save.potions = Math.max(3, this.g.save.potions); }
}
