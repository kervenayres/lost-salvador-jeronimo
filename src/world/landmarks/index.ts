/** Registro de marcos. Cada arquivo exporta `landmarks: Record<id, LandmarkBuilder>`; ids em public/data/city.json. */
import type { LandmarkBuilder } from '../../core/types';
const mods = import.meta.glob(['./*.ts', '!./index.ts']) as Record<string, () => Promise<{ landmarks?: Record<string, LandmarkBuilder> }>>;
export const LANDMARKS: Record<string, LandmarkBuilder> = {};
export async function loadLandmarks() { await Promise.all(Object.entries(mods).map(async ([k, f]) => { try { Object.assign(LANDMARKS, (await f()).landmarks ?? {}); } catch (e) { console.error('[marcos]', k, e); } })); }
