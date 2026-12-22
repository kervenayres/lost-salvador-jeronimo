/** Colisao 2D: paredes (segmentos), circulos (arvores, postes) e agua funda. */
import { City, CHUNK, STYLE } from './city';
import { inPoly } from '../core/math';
const G = 8;
export interface Hit { x: number; z: number; blocked: boolean }
interface Seg { a: number; b: number; c: number; d: number; /** planta do marco que gerou a parede */ p?: Float32Array }
export class Collision {
  private segs = new Map<number, Seg[]>(); private circ = new Map<number, number[]>(); private loaded = new Set<string>(); private polys = new Map<string, Float32Array[]>();
  /** paredes temporarias (arena de chefe): circulo de onde nao se sai */
  arena: { x: number; z: number; r: number } | null = null;
  version = 0;
  constructor(private city: City) {}
  private k(x: number, z: number) { return (Math.floor(x / G) + 4096) * 16384 + Math.floor(z / G) + 4096; }
  /** diz se o marco em (x,z) ja tem colisor proprio; vale para todo ensure() */
  skip: ((x: number, z: number) => boolean) | null = null;
  /** um marco ganhou colisor proprio: retira a planta generica gravada antes dele */
  dropLandmarks() {
    const f = this.skip; if (!f) return; const gone = new Set<Float32Array>();
    for (const [id, ps] of this.polys) { const keep = ps.filter((p) => !(this.marcos.has(p) && f(p[0], p[1]) && gone.add(p))); if (keep.length !== ps.length) this.polys.set(id, keep); }
    if (!gone.size) return; for (const [k, l] of this.segs) { const m = l.filter((s) => !s.p || !gone.has(s.p)); if (m.length !== l.length) this.segs.set(k, m); } this.version++;
  }
  private marcos = new Set<Float32Array>();
  addSeg(a: number, b: number, c: number, d: number, p?: Float32Array) {
    const s: Seg = { a, b, c, d, p }, n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / (G / 3))); let last = -1; const seen = new Set<number>();
    for (let i = 0; i <= n; i++) { const kk = this.k(a + ((c - a) * i) / n, b + ((d - b) * i) / n); if (kk !== last && !seen.has(kk)) { seen.add(kk); const l = this.segs.get(kk); l ? l.push(s) : this.segs.set(kk, [s]); } last = kk; }
  }
  addCircle(x: number, z: number, r: number) { const kk = this.k(x, z), l = this.circ.get(kk); l ? l.push(x, z, r) : this.circ.set(kk, [x, z, r]); }
  addPoly(p: ArrayLike<number>, tag?: Float32Array) { const n = p.length; for (let i = 0, j = n - 2; i < n; j = i, i += 2) this.addSeg(p[j], p[j + 1], p[i], p[i + 1], tag); }
  /** garante as paredes ao redor de (x,z) */
  ensure(x: number, z: number) {
    const [cx, cz] = this.city.chunkOf(x, z);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      const id = i + ',' + j; if (this.loaded.has(id)) continue; this.loaded.add(id); this.version++;
      const ps: Float32Array[] = [];
      for (const b of this.city.buildingsIn(i, j)) { if (b.style === STYLE.cobertura) continue; const m = b.style === STYLE.marco; if (m && this.skip?.(b.pts[0], b.pts[1])) continue; if (m) this.marcos.add(b.pts); this.addPoly(b.pts, m ? b.pts : undefined); ps.push(b.pts); }
      this.polys.set(id, ps);
    }
  }
  inBuilding(x: number, z: number) { const [cx, cz] = this.city.chunkOf(x, z); for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) for (const p of this.polys.get(i + ',' + j) ?? []) if (Math.abs(p[0] - x) < CHUNK && inPoly(p, x, z)) return true; return false; }
  /** empurra o circulo para fora das paredes. Move no maximo ~0.3 m por chamada para nao atravessar. */
  resolve(x: number, z: number, r: number, out: Hit): Hit {
    let hit = false;
    for (let it = 0; it < 4; it++) {
      let moved = false; const gx = Math.floor(x / G), gz = Math.floor(z / G);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const kk = (gx + i + 4096) * 16384 + gz + j + 4096, S = this.segs.get(kk);
        if (S) for (const s of S) { const dx = s.c - s.a, dz = s.d - s.b, l = dx * dx + dz * dz; if (l < 1e-6) continue; let t = ((x - s.a) * dx + (z - s.b) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - s.a - t * dx, ez = z - s.b - t * dz, d2 = ex * ex + ez * ez; if (d2 < r * r - 1e-5) { const d = Math.sqrt(d2) || 1e-4, p = (r - d) / d; x += ex * p; z += ez * p; moved = hit = true; } }
        const C = this.circ.get(kk);
        if (C) for (let q = 0; q < C.length; q += 3) { const ex = x - C[q], ez = z - C[q + 1], R = r + C[q + 2], d2 = ex * ex + ez * ez; if (d2 < R * R - 1e-5) { const d = Math.sqrt(d2) || 1e-4, p = (R - d) / d; x += ex * p; z += ez * p; moved = hit = true; } }
      }
      if (!moved) break;
    }
    const A = this.arena; if (A) { const dx = x - A.x, dz = z - A.z, d = Math.hypot(dx, dz), m = A.r - r; if (d > m && d < A.r + 6) { x = A.x + (dx / d) * m; z = A.z + (dz / d) * m; hit = true; } }
    out.x = x; out.z = z; out.blocked = hit; return out;
  }
  private tmp: Hit = { x: 0, z: 0, blocked: false };
  /** move com deslize em paredes e na beira d'agua; devolve true se andou menos que o pedido */
  move(p: { x: number; z: number }, dx: number, dz: number, r: number): boolean {
    const len = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(len / 0.28)); let blocked = false; dx /= n; dz /= n;
    for (let i = 0; i < n; i++) {
      const o = this.tmp; this.resolve(p.x + dx, p.z + dz, r, o); if (o.blocked) blocked = true;
      if (!this.city.tooDeep(o.x, o.z)) { p.x = o.x; p.z = o.z; continue; }
      blocked = true; this.resolve(p.x + dx, p.z, r, o); if (!this.city.tooDeep(o.x, o.z)) { p.x = o.x; p.z = o.z; continue; }
      this.resolve(p.x, p.z + dz, r, o); if (!this.city.tooDeep(o.x, o.z)) { p.x = o.x; p.z = o.z; }
    }
    return blocked;
  }
  /** fracao 0..1 percorrida ate bater numa parede */
  ray(ax: number, az: number, bx: number, bz: number): number {
    let best = 1; const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / (G / 3)) || 1, seen = new Set<number>();
    for (let i = 0; i <= n; i++) { const kk = this.k(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n); if (seen.has(kk)) continue; seen.add(kk);
      for (const s of this.segs.get(kk) ?? []) { const rx = bx - ax, rz = bz - az, sx = s.c - s.a, sz = s.d - s.b, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) continue; const t = ((s.a - ax) * sz - (s.b - az) * sx) / den, u = ((s.a - ax) * rz - (s.b - az) * rx) / den; if (t >= 0 && t < best && u >= 0 && u <= 1) best = t; } }
    return best;
  }
  los(ax: number, az: number, bx: number, bz: number) { return this.ray(ax, az, bx, bz) >= 0.999; }
  /** ha espaco para um circulo r em (x,z)? */
  free(x: number, z: number, r: number) { if (this.city.tooDeep(x, z) || this.inBuilding(x, z)) return false; const o = this.resolve(x, z, r, { x: 0, z: 0, blocked: false }); return !o.blocked; }
  /** ponto livre mais proximo, em espiral */
  nearestFree(x: number, z: number, r = 0.6, max = 40): { x: number; z: number } | null { this.ensure(x, z); for (let d = 0; d <= max; d += 0.7) { const n = d === 0 ? 1 : Math.ceil((d * 6.28) / 1.2); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (this.free(px, pz, r)) return { x: px, z: pz }; } } return null; }
  /** celula de grade bloqueada para navegacao */
  cellBlocked(x: number, z: number, r = 0.62) { if (this.city.tooDeep(x, z)) return true; const gx = Math.floor(x / G), gz = Math.floor(z / G); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const kk = (gx + i + 4096) * 16384 + gz + j + 4096; for (const s of this.segs.get(kk) ?? []) { const dx = s.c - s.a, dz = s.d - s.b, l = dx * dx + dz * dz || 1; let t = ((x - s.a) * dx + (z - s.b) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; if ((x - s.a - t * dx) ** 2 + (z - s.b - t * dz) ** 2 < r * r) return true; } const C = this.circ.get(kk); if (C) for (let q = 0; q < C.length; q += 3) if ((x - C[q]) ** 2 + (z - C[q + 1]) ** 2 < (C[q + 2] + 0.3) ** 2) return true; } return false; }
}
