/** Conteudo: missoes, NPCs, itens, fendas, portais. Cada arquivo exporta `install(g)`. */
import type { Game } from '../game';
const mods = import.meta.glob(['./*.ts', '!./index.ts']) as Record<string, () => Promise<{ install?(g: Game): void }>>;
export async function loadContent(g: Game) { for (const [k, f] of Object.entries(mods)) try { (await f()).install?.(g); } catch (e) { console.error('[conteudo]', k, e); } }
export const install = (g: Game) => loadContent(g);
