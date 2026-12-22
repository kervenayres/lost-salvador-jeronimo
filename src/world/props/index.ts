/** Registro de geometrias de objetos instanciados. Cada arquivo em props/ exporta `props: Record<string, PropDef>`. */
import type * as THREE from 'three';
export interface PropDef { make(): THREE.BufferGeometry; material?: THREE.Material; shadow?: boolean; /** distancia maxima de desenho em m */ far?: number }
const mods = import.meta.glob(['./*.ts', '!./index.ts'], { eager: false }) as Record<string, () => Promise<{ props?: Record<string, PropDef> }>>;
export const PROPS: Record<string, PropDef> = {};
export async function loadProps() { await Promise.all(Object.entries(mods).map(async ([k, f]) => { try { Object.assign(PROPS, (await f()).props ?? {}); } catch (e) { console.error('[props]', k, e); } })); }
