/** Equipamentos: geração, quedas no chão com ímã, bolsa, venda, desmonte e aprimoramento até +15. */
import type { Game } from '../game';
import type { CharSave, ClassId, Item, MobDef, Rarity, Slot, Stats } from '../../core/types';
import { RARITY, SLOT_BASE, rarityRoll } from '../balance';
import { queda } from '../../actors/npcs/props';
import type * as THREE from 'three';
import { hypot } from '../../core/math';

export const BOLSA_MAX = 40, PLUS_MAX = 15;
const SLOTS: Slot[] = ['arma', 'elmo', 'peito', 'luvas', 'botas', 'amuleto'];
const ICONE: Record<Slot, string> = { arma: 'espada', elmo: 'elmo', peito: 'peito', luvas: 'luvas', botas: 'bota', amuleto: 'amuleto' };
/** armas por classe, uma lista por raridade */
const ARMAS: Record<ClassId, string[][]> = {
  guerreiro: [['Facão de Roça', 'Espada Enferrujada do Cais', 'Terçado de Feira'], ['Alfanje do Calafate', 'Facão de Canavial Afiado', 'Espada da Guarda Velha'], ['Montante do Forte', 'Rompe-Ladeira', 'Lâmina Maré-Cheia'], ['Trovão da Sé', 'Corta-Ressaca', 'Juramento de Pirajá'], ['Farol-Partidor', 'Aurora de Julho', 'A Última Muralha da Barra']],
  mago: [['Galho de Gameleira', 'Bengala de Sacristia Velha', 'Cajado de Piaçava'], ['Vara de Cristal do Recôncavo', 'Cajado do Boticário', 'Báculo de Concha'], ['Candeeiro dos Sete Ventos', 'Orbe de Abaeté', 'Cajado Lua de Itapuã'], ['Astrolábio de Caramuru', 'Sopro da Maré Alta', 'Cajado Céu de Junho'], ['Lume da Arca Partida', 'O Primeiro Trovão', 'Constelação da Baía']],
  arqueiro: [['Arco de Vara', 'Arco de Cipó Remendado', 'Bodoque Crescido'], ['Arco de Biriba', 'Arco do Caçador de Matatu', 'Arco de Jacarandá'], ['Vento Sul', 'Asa de Carcará', 'Arco Corda-Viva'], ['Relâmpago do Dique', 'Olho de Harpia', 'Canto da Araponga'], ['Flecha do Primeiro Sol', 'Revoada Dourada', 'O Arco que Não Erra Ladeira']],
};
const PECA: Record<Exclude<Slot, 'arma'>, string[]> = {
  elmo: ['Chapéu de Couro', 'Capacete de Cobre', 'Elmo de Casco', 'Morrião', 'Coroa de Conchas'],
  peito: ['Gibão', 'Peitoral de Escamas', 'Couraça', 'Casaca Reforçada', 'Cota de Contas'],
  luvas: ['Luvas de Pescador', 'Manoplas', 'Munhequeiras', 'Luvas de Estivador', 'Braçadeiras'],
  botas: ['Alpercatas', 'Botas de Tropeiro', 'Sandálias de Sola', 'Coturnos de Cais', 'Botinas de Ladeira'],
  amuleto: ['Figa de Azeviche', 'Medalhão de Azulejo', 'Colar de Dente de Tubarão', 'Relicário de Prata', 'Patuá de Couro'],
};
const SUFIXO = [['Gasto', 'de Feira', 'Remendado'], ['do Porto', 'da Gamboa', 'de Maragogipe'], ['da Barra', 'do Pelourinho', 'do Rio Vermelho'], ['das Sete Portas', 'do Dois de Julho', 'da Maré Grossa'], ['da Primeira Aurora', 'dos Guardiões', 'da Arca Selada']];
const EXTRAS: (keyof Stats)[] = ['atk', 'hp', 'def', 'crit', 'critDmg', 'haste', 'speed', 'mp'];
const UNID: Record<keyof Stats, number> = { atk: 3, hp: 22, mp: 8, def: 2.5, crit: 0.012, critDmg: 0.05, haste: 0.02, speed: 0.07 };
const PLANOS = new Set<keyof Stats>(['atk', 'hp', 'def', 'mp']);
const CHANCE = [1, 1, 0.95, 0.85, 0.75, 0.65, 0.55, 0.45, 0.38, 0.32, 0.26, 0.2, 0.16, 0.12, 0.1];

export interface MakeOpts { slot?: Slot; rarity?: Rarity; minRarity?: Rarity; cls?: ClassId; luck?: number }
export interface Loot {
  make(ilvl: number, o?: MakeOpts): Item;
  /** vai para a bolsa (ou para o chão, se cheia); equipa sozinho se a vaga estiver vazia */
  give(item: Item): void;
  drop(x: number, z: number, what: { item?: Item; gold?: number; shards?: number; potion?: number }): void;
}
export interface Items { equip(i: Item): void; unequip(s: Slot): void; sell(i: Item): void; salvage(i: Item): void; honeCost(i: Item): { gold: number; shards: number; chance: number }; hone(i: Item): boolean }
interface Drop { o: THREE.Object3D; x: number; z: number; vx: number; vz: number; t: number; what: { item?: Item; gold?: number; shards?: number; potion?: number } }

