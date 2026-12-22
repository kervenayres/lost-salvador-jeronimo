/** Fendas Roxas: ~20 rasgos nas praças reais; três ondas, um campeão, um baú. Recarrega em 5 minutos. */
import * as THREE from 'three';
import type { Game, Interact } from '../game';
import type { Actor, CharSave } from '../../core/types';
import { BOSSES, PORTS, ZONES, levelAt, zoneAt } from '../zones';
import { MOBS } from '../registry';
import { rasgo, bau, disco, brilho } from '../../actors/npcs/props';
import { hypot } from '../../core/math';
import type { Loot } from './itens';
import type { Quests } from './missoes';

const R = 15, RECARGA = 300;
interface Fenda { id: number; x: number; z: number; nome: string; pronta: number; vis: { group: THREE.Group; animar(t: number): void; chao: THREE.Mesh } | null; it: Interact | null }

export function install(g: Game) {
  let fendas: Fenda[] = [], dono: CharSave | null = null, t = 0, faisca = 0;
  let ativa: { f: Fenda; onda: number; mobs: Actor[]; espera: number; lv: number } | null = null;
  let premio: { o: THREE.Object3D; it: Interact; t: number } | null = null;
  const toast = (text: string, kind: 'info' | 'warn' | 'good' = 'info') => g.bus.emit('toast', { text, kind });
  const tira = (i: Interact) => { const n = g.interacts.indexOf(i); if (n >= 0) g.interacts.splice(n, 1); };

  /** escolhe praças bem espalhadas, longe de Marcos e selos */
  function escolhe() {
    const bom = (x: number, z: number, min: number) => !g.city.tooDeep(x, z) && !PORTS.some((p) => hypot(p.x - x, p.z - z) < 55) && !BOSSES.some((b) => hypot(b.x - x, b.z - z) < 70) && !fendas.some((f) => hypot(f.x - x, f.z - z) < min);
    const poe = (x: number, z: number, nome: string) => fendas.push({ id: fendas.length, x, z, nome, pronta: 0, vis: null, it: null });
    const pracas = ((g.city as any).buf?.meta?.squares ?? (g.city as any).meta?.squares ?? []) as [string, number, number, number][];
    poe(-2232, 4128, 'Ladeira da Barra'); // a primeira, perto do Farol
    for (const z of ZONES) { const c = pracas.filter((p) => p[3] > 600 && zoneAt(p[1], p[2]) === z).sort((a, b) => b[3] - a[3]); let n = 0; for (const p of c) if (n < 3 && bom(p[1], p[2], 220)) { poe(p[1], p[2], p[0]); n++; } for (const [x, zz] of z.seeds) if (n < 2 && bom(x + 40, zz + 30, 220)) { poe(x + 40, zz + 30, z.name); n++; } }
    fendas = fendas.slice(0, 22);
  }
  const solta = (f: Fenda) => { if (f.vis) { f.vis.group.removeFromParent(); f.vis.group.traverse((q: any) => { if (q.material?.isMeshBasicMaterial) { q.material.dispose(); q.geometry.dispose(); } }); f.vis.chao.removeFromParent(); f.vis.chao.geometry.dispose(); (f.vis.chao.material as THREE.Material).dispose(); f.vis = null; } if (f.it) { tira(f.it); f.it = null; } };
  function cria(f: Fenda) {
    const p = g.col.nearestFree(f.x, f.z, 2.5) ?? g.col.nearestFree(f.x, f.z, 0.8) ?? f; f.x = p.x; f.z = p.z;
    const r = rasgo(); r.group.position.set(f.x, g.height(f.x, f.z), f.z); g.stage.scene.add(r.group);
    const chao = disco((x, z) => g.height(x, z), f.x, f.z, 0, 3, brilho('#8a4bff', 0.35, 1.2), 36); g.stage.scene.add(chao);
    f.vis = { ...r, chao }; f.it = { id: 'fenda_' + f.id, x: f.x, z: f.z, r: 4.5, kind: 'rift', label: `Fechar a Fenda Roxa · ${f.nome}`, use: () => ativar(f) }; g.interacts.push(f.it);
  }

  function ativar(f: Fenda) {
    if (ativa || g.boss.active || g.time < f.pronta) return; const P = g.player.a, q = zoneAt(f.x, f.z);
    g.player.dismount(); g.spawner.clear(); g.spawner.enabled = false; g.col.arena = { x: f.x, z: f.z, r: R }; g.fx.arena(f.x, f.z, R, true);
    ativa = { f, onda: 0, mobs: [], espera: 1.2, lv: Math.max(levelAt(q, f.x, f.z), Math.min(q.lv[1], P.level)) };
    g.bus.emit('sfx', { id: 'rugido' }); g.fx.shake(0.4); toast('A Fenda se abre! Resista às três ondas.', 'warn');
  }
  const limpaMobs = () => { for (const m of ativa?.mobs ?? []) if (g.actors.includes(m) && !m.dead) g.remove(m); };
  function encerra(liberaArena = true) { if (!ativa) return; if (liberaArena) { g.col.arena = null; g.fx.arena(ativa.f.x, ativa.f.z, R, false); } g.spawner.enabled = !new URLSearchParams(location.search).has('nomobs'); ativa = null; }

  function onda() {
    const a = ativa!, f = a.f, q = zoneAt(f.x, f.z), todos = Object.keys(MOBS), comuns = Object.keys(q.mobs).filter((k) => MOBS[k]), lista = comuns.length ? comuns : todos.filter((k) => MOBS[k].tier !== 'elite');
    const nasce = (id: string, lv: number) => { const ang = g.rand() * 6.28, d = 5 + g.rand() * (R - 8), m = g.spawnMob(id, f.x + Math.sin(ang) * d, f.z + Math.cos(ang) * d, lv); if (!m) return; Object.assign(m.data, { summon: true, rift: true, leash: true, state: 'fight' }); g.fx.spawn(m.x, m.z, 0x9a5cff); a.mobs.push(m); };
    a.mobs = []; a.onda++;
    if (a.onda <= 3) { if (lista.length) for (let i = 0; i < 4 + a.onda; i++) nasce(lista[Math.floor(g.rand() * lista.length)], a.lv); toast(`Onda ${a.onda} de 3  ${'■'.repeat(a.onda)}${'□'.repeat(3 - a.onda)}`, 'warn'); }
    else { const el = q.elite.filter((e) => MOBS[e]); const todosE = todos.filter((k) => MOBS[k].tier === 'elite'), pool = el.length ? el : todosE.length ? todosE : lista; if (pool.length) nasce(pool[Math.floor(g.rand() * pool.length)], a.lv + 1); toast('O campeão da Fenda desperta!', 'warn'); g.bus.emit('sfx', { id: 'rugido' }); }
  }
  function vence() {
    const { f, lv } = ativa!; f.pronta = g.time + RECARGA; encerra(); toast('Fenda fechada! Um baú ficou para trás.', 'good'); g.bus.emit('sfx', { id: 'missao' });
    g.fx.pillar(f.x, f.z, 2, 14, 0x9a5cff, 1.2); g.fx.ring(f.x, f.z, 10, 0x46d5ff, 0.9);
    ((g as any).quests as Quests | undefined)?.rift(f.x, f.z); g.gainXp(Math.round(60 * Math.pow(lv, 1.1)));
    fechaBau(); const o = bau(); o.position.set(f.x, g.height(f.x, f.z), f.z); g.stage.scene.add(o);
    const it: Interact = { id: 'bau_' + f.id, x: f.x, z: f.z, r: 3, kind: 'chest', label: 'Abrir o baú da Fenda', use: () => {
      const L = (g as any).loot as Loot; L.drop(f.x, f.z + 1.2, { gold: 40 + lv * 16 }); L.drop(f.x, f.z + 1.2, { shards: 5 + Math.floor(lv / 2) }); if (g.rand() < 0.6) L.drop(f.x, f.z + 1.2, { potion: 1 });
      L.drop(f.x, f.z + 1.2, { item: L.make(lv, { minRarity: 1, luck: 0.35 }) }); if (g.rand() < 0.4) L.drop(f.x, f.z + 1.2, { item: L.make(lv, { luck: 0.2 }) });
      g.fx.burst({ x: f.x, y: g.height(f.x, f.z) + 1, z: f.z, color: 0xffd66b, n: 30, speed: 6, up: 5, life: 0.9 }); g.bus.emit('sfx', { id: 'item' }); fechaBau();
    } };
    g.interacts.push(it); premio = { o, it, t: g.time + 120 };
  }
  function fechaBau() { if (!premio) return; premio.o.removeFromParent(); tira(premio.it); premio = null; }

  (g as any).rifts = { list: () => fendas, nearest: (x: number, z: number) => { let b: Fenda | null = null, d = 1e18; for (const f of fendas) { if (g.time < f.pronta) continue; const e = (f.x - x) ** 2 + (f.z - z) ** 2; if (e < d) { d = e; b = f; } } return b ? { x: b.x, z: b.z } : null; } };

  g.systems.push({ update(dt) {
    const P = g.player.a; t += dt; if (!fendas.length) escolhe();
    if (dono !== g.save) { dono = g.save; if (ativa) { limpaMobs(); encerra(); } fechaBau(); for (const f of fendas) f.pronta = 0; }
    for (const f of fendas) {
      const d = hypot(f.x - P.x, f.z - P.z), viva = g.time >= f.pronta;
      if (!f.vis) { if (d < 120 && viva) cria(f); continue; }
      if (d > 165 || !viva) { solta(f); continue; }
      f.vis.animar(t + f.id); f.it!.hidden = !!ativa; (f.vis.chao.material as THREE.MeshBasicMaterial).opacity = 0.28 + Math.sin(t * 3 + f.id) * 0.1;
      if ((faisca -= dt) <= 0 && d < 40) { faisca = 0.18; g.fx.burst({ x: f.x + (g.rand() - 0.5) * 3, y: g.height(f.x, f.z) + g.rand() * 2, z: f.z + (g.rand() - 0.5) * 3, color: 0xb070ff, n: 3, speed: 0.6, up: 2.5, grav: -1, size: 0.2, life: 1 }); }
    }
    if (premio && (g.time > premio.t || hypot(premio.it.x - P.x, premio.it.z - P.z) > 90)) fechaBau();
    const a = ativa; if (!a) return;
    const longe = hypot(a.f.x - P.x, a.f.z - P.z) > R + 8;
    if (P.dead || longe || g.boss.active) { limpaMobs(); encerra(!g.boss.active); toast('A Fenda continua aberta…', 'warn'); return; }
    if (a.espera > 0) { a.espera -= dt; if (a.espera <= 0) onda(); return; }
    if (a.mobs.every((m) => m.dead)) { if (a.onda >= 4) vence(); else a.espera = 1.6; }
  } });
}
