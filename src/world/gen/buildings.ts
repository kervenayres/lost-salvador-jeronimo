/** Predios genericos a partir das plantas reais (roda em worker).
 *  Atributos: uv (metros) · info (estilo, andares, semente, tipo) · ext (parede: comprimento, altura, base, bits 1=frente 2=tijolo 4=cega | liso: emissao, rugosidade) · tint (cor sRGB)
 *  tipos: 0 fachada · 1 telha ceramica · 2 laje · 3 liso · 4 ondulada · 5 grade de ferro · 6 agua · 7 pano ao vento · 8 cumeeira */
import { ShapeUtils, Vector2 } from 'three';
import { City, CHUNK, STYLE, segDist, type Building, type Road } from '../../map/city';
import { hash2, inPoly } from '../../core/math';
import { BOSSES, PORTS } from '../../game/zones';
import type { GeoData } from './shared';

// ------------------------------------------------------------------ contexto do bloco (usado tambem por props.ts)
const MG = 32, RES = 0.5, GN = (CHUNK + MG * 2) / RES, SC = 16, SN = (CHUNK + MG * 2) / SC;
export interface Pole { x: number; y: number; z: number; yaw: number; road: number; k: number; colonial: boolean; tx: number; tz: number }
export class Ctx {
  X: number; Z: number; occ = new Uint16Array(GN * GN); bs: Building[] = []; roads: Road[] = []; private segs: number[][] = []; poles: Pole[] = []; wires: [Pole, Pole][] = [];
  constructor(public city: City, public cx: number, public cz: number) {
    this.X = city.x0 + cx * CHUNK; this.Z = city.z0 + cz * CHUNK; const ax = this.X - MG, az = this.Z - MG, seen = new Set<number>();
    for (let i = 0; i < SN * SN; i++) this.segs.push([]);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const b of city.buildingsIn(cx + i, cz + j)) { this.bs.push(b); this.raster(b.pts, this.bs.length, ax, az); }
      for (const r of city.roadsIn(cx + i, cz + j)) if (!seen.has(r.i)) { seen.add(r.i); this.roads.push(r); }
    }
    this.roads.sort((a, b) => a.i - b.i);
    this.roads.forEach((r) => { const p = r.pts, m = r.w / 2 + 12; for (let s = 0; s < p.length - 2; s += 2) { const i0 = Math.max(0, Math.floor((Math.min(p[s], p[s + 2]) - m - ax) / SC)), i1 = Math.min(SN - 1, Math.floor((Math.max(p[s], p[s + 2]) + m - ax) / SC)), j0 = Math.max(0, Math.floor((Math.min(p[s + 1], p[s + 3]) - m - az) / SC)), j1 = Math.min(SN - 1, Math.floor((Math.max(p[s + 1], p[s + 3]) + m - az) / SC)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.segs[j * SN + i].push(p[s], p[s + 1], p[s + 2], p[s + 3], r.w / 2, r.cls); } });
    this.makePoles();
  }
  private raster(p: Float32Array, id: number, ax: number, az: number) {
    let z0 = 1e9, z1 = -1e9; for (let i = 1; i < p.length; i += 2) { z0 = Math.min(z0, p[i]); z1 = Math.max(z1, p[i]); }
    const j0 = Math.max(0, Math.floor((z0 - az) / RES)), j1 = Math.min(GN - 1, Math.ceil((z1 - az) / RES)), xs: number[] = [];
    for (let j = j0; j <= j1; j++) { const z = az + (j + 0.5) * RES; xs.length = 0; for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) if (p[i + 1] > z !== p[k + 1] > z) xs.push(p[i] + ((p[k] - p[i]) * (z - p[i + 1])) / (p[k + 1] - p[i + 1])); xs.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xs.length; q += 2) { const i0 = Math.max(0, Math.round((xs[q] - ax) / RES)), i1 = Math.min(GN, Math.round((xs[q + 1] - ax) / RES)); for (let i = i0; i < i1; i++) this.occ[j * GN + i] = id; } }
  }
  /** indice+1 do predio neste ponto (0 = livre) */
  at(x: number, z: number) { const i = Math.floor((x - this.X + MG) / RES), j = Math.floor((z - this.Z + MG) / RES); return i < 0 || j < 0 || i >= GN || j >= GN ? 0 : this.occ[j * GN + i]; }
  /** distancia ate a borda da pista mais proxima (negativa = dentro); path = calcadoes, trilhas e escadarias */
  road(x: number, z: number, path = false) { const i = Math.floor((x - this.X + MG) / SC), j = Math.floor((z - this.Z + MG) / SC); if (i < 0 || j < 0 || i >= SN || j >= SN) return 99; const S = this.segs[j * SN + i]; let d = 99; for (let q = 0; q < S.length; q += 6) if (S[q + 5] > 2 === path) { const e = segDist(x, z, S[q], S[q + 1], S[q + 2], S[q + 3]) - S[q + 4]; if (e < d) d = e; } return d; }
  /** arenas de chefe, triportos e marcos: nada pode nascer ali */
  reserved(x: number, z: number, m = 0) {
    for (const b of BOSSES) if ((x - b.x) ** 2 + (z - b.z) ** 2 < (24 + m) ** 2) return true; for (const p of PORTS) if ((x - p.x) ** 2 + (z - p.z) ** 2 < (8 + m) ** 2) return true;
    for (const l of this.city.landmarks) { const dx = x - l.x, dz = z - l.z; if (dx * dx + dz * dz > 14400) continue; const c = Math.cos(l.ang), s = Math.sin(l.ang); if (Math.abs(dx * c + dz * s) < l.w / 2 + 1.6 + m && Math.abs(-dx * s + dz * c) < l.d / 2 + 1.6 + m) return true; }
    return false;
  }
  private makePoles() {
    const a = this.X, b = this.Z, m = 30;
    for (const r of this.roads) {
      if (r.cls > 2 || r.bridge || r.w < 3.5 || (r.cls === 2 && hash2(r.i, 5) < 0.45)) continue; const p = r.pts; let len = 0; for (let s = 0; s < p.length - 2; s += 2) len += Math.hypot(p[s + 2] - p[s], p[s + 3] - p[s + 1]); if (len < 22) continue;
      const hist = this.city.isHistoric(p[0], p[1]), step = hist ? 17 : 27, sd = hash2(r.i, 9) < 0.5 ? 1 : -1; let s = 0, acc = 0, prev: Pole | null = null;
      for (let k = 0, at = Math.min(step / 2, len / 3); at < len - 4; k++, at += step) {
        let L = 0; while (s < p.length - 2) { L = Math.hypot(p[s + 2] - p[s], p[s + 3] - p[s + 1]); if (acc + L >= at) break; acc += L; s += 2; } if (s >= p.length - 2) break;
        const t = (at - acc) / L, tx = (p[s + 2] - p[s]) / L, tz = (p[s + 3] - p[s + 1]) / L, q = hist && k & 1 ? -sd : sd, o = r.w / 2 + 0.5, x = p[s] + tx * L * t - tz * q * o, z = p[s + 1] + tz * L * t + tx * q * o;
        if (x < a - m || z < b - m || x > a + CHUNK + m || z > b + CHUNK + m || this.at(x, z) || this.road(x, z) < 0.3 || this.road(x, z, true) < 0.1 || this.city.isWater(x, z) || this.reserved(x, z)) { prev = null; continue; }
        const P: Pole = { x, z, y: this.city.height(x, z), yaw: Math.atan2(tz * q, -tx * q), road: r.i, k, colonial: hist, tx, tz }, inn = (o: Pole) => o.x >= a && o.z >= b && o.x < a + CHUNK && o.z < b + CHUNK;
        if (inn(P)) this.poles.push(P); if (!hist && prev && inn(prev)) this.wires.push([prev, P]); prev = P;
      }
    }
  }
}
let last: Ctx | null = null;
export const ctxOf = (city: City, cx: number, cz: number) => (last && last.city === city && last.cx === cx && last.cz === cz ? last : (last = new Ctx(city, cx, cz)));

