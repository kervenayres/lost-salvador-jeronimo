/** Objetos instanciados (arvores, postes, capim...): UMA malha por tipo na cidade toda, preenchida so com o que a camera ou a sombra enxergam. */
import * as THREE from 'three';
import { matWorld } from '../render/materials';
import { PROPS } from './props';
import { CELL, type PropCell } from './pack';

interface Entry { L: Float32Array; on: boolean; r: number; kind: Kind }
export interface Cell { c: THREE.Vector3; r: number; es: Entry[]; bits: number }
interface Kind { name: string; geo: THREE.BufferGeometry; mat: THREE.Material; cast: boolean; far: number; own: number; size: number; es: Set<Entry>; dirty: boolean; im: THREE.InstancedMesh | null; cap: number }
const _s = new THREE.Sphere();

export class PropField {
  root = new THREE.Group(); private kinds = new Map<string, Kind>(); private cells = new Set<Cell>(); private lod = 1; private miss = new Set<string>();
  constructor() { this.root.name = 'objetos'; }
  /** cria a geometria dos tipos ainda nao usados (uma por chamada); false quando acabou */
  prepare(): boolean { for (const k in PROPS) if (!this.kinds.has(k)) { this.kind(k); return true; } return false; }
  private kind(name: string): Kind | null {
    let k = this.kinds.get(name); if (k) return k; const d = PROPS[name]; if (!d) { if (!this.miss.has(name)) { this.miss.add(name); console.warn('[props] sem geometria:', name); } return null; }
    const geo = d.make(); geo.computeBoundingSphere(); const b = geo.boundingSphere!; k = { name, geo, mat: d.material ?? matWorld, cast: d.shadow !== false, own: d.far ?? 1e9, far: 1e9, size: b.center.length() + b.radius, es: new Set(), dirty: false, im: null, cap: 0 }; this.kinds.set(name, k); this.range(k); return k;
  }
  /** alcance de desenho por qualidade: 1 = tudo ate a nevoa; menos = o miudo some antes, arvores depois */
  private range(k: Kind) { const q = this.lod; k.far = Math.min(k.own, q >= 1 ? 1e9 : (k.size < 2.6 ? 130 : k.size < 5 ? 190 : 330) * q); }
  setLod(q: number) { if (q === this.lod) return; this.lod = q; for (const k of this.kinds.values()) this.range(k); }
  add(list: PropCell[]): Cell[] {
    return list.map((p) => { const c: Cell = { c: new THREE.Vector3(p.x, (p.y0 + p.y1) / 2, p.z), r: 0, es: [], bits: -1 }; let pad = 0; for (const n in p.k) { const kind = this.kind(n); if (!kind) continue; const L = p.k[n]; let s = 0; for (let i = 4; i < L.length; i += 6) s = Math.max(s, L[i]); const e: Entry = { L, on: false, r: s * kind.size, kind }; pad = Math.max(pad, e.r); c.es.push(e); kind.es.add(e); } c.r = Math.hypot(CELL * 0.7072, (p.y1 - p.y0) / 2) + pad; this.cells.add(c); return c; });
  }
  /** lampadas dos postes num raio (posicao da luz, um pouco abaixo da lampada) */
  postes(x: number, z: number, r: number) {
    const o: { x: number; y: number; z: number }[] = [];
    for (const c of this.cells) { if (Math.hypot(c.c.x - x, c.c.z - z) > r + CELL) continue; for (const e of c.es) { if (!e.kind.name.startsWith('poste')) continue; const col = e.kind.name === 'poste_colonial', L = e.L; for (let i = 0; i < L.length; i += 6) { const s = L[i + 4], b = col ? 0 : 1.75 * s, px = L[i] + Math.sin(L[i + 3]) * b, pz = L[i + 2] + Math.cos(L[i + 3]) * b; if (Math.hypot(px - x, pz - z) < r) o.push({ x: px, y: L[i + 1] + (col ? 3.3 : 5.2) * s, z: pz }); } } }
    return o;
  }
  remove(cs: Cell[]) { for (const c of cs) { this.cells.delete(c); for (const e of c.es) { e.kind.es.delete(e); if (e.on) e.kind.dirty = true; } } }
  cull(cam: THREE.Frustum, sun: THREE.Frustum, eye: THREE.Vector3, dir: THREE.Vector3, fog: number, hero: THREE.Vector3) {
    const lod = this.lod < 1;
    for (const c of this.cells) {
      _s.center.copy(c.c); _s.radius = c.r; const p = c.c, deep = (p.x - eye.x) * dir.x + (p.y - eye.y) * dir.y + (p.z - eye.z) * dir.z - c.r > fog, a = !deep && cam.intersectsSphere(_s) ? 1 : 0, b = sun.intersectsSphere(_s) ? 2 : 0, bits = a | b; if (bits === c.bits && (!bits || !lod)) continue; c.bits = bits;
      const d = lod ? Math.hypot(p.x - hero.x, p.z - hero.z) - CELL * 0.5 : 0; for (const e of c.es) { const on = (!!a || (!!b && e.kind.cast)) && d < e.kind.far; if (on !== e.on) { e.on = on; e.kind.dirty = true; } }
    }
    for (const k of this.kinds.values()) if (k.dirty) this.fill(k);
  }
  private fill(k: Kind) {
    k.dirty = false; let n = 0; for (const e of k.es) if (e.on) n += e.L.length / 6;
    if (n > k.cap) { if (k.im) { this.root.remove(k.im); k.im.dispose(); } k.cap = Math.max(32, Math.ceil((n * 1.5) / 32) * 32); const im = (k.im = new THREE.InstancedMesh(k.geo, k.mat, k.cap)); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(k.cap * 3), 3); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.castShadow = k.cast; im.receiveShadow = true; im.frustumCulled = false; im.matrixAutoUpdate = false; im.name = k.name; this.root.add(im); }
    const im = k.im; if (!im) return; im.count = n; im.visible = n > 0; if (!n) return; const M = im.instanceMatrix.array as Float32Array, C = im.instanceColor!.array as Float32Array; let m = 0, q = 0;
    for (const e of k.es) if (e.on) { const L = e.L; for (let o = 0; o < L.length; o += 6) { const s = L[o + 4], c = Math.cos(L[o + 3]) * s, z = Math.sin(L[o + 3]) * s, t = L[o + 5]; M[m] = c; M[m + 1] = 0; M[m + 2] = -z; M[m + 3] = 0; M[m + 4] = 0; M[m + 5] = s; M[m + 6] = 0; M[m + 7] = 0; M[m + 8] = z; M[m + 9] = 0; M[m + 10] = c; M[m + 11] = 0; M[m + 12] = L[o]; M[m + 13] = L[o + 1]; M[m + 14] = L[o + 2]; M[m + 15] = 1; m += 16; C[q++] = 0.8 + t * 0.4; C[q++] = 0.8 + ((t * 7.3) % 1) * 0.4; C[q++] = 0.8 + ((t * 3.7) % 1) * 0.4; } }
    for (const [a, l] of [[im.instanceMatrix, m], [im.instanceColor!, q]] as const) { a.clearUpdateRanges(); a.addUpdateRange(0, l); a.needsUpdate = true; }
  }
}
