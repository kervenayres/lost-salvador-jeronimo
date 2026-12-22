import { City, type CityBuffers } from '../map/city';
import { genTerrain } from './gen/terrain';
import { genBuildings } from './gen/buildings';
import { genProps } from './gen/props';
import { buffersOf, cellsOf, split, type ChunkMsg } from './pack';
let city: City;
const post = (m: unknown, t: Transferable[] = []) => (self as any).postMessage(m, [...new Set(t)]);
function chunk(cx: number, cz: number) {
  const t = performance.now(), ter = genTerrain(city, cx, cz), b = genBuildings(city, cx, cz), pr = genProps(city, cx, cz);
  const d: ChunkMsg = { cx, cz, terrain: ter.geo, splat: ter.splat, splatN: ter.splatN, blds: b ? split(b, 48) : [], cells: cellsOf(pr.lists), colliders: new Float32Array(pr.colliders), ms: 0 };
  const T = buffersOf(d.blds, [d.splat.buffer as ArrayBuffer, d.colliders.buffer as ArrayBuffer]); for (const k in d.terrain) T.push(d.terrain[k].buffer as ArrayBuffer); for (const c of d.cells) for (const k in c.k) T.push(c.k[k].buffer as ArrayBuffer);
  d.ms = performance.now() - t; post(d, T);
}
self.onmessage = async (e: MessageEvent) => {
  const m = e.data; if (m.init) { city = new City(m.init as CityBuffers); return; }
  if (m.cx !== undefined) return chunk(m.cx, m.cz);
  // marcos: o three e os modelos so sao carregados no worker que cuida deles
  const L = await import('./lmworker'); if (m.lm) { const r = await L.build(city, m.lm); post(r, L.transfer(r)); } else if (m.drop) L.drop(m.drop); else if (m.tick) { const r = L.tick(m.tick, m.t, m.dt); post(r, r.tick.flatMap((q) => [...q.m, ...q.p.filter((p) => !!p)].map((f) => f!.buffer as ArrayBuffer))); }
};