// ------------------------------------------------------------------ escritor de malha
const ST = 16; let F = new Float32Array(ST * 60000), C = new Uint8Array(240000), IX = new Uint32Array(300000), nv = 0, ni = 0;
const S = { st: 0, fl: 1, sd: 0, ty: 3, e0: 0, e1: 0.9, e2: 0, e3: 0, c: [255, 255, 255] as number[] };
const rgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cols = (...h: string[]) => h.map(rgb), mul = (c: number[], k: number) => c.map((v) => Math.min(255, v * k));
/** poligono convexo; p = [x,y,z,...]; a ordem e corrigida pela normal */
function face(p: number[], nx: number, ny: number, nz: number, uv?: number[]) {
  const n = p.length / 3; if (nv + n > C.length / 4) { const a = new Float32Array(F.length * 2); a.set(F); F = a; const c = new Uint8Array(C.length * 2); c.set(C); C = c; } if (ni + n * 3 > IX.length) { const a = new Uint32Array(IX.length * 2); a.set(IX); IX = a; }
  const b = nv; for (let i = 0; i < n; i++, nv++) { let o = nv * ST; F[o++] = p[i * 3]; F[o++] = p[i * 3 + 1]; F[o++] = p[i * 3 + 2]; F[o++] = nx; F[o++] = ny; F[o++] = nz; F[o++] = uv ? uv[i * 2] : 0; F[o++] = uv ? uv[i * 2 + 1] : 0; F[o++] = S.st; F[o++] = S.fl; F[o++] = S.sd; F[o++] = S.ty; F[o++] = S.e0; F[o++] = S.e1; F[o++] = S.e2; F[o++] = S.e3; C[nv * 4] = S.c[0]; C[nv * 4 + 1] = S.c[1]; C[nv * 4 + 2] = S.c[2]; C[nv * 4 + 3] = 255; }
  let gx = 0, gy = 0, gz = 0; for (let i = 0; i < n; i++) { const j = ((i + 1) % n) * 3, k = i * 3; gx += (p[k + 1] - p[j + 1]) * (p[k + 2] + p[j + 2]); gy += (p[k + 2] - p[j + 2]) * (p[k] + p[j]); gz += (p[k] - p[j]) * (p[k + 1] + p[j + 1]); }
  const fl = gx * nx + gy * ny + gz * nz < 0; for (let i = 1; i < n - 1; i++) { IX[ni++] = b; IX[ni++] = b + (fl ? i + 1 : i); IX[ni++] = b + (fl ? i : i + 1); }
}
const plain = (c: number[], rough = 0.9, glow = 0) => { S.ty = 3; S.c = c; S.e0 = glow; S.e1 = rough; S.e2 = S.e3 = 0; };
/** faixa vertical entre a e b */
const wallq = (ax: number, az: number, bx: number, bz: number, y0: number, y1: number, nx: number, nz: number, uv?: number[]) => face([ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az], nx, 0, nz, uv);
/** caixa orientada: centro, eixo (ax,az), meias medidas; bits: sem fundo sempre */
function obox(cx: number, cz: number, ax: number, az: number, hw: number, hd: number, y0: number, y1: number, top = true) {
  const bx = -az, bz = ax, q = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [cx + ax * u + bx * v, cz + az * u + bz * v]);
  for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) & 3], L = i & 1 ? hd * 2 : hw * 2; wallq(a[0], a[1], b[0], b[1], y0, y1, (b[1] - a[1]) / L, -(b[0] - a[0]) / L); }
  if (top) face([q[0][0], y1, q[0][1], q[1][0], y1, q[1][1], q[2][0], y1, q[2][1], q[3][0], y1, q[3][1]], 0, 1, 0, [0, 0, hw * 2, 0, hw * 2, hd * 2, 0, hd * 2]);
}
/** tronco de cone (caixa-d'agua, cupula) por perfil [raio, y] */
function lathe(cx: number, cz: number, y: number, pr: number[][], seg = 8, rot = 0) {
  for (let r = 0; r < pr.length - 1; r++) { const [r0, y0] = pr[r], [r1, y1] = pr[r + 1], sl = r0 - r1, dy = y1 - y0, l = Math.hypot(sl, dy) || 1; for (let i = 0; i < seg; i++) { const a = rot + (i / seg) * 6.2832, b = rot + ((i + 1) / seg) * 6.2832, m = (a + b) / 2, p = [cx + Math.cos(a) * r0, y + y0, cz + Math.sin(a) * r0, cx + Math.cos(b) * r0, y + y0, cz + Math.sin(b) * r0]; if (r1 > 0.01) p.push(cx + Math.cos(b) * r1, y + y1, cz + Math.sin(b) * r1); p.push(cx + Math.cos(a) * r1, y + y1, cz + Math.sin(a) * r1); face(p, (Math.cos(m) * dy) / l, sl / l, (Math.sin(m) * dy) / l); } }
}

