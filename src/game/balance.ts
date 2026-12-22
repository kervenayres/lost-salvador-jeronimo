/** Numeros do jogo num lugar so. */
import type { Rarity, Slot, Stats, HeroDef, CharSave } from '../core/types';
export const MAX_LEVEL = 30;
export const xpNeed = (lv: number) => Math.round(70 * Math.pow(lv, 1.55));
export const mobHp = (base: number, lv: number) => base * Math.pow(1 + 0.17 * (lv - 1), 1.35);
export const mobAtk = (base: number, lv: number) => base * Math.pow(1 + 0.11 * (lv - 1), 1.2);
/** so inimigos comuns (chefes medem o dano pela vida do heroi): medido com tests/lutar.mjs */
export const packAtk = (lv: number) => 1.2 + 0.5 * Math.min(1, (lv - 1) / 9);
export const PACK_HP = 0.8;
export const mobXp = (base: number, lv: number) => base * Math.pow(lv, 0.85);
export const defFactor = (def: number) => 100 / (100 + Math.max(0, def));
export const RARITY = [{ name: 'Comum', color: '#c9ccd3', mul: 1, n: 1 }, { name: 'Incomum', color: '#7ddc5a', mul: 1.18, n: 2 }, { name: 'Raro', color: '#3fa7ff', mul: 1.4, n: 3 }, { name: 'Épico', color: '#b45cff', mul: 1.7, n: 4 }, { name: 'Lendário', color: '#ff9a2e', mul: 2.1, n: 5 }] as const;
export const SLOT_BASE: Record<Slot, Partial<Stats>> = { arma: { atk: 9 }, elmo: { hp: 38, def: 3 }, peito: { hp: 60, def: 5 }, luvas: { atk: 3, crit: 0.012 }, botas: { hp: 24, speed: 0.08 }, amuleto: { mp: 12, critDmg: 0.06 } };
export const plusMul = (plus: number) => 1 + plus * 0.08;
export function computeStats(hero: HeroDef, s: CharSave): Stats {
  const L = s.level - 1, b = hero.base, st: Stats = { atk: b.atk * (1 + L * 0.13), hp: b.hp * (1 + L * 0.16), mp: b.mp + L * 3, def: b.def + L * 2.2, crit: b.crit, critDmg: 1.7, haste: 0, speed: b.speed };
  for (const it of Object.values(s.equip)) if (it) for (const k in it.stats) (st as any)[k] += (it.stats as any)[k] * (k === 'atk' || k === 'hp' || k === 'def' || k === 'mp' ? plusMul(it.plus) : 1);
  const rel = s.relics.length; st.atk *= 1 + rel * 0.04; st.hp *= 1 + rel * 0.04; st.crit = Math.min(0.75, st.crit); st.haste = Math.min(0.5, st.haste); return st;
}
export const rarityRoll = (r: number, luck = 0): Rarity => (r < 0.012 + luck * 0.05 ? 4 : r < 0.06 + luck * 0.18 ? 3 : r < 0.2 + luck * 0.4 ? 2 : r < 0.52 + luck * 0.4 ? 1 : 0) as Rarity;
