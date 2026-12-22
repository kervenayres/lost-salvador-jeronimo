/** Descobre herois, mobs, chefes. Um arquivo quebrado nao derruba os outros. */
import type { BossDef, ClassId, HeroDef, MobDef } from '../core/types';
export const HEROES = {} as Record<ClassId, HeroDef>; export const MOBS: Record<string, MobDef> = {}; export const BOSS: Record<string, BossDef> = {};
const H = import.meta.glob('../actors/heroes/*.hero.ts'), M = import.meta.glob('../actors/mobs/*.ts'), B = import.meta.glob('../actors/bosses/*.ts');
const load = (g: Record<string, () => Promise<any>>, f: (m: any) => void) => Promise.all(Object.entries(g).map(async ([k, l]) => { try { f(await l()); } catch (e) { console.error('[registro]', k, e); } }));
/** herois exportam `hero`; mobs exportam `mobs: MobDef[]`; chefes exportam `boss` */
export async function loadRegistry() { await Promise.all([import('../actors/heroes/pronto').then((m) => Promise.all([m.carregaHerois(), m.carregaCriaturas()])), load(H, (m) => m.hero && (HEROES[m.hero.id as ClassId] = m.hero)), load(M, (m) => (m.mobs ?? []).forEach((d: MobDef) => (MOBS[d.id] = d))), load(B, (m) => m.boss && (BOSS[m.boss.id] = m.boss))]); }
