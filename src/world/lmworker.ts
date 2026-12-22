/** Monta marcos fora da thread principal: junta as malhas paradas por material, parte em ladrilhos e segue animando o que o `update` do marco mexe. */
import * as THREE from 'three';
import type { City } from '../map/city';
import type { LandmarkResult } from '../core/types';
import type { GeoData } from './gen/shared';
import { LANDMARKS, loadLandmarks } from './landmarks';
import { matActor, matPlant, matWorld } from '../render/materials';
import { buffersOf, split, whole, type LmMsg, type LmPart, type TickMsg } from './pack';

interface Live { res: LandmarkResult; dyn: THREE.Object3D[]; soft: (THREE.BufferAttribute | null)[]; ver: number[] }
const live = new Map<string, Live>(), EMPTY = new THREE.BufferGeometry(), _m = new THREE.Matrix4(); let loaded: Promise<void> | null = null;
const plain = new THREE.Material().onBeforeCompile;
const matId = (m: THREE.Material): LmPart['mat'] => { if (m === matWorld) return 'W'; if (m === matPlant) return 'P'; if (m === matActor) return 'A'; if (Array.isArray(m) || m.onBeforeCompile !== plain || (m as any).map) throw new Error('material que o worker nao sabe enviar'); return m.toJSON(); };
/** matriz do objeto em relacao ao grupo do marco */
const rel = (o: THREE.Object3D, top: THREE.Object3D, out: THREE.Matrix4) => { out.identity(); for (let q: THREE.Object3D | null = o; q && q !== top; q = q.parent) { if (q.matrixAutoUpdate) q.updateMatrix(); out.premultiply(q.matrix); } return out; };