// ------------------------------------------------------------------ telhados
interface Poly { x: number[]; z: number[]; t: number[] }
function clip(P: Poly, A: number, B: number, D: number, tag: number): Poly {
  const o: Poly = { x: [], z: [], t: [] }, n = P.x.length;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = A * P.x[i] + B * P.z[i] + D, b = A * P.x[j] + B * P.z[j] + D, ia = a >= -1e-4, ib = b >= -1e-4; if (ia) { o.x.push(P.x[i]); o.z.push(P.z[i]); o.t.push(P.t[i]); } if (ia !== ib) { const t = a / (a - b); o.x.push(P.x[i] + (P.x[j] - P.x[i]) * t); o.z.push(P.z[i] + (P.z[j] - P.z[i]) * t); o.t.push(ia ? tag : P.t[i]); } }
  return o;
}
function clean(P: Poly): Poly {
  for (let i = 0; i < P.x.length && P.x.length > 3; ) { const n = P.x.length, h = (i + n - 1) % n, j = (i + 1) % n, ax = P.x[i] - P.x[h], az = P.z[i] - P.z[h], bx = P.x[j] - P.x[i], bz = P.z[j] - P.z[i], la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (lb < 0.22 || la < 0.05 || Math.abs(ax * bz - az * bx) < 0.035 * la * lb) { if (la > lb) P.t[i] = P.t[h]; P.t[h] = P.t[i]; P.x.splice(i, 1); P.z.splice(i, 1); P.t.splice(i, 1); i = Math.max(0, i - 1); } else i++; }
  return P;
}
const area = (P: Poly) => { let a = 0; for (let i = 0, n = P.x.length; i < n; i++) { const j = (i + 1) % n; a += P.x[i] * P.z[j] - P.x[j] * P.z[i]; } return a / 2; };
/** cobre a planta com pecas convexas sobrepostas (telhados que se cruzam formam os rincoes) */
function cover(P: Poly, depth: number, out: Poly[]): boolean {
  const n = P.x.length; for (let i = 0; i < n; i++) { const h = (i + n - 1) % n, j = (i + 1) % n, ax = P.x[i] - P.x[h], az = P.z[i] - P.z[h], bx = P.x[j] - P.x[i], bz = P.z[j] - P.z[i], la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (ax * bz - az * bx > -0.06 * la * lb) continue;
    if (!depth) return false; const c1 = clean(clip({ x: [...P.x], z: [...P.z], t: [...P.t] }, -az, ax, az * P.x[i] - ax * P.z[i], P.t[h])), c2 = clean(clip({ x: [...P.x], z: [...P.z], t: [...P.t] }, -bz, bx, bz * P.x[i] - bx * P.z[i], P.t[i])); return (c1.x.length < 3 || area(c1) < 1 || cover(c1, depth - 1, out)) && (c2.x.length < 3 || area(c2) < 1 || cover(c2, depth - 1, out)); }
  if (out.length > 7) return false; out.push(P); return true;
}
interface RoofOpt { act: (t: number) => boolean; eave: (t: number) => number; slope: number; maxH: number; ty: number; c: number[]; wall: number[]; fascia: number[]; cope?: boolean; own?: (t: number) => boolean; ox: number; oz: number; caps?: boolean }
const minH = (fs: number[][], A: number[], x: number, z: number) => { let m = 1e9; for (const i of A) { const f = fs[i], h = f[2] - f[0] * x - f[1] * z; if (h < m) m = h; } return m; };
function envelope(fs: number[][], A: number[], ax: number, az: number, bx: number, bz: number): number[][] {
  const ts = [0, 1], hs = A.map((i) => { const f = fs[i], a = f[2] - f[0] * ax - f[1] * az, b = f[2] - f[0] * bx - f[1] * bz; return [a, b - a]; });
  for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) { const d = hs[i][1] - hs[j][1]; if (Math.abs(d) < 1e-5) continue; const t = (hs[j][0] - hs[i][0]) / d; if (t > 0.01 && t < 0.99) { const v = hs[i][0] + hs[i][1] * t; if (hs.every((q) => q[0] + q[1] * t > v - 1e-3)) ts.push(t); } }
  return ts.sort((a, b) => a - b).map((t) => [t, Math.min(...hs.map((q) => q[0] + q[1] * t))]);
}
/** telhado exato de planos sobre planta convexa. Arestas inativas viram empena. Devolve a altura em (x,z). */
function roof(P: Poly, top: number, o: RoofOpt): (x: number, z: number) => number {
  const n = P.x.length, fs: number[][] = [], e: number[] = []; let A: number[] = [], eMin = 9;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = P.x[j] - P.x[i], dz = P.z[j] - P.z[i], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l; e[i] = P.t[i] < 0 ? 0 : o.eave(P.t[i]); fs.push([nx, nz, nx * P.x[i] + nz * P.z[i] + e[i]]); if (P.t[i] < 0 || o.act(P.t[i])) { A.push(i); if (P.t[i] >= 0) eMin = Math.min(eMin, e[i]); } }
  if (!A.length) A = fs.map((_, i) => i); if (eMin === 9) eMin = 0;
  const Q: Poly = { x: [], z: [], t: [] }; for (let i = 0; i < n; i++) { const h = (i + n - 1) % n, a = fs[h], b = fs[i], det = a[0] * b[1] - a[1] * b[0]; let x = P.x[i] + b[0] * e[i], z = P.z[i] + b[1] * e[i]; if (Math.abs(det) > 0.2) { x = (a[2] * b[1] - b[2] * a[1]) / det; z = (a[0] * b[2] - b[0] * a[2]) / det; } Q.x.push(x); Q.z.push(z); Q.t.push(i); }
  const R: [number, Poly][] = []; let hm = 0.01;
  for (const i of A) { let p: Poly = Q, skip = false; for (const k of A) { if (k === i) continue; const a = fs[i], b = fs[k]; if (a[0] * b[0] + a[1] * b[1] > 0.9995 && Math.abs(a[2] - b[2]) < 0.2) { if (k < i) { skip = true; break; } continue; } p = clip(p, a[0] - b[0], a[1] - b[1], b[2] - a[2], 1000 + k); if (p.x.length < 3) { skip = true; break; } } if (skip) continue; R.push([i, p]); for (let q = 0; q < p.x.length; q++) hm = Math.max(hm, fs[i][2] - fs[i][0] * p.x[q] - fs[i][1] * p.z[q]); }
  const s = Math.min(o.slope, o.maxH / hm), yb = top - eMin * s, k1 = Math.sqrt(1 + s * s), H = (i: number, x: number, z: number) => fs[i][2] - fs[i][0] * x - fs[i][1] * z;
  for (const [i, p] of R) {
    const f = fs[i], pts: number[] = [], uv: number[] = []; for (let q = 0; q < p.x.length; q++) { const h = H(i, p.x[q], p.z[q]); pts.push(p.x[q], yb + h * s, p.z[q]); uv.push((p.x[q] - o.ox) * -f[1] + (p.z[q] - o.oz) * f[0], -h * k1); }
    S.ty = o.ty; S.c = o.c; S.e0 = s; S.e1 = hm * k1; S.e2 = 0; S.e3 = 0; face(pts, (f[0] * s) / k1, 1 / k1, (f[1] * s) / k1, uv);
    if (o.caps !== false) for (let q = 0; q < p.x.length; q++) { const k = p.t[q] - 1000; if (k <= i) continue; const r = (q + 1) % p.x.length; let ax = p.x[q], az = p.z[q], bx = p.x[r], bz = p.z[r]; const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue; const dx = (bx - ax) / L, dz = (bz - az) / L, ya = yb + H(i, ax, az) * s + 0.1, y2 = yb + H(i, bx, bz) * s + 0.1, w = 0.2, dr = 0.05 + w * s, len = Math.hypot(L, y2 - ya); S.ty = 8;
      for (const d of [1, -1]) { const nx = -dz * d, nz = dx * d; face([ax, ya, az, bx, y2, bz, bx + nx * w, y2 - dr, bz + nz * w, ax + nx * w, ya - dr, az + nz * w], nx * 0.6, 0.8, nz * 0.6, [0, 0, len, 0, len, 1, 0, 1]); } }
  }
  for (let i = 0; i < n; i++) { // testeira, empena e espigao de divisa
    const j = (i + 1) % n, t = P.t[i]; if (t < 0 || (o.own && !o.own(t))) continue; const [nx, nz] = fs[i];
    if (e[i] > 0.04) { const E = envelope(fs, A, Q.x[i], Q.z[i], Q.x[j], Q.z[j]); plain(o.fascia); for (let q = 0; q < E.length - 1; q++) { const [a, ha] = E[q], [b, hb] = E[q + 1], xa = Q.x[i] + (Q.x[j] - Q.x[i]) * a, za = Q.z[i] + (Q.z[j] - Q.z[i]) * a, xb = Q.x[i] + (Q.x[j] - Q.x[i]) * b, zb = Q.z[i] + (Q.z[j] - Q.z[i]) * b, ya = yb + ha * s, y2 = yb + hb * s; face([xa, ya - 0.17, za, xb, y2 - 0.17, zb, xb, y2, zb, xa, ya, za], nx, 0, nz); } }
    const E = envelope(fs, A, P.x[i], P.z[i], P.x[j], P.z[j]), cp = o.cope && !A.includes(i);
    for (let q = 0; q < E.length - 1; q++) { const [a, ha] = E[q], [b, hb] = E[q + 1], xa = P.x[i] + (P.x[j] - P.x[i]) * a, za = P.z[i] + (P.z[j] - P.z[i]) * a, xb = P.x[i] + (P.x[j] - P.x[i]) * b, zb = P.z[i] + (P.z[j] - P.z[i]) * b, up = cp ? 0.2 : 0, ya = Math.max(top, yb + ha * s + up), y2 = Math.max(top, yb + hb * s + up); if (ya + y2 - top * 2 < 0.03) continue; plain(o.wall); face([xa, top, za, xb, top, zb, xb, y2, zb, xa, ya, za], nx, 0, nz);
      if (cp) { const w = 0.26, ix = -nx * w, iz = -nz * w; plain(o.fascia); face([xa, ya, za, xb, y2, zb, xb + ix, y2, zb + iz, xa + ix, ya, za + iz], 0, 1, 0); face([xa + ix, ya, za + iz, xb + ix, y2, zb + iz, xb + ix, y2 - 0.4, zb + iz, xa + ix, ya - 0.4, za + iz], -nx, 0, -nz); } }
  }
  return (x, z) => yb + s * minH(fs, A, x, z);
}

