/** Quem tem o nome em vermelho ataca ao ver o heroi. `data.calmo` = nome claro: so revida se apanhar.
 *  IA dos mobs comuns: parado -> persegue pelo campo de fluxo -> ataca com aviso. */
import type { Actor, MobDef } from '../core/types';
import type { Game } from './game';
import { dampAngle, hypot } from '../core/math';
const d = { x: 0, z: 0 };
export function updateMob(g: Game, m: Actor, dt: number) {
  const def = m.def_ as MobDef, P = g.player.a, D = m.data, dx = P.x - m.x, dz = P.z - m.z, dist = hypot(dx, dz); for (const k in D.cds) D.cds[k] -= dt; D.flinch = (D.flinch ?? 0) - dt; D.busy = (D.busy ?? 0) - dt;
  if (g.has(m, 'stun') || g.has(m, 'freeze')) { m.model?.setMove(0); if (g.has(m, 'stun') && D.anim !== 'stun') { D.anim = 'stun'; m.model?.play('stun', { loop: true }); } return; } if (D.anim === 'stun') { D.anim = ''; m.model?.stop(); }
  if (D.busy > 0) { m.model?.setMove(0); if (D.track) m.yaw = dampAngle(m.yaw, Math.atan2(dx, dz), 5, dt); return; } if (D.flinch > 0) { m.model?.setMove(0); return; }
  D.desiste = (D.desiste ?? 0) - dt;
  if (D.state === 'idle') { if (!D.calmo && !P.dead && D.desiste <= 0 && dist < def.aggro && (dist < def.aggro * 0.5 || g.col.los(m.x, m.z, P.x, P.z))) { D.state = 'fight'; for (const o of g.actors) if (o.kind === 'mob' && o.data.pack === D.pack && D.pack !== undefined && !o.dead && !o.data.calmo) o.data.state = 'fight'; } else { D.wt = (D.wt ?? g.rand() * 4) - dt; if (D.wt < 0) { D.wt = 2 + g.rand() * 4; const a = g.rand() * 6.28; D.wx = D.home.x + Math.cos(a) * 3; D.wz = D.home.z + Math.sin(a) * 3; } const ex = (D.wx ?? m.x) - m.x, ez = (D.wz ?? m.z) - m.z, l = hypot(ex, ez); if (l > 0.4 && D.wt > 1) { step(g, m, ex / l, ez / l, def.speed * 0.35, dt); } else m.model?.setMove(0); return; } }
  if (P.dead || dist > def.aggro * 3.2 || hypot(m.x - D.home.x, m.z - D.home.z) > 48) { D.state = 'idle'; if (!D.leash) { m.hp = Math.min(m.hpMax, m.hp + m.hpMax * 0.3); } return; }
  // ataque
  const see = g.col.los(m.x, m.z, P.x, P.z), can = def.attacks.filter((a) => dist - P.r - m.r < a.range && !(D.cds[a.id] > 0)); D.gcd = (D.gcd ?? g.rand()) - dt;
  if (see && can.length && D.gcd <= 0) { let w = 0; for (const a of can) w += a.weight ?? 1; let r = g.rand() * w; const a = can.find((q) => (r -= q.weight ?? 1) <= 0) ?? can[0]; D.cds[a.id] = a.cd * (0.85 + g.rand() * 0.4); D.gcd = 0.5 + g.rand() * 0.7; D.busy = a.windup + 0.35; m.yaw = Math.atan2(dx, dz); m.model?.setMove(0); g.run(a.run(g, m, P), m); return; }
  const want = def.keep ?? 0; if (want && see && dist < want * 0.6) return step(g, m, -dx / dist, -dz / dist, def.speed * 0.8, dt, Math.atan2(dx, dz)); if (dist < (want && see ? want : m.r + P.r + 0.5)) { m.model?.setMove(0); m.yaw = dampAngle(m.yaw, Math.atan2(dx, dz), 8, dt); return; }
  // sem caminho ou emperrado por alguns segundos: desiste em vez de ficar correndo contra a parede
  D.st = (D.st ?? 0) + dt; if (D.st > 1) { D.preso = !see && hypot(m.x - (D.sx ?? 1e9), m.z - (D.sz ?? 1e9)) < 0.6 ? (D.preso ?? 0) + D.st : 0; D.sx = m.x; D.sz = m.z; D.st = 0; if (D.preso > 3 && !D.summon) { D.preso = 0; D.state = 'idle'; D.desiste = 8; D.home = { x: m.x, z: m.z }; m.model?.setMove(0); return; } }
  if (see) { d.x = dx / dist; d.z = dz / dist; } else if (!g.flow.dir(m.x, m.z, d)) { m.model?.setMove(0); return; } step(g, m, d.x, d.z, def.speed, dt);
}
function step(g: Game, m: Actor, x: number, z: number, sp: number, dt: number, face?: number) { sp *= 1 - Math.min(0.8, g.stat(m, 'slow') + g.stat(m, 'chill')); const yaw = Math.atan2(x, z); m.yaw = dampAngle(m.yaw, face ?? yaw, 9, dt); const ax = m.x, az = m.z; g.col.move(m, x * sp * dt, z * sp * dt, m.r); m.model?.setMove(hypot(m.x - ax, m.z - az) / Math.max(dt, 1e-3), face === undefined ? 1 : -1, 0); }
/** golpe corpo a corpo padrao com telegrafo curto */
export function* meleeSwing(g: Game, m: Actor, t: Actor, o: { windup: number; r: number; angle?: number; mult: number; anim?: string; knock?: number; status?: any; dash?: number }) { m.model?.play(o.anim ?? 'attack', { dur: o.windup / 0.5 }); const yaw = Math.atan2(t.x - m.x, t.z - m.z); m.yaw = yaw; const s = { kind: 'cone' as const, x: m.x, z: m.z, yaw, r: o.r + m.r, angle: o.angle ?? 1.7 }; g.telegraph(s, o.windup, undefined, { owner: m }); yield o.windup; if (o.dash) { m.vx += Math.sin(yaw) * o.dash; m.vz += Math.cos(yaw) * o.dash; } if (g.has(m, 'stun') || g.has(m, 'freeze')) return; g.fx.slash({ x: m.x, y: m.y + 1, z: m.z, yaw, r: o.r + m.r, arc: o.angle ?? 1.7, color: 0xff8a5a, dur: 0.18 }); g.hit(m, s, { mult: o.mult, knock: o.knock ?? 0, status: o.status }); }
