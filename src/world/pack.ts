/** Empacota geometria para a GPU: parte a malha em ladrilhos (so se desenha e envia o que aparece) e encolhe os atributos. Roda nos workers. */
import type { GeoData } from './gen/shared';
type Arr = Float32Array | Uint32Array | Uint16Array | Int16Array | Uint8Array;
/** atributo: [dados, itens por vertice, normalizado] */
export type Attr = [Arr, number, boolean];
export interface Piece { a: Record<string, Attr>; i: Uint16Array | Uint32Array; /** esfera envolvente */ s: [number, number, number, number]; bytes: number }

/** meia precisao quando o navegador tem o tipo (o three so reconhece assim) */
const Half = ((globalThis as any).Float16Array ?? Float32Array) as Float32ArrayConstructor;
function finish(a: Record<string, Attr>, i: Uint16Array | Uint32Array): Piece {
  const P = a.position[0], n = P.length; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, r = 0, bytes = i.byteLength;
  for (let k = 0; k < n; k += 3) { const x = P[k], y = P[k + 1], z = P[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; for (let k = 0; k < n; k += 3) r = Math.max(r, (P[k] - cx) ** 2 + (P[k + 1] - cy) ** 2 + (P[k + 2] - cz) ** 2);
  for (const k in a) bytes += a[k][0].byteLength; return { a, i, s: [cx, cy, cz, Math.sqrt(r)], bytes };
}
/** parte por ladrilhos de `cell` metros em xz. Mantem a ordem dos vertices em cada triangulo (ha atributos `flat`). */
export function split(g: GeoData, cell: number): Piece[] {
  const P = g.position, I = g.index, nv = P.length / 3, nt = I.length / 3; if (!nt) return [];
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
  const nx = Math.max(1, Math.ceil((x1 - x0) / cell)), nz = Math.max(1, Math.ceil((z1 - z0) / cell)), of = new Uint32Array(nt), start = new Uint32Array(nx * nz + 1);
  for (let t = 0; t < nt; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, i = Math.min(nx - 1, Math.floor(((P[a] + P[b] + P[c]) / 3 - x0) / cell)), j = Math.min(nz - 1, Math.floor(((P[a + 2] + P[b + 2] + P[c + 2]) / 3 - z0) / cell)); of[t] = j * nx + i; start[of[t] + 1]++; }
  for (let i = 0; i < nx * nz; i++) start[i + 1] += start[i]; const order = new Uint32Array(nt), at = start.slice(); for (let t = 0; t < nt; t++) order[at[of[t]]++] = t;
  const map = new Int32Array(nv).fill(-1), list = new Uint32Array(nv), names = Object.keys(g).filter((k) => k !== 'index'), out: Piece[] = [];
  for (let c = 0; c < nx * nz; c++) {
    const s = start[c], e = start[c + 1]; if (s === e) continue; let n = 0; const ix = new Uint32Array((e - s) * 3);
    for (let q = s, w = 0; q < e; q++) for (let k = 0; k < 3; k++) { const v = I[order[q] * 3 + k]; let m = map[v]; if (m < 0) { m = map[v] = n; list[n++] = v; } ix[w++] = m; }
    const a: Record<string, Attr> = {};
    for (const k of names) {
      const src = g[k], z = src.length / nv;
      if (k === 'normal') { const d = new Int16Array(n * 4); for (let i = 0; i < n; i++) { const o = list[i] * 3; d[i * 4] = Math.round(src[o] * 32767); d[i * 4 + 1] = Math.round(src[o + 1] * 32767); d[i * 4 + 2] = Math.round(src[o + 2] * 32767); } a[k] = [d, 4, true]; }
      else if (k === 'mat') { const d = new Half(n * z); for (let i = 0; i < n; i++) for (let j = 0; j < z; j++) d[i * z + j] = src[list[i] * z + j]; a[k] = [d, z, false]; }
      else { const d = new (src.constructor as Float32ArrayConstructor)(n * z); for (let i = 0; i < n; i++) { const o = list[i] * z, p = i * z; for (let j = 0; j < z; j++) d[p + j] = src[o + j]; } a[k] = [d, z, src instanceof Uint8Array]; }
    }
    for (let i = 0; i < n; i++) map[list[i]] = -1; out.push(finish(a, n < 65536 ? Uint16Array.from(ix) : ix));
  }
  return out;
}
/** malha animada: copia fiel, sem reordenar vertices */
export function whole(g: GeoData): Piece { const n = g.position.length / 3, a: Record<string, Attr> = {}; for (const k in g) if (k !== 'index') a[k] = [g[k], g[k].length / n, g[k] instanceof Uint8Array]; return finish(a, g.index); }
export const buffersOf = (ps: Piece[], out: ArrayBuffer[] = []) => { for (const p of ps) { out.push(p.i.buffer as ArrayBuffer); for (const k in p.a) out.push(p.a[k][0].buffer as ArrayBuffer); } return out; };

/** objetos instanciados agrupados em celulas de CELL metros */
export const CELL = 24;
export interface PropCell { x: number; z: number; y0: number; y1: number; k: Record<string, Float32Array> }
export function cellsOf(lists: Record<string, number[]>): PropCell[] {
  const M = new Map<string, { x: number; z: number; y0: number; y1: number; k: Record<string, number[]> }>();
  for (const kind in lists) { const L = lists[kind]; for (let i = 0; i < L.length; i += 6) { const a = Math.floor(L[i] / CELL), b = Math.floor(L[i + 2] / CELL), id = a + ',' + b; let c = M.get(id); if (!c) M.set(id, (c = { x: (a + 0.5) * CELL, z: (b + 0.5) * CELL, y0: 1e9, y1: -1e9, k: {} })); c.y0 = Math.min(c.y0, L[i + 1]); c.y1 = Math.max(c.y1, L[i + 1]); (c.k[kind] ??= []).push(L[i], L[i + 1], L[i + 2], L[i + 3], L[i + 4], L[i + 5]); } }
  return [...M.values()].map((c) => ({ ...c, k: Object.fromEntries(Object.entries(c.k).map(([n, l]) => [n, new Float32Array(l)])) }));
}

// ------------------------------------------------------------ mensagens dos workers
export interface ChunkMsg { cx: number; cz: number; terrain: GeoData; splat: Uint8Array; splatN: number; blds: Piece[]; cells: PropCell[]; colliders: Float32Array; ms: number }
/** material: 'W' matWorld, 'P' matPlant, 'A' matActor ou o JSON de um material simples do three */
export interface LmPart { mat: 'W' | 'P' | 'A' | object; cast: boolean; recv: boolean; order: number; ps: Piece[] }
/** `dyn` = objetos que o `update` do marco move: o worker continua animando e manda as matrizes */
export interface LmMsg { lm: string; ok: boolean; ms: number; parts: LmPart[]; dyn: { m: Float32Array; parts: LmPart[]; soft: boolean }[]; tick: boolean; segs?: number[] | 'poly'; circles?: number[] }
export interface TickMsg { tick: { id: string; m: Float32Array[]; p: (Float32Array | null)[] }[] }