// ------------------------------------------------------------------ paletas
const COLON = cols('#e2a13f', '#cf6a5f', '#4f93bf', '#74a772', '#f0cc5c', '#d9703f', '#b55a78', '#86c3c6', '#efe3c8', '#e98f6a', '#f3efe4', '#5f7fb8'), CASA = cols('#e8d3a6', '#dcb48c', '#9fc0c9', '#c9d3a8', '#e9c46a', '#d98f73', '#efe9dc', '#c5a7b9', '#8fb0a0', '#cf7d5c', '#f1ede3', '#a9b7c9'), APTO = cols('#ece7dc', '#d9d2c3', '#c9b79c', '#e6d9c3', '#b9c3c9', '#d6b08c', '#f2f0ea', '#a8b8b0'), COMER = cols('#d8d2c4', '#c7c9c6', '#b8a88e', '#e4ded0', '#9fb0b5', '#cbb08c'), TELHA = cols('#a9573a', '#9a4c33', '#b56a48', '#8c4631', '#a86a50'), FIBRO = cols('#a9a79f', '#8f908c', '#b7b2a6', '#7d8288'), PANO = cols('#e04a3a', '#f2c230', '#2f8fd0', '#f4f0e6', '#3fae5a', '#e8702a', '#c63d7a', '#6b4fb0');
const WHITE = rgb('#f3efe4'), CONC = rgb('#a9a49a'), DARK = rgb('#2a2d33'), AZUL = rgb('#2b6fc2'), BRICK = rgb('#b8643c'), STONE = rgb('#cfc4a8'), WOOD = rgb('#5b3a24');
const pick = <T,>(a: T[], h: number) => a[Math.min(a.length - 1, Math.floor(h * a.length))];

