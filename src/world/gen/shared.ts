/** Tipos trocados entre worker e thread principal. */
export interface GeoData { position: Float32Array; normal: Float32Array; index: Uint32Array; [attr: string]: Float32Array | Uint32Array | Uint8Array | Uint16Array }
/** kind -> [x,y,z,yaw,escala, tom 0..1] por instancia */
export type PropLists = Record<string, number[]>;
export interface ChunkData {
  cx: number; cz: number;
  terrain: GeoData; splat: Uint8Array; splatN: number; // splat RGBA splatN x splatN cobrindo o bloco + 1 m de borda
  buildings: GeoData | null;
  props: Record<string, Float32Array>;
  colliders: Float32Array; // circulos [x,z,r]
}
export const collectBuffers = (d: ChunkData): ArrayBuffer[] => { const s = new Set<ArrayBuffer>(); const add = (a: any) => a?.buffer && s.add(a.buffer); for (const g of [d.terrain, d.buildings]) if (g) for (const k in g) add(g[k]); add(d.splat); add(d.colliders); for (const k in d.props) add(d.props[k]); return [...s]; };
