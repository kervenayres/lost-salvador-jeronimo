/** Marcos de Azulejo (viagem rápida) e selos dos guardiões. */
import { aquece } from '../../actors/heroes/pronto';
import * as THREE from 'three';
import type { Game, Interact } from '../game';
import type { Actor, CharSave } from '../../core/types';
import { BOSSES, PORTS, type BossSpot } from '../zones';
import { BOSS } from '../registry';
import { triporto, pilarSelo, disco, brilho } from '../../actors/npcs/props';
import { hypot } from '../../core/math';

const COR: Record<string, string> = { mar: '#2fa8ff', fogo: '#ff6a2a', memoria: '#d9a836', luz: '#fff0a0', agua: '#3fe0b8', ceu: '#c58aff' };
/** ponto onde o Marco fica (ao norte do ponto de chegada, para não nascer em cima dele) */
const posMarco = (p: { x: number; z: number }) => ({ x: p.x, z: p.z - 5 });

export function install(g: Game) {
  interface Marco { group: THREE.Group; cristal: THREE.Mesh; runas: THREE.Mesh; feixe: THREE.Mesh; it: Interact }
  interface Selo { group: THREE.Group; anel: THREE.Object3D; it: Interact; volta: number }
  const marcos = new Map<string, Marco>(), selos = new Map<string, Selo>(); let dono: CharSave | null = null, t = 0, luta: BossSpot | null = null;
  const toast = (text: string, kind: 'info' | 'warn' | 'good' = 'info') => g.bus.emit('toast', { text, kind });
  const fora = (i: Interact) => { const n = g.interacts.indexOf(i); if (n >= 0) g.interacts.splice(n, 1); };
  const limpa = (o: THREE.Object3D) => { o.removeFromParent(); o.traverse((q: any) => { if (q.userData.meu) { q.geometry.dispose(); q.material.dispose(); } }); };
  const meu = <T extends THREE.Object3D>(o: T) => ((o.userData.meu = true), o);
  const abreMapa = () => { for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyM', key: 'm' })); g.bus.emit('sfx', { id: 'portal' }); };

  function criaMarco(id: string, name: string, px: number, pz: number) {
    const a = posMarco({ x: px, z: pz }), p = g.col.nearestFree(a.x, a.z, 1.2) ?? a, { group, cristal } = triporto(), y = g.height(p.x, p.z);
    group.position.set(p.x, y, p.z); g.stage.scene.add(group);
    const runas = meu(disco((x, z) => g.height(x, z), p.x, p.z, 2.1, 2.5, brilho('#46d5ff', 0.6, 1.4), 40)); g.stage.scene.add(runas);
    const it: Interact = { id: 'marco_' + id, x: p.x, z: p.z, r: 4, kind: 'port', label: 'Teletransporte · ' + name, use: abreMapa }; g.interacts.push(it);
    const feixe = meu(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 46, 14, 1, true), brilho('#46d5ff', 0.2, 1.3))); feixe.position.y = 23; (feixe.material as THREE.Material).side = THREE.DoubleSide; (feixe.material as THREE.Material).depthWrite = false; group.add(feixe); // feixe de luz: dá para achar o teletransporte de longe
    marcos.set(id, { group, cristal, runas, feixe, it });
  }
  function criaSelo(b: BossSpot) {
    const group = new THREE.Group(), cor = COR[b.relic], y = g.height(b.x, b.z), h = (x: number, z: number) => g.height(x, z); g.col.ensure(b.x, b.z);
    const anel = new THREE.Group();
    for (const [r0, r1, c, o] of [[4.5, 5, cor, 0.8], [3.4, 3.55, '#8a4bff', 0.9], [1.1, 1.3, cor, 0.7], [0, 4.5, '#8a4bff', 0.12]] as const) anel.add(meu(disco(h, b.x, b.z, r0, r1, brilho(c, o, 1.4), 48)));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = b.x + Math.sin(a) * 4.1, z = b.z + Math.cos(a) * 4.1, m = meu(new THREE.Mesh(new THREE.PlaneGeometry(0.22, i % 3 ? 0.5 : 0.8).rotateX(-Math.PI / 2), brilho(cor, 0.9, 1.6))); m.position.set(x, h(x, z) + 0.14, z); m.rotation.y = a; anel.add(m); }
    group.add(anel);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.52, x = b.x + Math.sin(a) * 6, z = b.z + Math.cos(a) * 6; if (!g.col.free(x, z, 0.4)) continue; const p = pilarSelo(cor); p.position.set(x, h(x, z), z); group.add(p); }
    void y; g.stage.scene.add(group);
    const nome = BOSS[b.id]?.name ?? 'o guardião de ' + b.place;
    const it: Interact = { id: 'selo_' + b.id, x: b.x, z: b.z, r: 5, kind: 'boss', label: `Enfrentar ${nome} · nível ${b.lv}`, use: () => enfrenta(b) }; g.interacts.push(it);
    selos.set(b.id, { group, anel, it, volta: 0 });
  }
  function enfrenta(b: BossSpot) {
    if (g.boss.active) return;
    if (!BOSS[b.id]) { toast(`O selo de ${b.place} ainda dorme: o guardião não despertou.`, 'warn'); return; }
    const P = g.player.a, p = g.col.nearestFree(b.x, b.z + 9, 0.5); if (p) { P.x = p.x; P.z = p.z; P.y = g.height(p.x, p.z); }
    g.player.dismount(); let a: Actor | null = null; try { a = g.spawnBoss(b.id, b.x, b.z, b.lv); } catch (e) { console.error('[chefe ' + b.id + ']', e); }
    if (!a) { toast('O selo falhou em despertar o guardião', 'warn'); return; }
    luta = b; g.bus.emit('sfx', { id: 'rugido' });
  }

  g.bus.on('bossEnd', ({ boss, won }) => {
    const b = BOSSES.find((q) => q.id === boss.def_?.id) ?? luta; luta = null; if (!b) return; const s = selos.get(b.id); if (s) s.volta = won ? g.time + 45 : 0;
    if (won && !g.save.relics.includes(b.relic)) { g.save.relics.push(b.relic); g.refreshStats(); g.bus.emit('relic', { id: b.relic, name: b.relicName }); toast(b.relicName + ' recuperada!', 'good'); }
    else if (!won) toast('O selo voltou a se fechar', 'warn');
  });

  g.systems.push({ update(dt) {
    const P = g.player.a; t += dt;
    if (dono !== g.save) { dono = g.save; for (const [, s] of selos) s.volta = 0; luta = null; if (g.boss.active && !g.actors.includes(g.boss.active)) g.boss.end(false); }
    for (const p of PORTS) {
      const m = marcos.get(p.id), d = hypot(p.x - P.x, p.z - P.z);
      if (!m) { if (d < 120) criaMarco(p.id, p.name, p.x, p.z); continue; }
      if (d > 165) { limpa(m.group); limpa(m.runas); fora(m.it); marcos.delete(p.id); continue; }
      const on = g.save.ports.includes(p.id); m.cristal.rotation.y = t * (on ? 1.4 : 0.3); m.cristal.position.y = 4.05 + Math.sin(t * 2) * (on ? 0.14 : 0.04); (m.feixe.material as THREE.MeshBasicMaterial).opacity = 0.075 + Math.sin(t * 1.7) * 0.03; (m.runas.material as THREE.MeshBasicMaterial).opacity = on ? 0.55 + Math.sin(t * 3) * 0.2 : 0.14;
      if (!on && d < 9) { g.save.ports.push(p.id); g.bus.emit('port', { id: p.id }); toast('Marco de Azulejo desperto: ' + p.name, 'good'); g.bus.emit('sfx', { id: 'portal' }); g.fx.pillar(m.it.x, m.it.z, 1, 12, 0x46d5ff, 1.2); g.fx.ring(m.it.x, m.it.z, 6, 0x46d5ff, 0.9); }
    }
    for (const b of BOSSES) {
      const s = selos.get(b.id), d = hypot(b.x - P.x, b.z - P.z);
      if (!s) { if (d < 120) { criaSelo(b); void aquece(b.id); } continue; }
      if (d > 165 && !g.boss.active) { limpa(s.group); fora(s.it); selos.delete(b.id); continue; }
      const aberto = !g.boss.active && g.time >= s.volta; s.group.visible = aberto; s.it.hidden = !aberto;
      s.anel.children.forEach((c, i) => { const mat = (c as THREE.Mesh).material as THREE.MeshBasicMaterial; if (i !== 3) mat.opacity = 0.55 + Math.sin(t * 2.5 + i) * 0.3; });
    }
  } });
}
