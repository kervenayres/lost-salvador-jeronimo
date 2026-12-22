/** Povoa as ruas: a cidade e dividida em celulas de 44 m; cada uma pode ter um bando fixo (por hash). */
import type { Actor } from '../core/types';
import type { Game } from './game';
import { hash2, hypot } from '../core/math';
import { BOSSES, PORTS, levelAt, zoneAt, type Zone } from './zones';
import { MOBS } from './registry';
const S = 44;
export class Spawner {
  enabled = true; private cells = new Map<string, { t: number; pack: number }>(); private tick = 0; zone: Zone | null = null; street = ''; private pid = 1; private sTick = 0;
  constructor(private g: Game) {}
  ports() { const s = this.g.save.ports; return PORTS.filter((p) => s.includes(p.id)); }
  clear(except?: Actor) { for (const a of [...this.g.actors]) if (a.kind === 'mob' && a !== except && !a.data.summon) this.g.remove(a); this.cells.clear(); }
  safe(x: number, z: number, m = 0) { for (const p of PORTS) if (hypot(x - p.x, z - p.z) < p.safe + m) return true; for (const b of BOSSES) if (hypot(x - b.x, z - b.z) < b.r + 6 + m) return true; return false; }
  update(dt: number) {
    const g = this.g, P = g.player.a; this.sTick -= dt; if (this.sTick <= 0) { this.sTick = 0.5; const q = zoneAt(P.x, P.z); if (q !== this.zone) { this.zone = q; g.stage.setAtmos(q.atmos); g.bus.emit('zone', { id: q.id, name: q.name, sub: q.sub, lv: q.lv }); g.bus.emit('music', { id: q.music }); } const s = g.city.streetAt(P.x, P.z); if (s && s !== this.street) { this.street = s; g.bus.emit('street', { name: s }); } }
    this.tick -= dt; if (this.tick > 0 || !this.enabled) return; this.tick = 0.35; for (const a of [...g.actors]) if (a.kind === 'mob' && !a.data.leash && !a.dead && hypot(a.x - P.x, a.z - P.z) > 85) { g.remove(a); } for (const [k, c] of this.cells) { const [i, j] = k.split(',').map(Number); if (hypot((i + 0.5) * S - P.x, (j + 0.5) * S - P.z) > 120 && c.t < g.time) this.cells.delete(k); }
    if (g.boss.active) return; let alive = 0; for (const a of g.actors) if (a.kind === 'mob' && !a.dead) alive++; if (alive > 34) return;
    const ci = Math.floor(P.x / S), cj = Math.floor(P.z / S); for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const k = i + ',' + j; if (this.cells.has(k)) continue; const q = zoneAt((i + 0.5) * S, (j + 0.5) * S), r = hash2(i, j); if (r > q.density) { this.cells.set(k, { t: g.time + 60, pack: 0 }); continue; } const p = this.spot(i, j); if (!p) { this.cells.set(k, { t: g.time + 60, pack: 0 }); continue; } if (hypot(p.x - P.x, p.z - P.z) < 24) continue; this.cells.set(k, { t: g.time + 90, pack: this.pid }); this.pack(q, p.x, p.z, r); return; }
  }
  /** ponto de nascimento SEMPRE sobre uma rua da celula: quintais fechados prendiam mobs onde ninguem chega */
  private spot(i: number, j: number) {
    const g = this.g, [cx, cz] = g.city.chunkOf((i + 0.5) * S, (j + 0.5) * S), c: number[] = [];
    for (const r of g.city.roadsIn(cx, cz)) { if (r.bridge) continue; const p = r.pts; for (let q = 0; q < p.length - 2; q += 2) { const L = hypot(p[q + 2] - p[q], p[q + 3] - p[q + 1]); for (let d = 1; d < L; d += 5) { const x = p[q] + ((p[q + 2] - p[q]) * d) / L, z = p[q + 1] + ((p[q + 3] - p[q + 1]) * d) / L; if (Math.floor(x / S) === i && Math.floor(z / S) === j) c.push(x, z); } } }
    const n = c.length / 2; for (let t = 0; t < Math.min(10, n); t++) { const k = Math.floor(hash2(i * 7 + t, j * 13 - t) * n) * 2, x = c[k], z = c[k + 1]; if (this.safe(x, z) || g.city.tooDeep(x, z)) continue; g.col.ensure(x, z); if (!g.col.free(x, z, 0.8)) continue; if (g.flow.steps(x, z) === 65535 && hypot(x - g.player.a.x, z - g.player.a.z) < 40) continue; return { x, z }; }
    return null;
  }
  /** cria o mob em volta do centro do bando, nunca do outro lado de uma parede */
  private born(id: string, x: number, z: number, cx: number, cz: number, lv: number) { const g = this.g, d = MOBS[id], p = g.col.nearestFree(x, z, d.r, 4), ok = p && g.col.los(cx, cz, p.x, p.z); return g.spawnMob(id, ok ? p.x : cx, ok ? p.z : cz, lv); }
  private pack(q: Zone, x: number, z: number, h: number) { const g = this.g, lv = levelAt(q, x, z), id = this.pid++, L = Object.entries(q.mobs).filter(([k]) => MOBS[k]); if (!L.length) return; const pick = () => { let w = 0; for (const e of L) w += e[1]; let r = g.rand() * w; for (const e of L) if ((r -= e[1]) <= 0) return e[0]; return L[0][0]; }; const n = (lv < 4 ? 3 : 4) + Math.floor(((h * 97) % 1) * 5), lead = pick(), calmo = (h * 53) % 1 > Math.min(0.62, 0.3 + lv * 0.011); /* bando inteiro calmo ou inteiro agressivo; elites sempre agressivos */ for (let i = 0; i < n; i++) { const a = (i / n) * 6.28, m = this.born(i < n * 0.6 ? lead : pick(), x + Math.cos(a) * 2.6, z + Math.sin(a) * 2.6, x, z, lv); if (m) { m.data.pack = id; m.data.calmo = calmo; } } const E = q.elite.filter((e) => MOBS[e]); if (E.length && (h * 31) % 1 < 0.22) { const m = g.spawnMob(E[Math.floor(g.rand() * E.length)], x, z, lv + 1); if (m) m.data.pack = id; } }
}
