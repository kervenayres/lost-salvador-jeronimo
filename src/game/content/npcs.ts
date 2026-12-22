/** Coloca os moradores perto dos Marcos, liga conversa e serviços, e faz cada um olhar para o herói. */
import * as THREE from 'three';
import type { Game, Interact } from '../game';
import type { Actor, CharSave } from '../../core/types';
import { PORTS } from '../zones';
import { NPC_MODELS, NPC_NAMES } from '../../actors/npcs/npcs';
import { bebeCerveja } from '../player';
import { dampAngle, hypot } from '../../core/math';
import { brilho } from '../../actors/npcs/props';
import type { Quests } from './missoes';

/** [quem, marco, dx, dz] */
export const LUGARES: [string, string, number, number][] = [
  ['tiao', 'farol', 7, -2], ['zefa', 'farol', -7, -1], ['damiao', 'farol', 7, 6], ['lia', 'porto', 5, 3], ['damiao', 'pelourinho', 8, 5], ['zefa', 'pelourinho', -8, 3],
  ['quiteria', 'campogrande', 6, -4], ['lia', 'campogrande', -7, 4], ['bira', 'mercado', -6, -4], ['zefa', 'bonfim', -7, 4], ['quiteria', 'bonfim', 6, 3],
  ['tonho', 'farol', -9, 6], ['dalva', 'pelourinho', -9, 9], ['tonho', 'campogrande', 8, 7], ['dalva', 'riovermelho', 7, 4], ['tonho', 'mercado', 7, 5], ['dalva', 'dique', 6, 5], ['tonho', 'fontenova', 6, 4], ['dalva', 'planoinclinado', 6, 4], ['tonho', 'ribeira', 6, 4], ['dalva', 'bonfim', -8, -4], ['tonho', 'ondina', 6, 4], ['dalva', 'lacerda', 6, 4],
];
export const pontoNpc = (npc: string, port: string) => { const l = LUGARES.find((q) => q[0] === npc && q[1] === port) ?? LUGARES.find((q) => q[0] === npc)!, p = PORTS.find((q) => q.id === l[1])!; return { x: p.x + l[2], z: p.z + l[3] }; };
const PAPO: Record<string, string[][]> = {
  zefa: [['Acarajé quentinho, meu dengo! Com pimenta ou sem coragem?'], ['Quem come do meu tabuleiro briga com mais gosto. Não é promessa, é tempero.']],
  tiao: [['Olho no chão vermelho: é ali que o golpe vai cair. Saiu do vermelho, saiu do hospital.'], ['Barra roxa do guardião se quebra com golpe de atordoar. Quebrou, desça tudo.'], ['Cansou? Volte aos Marcos de Azulejo. Até a maré recua pra pegar impulso.']],
  damiao: [['Traga ouro e estilhaço que eu boto fio nessa arma. Se falhar, não quebra: ferro bom só fica mais teimoso.']],
  quiteria: [['Já fui soldado desta terra. Hoje sou lembrança. Lembrança também briga.'], ['As Relíquias chamam umas às outras. Quanto mais você junta, mais forte fica.']],
  tonho: [['Olha a gelada, freguês! Três por dez, e a coragem vem de brinde.'], ['Bebeu, bateu. Só não me culpe se o monstro bater de volta com mais força.']],
  dalva: [['Cerveja trincando no isopor, meu rei! Quem bebe briga feito trio elétrico em descida de ladeira.'], ['Leva umas pra viagem. Aperta o [2] na hora do aperto.']],
  bira: [['Meu saveiro já viu pirata, holandês e turista pechinchando. Fantasma roxo é novidade.']],
  lia: [['Você viu o Saci? Ele levou meu lápis. Com uma perna só, e ainda corre mais que eu!']],
};