export function install(g: Game) {
  let drops: Drop[] = [], dono: CharSave | null = null, avisoCheia = -99, uid = Math.floor(Math.random() * 1e9);
  const toast = (text: string, kind: 'info' | 'warn' | 'good' = 'info') => g.bus.emit('toast', { text, kind });
  const sorteia = <T>(a: T[]) => a[Math.floor(g.rand() * a.length)];

  function make(ilvl: number, o: MakeOpts = {}): Item {
    const slot = o.slot ?? sorteia(SLOTS), rarity = o.rarity ?? (Math.max(o.minRarity ?? 0, rarityRoll(g.rand(), o.luck ?? 0)) as Rarity), cls = slot === 'arma' ? o.cls ?? g.save.cls : undefined;
    const r = RARITY[rarity], flat = (1 + (ilvl - 1) * 0.14) * r.mul, leve = r.mul * (1 + ilvl * 0.02), stats: Partial<Stats> = {};
    const soma = (k: keyof Stats, v: number) => { const q = (stats[k] ?? 0) + v; stats[k] = k === 'atk' || k === 'hp' || k === 'def' || k === 'mp' ? Math.max(1, Math.round(q)) : Math.round(q * 1000) / 1000; };
    for (const [k, v] of Object.entries(SLOT_BASE[slot]) as [keyof Stats, number][]) soma(k, v * (PLANOS.has(k) ? flat : leve) * (0.92 + g.rand() * 0.16));
    const livres = EXTRAS.filter((k) => !(k in stats));
    while (Object.keys(stats).length < Math.max(r.n, Object.keys(SLOT_BASE[slot]).length) && livres.length) { const k = livres.splice(Math.floor(g.rand() * livres.length), 1)[0]; soma(k, UNID[k] * (PLANOS.has(k) ? flat : leve) * (0.8 + g.rand() * 0.4)); }
    const name = slot === 'arma' ? sorteia(ARMAS[cls!][rarity]) : `${sorteia(PECA[slot])} ${sorteia(SUFIXO[rarity])}`;
    return { uid: 'i' + (uid++).toString(36), slot, name, rarity, ilvl: Math.max(1, Math.round(ilvl)), plus: 0, stats, cls, icon: slot === 'arma' ? { guerreiro: 'espada', mago: 'orbe', arqueiro: 'flecha' }[cls!] : ICONE[slot] };
  }

  const bolsa = () => g.save.bag;
  function give(item: Item) {
    const s = g.save;
    if (!s.equip[item.slot] && (!item.cls || item.cls === s.cls)) { s.equip[item.slot] = item; g.refreshStats(); g.bus.emit('loot', { item }); g.bus.emit('equip', { item }); toast('Equipado: ' + item.name, 'good'); return; }
    if (s.bag.length >= BOLSA_MAX) { const P = g.player.a; drop(P.x + 1.5, P.z + 1.5, { item }); return; }
    s.bag.push(item); g.bus.emit('loot', { item });
  }
  function drop(x: number, z: number, what: Drop['what']) {
    const it = what.item, o = it ? queda('item', RARITY[it.rarity].color, 1.6 + it.rarity * 1.1) : what.gold ? queda('ouro', '#ffc93c') : what.shards ? queda('estilhaco', '#46d5ff', 0.8) : queda('pocao', '#ff4a5a', 0.8);
    const a = g.rand() * 6.28, v = 1.5 + g.rand() * 2.5; o.position.set(x, g.height(x, z), z); g.stage.scene.add(o); drops.push({ o, x, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, t: 0, what });
    if (drops.length > 80) drops.shift()!.o.removeFromParent();
    if (it && it.rarity >= 2) g.bus.emit('sfx', { id: 'item', x, z });
  }
  function apanha(d: Drop): boolean {
    const s = g.save, w = d.what;
    if (w.item) {
      if (s.bag.length >= BOLSA_MAX) { if (g.time - avisoCheia > 8) { avisoCheia = g.time; toast('Bolsa cheia: venda ou desmonte no inventário [I]', 'warn'); } return false; }
      s.bag.push(w.item); g.bus.emit('loot', { item: w.item });
    }
    if (w.gold) g.gold(w.gold);
    if (w.shards) { s.shards += w.shards; g.bus.emit('sfx', { id: 'item', vol: 0.5 }); }
    if (w.potion) { s.potions += w.potion; toast('+1 poção', 'good'); }
    return true;
  }

  g.bus.on('kill', ({ dst }) => {
    const d = dst.def_; if (!d || dst.kind === 'player' || (dst.data.summon && !dst.data.rift)) return;
    const boss = dst.kind === 'boss', tier = boss ? 'chefe' : (d as MobDef).tier, lv = dst.level, x = dst.x, z = dst.z, r = () => g.rand();
    if (boss) { const n = 2 + (r() < 0.5 ? 1 : 0); for (let i = 0; i < n; i++) drop(x, z, { item: make(lv, { minRarity: i ? 2 : 3, luck: 0.6, slot: i === 0 ? 'arma' : undefined }) }); }
    else if (tier === 'elite') drop(x, z, { item: make(lv, { minRarity: 1, luck: 0.3 }) });
    else if (r() < (tier === 'fraco' ? 0.05 : 0.09)) drop(x, z, { item: make(lv) });
    const mult = boss ? 30 : tier === 'elite' ? 5 : 1;
    if (mult > 1 || r() < 0.55) drop(x, z, { gold: Math.round((3 + lv * 1.4) * (0.6 + r() * 0.8) * mult) });
    if (boss) drop(x, z, { shards: 15 + lv }); else if (tier === 'elite') drop(x, z, { shards: 3 + Math.floor(r() * 4) }); else if (r() < 0.16) drop(x, z, { shards: 1 + Math.floor(r() * 2) });
    if (boss || r() < (tier === 'elite' ? 0.35 : 0.035)) drop(x, z, { potion: 1 });
  });

  g.systems.push({ update(dt) {
    if (dono !== g.save) { dono = g.save; for (const d of drops) d.o.removeFromParent(); drops = []; }
    const P = g.player.a;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.t += dt; const dist = hypot(P.x - d.x, P.z - d.z);
      if (d.t < 0.45) { d.x += d.vx * dt; d.z += d.vz * dt; }
      else if (dist < 3.6 && !P.dead && !(d.what.item && bolsa().length >= BOLSA_MAX)) { const s = Math.min(dist, dt * (7 + (d.t - 0.45) * 14)); d.x += ((P.x - d.x) / (dist || 1)) * s; d.z += ((P.z - d.z) / (dist || 1)) * s; }
      const hop = d.t < 0.45 ? Math.sin((d.t / 0.45) * Math.PI) * 1.2 : 0; d.o.position.set(d.x, g.height(d.x, d.z) + hop, d.z); const gema = d.o.children[0]; gema.rotation.y += dt * 2.5; gema.position.y = 0.45 + Math.sin(d.t * 3) * 0.08;
      if ((d.t >= 0.45 && dist < 0.8 && !P.dead && apanha(d)) || d.t > 120 || dist > 150) { d.o.removeFromParent(); drops.splice(i, 1); }
      else if (d.t > 0.45 && dist < 2 && d.what.item && bolsa().length >= BOLSA_MAX) apanha(d);
    }
  } });

  const tira = (i: Item) => { const n = bolsa().indexOf(i); if (n < 0) return false; bolsa().splice(n, 1); return true; };
  const items: Items = {
    equip(i) { const s = g.save; if (i.cls && i.cls !== s.cls) { toast('Essa arma é de outra classe', 'warn'); return; } if (!tira(i)) return; const old = s.equip[i.slot]; if (old) s.bag.push(old); s.equip[i.slot] = i; g.refreshStats(); g.bus.emit('equip', { item: i }); },
    unequip(slot) { const s = g.save, i = s.equip[slot]; if (!i) return; if (s.bag.length >= BOLSA_MAX) { toast('Bolsa cheia', 'warn'); return; } delete s.equip[slot]; s.bag.push(i); g.refreshStats(); },
    sell(i) { if (!tira(i)) return; g.gold(Math.round((8 + i.ilvl * 3) * (1 + i.rarity * 1.2) * (1 + i.plus * 0.2))); g.refreshStats(); },
    salvage(i) { if (!tira(i)) return; const n = 1 + i.rarity * 2 + Math.floor(i.ilvl / 8) + i.plus; g.save.shards += n; toast(`+${n} estilhaços`, 'good'); g.bus.emit('sfx', { id: 'quebra' }); g.refreshStats(); },
    honeCost(i) { const p = Math.min(i.plus, PLUS_MAX - 1); return { gold: Math.round((20 + i.ilvl * 4) * (1 + p * 0.45)), shards: Math.ceil(1 + p * 0.7 + i.rarity * 0.5), chance: Math.min(1, CHANCE[p] + ((i as any).pity ?? 0)) }; },
    hone(i) {
      const s = g.save, c = items.honeCost(i); if (i.plus >= PLUS_MAX || s.gold < c.gold || s.shards < c.shards) return false;
      s.gold -= c.gold; s.shards -= c.shards; const ok = g.rand() < c.chance;
      if (ok) { i.plus++; (i as any).pity = 0; } else (i as any).pity = ((i as any).pity ?? 0) + CHANCE[i.plus] * 0.25 + 0.02; // a falha nunca destrói: só melhora a próxima
      g.refreshStats(); g.bus.emit('hone', { item: i, ok }); return ok;
    },
  };
  (g as any).items = items; (g as any).loot = { make, give, drop } satisfies Loot;
}
