import type { CharSave, ClassId } from '../core/types';
const KEY = 'arca-de-salvador-v1';
export interface SaveFile { chars: CharSave[]; opts: { quality: 'baixa' | 'media' | 'alta'; music: number; sfx: number; shake: number } }
export const START = { x: -2230, z: 4205 };
export const newChar = (cls: ClassId, name: string): CharSave => ({ cls, name, level: 1, xp: 0, gold: 50, shards: 0, equip: {}, bag: [], skillLv: {}, skillPts: 0, potions: 5, quest: { id: 'q1', step: 0, n: 0 }, done: [], relics: [], ports: ['farol'], pos: { ...START }, kills: 0, time: 0 });
export function loadSave(): SaveFile { const d: SaveFile = { chars: [], opts: { quality: 'alta', music: 0.6, sfx: 0.8, shake: 1 } }; try { const j = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (j) return { chars: j.chars ?? [], opts: { ...d.opts, ...j.opts } }; } catch {} return d; }
export const writeSave = (s: SaveFile) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