export function install(g: Game) {
  interface Vivo { i: number; a: Actor | null; its: Interact[]; marca: THREE.Mesh | null; base: number }
  const vivos: Vivo[] = LUGARES.map((_, i) => ({ i, a: null, its: [], marca: null, base: 0 }));
  let dono: CharSave | null = null, t = 0, voltaBira: { x: number; z: number } | null = null, fort: Interact | null = null, buffAte = 0;
  const q = () => (g as any).quests as Quests | undefined;
  const toast = (text: string, kind: 'info' | 'warn' | 'good' = 'good') => g.bus.emit('toast', { text, kind });
  const diz = (npc: string, lines: string[], onEnd?: () => void) => g.bus.emit('dialog', { npc, name: NPC_NAMES[npc], lines, onEnd });
  const geoMarca = new THREE.OctahedronGeometry(0.2);
  const paga = (v: number) => { if (g.save.gold < v) { toast('Ouro insuficiente', 'warn'); g.bus.emit('sfx', { id: 'negado' }); return false; } g.save.gold -= v; g.bus.emit('sfx', { id: 'moeda' }); return true; };

  const conversa = (npc: string) => { if (q()?.talk(npc)) return; const L = PAPO[npc]; diz(npc, L[Math.floor(g.rand() * L.length)]); };
  const bigorna = () => { // abre o inventário [I], onde fica a aba Aprimorar
    (g as any).abaInv = 'hone';
    for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyI', key: 'i' }));
  };
  const forte = () => { const l = g.city.landmarks.find((x) => /marcelo/i.test(x.name) || /marcelo/i.test(x.id)); return l ? { x: l.x, z: l.z } : null; };
  /** ponto de volta do saveiro no forte; `v` = cais de partida */
  function barcoDeVolta(x: number, z: number, v: { x: number; z: number }) {
    voltaBira = v; if (fort) { const n = g.interacts.indexOf(fort); if (n >= 0) g.interacts.splice(n, 1); }
    fort = { id: 'bira_volta', x, z, r: 3.5, kind: 'npc', label: 'Voltar ao cais no saveiro de Seu Bira', use: () => { g.bus.emit('sfx', { id: 'agua' }); g.teleport(v.x, v.z); } };
    g.interacts.push(fort);
  }
  function embarca() {
    const f = forte(), P = g.player.a; if (!f) { toast('A maré não deixa o barco sair hoje', 'warn'); return; } if (g.boss.active) return;
    const v = { x: P.x, z: P.z }; g.bus.emit('sfx', { id: 'agua' }); g.teleport(f.x, f.z + 4);
    barcoDeVolta(g.player.a.x, g.player.a.z, v); toast('Forte de São Marcelo', 'good');
  }

  function cria(v: Vivo) {
    const [npc] = LUGARES[v.i], alvo = pontoNpc(npc, LUGARES[v.i][1]), p = g.col.nearestFree(alvo.x, alvo.z, 0.8) ?? alvo;
    let model; try { model = NPC_MODELS[npc](); } catch (e) { console.error('[npc ' + npc + ']', e); return; }
    v.a = g.add({ kind: 'npc', name: NPC_NAMES[npc], x: p.x, z: p.z, r: npc === 'zefa' ? 0.8 : 0.55, model, yaw: 0, data: { npc } });
    const it = (id: string, dx: number, dz: number, label: string, use: () => void, r = 2.6) => { const o: Interact = { id: `${id}_${v.i}`, x: p.x + dx, z: p.z + dz, r, kind: 'npc', label, use }; v.its.push(o); g.interacts.push(o); };
    it('falar', 0, 0, 'Falar com ' + NPC_NAMES[npc], () => conversa(npc), 2.8);
    if (npc === 'zefa') {
      it('pocao', -1.8, 0.9, 'Comprar poção · 25 ouro', () => { if (g.save.potions >= 20) return toast('Você já carrega poções demais', 'warn'); if (paga(25)) { g.save.potions++; toast('+1 poção'); } });
      it('acaraje', 1.8, 0.9, 'Comer acarajé (força +15%, 3 min) · 40 ouro', () => { if (!paga(40)) return; const P = g.player.a; buffAte = g.time + 180; P.statuses = P.statuses.filter((s) => s.id !== 'power' || s.v !== 0.15); g.status(P, 'power', 180, 0.15); g.status(P, 'haste', 180, 0.08); g.heal(P, P.hpMax); g.fx.heal(P); toast('Que dendê! Vida cheia, ataque e passo reforçados'); });
    }
    if (npc === 'tonho' || npc === 'dalva') {
      it('cerveja', 1.6, 1, 'Comprar Cerveja · 30 ouro (use com [2])', () => { if ((g.save.cervejas ?? 0) >= 20) return toast('O isopor já está cheio', 'warn'); if (paga(30)) { g.save.cervejas = (g.save.cervejas ?? 0) + 1; toast(`+1 Cerveja (${g.save.cervejas})`); } });
      it('beber', -1.6, 1, 'Beber uma agora · 30 ouro', () => { if (paga(30)) bebeCerveja(g); });
    }
    if (npc === 'damiao') it('forja', -1.2, 1.4, 'Forjar e aprimorar equipamento', bigorna);
    if (npc === 'bira') it('barco', 1.8, 0.8, 'Ir de saveiro ao Forte de São Marcelo', embarca);
    v.marca = new THREE.Mesh(geoMarca, brilho('#ffd23c', 0.95, 2)); v.marca.visible = false; g.stage.scene.add(v.marca); v.base = p.z;
  }
  function solta(v: Vivo) {
    if (v.a) g.remove(v.a); v.a = null; for (const i of v.its) { const n = g.interacts.indexOf(i); if (n >= 0) g.interacts.splice(n, 1); } v.its = [];
    if (v.marca) { v.marca.removeFromParent(); (v.marca.material as THREE.Material).dispose(); v.marca = null; }
  }

  g.systems.push({ update(dt) {
    const P = g.player.a; t += dt;
    if (dono !== g.save) { dono = g.save; vivos.forEach(solta); buffAte = 0; voltaBira = null; if (fort) { const n = g.interacts.indexOf(fort); if (n >= 0) g.interacts.splice(n, 1); fort = null; }
      // personagem salvo dentro do forte (jogo fechado lá): o saveiro continua esperando
      const f = forte(); if (f && hypot(f.x - P.x, f.z - P.z) < 60) { const m = PORTS.find((p) => p.id === 'mercado')!; barcoDeVolta(P.x, P.z, { x: m.x, z: m.z }); } }
    for (const v of vivos) {
      const [npc, port, dx, dz] = LUGARES[v.i], pt = PORTS.find((p) => p.id === port)!, d = hypot(pt.x + dx - P.x, pt.z + dz - P.z);
      if (!v.a) { if (d < 120) cria(v); continue; }
      if (d > 160) { solta(v); continue; }
      const a = v.a, e = hypot(P.x - a.x, P.z - a.z); a.yaw = dampAngle(a.yaw, e < 9 ? Math.atan2(P.x - a.x, P.z - a.z) : 0, 5, dt);
      const m = v.marca!, h = q()?.hint(npc) ?? ''; m.visible = !!h; if (h) { (m.material as THREE.MeshBasicMaterial).color.set(h === '?' ? '#ffd23c' : '#46d5ff').multiplyScalar(2); m.position.set(a.x, a.y + (a.model?.height ?? 1.8) + 0.65 + Math.sin(t * 3) * 0.1, a.z); m.rotation.y = t * 2; m.scale.set(1, 1.7, 1); }
    }
    if (buffAte > g.time && !P.dead && !g.has(P, 'power')) g.status(P, 'power', buffAte - g.time, 0.15);
  } });
}
