/** Dados reais de Salvador (OpenStreetMap + relevo). Usado na thread principal e nos workers. */
import type { LandmarkInfo } from '../core/types';
import { inPoly } from '../core/math';

export const CHUNK = 192;
export const STYLE = { colonial: 0, casa: 1, apto: 2, comercial: 3, igreja: 4, galpao: 5, ruina: 6, marco: 7, cobertura: 8 } as const;
export const AREA = { grass: 0, park: 1, wood: 2, beach: 3, square: 4, water: 5, pitch: 6, rock: 7, pier: 8, parking: 9, pool: 10, cemetery: 11 } as const;
/** pts = [x0,z0,x1,z1...] em metros, sentido com area positiva em (x,z) */
export interface Building { i: number; pts: Float32Array; y0: number; y1: number; h: number; style: number; floors: number; seed: number; name: string }
/** cls: 0 avenida 1 rua 2 servico 3 calcadao 4 trilha 5 escadaria · surf: 1 = paralelepipedo */
export interface Road { i: number; pts: Float32Array; w: number; cls: number; surf: number; name: string; bridge: boolean }
export interface Area { i: number; pts: Float32Array; type: number; name: string; bb: [number, number, number, number] }
export interface CityBuffers { meta: any; bin: ArrayBuffer; ter: ArrayBuffer }