interface Edge { ax: number; az: number; bx: number; bz: number; L: number; nx: number; nz: number; party: boolean; d: number }
function one(X: Ctx, b: Building) {
  const p = b.pts, n = p.length / 2, y1 = b.y1, y0 = b.y0 - 1, h = b.h, top = y1 + h, st = b.style, R = (k: number) => hash2(b.i * 7 + 13, k * 31 + 5), hist = st === STYLE.colonial;
  S.st = st; S.fl = b.floors; S.sd = b.seed / 65536;
  const E: Edge[] = [], self = X.bs.indexOf(b) + 1; let front = 0, best = 1e9, ar = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], L = Math.hypot(bx - ax, bz - az) || 1e-3, nx = (bz - az) / L, nz = -(bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2; ar += (ax * bz - bx * az) / 2; const o = (t: number) => { const q = X.at(ax + (bx - ax) * t + nx * 0.7, az + (bz - az) * t + nz * 0.7); return q !== 0 && q !== self; }, party = o(0.5) && (o(0.2) || o(0.8)); const d = Math.min(X.road(mx + nx, mz + nz), X.road(mx + nx, mz + nz, true) + 2); E.push({ ax, az, bx, bz, L, nx, nz, party, d }); const sc = d + (party ? 25 : 0) + (L < 2.4 ? 9 : 0) - (d > 50 ? L * 0.3 + nz * 6 : 0); if (sc < best) { best = sc; front = i; } }
  const fr = E[front], tx = (fr.bx - fr.ax) / fr.L, tz = (fr.bz - fr.az) / fr.L; let u0 = 1e9, u1 = -1e9, dep = 0; for (let i = 0; i < n; i++) { const dx = p[i * 2] - fr.ax, dz = p[i * 2 + 1] - fr.az, u = dx * tx + dz * tz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); dep = Math.max(dep, -(dx * fr.nx + dz * fr.nz)); }
  const wid = u1 - u0, rect = ar / (wid * dep || 1), at = (u: number, v: number) => [fr.ax + tx * (u0 + u) - fr.nx * v, fr.az + tz * (u0 + u) - fr.nz * v];
  /** paredes; ph = platibanda acima da laje */
  const walls = (c: number[], ph: number, bits: (e: Edge, i: number) => number) => { for (let i = 0; i < n; i++) { const e = E[i]; if (e.L < 0.06) continue; S.ty = 0; S.c = c; S.e0 = e.L; S.e1 = h; S.e2 = y0 - y1; S.e3 = bits(e, i); wallq(e.ax, e.az, e.bx, e.bz, y0, top + ph, e.nx, e.nz, [0, y0 - y1, e.L, y0 - y1, e.L, h + ph, 0, h + ph]); } };
  const inset = (d: number) => { const o: number[] = []; for (let i = 0; i < n; i++) { const a = E[(i + n - 1) % n], c = E[i], k = 1 + a.nx * c.nx + a.nz * c.nz, m = k < 0.35 ? d : d / k; o.push(c.ax - (a.nx + c.nx) * m, c.az - (a.nz + c.nz) * m); } return o; };
  const slab = (q: number[], y: number, ty: number, c: number[]) => { S.ty = ty; S.c = c; S.e0 = 0; S.e1 = 0.9; const m = q.length / 2; const tri = m === 4 ? [[0, 1, 2], [0, 2, 3]] : ShapeUtils.triangulateShape(Array.from({ length: m }, (_, i) => new Vector2(q[i * 2], q[i * 2 + 1])), []); for (const t of tri) { const P: number[] = [], U: number[] = []; for (const i of t) { P.push(q[i * 2], y, q[i * 2 + 1]); U.push((q[i * 2] - fr.ax) * tx + (q[i * 2 + 1] - fr.az) * tz, (q[i * 2] - fr.ax) * tz - (q[i * 2 + 1] - fr.az) * tx); } face(P, 0, 1, 0, U); } };
  /** laje com platibanda */
  const flat = (ph: number, c: number[], cap: number[], floor: number[], lift = 0) => { const q = inset(0.18), y = top + lift; for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = E[i]; if (e.L < 0.06) continue; plain(cap); face([e.ax, y + ph, e.az, e.bx, y + ph, e.bz, q[j * 2], y + ph, q[j * 2 + 1], q[i * 2], y + ph, q[i * 2 + 1]], 0, 1, 0); plain(mul(c, 0.86)); wallq(q[i * 2], q[i * 2 + 1], q[j * 2], q[j * 2 + 1], y, y + ph, -e.nx, -e.nz); } slab(q, y, 2, floor); };
  // itens sobre a laje, sem sobrepor
  const used: number[][] = []; const spot = (w: number, d: number, k: number, mg = 0.5): number[] | null => { for (let q = 0; q < 6; q++) { const u = mg + w / 2 + R(k + q * 3) * Math.max(0, wid - w - mg * 2), v = mg + d / 2 + R(k + q * 3 + 1) * Math.max(0, dep - d - mg * 2); if (u + w / 2 > wid - mg + 0.01 || v + d / 2 > dep - mg + 0.01) return null; if (used.some((r) => Math.abs(r[0] - u) < (r[2] + w) / 2 + 0.2 && Math.abs(r[1] - v) < (r[3] + d) / 2 + 0.2)) continue; let ok = true; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const g = at(u + (a * w) / 2, v + (c * d) / 2); if (!inPoly(p, g[0], g[1])) ok = false; } if (!ok) continue; used.push([u, v, w, d]); return [...at(u, v), u, v]; } return null; };
  const tank = (y: number, k: number, r = 0.62) => { const s = spot(r * 2.3, r * 2.3, k); if (!s) return; plain(CONC); obox(s[0], s[1], tx, tz, r * 1.05, r * 1.05, y, y + 0.55); plain(R(k + 40) < 0.85 ? AZUL : rgb('#d8d4c8'), 0.45); lathe(s[0], s[1], y + 0.55, [[r * 0.8, 0], [r, 1.0], [r * 1.07, 1.02], [r * 1.02, 1.12], [0, 1.3]], 9); };
  const varal = (y: number, k: number) => { const s = spot(3.4, 0.5, k); if (!s) return; plain(WOOD); for (const a of [-1.65, 1.65]) obox(s[0] + tx * a, s[1] + tz * a, tx, tz, 0.04, 0.04, y, y + 1.75); obox(s[0], s[1], tx, tz, 1.65, 0.012, y + 1.68, y + 1.71); for (let q = 0; q < 5; q++) { if (R(k + 60 + q) < 0.2) continue; const a = -1.3 + q * 0.64, w = 0.2 + R(k + q) * 0.1, d = 0.55 + R(k + 9 + q) * 0.5, x0 = s[0] + tx * (a - w), z0 = s[1] + tz * (a - w), x1 = s[0] + tx * (a + w), z1 = s[1] + tz * (a + w); S.ty = 7; S.c = pick(PANO, R(k + 20 + q)); const uv = [q, 1, q + 0.5, 1, q + 0.5, 0, q, 0]; wallq(x0, z0, x1, z1, y + 1.7 - d, y + 1.7, fr.nx, fr.nz, uv); wallq(x0, z0, x1, z1, y + 1.7 - d, y + 1.7, -fr.nx, -fr.nz, uv); } };
  const band = (e: Edge, a: number, z: number, y: number, y2: number, out: number) => { const x0 = e.ax + ((e.bx - e.ax) * a) / e.L, z0 = e.az + ((e.bz - e.az) * a) / e.L, x1 = e.ax + ((e.bx - e.ax) * z) / e.L, z1 = e.az + ((e.bz - e.az) * z) / e.L, ox = e.nx * out, oz = e.nz * out, dx = (e.bx - e.ax) / e.L, dz = (e.bz - e.az) / e.L; wallq(x0 + ox, z0 + oz, x1 + ox, z1 + oz, y, y2, e.nx, e.nz); face([x0, y2, z0, x1, y2, z1, x1 + ox, y2, z1 + oz, x0 + ox, y2, z0 + oz], 0, 1, 0); wallq(x0, z0, x0 + ox, z0 + oz, y, y2, -dx, -dz); wallq(x1, z1, x1 + ox, z1 + oz, y, y2, dx, dz); };
  const grade = (e: Edge, a: number, z: number, y: number, hh: number, out: number) => { S.ty = 5; S.c = DARK; const P = (u: number, o: number) => [e.ax + ((e.bx - e.ax) * u) / e.L + e.nx * o, e.az + ((e.bz - e.az) * u) / e.L + e.nz * o], q = [P(a, 0), P(a, out), P(z, out), P(z, 0)], dx = (e.bx - e.ax) / e.L, dz = (e.bz - e.az) / e.L, N = [[-dx, -dz], [e.nx, e.nz], [dx, dz]], Ls = [out, z - a, out]; for (let i = 0; i < 3; i++) for (const s of [1, -1]) wallq(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], y, y + hh, N[i][0] * s, N[i][1] * s, [0, 0, Ls[i], 0, Ls[i], hh, 0, hh]); };

  // telhado inclinado para qualquer planta
  const tiled = (o: Partial<RoofOpt>, ridgeFront?: boolean): ((x: number, z: number) => number) | null => {
    const P = clean({ x: E.map((e) => e.ax), z: E.map((e) => e.az), t: E.map((_, i) => i) }); if (P.x.length < 3 || P.x.length > 14) return null;
    const out: Poly[] = []; if (!cover(P, 3, out) || !out.length) return null;
    if (out.length > 1) { const V = Array.from({ length: n }, (_, i) => new Vector2(p[i * 2], p[i * 2 + 1])); for (const t of ShapeUtils.triangulateShape(V, [])) { const x = (V[t[0]].x + V[t[1]].x + V[t[2]].x) / 3, z = (V[t[0]].y + V[t[1]].y + V[t[2]].y) / 3; if (!out.some((q) => { const f: number[] = []; q.x.forEach((v, i) => f.push(v, q.z[i])); return inPoly(f, x, z); })) return null; } }
    const base: RoofOpt = { act: () => true, eave: (t) => (E[t].party ? 0.03 : 0.42), slope: 0.52, maxH: 3.4, ty: 1, c: pick(TELHA, R(3)), wall: WHITE, fascia: WHITE, ox: fr.ax, oz: fr.az, ...o };
    let pcs = out; if (out.length === 1 && rect > 0.8 && ridgeFront !== undefined) { // retangular: escolhe cumeeira
      const al = (t: number) => Math.abs(E[t].nx * fr.nx + E[t].nz * fr.nz) > 0.7; base.act = (t) => al(t) === ridgeFront; const span = ridgeFront ? dep : wid, k = span > 27 ? 3 : span > 15 ? 2 : 1;
      if (k > 1) { pcs = [out[0]]; for (let i = 1; i < k; i++) { const q = pcs.pop()!, [ux, uz] = ridgeFront ? at(0, (dep * i) / k) : at((wid * i) / k, 0), gx = ridgeFront ? -fr.nx : tx, gz = ridgeFront ? -fr.nz : tz, D = -(gx * ux + gz * uz); pcs.push(clip(q, -gx, -gz, -D, -1), clip(q, gx, gz, D, -1)); } pcs = pcs.filter((q) => q.x.length > 2); }
    }
    const hs = pcs.map((q) => roof(q, top, base)); return (x, z) => Math.max(...hs.map((f) => f(x, z)));
  };
  const lat = E.some((e, i) => i !== front && e.party && Math.abs(e.nx * fr.nx + e.nz * fr.nz) < 0.5);

  if (st === STYLE.cobertura) {
    const c = R(1) < 0.4 ? pick(FIBRO, R(2)) : pick(cols('#c9c4b6', '#b8433a', '#3f78a8', '#d9d2c3'), R(2)); plain(CONC); const q = inset(0.35); for (let i = 0; i < n; i++) if (E[i].L > 1) obox(q[i * 2], q[i * 2 + 1], 1, 0, 0.13, 0.13, y0, top - 0.2, false);
    plain(mul(c, 0.8)); for (const e of E) wallq(e.ax, e.az, e.bx, e.bz, top - 0.22, top, e.nx, e.nz); slab([...p], top, n === 4 ? 4 : 2, c); return;
  }
  if (st === STYLE.ruina) {
    const c = pick(cols('#b9a98a', '#c49a76', '#a59a86'), R(1)); for (let i = 0; i < n; i++) { const e = E[i], m = Math.max(1, Math.round(e.L / 1.1)), hh = (q: number) => (q <= 0 || q >= m ? 0.72 : 0.12 + 0.75 * hash2(b.i * 91 + i * 17, q)) * h; for (let q = 0; q < m; q++) { const P = (t: number, o: number) => [e.ax + ((e.bx - e.ax) * t) / m - e.nx * o, e.az + ((e.bz - e.az) * t) / m - e.nz * o], a = P(q, 0), d = P(q + 1, 0), a2 = P(q, 0.4), d2 = P(q + 1, 0.4), ha = y1 + hh(q), hb = y1 + hh(q + 1), ua = (e.L * q) / m, ub = (e.L * (q + 1)) / m; S.ty = 0; S.c = c; S.e0 = e.L; S.e1 = h; S.e2 = y0 - y1; S.e3 = 2; for (const [g, k, s] of [[a, d, 1], [a2, d2, -1]] as [number[], number[], number][]) face([g[0], y0, g[1], k[0], y0, k[1], k[0], hb, k[1], g[0], ha, g[1]], e.nx * s, 0, e.nz * s, [ua, y0 - y1, ub, y0 - y1, ub, hb - y1, ua, ha - y1]); plain(mul(c, 0.82)); face([a[0], ha, a[1], d[0], hb, d[1], d2[0], hb, d2[1], a2[0], ha, a2[1]], 0, 1, 0); } }
    return;
  }
  if (st === STYLE.galpao) {
    const c = pick(cols('#d6cfbd', '#b9c0bd', '#c9a37c', '#e4dfd0'), R(1)); walls(c, 0, (e, i) => (i === front ? 1 : 0)); const f = tiled({ ty: 4, c: pick(cols('#aeb6ba', '#8fa0a8', '#b5a58f', '#7f9cae', '#b46a4c'), R(2)), slope: 0.24, maxH: 3, eave: () => 0.35, wall: c, fascia: rgb('#7c8286') }, wid < dep ? false : true); if (!f) flat(0, c, CONC, CONC); return;
  }
  if (st === STYLE.igreja) {
    const c = pick(cols('#f3efe4', '#efe3c8', '#ecd9a8', '#e6c9b4'), R(1)); walls(c, 0, (e, i) => (i === front ? 1 : 0)); const f = tiled({ slope: 0.6, maxH: 4.2, wall: c, cope: true, eave: (t) => (Math.abs(E[t].nx * fr.nx + E[t].nz * fr.nz) > 0.7 ? 0.02 : 0.35) }, false); if (!f) flat(0.5, c, WHITE, CONC, 0);
    plain(STONE); for (const e of E) if (e.L > 2 && !e.party) band(e, 0, e.L, top - 0.4, top - 0.05, 0.2);
    const tw = Math.min(3.4, fr.L * 0.27), two = fr.L > 13 && R(4) < 0.6, twr = fr.L > 6.5, k0 = twr ? (two || R(5) < 0.5 ? tw : 0) : 0, k1 = twr && (two || !k0) ? tw : 0, a0 = k0, a1 = fr.L - k1, cw = (a1 - a0) / 2, cm = (a0 + a1) / 2, fh = Math.min(5, cw * 0.95);
    { const pr = [[-1, 0], [-1, 0.22], [-0.72, 0.3], [-0.6, 0.62], [-0.32, 0.78], [-0.2, 1.05], [0, 1.18], [0.2, 1.05], [0.32, 0.78], [0.6, 0.62], [0.72, 0.3], [1, 0.22], [1, 0]], g = (q: number[], o: number) => [fr.ax + tx * (cm + q[0] * cw) - fr.nx * o, top - 0.05 + q[1] * fh, fr.az + tz * (cm + q[0] * cw) - fr.nz * o]; plain(c); for (const s of [1, -1]) for (let i = 0; i < pr.length - 1; i++) face([...g([0, 0], s > 0 ? -0.06 : 0.5), ...g(pr[i], s > 0 ? -0.06 : 0.5), ...g(pr[i + 1], s > 0 ? -0.06 : 0.5)], fr.nx * s, 0, fr.nz * s); plain(STONE); for (let i = 0; i < pr.length - 1; i++) { const a = pr[i], d = pr[i + 1], nx = -(d[1] - a[1]) * fh, ny = (d[0] - a[0]) * cw, l = Math.hypot(nx, ny) || 1; face([...g(a, -0.16), ...g(d, -0.16), ...g(d, 0.6), ...g(a, 0.6)], (tx * nx) / l, ny / l, (tz * nx) / l); } const o = g([0, 0.5], -0.08); plain(DARK, 0.3); const w: number[] = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; w.push(o[0] + tx * Math.cos(a) * 0.55, o[1] + Math.sin(a) * 0.55, o[2] + tz * Math.cos(a) * 0.55); } face(w, fr.nx, 0, fr.nz); const e = g([0, 1.18], 0.2); plain(DARK, 0.5); obox(e[0], e[2], tx, tz, 0.07, 0.07, e[1], e[1] + 1.3); obox(e[0], e[2], tx, tz, 0.4, 0.07, e[1] + 0.75, e[1] + 0.9); }
    for (const [k, u] of [[k0, tw / 2], [k1, fr.L - tw / 2]]) if (k) { const x = fr.ax + tx * u - fr.nx * (tw / 2 - 0.12), z = fr.az + tz * u - fr.nz * (tw / 2 - 0.12), hw = tw / 2, th = tw * 1.35; plain(c); obox(x, z, tx, tz, hw, hw, top - 1, top + th); plain(STONE); obox(x, z, tx, tz, hw + 0.16, hw + 0.16, top + 0.05, top + 0.3); obox(x, z, tx, tz, hw + 0.2, hw + 0.2, top + th, top + th + 0.3); plain(DARK, 0.6); for (const [nx, nz] of [[tx, tz], [-tx, -tz], [fr.nx, fr.nz], [-fr.nx, -fr.nz]]) { const w = tw * 0.22, y = top + 0.65, yh = th * 0.62, P: number[] = [], o = hw + 0.02, g = (a: number, q: number) => P.push(x + nx * o - nz * a, y + q, z + nz * o + nx * a); g(-w, 0); g(w, 0); g(w, yh - w); g(w * 0.7, yh - w * 0.3); g(0, yh); g(-w * 0.7, yh - w * 0.3); g(-w, yh - w); face(P, nx, 0, nz); }
      plain(R(6) < 0.5 ? pick(TELHA, 0.3) : WHITE, 0.55); lathe(x, z, top + th + 0.3, [[hw * 1.0, 0], [hw * 1.02, hw * 0.35], [hw * 0.72, hw * 0.95], [hw * 0.3, hw * 1.35], [hw * 0.12, hw * 1.9], [0, hw * 2.1]], 8, Math.PI / 8); plain(DARK, 0.5); const y = top + th + 0.3 + hw * 2.05; obox(x, z, tx, tz, 0.05, 0.05, y, y + 0.9); obox(x, z, tx, tz, 0.27, 0.05, y + 0.5, y + 0.6); }
    return;
  }
  if (st === STYLE.apto || st === STYLE.comercial) {
    const ap = st === STYLE.apto, c = pick(ap ? APTO : COMER, R(1)), ph = 0.95, fl = Math.max(1, b.floors), fh = h / fl; walls(c, ph, (e, i) => (i === front ? 1 : 0) + (e.party ? 4 : 0)); flat(ph, c, mul(c, 1.08), pick(cols('#b9b4a8', '#a8a59c', '#b87f66', '#9fa9ad', '#c9c2b2'), R(2)));
    if (ar > 90) { const s = spot(Math.min(5, wid * 0.4), Math.min(4.2, dep * 0.4), 10, 0.9); if (s) { const w = used[0][2] / 2, d = used[0][3] / 2; plain(mul(c, 0.96)); obox(s[0], s[1], tx, tz, w, d, top, top + 2.9); plain(mul(c, 0.8)); obox(s[0], s[1], tx, tz, w + 0.15, d + 0.15, top + 2.9, top + 3.08); plain(DARK); obox(s[0] + fr.nx * (d + 0.02) + tx * w * 0.4, s[1] + fr.nz * (d + 0.02) + tz * w * 0.4, tx, tz, 0.42, 0.03, top, top + 2.1); } }
    if (ap && ar > 260 && R(20) < 0.4) { const w = Math.min(8, wid * 0.45), d = Math.min(4, dep * 0.35), s = spot(w + 2.4, d + 2.2, 21, 0.8); if (s) { plain(rgb('#c08a5c')); obox(s[0], s[1], tx, tz, w / 2 + 1.2, d / 2 + 1.1, top, top + 0.3); plain(WHITE); obox(s[0], s[1], tx, tz, w / 2 + 0.25, d / 2 + 0.25, top + 0.3, top + 0.42); S.ty = 6; S.c = rgb('#38b3cf'); S.e1 = 0.1; const y = top + 0.44, P: number[] = [], U: number[] = []; for (const [a, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(s[0] + (tx * a * w) / 2 - (tz * k * d) / 2, y, s[1] + (tz * a * w) / 2 + (tx * k * d) / 2); U.push((a * w) / 2, (k * d) / 2); } face(P, 0, 1, 0, U); } }
    tank(top, 50, 0.8); if (ar > 160) tank(top, 57, 0.8);
    for (let q = 0; q < (ap ? 2 : 5); q++) { if (R(70 + q) < 0.35) continue; const s = spot(1.0, 0.7, 80 + q * 4, 0.4); if (!s) continue; plain(rgb('#dcdcd6'), 0.6); obox(s[0], s[1], tx, tz, 0.45, 0.28, top + 0.12, top + 0.85); plain(rgb('#55595c')); lathe(s[0], s[1], top + 0.85, [[0.24, 0], [0, 0.03]], 8); }
    if (fr.L > 5 && !fr.party) {
      if (ap) { const bays = Math.max(1, Math.floor((fr.L - 0.7) / 5.4)), bw = (fr.L - 0.7) / bays, gc = R(8) < 0.5; for (let f = 1; f < fl; f++) for (let q = 0; q < bays; q++) { const a = 0.35 + bw * q + bw * 0.12, z = 0.35 + bw * (q + 1) - bw * 0.12, y = y1 + f * fh; plain(mul(c, 0.94)); band(fr, a, z, y - 0.16, y + 0.04, 1.15); if (gc) { plain(pick(APTO, R(9)), 0.7); band(fr, a, z, y + 0.04, y + 0.95, 1.15); } else grade(fr, a, z, y + 0.04, 1, 1.12); } }
      else { if (R(8) < 0.55 && fl > 1) { plain(mul(c, 0.9)); const m = Math.min(26, Math.floor(fr.L / 1.15)); for (let q = 0; q <= m; q++) { const u = 0.15 + ((fr.L - 0.3) * q) / m; band(fr, u - 0.06, u + 0.06, y1 + fh, top, 0.45); } } plain(pick(cols('#c8452f', '#2f6fa8', '#e2b23a', '#3b8a5a', '#d8d2c4'), R(9)), 0.7); band(fr, 0.1, fr.L - 0.1, y1 + Math.min(3.1, fh * 0.86), y1 + Math.min(3.35, fh * 0.92), 1.1); }
    }
    return;
  }
  // ---- casario colonial e casas populares
  const small = ar < 13;
  if (hist) {
    const c = pick(COLON, R(1)), white = c[0] > 235 && c[1] > 220, trim = white ? pick(cols('#e2a13f', '#4f93bf', '#c4693f'), R(2)) : WHITE, pla = !small && R(12) < 0.28 && !fr.party && fr.L > 3;
    walls(c, 0, (e, i) => (i === front ? 1 : 0) + (e.party ? 4 : 0)); const f = tiled({ wall: c, fascia: trim, cope: true, eave: (t) => (E[t].party ? 0.03 : t === front && pla ? 0.02 : 0.45), slope: 0.56 }, lat ? true : R(4) < 0.45 ? undefined : wid < dep * 0.75 ? false : true); if (!f) flat(0.7, c, trim, pick(TELHA, R(3)));
    plain(trim); for (const e of E) if (e.L > 1.8 && !e.party) band(e, 0, e.L, top - (f ? 0.42 : 0.1), top - (f ? 0.2 : -0.12), 0.2);
    if (pla) { plain(c); const o = (u: number, q: number) => [fr.ax + tx * u - fr.nx * q, fr.az + tz * u - fr.nz * q], A = o(0, 0), B = o(fr.L, 0), A2 = o(0, 0.3), B2 = o(fr.L, 0.3), y2 = top + 1.0; wallq(A[0], A[1], B[0], B[1], top, y2, fr.nx, fr.nz); wallq(A2[0], A2[1], B2[0], B2[1], top - 0.3, y2, -fr.nx, -fr.nz); wallq(A[0], A[1], A2[0], A2[1], top, y2, -tx, -tz); wallq(B[0], B[1], B2[0], B2[1], top, y2, tx, tz); plain(trim); const m = o(fr.L / 2, 0.15); obox(m[0], m[1], tx, tz, fr.L / 2 + 0.08, 0.26, y2, y2 + 0.16); const k = Math.max(2, Math.round(fr.L / 3)); for (let q = 0; q <= k; q++) { const g = o(0.25 + ((fr.L - 0.5) * q) / k, 0.15); lathe(g[0], g[1], y2 + 0.16, [[0.12, 0], [0.09, 0.12], [0.22, 0.32], [0.16, 0.5], [0, 0.72]], 6); } }
    if (b.floors > 1 && fr.L > 2.4 && !fr.party) { const fh = h / b.floors, nb = Math.max(1, Math.floor((fr.L - 0.7) / 2.1)), cw = (fr.L - 0.7) / nb, y = y1 + fh; if (R(14) < 0.45) { plain(STONE); band(fr, 0.4, fr.L - 0.4, y - 0.1, y + 0.08, 0.62); grade(fr, 0.42, fr.L - 0.42, y + 0.08, 0.95, 0.6); } else for (let q = 0; q < Math.min(nb, 9); q++) { const m = 0.35 + cw * (q + 0.5); plain(STONE); band(fr, m - 0.8, m + 0.8, y - 0.1, y + 0.08, 0.5); grade(fr, m - 0.77, m + 0.77, y + 0.08, 0.95, 0.48); } }
    if (f && !small && wid > 4.5 && dep > 6 && R(16) < 0.3) { const v = Math.min(2.6, dep * 0.25), [x, z] = at(wid * (0.35 + R(17) * 0.3), v), y = f(x, z), bk = 1.3; plain(c); obox(x - fr.nx * bk * 0.5, z - fr.nz * bk * 0.5, tx, tz, 0.8, bk, y - 0.8, y + 1.1, false); const g = (u: number, w: number) => [x + tx * u + fr.nx * w, z + tz * u + fr.nz * w]; plain(DARK, 0.3); const a = g(-0.45, bk * 0.5 + 0.02), d = g(0.45, bk * 0.5 + 0.02); wallq(a[0], a[1], d[0], d[1], y + 0.05, y + 0.95, fr.nx, fr.nz); S.ty = 1; S.c = pick(TELHA, R(3)); for (const s of [1, -1]) { const e0 = g(s * 1.05, bk * 0.5 + 0.25), e1 = g(s * 1.05, -bk * 1.5), r0 = g(0, bk * 0.5 + 0.25), r1 = g(0, -bk * 1.5), l = Math.hypot(1.05, 0.6); face([e0[0], y + 1.0, e0[1], e1[0], y + 1.0, e1[1], r1[0], y + 1.6, r1[1], r0[0], y + 1.6, r0[1]], (tx * s * 0.6) / l, 1.05 / l, (tz * s * 0.6) / l, [0, 0, bk * 2.2, 0, bk * 2.2, -1.2, 0, -1.2]); } plain(c); const q0 = g(-0.8, bk * 0.5), q1 = g(0.8, bk * 0.5); face([q0[0], y + 1.1, q0[1], q1[0], y + 1.1, q1[1], x + fr.nx * bk * 0.5, y + 1.58, z + fr.nz * bk * 0.5], fr.nx, 0, fr.nz); }
    return;
  }
  const rich = R(1), brick = rich < 0.3, c = brick ? BRICK : pick(CASA, R(2)), mode = small ? (R(5) < 0.5 ? 2 : 1) : R(5) < 0.42 ? 0 : R(5) < 0.8 ? 1 : 2, sideBrick = R(6) < 0.45;
  const bits = (e: Edge, i: number) => (i === front ? 1 : 0) + (brick || (sideBrick && i !== front) ? 2 : 0) + (e.party ? 4 : 0);
  if (mode === 0) {
    const ph = R(7) < 0.35 ? 0.12 : 0.55 + R(8) * 0.4; walls(c, ph, bits); flat(ph, sideBrick || brick ? BRICK : c, brick ? CONC : mul(c, 1.05), pick(cols('#a39e93', '#b5afa2', '#8f8c84', '#b07a62', '#9aa3a6'), R(9)));
    if (ar > 34 && R(11) < 0.55) { const w = Math.min(wid - 1, 2.6 + R(12) * wid * 0.35), d = Math.min(dep - 1, 2.4 + R(13) * dep * 0.35), s = spot(w, d, 14, 0.3); if (s) { const bh = 2.3, k = R(15) < 0.6; S.ty = 0; const hw = w / 2, hd = d / 2, g = (u: number, v: number) => [s[0] + tx * u - fr.nx * v, s[1] + tz * u - fr.nz * v], q = [g(-hw, -hd), g(hw, -hd), g(hw, hd), g(-hw, hd)]; for (let i = 0; i < 4; i++) { const a = q[i], e = q[(i + 1) & 3], L = i & 1 ? d : w; S.ty = 0; S.c = k ? BRICK : c; S.e0 = L; S.e1 = bh; S.e2 = 0; S.e3 = (k ? 2 : 0) + (i === 0 ? 1 : 0); const fl = S.fl; S.fl = 1; wallq(a[0], a[1], e[0], e[1], top, top + bh, (e[1] - a[1]) / L, -(e[0] - a[0]) / L, [0, 0, L, 0, L, bh, 0, bh]); S.fl = fl; }
      roof({ x: q.map((v) => v[0]), z: q.map((v) => v[1]), t: [0, 1, 2, 3] }, top + bh, { act: (t) => t === 0, eave: () => 0.3, slope: 0.2, maxH: 1, ty: R(16) < 0.7 ? 4 : 1, c: R(16) < 0.7 ? pick(FIBRO, R(17)) : pick(TELHA, R(17)), wall: k ? BRICK : c, fascia: rgb('#8d8a82'), ox: s[0], oz: s[1], caps: false }); } }
    if (!small) { if (R(18) < 0.8) tank(top, 20); if (ar > 30 && R(19) < 0.45) varal(top, 24); }
    if (R(21) < 0.35) { plain(CONC); const q = inset(0.25); for (let i = 0; i < n; i++) if (E[i].L > 2 && !E[(i + n - 1) % n].party) { obox(q[i * 2], q[i * 2 + 1], tx, tz, 0.13, 0.13, top, top + ph + 0.35); plain(rgb('#7a4a34')); for (const k of [-0.07, 0.07]) obox(q[i * 2] + k, q[i * 2 + 1] + k, tx, tz, 0.018, 0.018, top + ph + 0.35, top + ph + 1.05); plain(CONC); } }
    return;
  }
  walls(c, 0, bits); const fib = mode === 2, wc = brick || sideBrick ? mul(BRICK, 0.92) : c;
  const f = tiled({ ty: fib ? 4 : 1, c: fib ? pick(FIBRO, R(3)) : pick(TELHA, R(3)), slope: fib ? 0.2 : 0.44, maxH: fib ? 1.8 : 2.8, wall: wc, fascia: fib ? rgb('#8d8a82') : R(22) < 0.5 ? WOOD : WHITE, eave: (t) => (E[t].party ? 0.04 : 0.38), cope: false, caps: !fib }, lat ? true : R(4) < 0.35 ? undefined : wid < dep * 0.8 ? false : true);
  if (!f) { flat(0.15, wc, CONC, CONC); if (!small) tank(top, 20); } else if (!small && R(23) < 0.3) { const s = spot(1.4, 1.4, 20); if (s) { const y = f(s[0], s[1]) - 0.35; plain(CONC); obox(s[0], s[1], tx, tz, 0.6, 0.6, y, y + 0.7); plain(AZUL, 0.45); lathe(s[0], s[1], y + 0.7, [[0.5, 0], [0.62, 0.95], [0.66, 0.97], [0.63, 1.07], [0, 1.24]], 9); } }
}