/** junta as malhas de `list` (coordenadas de `top`) por material e sombra */
function merge(list: THREE.Mesh[], top: THREE.Object3D, cell: number): LmPart[] {
  const G = new Map<string, { p: Omit<LmPart, 'ps'>; ms: THREE.Mesh[] }>();
  for (const m of list) { const g = m.geometry, mat = m.material as THREE.Material, k = [mat.uuid, m.castShadow, m.receiveShadow, m.renderOrder, Object.keys(g.attributes).sort()].join('|'); let e = G.get(k); if (!e) G.set(k, (e = { p: { mat: matId(mat), cast: m.castShadow, recv: m.receiveShadow, order: m.renderOrder }, ms: [] })); e.ms.push(m); }
  return [...G.values()].map(({ p, ms }) => {
    let nv = 0, ni = 0; for (const m of ms) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
    const d = { index: new Uint32Array(ni) } as GeoData, names = Object.keys(ms[0].geometry.attributes); for (const k of names) d[k] = new Float32Array(nv * ms[0].geometry.attributes[k].itemSize); let v0 = 0, i0 = 0; const nm = new THREE.Matrix3(), v = new THREE.Vector3();
    for (const m of ms) {
      const g = m.geometry, n = g.attributes.position.count, M = rel(m, top, _m), flip = M.determinant() < 0; nm.getNormalMatrix(M);
      for (const k of names) { const a = g.attributes[k] as THREE.BufferAttribute, z = a.itemSize, out = d[k]; if (k === 'position') for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); out[(v0 + i) * 3] = v.x; out[(v0 + i) * 3 + 1] = v.y; out[(v0 + i) * 3 + 2] = v.z; } else if (k === 'normal') for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i).applyMatrix3(nm).normalize(); out[(v0 + i) * 3] = v.x; out[(v0 + i) * 3 + 1] = v.y; out[(v0 + i) * 3 + 2] = v.z; } else if (!a.normalized && !(a as any).isInterleavedBufferAttribute) out.set(a.array.subarray(0, n * z) as any, v0 * z); else for (let i = 0; i < n; i++) for (let j = 0; j < z; j++) out[(v0 + i) * z + j] = a.getComponent(i, j); }
      const c = g.index ? g.index.count : n; for (let i = 0; i < c; i += 3) { const a = g.index ? g.index.getX(i) : i, b = g.index ? g.index.getX(i + 1) : i + 1, q = g.index ? g.index.getX(i + 2) : i + 2; d.index[i0++] = v0 + a; d.index[i0++] = v0 + (flip ? q : b); d.index[i0++] = v0 + (flip ? b : q); } v0 += n;
    }
    return { ...p, ps: split(d, cell) };
  });
}
export async function build(city: City, id: string): Promise<LmMsg> {
  await (loaded ??= loadLandmarks()); const t0 = performance.now(), info = city.landmarks.find((l) => l.id === id)!, f = LANDMARKS[id], out: LmMsg = { lm: id, ok: false, ms: 0, parts: [], dyn: [], tick: false }; live.delete(id);
  try {
    if (!f) return out; const ca = Math.cos(info.ang), sa = Math.sin(info.ang), res = f(info, (lx, lz) => city.height(info.x + lx * ca - lz * sa, info.z + lx * sa + lz * ca) - info.y), top = res.group, dyn: THREE.Object3D[] = [], soft: (THREE.BufferAttribute | null)[] = [];
    if (res.update) { // descobre o que o update mexe: matrizes e vertices
      const old = new Map<THREE.Object3D, [THREE.Matrix4, number]>(), ver = (o: any) => (o.isMesh ? o.geometry.attributes.position.version : 0); res.update(0.37, 0.016); top.traverse((o) => { o.updateMatrix(); old.set(o, [o.matrix.clone(), ver(o)]); }); const hit = new Set<THREE.Object3D>();
      for (const t of [1.9, 7.3, 23.1]) { res.update(t, 0.016); top.traverse((o) => { o.updateMatrix(); const q = old.get(o)!; if (!q[0].equals(o.matrix) || q[1] !== ver(o)) hit.add(o); }); }
      top.traverse((o) => { if (!hit.has(o)) return; for (let p = o.parent; p && p !== top; p = p.parent) if (hit.has(p)) { if (ver(o) !== old.get(o)![1]) throw new Error('malha mole dentro de objeto movel'); return; } dyn.push(o); soft.push(ver(o) !== old.get(o)![1] ? ((o as THREE.Mesh).geometry.attributes.position as THREE.BufferAttribute) : null); });
    }
    const still: THREE.Mesh[] = [], scan = (o: THREE.Object3D, L: THREE.Mesh[]) => { if (!o.visible) return; const q = o as any; if (q.isInstancedMesh || q.isSkinnedMesh || q.isLight || q.isLine || q.isPoints || q.isSprite) throw new Error('objeto que o worker nao sabe enviar: ' + o.type); if (q.isMesh) L.push(q); for (const c of o.children) if (!dyn.includes(c)) scan(c, L); }; scan(top, still); out.parts = merge(still, top, 32);
    dyn.forEach((o, i) => {
      const L: THREE.Mesh[] = []; scan(o, L); let parts: LmPart[];
      if (soft[i]) { const m = o as THREE.Mesh, g = m.geometry, d = { index: Uint32Array.from(g.index!.array) } as GeoData; for (const k in g.attributes) d[k] = Float32Array.from((g.attributes[k] as THREE.BufferAttribute).array as Float32Array); if (L.length > 1) throw new Error('malha mole com filhos'); parts = [{ mat: matId(m.material as THREE.Material), cast: m.castShadow, recv: m.receiveShadow, order: m.renderOrder, ps: [whole(d)] }]; } else parts = merge(L, o, 1e4);
      out.dyn.push({ m: new Float32Array(rel(o, top, _m).elements), parts, soft: !!soft[i] });
    });
    for (const m of still) m.geometry = EMPTY; dyn.forEach((o, i) => { if (!soft[i]) o.traverse((q) => { if ((q as THREE.Mesh).isMesh) (q as THREE.Mesh).geometry = EMPTY; }); });
    if (dyn.length) live.set(id, { res, dyn, soft, ver: soft.map(() => -1) }); out.tick = dyn.length > 0; out.segs = res.segs; out.circles = res.circles; out.ok = true;
  } catch (e) { console.warn('[marco ' + id + '] sera montado na thread principal:', e); out.parts = []; out.dyn = []; out.ok = false; }
  out.ms = performance.now() - t0; return out;
}
export const transfer = (m: LmMsg) => { const T: ArrayBuffer[] = []; for (const p of m.parts) buffersOf(p.ps, T); for (const d of m.dyn) { T.push(d.m.buffer as ArrayBuffer); for (const p of d.parts) buffersOf(p.ps, T); } return T; };
export const drop = (id: string) => { live.delete(id); };
export function tick(ids: string[], t: number, dt: number): TickMsg {
  const out: TickMsg = { tick: [] };
  for (const id of ids) { const L = live.get(id); if (!L) continue; L.res.update!(t, dt); out.tick.push({ id, m: L.dyn.map((o) => new Float32Array(rel(o, L.res.group, _m).elements)), p: L.soft.map((a) => (a ? Float32Array.from(a.array as Float32Array) : null)) }); }
  return out;
}
