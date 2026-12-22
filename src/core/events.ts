/** Barramento de eventos do jogo. UI, audio e missoes so escutam; nunca chamam a simulacao direto por aqui. */
import type { Actor, Item, SkillDef, BossDef } from './types';
export interface GameEvents {
  hit: { src: Actor; dst: Actor; dmg: number; crit: boolean; color?: number; sfx?: string };
  heal: { dst: Actor; v: number }; kill: { src: Actor; dst: Actor }; playerDeath: {}; respawn: {};
  cast: { me: Actor; skill: SkillDef }; dash: { me: Actor }; levelup: { level: number }; xp: { v: number }; gold: { v: number };
  loot: { item: Item }; equip: { item: Item }; hone: { item: Item; ok: boolean }; potion: {};
  zone: { id: string; name: string; sub: string; lv: [number, number] }; street: { name: string };
  bossStart: { boss: Actor; def: BossDef }; bossEnd: { boss: Actor; won: boolean }; bossCounter: { boss: Actor; ok: boolean }; bossStagger: { boss: Actor };
  relic: { id: string; name: string }; quest: { id: string; step: number; done: boolean }; dialog: { npc: string; name: string; lines: string[]; onEnd?: () => void };
  toast: { text: string; kind?: 'info' | 'warn' | 'good' }; sfx: { id: string; x?: number; z?: number; vol?: number; pitch?: number }; music: { id: string };
  panel: { id: string; open: boolean }; port: { id: string }; mount: { on: boolean }; ready: {};
}
type H<K extends keyof GameEvents> = (e: GameEvents[K]) => void;
export class Bus {
  private m = new Map<string, Set<Function>>();
  on<K extends keyof GameEvents>(k: K, f: H<K>) { let s = this.m.get(k); if (!s) this.m.set(k, (s = new Set())); s.add(f); return () => s!.delete(f); }
  emit<K extends keyof GameEvents>(k: K, e: GameEvents[K]) { const s = this.m.get(k); if (s) for (const f of s) try { (f as H<K>)(e); } catch (err) { console.error('[evento ' + k + ']', err); } }
}