/** fios entre postes e bandeirolas entre fachadas do centro */
function strings(X: Ctx) {
  const { city } = X; S.st = 9; S.fl = 1; S.sd = 0;
  for (const [a, b] of X.wires) { const L = Math.hypot(b.x - a.x, b.z - a.z); if (L > 45) continue; const ox = -(b.z - a.z) / L, oz = (b.x - a.x) / L; plain(rgb('#23252a')); for (const [o, y, w, sg] of [[-0.75, 7.95, 0.02, 0.5], [0, 8.02, 0.02, 0.5], [0.75, 7.95, 0.02, 0.5], [0.12, 6.3, 0.045, 0.75]]) { const P = (t: number, s: number) => [a.x + (b.x - a.x) * t + ox * (o + s * w), a.y + (b.y - a.y) * t + y - sg * 4 * t * (1 - t), a.z + (b.z - a.z) * t + oz * (o + s * w)]; for (let i = 0; i < 5; i++) face([...P(i / 5, -1), ...P((i + 1) / 5, -1), ...P((i + 1) / 5, 1), ...P(i / 5, 1)], 0, 1, 0); } }
  for (const r of X.roads) {
    if (r.cls === 0 || r.w > 11 || r.bridge || !city.isHistoric(r.pts[0], r.pts[1])) continue; const p = r.pts; let acc = 0, at = 7;
    for (let s = 0; s < p.length - 2; s += 2) { const L = Math.hypot(p[s + 2] - p[s], p[s + 3] - p[s + 1]); for (; at < acc + L; at += 6.5) { const k = Math.floor(at); if (hash2(r.i * 3 + Math.floor(at / 45), 77) < 0.45) continue; const t = (at - acc) / L, x = p[s] + (p[s + 2] - p[s]) * t, z = p[s + 1] + (p[s + 3] - p[s + 1]) * t; if (x < X.X || z < X.Z || x >= X.X + CHUNK || z >= X.Z + CHUNK || X.at(x, z) || X.reserved(x, z)) continue;
        const nx = -(p[s + 3] - p[s + 1]) / L, nz = (p[s + 2] - p[s]) / L, hit = (g: number) => { for (let d = 1; d < 10; d += 0.4) { const q = X.at(x + nx * d * g, z + nz * d * g); if (q) { const b = X.bs[q - 1]; return b.style === STYLE.marco || b.style === STYLE.cobertura ? null : [d, Math.min(b.y1 + b.h - 0.9, city.height(x, z) + 6.4)]; } } return null; }; const A = hit(1), B = hit(-1), gy = city.height(x, z); if (!A || !B || A[1] < gy + 3.4 || B[1] < gy + 3.4) continue;
        const W = A[0] + B[0], m = Math.max(4, Math.round(W / 0.42)), P = (i: number) => { const u = i / m; return [x + nx * (A[0] - W * u), A[1] + (B[1] - A[1]) * u - W * 0.045 * 4 * u * (1 - u), z + nz * (A[0] - W * u)]; }, dx = -nz * 0.012, dz = nx * 0.012;
        for (let i = 0; i < m; i++) { const a = P(i), b = P(i + 1); plain(WHITE); face([a[0] - dx, a[1], a[2] - dz, b[0] - dx, b[1], b[2] - dz, b[0] + dx, b[1], b[2] + dz, a[0] + dx, a[1], a[2] + dz], 0, 1, 0); S.ty = 7; S.c = PANO[(i + k) % PANO.length]; const q = 0.12, a1 = [a[0] + (b[0] - a[0]) * q, a[1], a[2] + (b[2] - a[2]) * q], b1 = [b[0] - (b[0] - a[0]) * q, b[1], b[2] - (b[2] - a[2]) * q], ti = [(a[0] + b[0]) / 2 + nz * 0.16, (a[1] + b[1]) / 2 - 0.44, (a[2] + b[2]) / 2 - nx * 0.16]; for (const g of [1, -1]) face([...a1, ...b1, ...ti], -nz * 0.8 * g, 0.6, nx * 0.8 * g, [i, 1, i + 0.5, 1, i + 0.25, 0]); }
      } acc += L; }
  }
}
export function genBuildings(city: City, cx: number, cz: number): GeoData | null {
  nv = ni = 0; const X = ctxOf(city, cx, cz);
  for (const b of city.buildingsIn(cx, cz)) if (b.style !== STYLE.marco) one(X, b);
  strings(X); if (!ni) return null;
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), T = new Float32Array(nv * 2), I = new Float32Array(nv * 4), E = new Float32Array(nv * 4);
  for (let i = 0; i < nv; i++) { const o = i * ST; for (let k = 0; k < 3; k++) { P[i * 3 + k] = F[o + k]; N[i * 3 + k] = F[o + 3 + k]; } T[i * 2] = F[o + 6]; T[i * 2 + 1] = F[o + 7]; for (let k = 0; k < 4; k++) { I[i * 4 + k] = F[o + 8 + k]; E[i * 4 + k] = F[o + 12 + k]; } }
  return { position: P, normal: N, uv: T, info: I, ext: E, tint: C.slice(0, nv * 4), index: IX.slice(0, ni) };
}