export async function loadCityBuffers(base = import.meta.env.BASE_URL + 'data/'): Promise<CityBuffers> {
  const z = async (f: string) => { const r = await fetch(base + f); if (!r.ok || !r.body) throw new Error(`${f}: ${r.status}`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
  const [meta, bin, ter] = await Promise.all([fetch(base + 'city.json').then((r) => r.json()), z('city.z'), z('terrain.z')]);
  return { meta, bin, ter: unpackTerrain(ter, meta.gw, meta.gh) };
}
/** terrain.z -> mesmo conteudo de terrain.bin (Int16 da altura + mascara de agua). Formato em pack_terrain (tools/build_map.py) */
export function unpackTerrain(src: ArrayBuffer, w: number, h: number): ArrayBuffer {
  const n = w * h, s = new Uint8Array(src), out = new ArrayBuffer(s.length), H = new Int16Array(out, 0, n);
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i++) {
    const p = j ? (k ? H[i - 1] + H[i - w] - H[i - w - 1] : H[i - w]) : k ? H[i - 1] : 0, z = s[i] | (s[n + i] << 8); H[i] = p + ((z >>> 1) ^ -(z & 1));
  }
  new Uint8Array(out, n * 2).set(s.subarray(n * 2)); return out;
}
const key = (cx: number, cz: number) => cx * 4096 + cz;

export class City {
  x0: number; z0: number; x1: number; z1: number; ncx: number; ncz: number;
  landmarks: LandmarkInfo[]; historic: number[]; names: string[];
  lakes: { name: string; level: number; pts: Float32Array; bb: number[] }[];
  private H: Int16Array; private W: Uint8Array; private gw: number; private gh: number; private cell: number; private fw: number; private fh: number; private fine: number;
  private bdv: DataView; private bv: Int16Array; private bStart: Uint32Array; private rv: Int32Array; private av: Int32Array;
  private bIdx = new Map<number, number[]>(); private rIdx = new Map<number, number[]>(); private aIdx = new Map<number, number[]>();
  private bc = new Map<number, Building>(); private areaC = new Map<number, Area>(); private roadC = new Map<number, Road>();

  constructor(public buf: CityBuffers) {
    const m = buf.meta; [this.x0, this.z0, this.x1, this.z1] = m.bounds; this.names = m.names;
    this.gw = m.gw; this.gh = m.gh; this.cell = m.cell; this.fw = m.fw; this.fh = m.fh; this.fine = m.fine;
    this.H = new Int16Array(buf.ter, 0, m.gw * m.gh); this.W = new Uint8Array(buf.ter, m.gw * m.gh * 2, m.fw * m.fh);
    this.ncx = Math.ceil((this.x1 - this.x0) / CHUNK); this.ncz = Math.ceil((this.z1 - this.z0) / CHUNK);
    const L = m.layout; this.bdv = new DataView(buf.bin, L.bhdr[0], L.bhdr[1]); this.bv = new Int16Array(buf.bin, L.bvert[0], L.bvert[1] / 2);
    this.rv = new Int32Array(buf.bin, L.road[0], L.road[1] / 4); this.av = new Int32Array(buf.bin, L.area[0], L.area[1] / 4);
    this.landmarks = Object.entries<any>(m.landmarks).map(([id, v]) => ({ id, ...v }));
    this.historic = m.historic.flat();
    this.lakes = m.lakes.map((l: any) => { const p = new Float32Array(l.poly.flat()); return { name: l.name, level: l.level, pts: p, bb: bbox(p) }; });
    this.bStart = new Uint32Array(m.nb + 1); let k = 0;
    const add = (M: Map<number, number[]>, kk: number, i: number) => { const a = M.get(kk); a ? a.push(i) : M.set(kk, [i]); };
    for (let i = 0; i < m.nb; i++) { const o = i * m.brec, n = this.bdv.getUint8(o + 18); this.bStart[i] = k; k += n; add(this.bIdx, this.ck(this.bdv.getInt32(o, true) / 100, this.bdv.getInt32(o + 4, true) / 100), i); }
    this.bStart[m.nb] = k;
    const span = (M: Map<number, number[]>, v: Int32Array, s: number, n: number, pad: number, i: number) => {
      let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let j = s; j < s + n; j++) { const x = v[j * 2] / 100, z = v[j * 2 + 1] / 100; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, z); d = Math.max(d, z); }
      const [ax, az] = this.chunkOf(a - pad, b - pad), [cx, cz] = this.chunkOf(c + pad, d + pad); for (let x = ax; x <= cx; x++) for (let z = az; z <= cz; z++) add(M, key(x, z), i);
    };
    m.roads.forEach((r: number[], i: number) => span(this.rIdx, this.rv, r[0], r[1], r[2] / 2 + 10, i));
    m.areas.forEach((r: number[], i: number) => span(this.aIdx, this.av, r[0], r[1], 10, i));
  }
  chunkOf(x: number, z: number): [number, number] { return [Math.floor((x - this.x0) / CHUNK), Math.floor((z - this.z0) / CHUNK)]; }
  private ck(x: number, z: number) { const [a, b] = this.chunkOf(x, z); return key(a, b); }
  /** altura do chao (bilinear) */
  height(x: number, z: number): number {
    const gw = this.gw, H = this.H; let i = (x - this.x0) / this.cell, j = (z - this.z0) / this.cell;
    i = i < 0 ? 0 : i > gw - 1.001 ? gw - 1.001 : i; j = j < 0 ? 0 : j > this.gh - 1.001 ? this.gh - 1.001 : j;
    const a = i | 0, b = j | 0, fx = i - a, fz = j - b, o = b * gw + a;
    return ((H[o] * (1 - fx) + H[o + 1] * fx) * (1 - fz) + (H[o + gw] * (1 - fx) + H[o + gw + 1] * fx) * fz) / 50;
  }
  normal(x: number, z: number, out: { x: number; y: number; z: number }) { const e = 2, a = this.height(x - e, z) - this.height(x + e, z), b = this.height(x, z - e) - this.height(x, z + e), l = Math.hypot(a, 2 * e, b); out.x = a / l; out.y = (2 * e) / l; out.z = b / l; return out; }
  /** mascara grossa (4 m): ha mar ou lago aqui? */
  isWater(x: number, z: number) { const i = Math.floor((x - this.x0) / this.fine), j = Math.floor((z - this.z0) / this.fine); return i < 0 || j < 0 || i >= this.fw || j >= this.fh || this.W[j * this.fw + i] === 1; }
  lakeAt(x: number, z: number) { for (const l of this.lakes) { const b = l.bb; if (x > b[0] && x < b[2] && z > b[1] && z < b[3] && inPoly(l.pts, x, z)) return l; } return null; }
  waterLevel(x: number, z: number) { const l = this.lakeAt(x, z); return l ? l.level : 0; }
  /** fundo demais para andar (agua pela canela e permitida) */
  tooDeep(x: number, z: number) { if (x < this.x0 + 4 || z < this.z0 + 4 || x > this.x1 - 4 || z > this.z1 - 4) return true; const h = this.height(x, z); if (h < -0.45) return true; const l = this.lakeAt(x, z); return !!l && l.level - h > 0.55; }
  isHistoric(x: number, z: number) { return inPoly(this.historic, x, z); }
  building(i: number): Building {
    let b = this.bc.get(i); if (b) return b;
    const d = this.bdv, o = i * this.buf.meta.brec, ax = d.getInt32(o, true), az = d.getInt32(o + 4, true), n = d.getUint8(o + 18), s = this.bStart[i], pts = new Float32Array(n * 2);
    for (let j = 0; j < n; j++) { pts[j * 2] = (ax + this.bv[(s + j) * 2]) / 100; pts[j * 2 + 1] = (az + this.bv[(s + j) * 2 + 1]) / 100; }
    b = { i, pts, y0: d.getInt16(o + 8, true) / 50, y1: d.getInt16(o + 10, true) / 50, h: d.getUint16(o + 12, true) / 10, seed: d.getUint16(o + 14, true), name: this.names[d.getUint16(o + 16 - 0, true)] ?? '', style: d.getUint8(o + 19), floors: d.getUint8(o + 20) };
    this.bc.set(i, b); return b;
  }
  road(i: number): Road { let r = this.roadC.get(i); if (r) return r; const m = this.buf.meta.roads[i]; r = { i, pts: cm(this.rv, m[0], m[1]), w: m[2], cls: m[3], surf: m[4], name: this.names[m[5]], bridge: !!m[6] }; this.roadC.set(i, r); return r; }
  area(i: number): Area { let r = this.areaC.get(i); if (r) return r; const m = this.buf.meta.areas[i], pts = cm(this.av, m[0], m[1]); r = { i, pts, type: m[2], name: this.names[m[3]], bb: bbox(pts) as any }; this.areaC.set(i, r); return r; }
  /** predios cujo primeiro vertice cai no bloco */
  buildingsIn(cx: number, cz: number) { return (this.bIdx.get(key(cx, cz)) ?? []).map((i) => this.building(i)); }
  roadsIn(cx: number, cz: number) { return (this.rIdx.get(key(cx, cz)) ?? []).map((i) => this.road(i)); }
  areasIn(cx: number, cz: number) { return (this.aIdx.get(key(cx, cz)) ?? []).map((i) => this.area(i)); }
  get roadCount() { return this.buf.meta.roads.length as number; }
  get buildingCount() { return this.buf.meta.nb as number; }
  /** rua com nome mais proxima (HUD) */
  streetAt(x: number, z: number, max = 18): string {
    const [cx, cz] = this.chunkOf(x, z); let best = max, name = '';
    for (const r of this.roadsIn(cx, cz)) { if (!r.name) continue; const p = r.pts; for (let j = 0; j < p.length - 2; j += 2) { const d = segDist(x, z, p[j], p[j + 1], p[j + 2], p[j + 3]) - r.w / 2; if (d < best) { best = d; name = r.name; } } }
    return name;
  }
}
const cm = (v: Int32Array, s: number, n: number) => { const p = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) p[i] = v[s * 2 + i] / 100; return p; };
export const bbox = (p: ArrayLike<number>): number[] => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
export function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l ? ((px - ax) * dx + (pz - az) * dz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - ax - t * dx, pz - az - t * dz); }
