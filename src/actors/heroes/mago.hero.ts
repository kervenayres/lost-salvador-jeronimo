/** Classe MAGO: magia à distância (arcano, fogo, gelo, raio, água, azulejo) e o Despertar "Eclipse da Baía". */
import * as THREE from 'three';
import type { Actor, HeroDef, HitOpts, Script, Shape, SkillCtx, SkillDef } from '../../core/types';
import type { Game } from '../../game/game';
import { modeloMago } from './mago_modelo';
import { azulejos, cristais, fendas, lancaDeFogo, meteoro, orbe, relampago, solNegro, sombra, vazio } from './mago_fx';

const RUNA = 0x1478a8, CLARO = 0x7fe4ff, FOGO = 0xc2410c, GELO = 0x3a9ad8, AGUA = 0x1a7aa8, ROXO = 0x6a2ac8, OURO = 0xc07a14;
type P = { x: number; z: number };
const esc = (c: SkillCtx, mult: number) => mult * (1 + 0.12 * (c.level - 1));
const sfx = (g: Game, id: string, a: P) => g.bus.emit('sfx', { id, x: a.x, z: a.z });
const bater = (c: SkillCtx, s: Shape, o: HitOpts) => c.game.hit(c.me, s, { ...o, mult: esc(c, o.mult) });
const circ = (p: P, r: number): Shape => ({ kind: 'circle', x: p.x, z: p.z, r });
const em = (g: Game, p: P, h = 1) => ({ x: p.x, y: g.height(p.x, p.z) + h, z: p.z });
const leve = (a: Actor) => a.kind !== 'boss' && (a.def_ as any)?.tier !== 'elite';
const ponta = new THREE.Vector3();
/** topo do cajado */
const cajado = (me: Actor) => { me.model?.anchor('weapon', ponta); return { x: ponta.x, y: ponta.y, z: ponta.z }; };
function faisca(g: Game, p: P, h: number, color: number, n: number, speed: number, kind: 'spark' | 'ember' | 'glow' | 'rock' | 'smoke' = 'spark', size = 0.22, up = 4, grav = 8) { g.fx.burst({ ...em(g, p, h), color, n, speed, up, grav, size, life: 0.55, kind }); }

/** Roda o roteiro fora do cancelamento automático, para sempre limpar (altura, pose) se houver esquiva ou morte. */
function protegido(skill: () => SkillDef, anim: string, body: (c: SkillCtx) => Script) {
  return function* (c: SkillCtx): Script {
    const g = c.game, me = c.me, s = skill();
    g.run((function* () {
      const it = body(c);
      for (;;) {
        if (me.dead || g.player.dashT > 0 || (g.player.current && g.player.current !== s)) break;
        const r = it.next(); if (r.done) return; yield r.value as number;
      }
      me.lift = 0; const m = me.model as any; if (m && m.playing === anim) m.stop(0.1);
    })(), null);
  };
}

function explosaoFogo(c: SkillCtx, x: number, z: number) {
  const g = c.game, p = { x, z };
  g.fx.ring(x, z, 3.2, FOGO, 0.4, 0.3); g.fx.ring(x, z, 2, 0xd88a10, 0.3, 0.5); g.fx.pillar(x, z, 0.7, 3.5, 0x903008, 0.35); g.fx.decal('scorch', x, z, 2.6, 3.5); g.fx.decal('rune', x, z, 2.8, 0.5, 0x8a3008);
  faisca(g, p, 0.8, 0xff7a18, 34, 8, 'ember', 0.35, 7, 3); faisca(g, p, 0.8, 0xffd060, 20, 11); faisca(g, p, 0.5, 0x2a1c18, 10, 3, 'smoke', 0.9, 3, -1);
  sfx(g, 'explosao', p); g.fx.shake(0.3); g.fx.punch(0.25);
  bater(c, circ(p, 3.2), { mult: 1.8, knock: 4, stagger: 10, color: 0xff8a30, status: { id: 'burn', dur: 4, v: 0.14 * (1 + 0.12 * (c.level - 1)) } });
}

const atk: SkillDef = { id: 'm_atk', key: 'RMB', name: 'Centelha da Arca', desc: 'Três orbes de energia em sequência que buscam o inimigo. O terceiro é maior e estoura.', icon: 'orbe', cd: 0.4, cost: 0, unlock: 1, range: 14, lock: 0.38, moveMul: 0.35, *run(c) {
  const { game: g, me, aim } = c, i = g.player.combo % 3, forte = i === 2;
  me.model?.play(forte ? 'a3' : i ? 'a2' : 'a1', { dur: forte ? 0.54 : 0.42, fade: 0.05 });
  if (forte) { g.player.lockT += 0.12; g.player.cds.m_atk += 0.14; }
  yield forte ? 0.2 : 0.13;
  const yaw = aim.yaw, o = { x: me.x + Math.sin(yaw) * 0.8, z: me.z + Math.cos(yaw) * 0.8 }, r = forte ? 0.34 : 0.2;
  sfx(g, 'arcano', me); faisca(g, o, 1.3, CLARO, forte ? 14 : 6, 4, 'spark', 0.16);
  let rastro = 0;
  g.projectile({ src: me, x: me.x + Math.sin(yaw) * 0.4, z: me.z + Math.cos(yaw) * 0.4, y: me.y + 1.3, yaw, speed: forte ? 20 : 24, r: forte ? 0.6 : 0.4, life: 14 / (forte ? 20 : 24), homing: 3.2, obj: orbe(forte ? 0x2a6ae0 : RUNA, r),
    hit: { mult: esc(c, forte ? 1.3 : 0.85), stagger: forte ? 5 : 2, color: CLARO, hitstop: forte ? 0.035 : 0 },
    onStep: (p, dt) => { rastro -= dt; if (rastro <= 0) { rastro = 0.045; g.fx.burst({ x: p.x, y: p.y, z: p.z, color: RUNA, n: 2, speed: 0.8, up: 0.5, grav: 0, size: forte ? 0.22 : 0.14, life: 0.3, kind: 'glow' }); } },
    onHit: (dst, p) => { const q = { x: p.x, z: p.z }; g.fx.ring(p.x, p.z, forte ? 1.7 : 0.8, RUNA, 0.25, 0.3); faisca(g, q, 1, CLARO, forte ? 18 : 8, forte ? 7 : 4); if (forte) { g.fx.pillar(p.x, p.z, 0.35, 2.6, RUNA, 0.22); g.fx.shake(0.12); if (dst) sfx(g, 'impacto', q); } } });
} };

const q: SkillDef = { id: 'm_q', key: 'Q', name: 'Lança de Fogo', desc: 'Arremessa uma lança em chamas que explode em área e deixa os inimigos queimando.', icon: 'fogo', cd: 6, cost: 14, unlock: 1, range: 16, lock: 0.55, moveMul: 0, tags: ['Área', 'Queimadura'], run: protegido(() => q, 'lanca', function* (c) {
  const { game: g, me, aim } = c; me.model?.play('lanca', { dur: 0.64, fade: 0.05 }); sfx(g, 'fogo', me);
  for (let i = 0; i < 5; i++) { const p = cajado(me); g.fx.burst({ ...p, color: 0xff7a18, n: 8, speed: 1.6, up: 2, grav: -2, size: 0.25, life: 0.3, kind: 'ember' }); yield 0.05; }
  const yaw = aim.yaw, d = Math.max(4, aim.dist), v = 27; let rastro = 0;
  g.fx.shake(0.12);
  g.projectile({ src: me, x: me.x + Math.sin(yaw) * 0.5, z: me.z + Math.cos(yaw) * 0.5, y: me.y + 1.3, yaw, speed: v, r: 0.55, life: d / v, obj: lancaDeFogo(), hit: { mult: esc(c, 0.4), color: 0xff8a30 },
    onStep: (p, dt) => { rastro -= dt; if (rastro <= 0) { rastro = 0.035; g.fx.burst({ x: p.x, y: p.y, z: p.z, color: 0xd84808, n: 4, speed: 1.2, up: 1.5, grav: -1, size: 0.3, life: 0.4, kind: 'ember' }); } },
    onHit: (_d, p) => explosaoFogo(c, p.x, p.z) });
}) };

const e: SkillDef = { id: 'm_e', key: 'E', name: 'Nova de Gelo', desc: 'Finca o cajado e explode em cristais ao redor, congelando e deixando lentos. Contra-ataca chefes brilhando em azul.', icon: 'gelo', cd: 9, cost: 20, unlock: 2, range: 5.2, lock: 0.6, moveMul: 0, tags: ['Contra-ataque', 'Área', 'Controle'], run: protegido(() => e, 'nova', function* (c) {
  const { game: g, me } = c; me.model?.play('nova', { dur: 0.75, fade: 0.05 }); g.fx.ring(me.x, me.z, 5.2, 0x1a5a90, 0.3, 0.06); yield 0.29;
  cristais(g, me.x, me.z, 4.6, 26); g.fx.ring(me.x, me.z, 5.4, GELO, 0.45, 0.35); g.fx.ring(me.x, me.z, 3.2, 0x9ad8f0, 0.3, 0.2); g.fx.decal('ice', me.x, me.z, 5, 3, 0x123a5a);
  faisca(g, me, 0.5, 0xbfeaff, 46, 11, 'spark', 0.25, 3); faisca(g, me, 0.4, 0x8ab8d8, 14, 6, 'smoke', 0.8, 1, 0); sfx(g, 'gelo', me); g.fx.shake(0.4); g.fx.punch(0.35);
  for (const a of bater(c, circ(me, 5.2), { mult: 1.7, stagger: 14, counter: true, color: 0xbfeaff, hitstop: 0.06, status: { id: 'freeze', dur: 1.7 } })) g.status(a, 'slow', 4, 0.45, me);
}) };

const r: SkillDef = { id: 'm_r', key: 'R', name: 'Corrente de Raios', desc: 'Um raio salta entre até seis inimigos, começando no mais próximo da mira.', icon: 'raio', cd: 10, cost: 24, unlock: 4, range: 14, lock: 0.6, moveMul: 0.1, tags: ['Múltiplos alvos'], run: protegido(() => r, 'raio', function* (c) {
  const { game: g, me, aim } = c; me.model?.play('raio', { dur: 0.7, fade: 0.05 }); sfx(g, 'raio', me); g.fx.ring(me.x, me.z, 1.4, 0x2a6ae0, 0.25); yield 0.22;
  const usados = new Set<number>(); let de = { x: me.x + Math.sin(aim.yaw) * 0.6, y: me.y + 1.5, z: me.z + Math.cos(aim.yaw) * 0.6 };
  const perto = (p: P, max: number) => g.foes(me).filter((a) => !usados.has(a.id) && Math.hypot(a.x - p.x, a.z - p.z) < max + a.r && g.col.los(de.x, de.z, a.x, a.z)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
  let alvo = perto(aim, 5) ?? perto(me, 14);
  if (!alvo || Math.hypot(alvo.x - me.x, alvo.z - me.z) > 15) { const fim = em(g, aim, 0.3); relampago(g, de, fim); g.fx.ring(aim.x, aim.z, 1.2, 0x2a6ae0, 0.25); return; }
  for (let i = 0; i < 6 && alvo; i++) {
    usados.add(alvo.id); const p = { x: alvo.x, y: alvo.y + (alvo.model?.height ?? 1.6) * 0.55, z: alvo.z };
    relampago(g, de, p, 0x3a86ff, 1.2 - i * 0.08); g.fx.ring(alvo.x, alvo.z, 1.3, 0x2a6ae0, 0.25, 0.25); g.fx.burst({ ...p, color: 0x9fd8ff, n: 16, speed: 7, size: 0.2, life: 0.3 }); sfx(g, 'raio', alvo); g.fx.shake(0.12);
    g.damage(me, alvo, { mult: esc(c, 1.7 - i * 0.1), stagger: 8, color: 0x9fd8ff, hitstop: i ? 0 : 0.04, knockFrom: me, status: { id: 'slow', dur: 1.2, v: 0.3 } });
    de = p; const ult: Actor = alvo; yield 0.07; alvo = perto(ult, 7.5);
  }
}) };

const f: SkillDef = { id: 'm_f', key: 'F', name: 'Passo da Maré', desc: 'Some numa onda e reaparece na mira. A água estoura onde você chega e empurra os inimigos.', icon: 'teleporte', cd: 12, cost: 18, unlock: 6, range: 9, lock: 0.42, moveMul: 0, tags: ['Mobilidade', 'Área'], run: protegido(() => f, 'passo', function* (c) {
  const { game: g, me, aim } = c; me.model?.play('passo', { dur: 0.5, fade: 0.04 });
  const agua = (p: P, rr: number) => { g.fx.ring(p.x, p.z, rr, AGUA, 0.45, 0.25); g.fx.ring(p.x, p.z, rr * 0.6, 0x8fd8e8, 0.35, 0.15); g.fx.decal('water', p.x, p.z, rr * 0.8, 2.2, 0x0e3450); faisca(g, p, 0.3, 0x9fe4ff, 30, rr * 1.6, 'glow', 0.24, 8, 18); g.fx.pillar(p.x, p.z, 0.55, 3, AGUA, 0.3); sfx(g, 'agua', p); };
  // para antes da primeira parede no caminho
  const dx = aim.x - me.x, dz = aim.z - me.z, L = Math.hypot(dx, dz) || 1, k = g.col.ray(me.x, me.z, aim.x, aim.z); let d = Math.min(9, L * k - (k < 1 ? me.r + 0.3 : 0)); let dest: P = { x: me.x, z: me.z };
  for (; d > 0.3; d -= 0.6) { const x = me.x + (dx / L) * d, z = me.z + (dz / L) * d, p = g.col.free(x, z, me.r) ? { x, z } : g.col.nearestFree(x, z, me.r, 1.4); if (p && g.col.los(me.x, me.z, p.x, p.z) && Math.hypot(p.x - me.x, p.z - me.z) <= 9.05) { dest = p; break; } }
  g.status(me, 'invuln', 0.35, 0, me); agua(me, 1.8); yield 0.07;
  g.fx.beam(em(g, me, 1), em(g, dest, 1), 0x2a90c0, 0.3, 0.28); me.x = dest.x; me.z = dest.z; me.y = g.height(me.x, me.z); g.save.pos.x = me.x; g.save.pos.z = me.z;
  agua(me, 3.4); g.fx.shake(0.25); g.fx.punch(0.2);
  bater(c, circ(me, 3.4), { mult: 1.4, knock: 8, stagger: 8, color: 0x9fe4ff, status: { id: 'slow', dur: 2, v: 0.35 } });
}) };

const z: SkillDef = { id: 'm_z', key: 'Z', name: 'Barreira de Azulejo', desc: 'Azulejos de luz giram ao seu redor: escudo proporcional à vida, regeneração e corte em quem chegar perto.', icon: 'escudo', cd: 20, cost: 28, unlock: 8, range: 2.5, lock: 0.55, moveMul: 0.3, tags: ['Defesa', 'Cura'], run: protegido(() => z, 'barreira', function* (c) {
  const { game: g, me } = c; me.model?.play('barreira', { dur: 0.85, fade: 0.05 }); yield 0.2;
  const bonus = 1 + 0.12 * (c.level - 1); g.status(me, 'shield', 8, me.hpMax * 0.3 * bonus, me); g.status(me, 'regen', 8, 0.012 * bonus, me);
  const vivo = () => !me.dead && me.statuses.some((s) => s.id === 'shield' && s.v > 0);
  azulejos(g, () => ({ x: me.x, y: me.y + me.lift, z: me.z }), 8, vivo); g.fx.ring(me.x, me.z, 2.6, RUNA, 0.45, 0.2); g.fx.ring(me.x, me.z, 1.7, OURO, 0.35, 0.15); g.fx.decal('rune', me.x, me.z, 2, 1.2, 0x08344a); faisca(g, me, 0.3, CLARO, 24, 2, 'ember', 0.2, 6, -2); sfx(g, 'sino', me);
  g.run((function* () { // azulejos cortam quem encosta
    for (let t = 0; t < 8 && vivo(); t += 0.5) { const hit = bater(c, circ(me, 2.3), { mult: t === 0 ? 0.9 : 0.3, knock: t === 0 ? 7 : 2.5, stagger: 3, color: CLARO }); for (const a of hit) g.fx.burst({ x: a.x, y: a.y + 1, z: a.z, color: CLARO, n: 8, speed: 5, size: 0.18, life: 0.3 }); yield 0.5; }
  })(), null);
}) };

const x: SkillDef = { id: 'm_x', key: 'X', name: 'Chuva de Estrelas', desc: 'Chama uma chuva de meteoros sobre a área marcada. Cada impacto queima.', icon: 'meteoro', cd: 15, cost: 32, unlock: 11, range: 14, lock: 0.8, moveMul: 0, tags: ['Área', 'Quebra'], run: protegido(() => x, 'chuva', function* (c) {
  const { game: g, me, aim } = c, alvo = { x: aim.x, z: aim.z }; me.model?.play('chuva', { dur: 1.0, fade: 0.05 }); sfx(g, 'fogo', me); g.fx.pillar(me.x, me.z, 0.25, 9, 0x903008, 0.5);
  g.telegraph(circ(alvo, 5.2), 0.55, undefined, { owner: me, color: 0xc05a10 }); g.fx.decal('rune', alvo.x, alvo.z, 5.2, 2.4, 0x8a3808); yield 0.35;
  g.run((function* () {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996, d = i === 0 ? 0 : 1 + 2.8 * Math.sqrt(i / 9) + g.rand() * 0.5, p = { x: alvo.x + Math.sin(a) * d, z: alvo.z + Math.cos(a) * d };
      meteoro(g, p.x, p.z, 0.42, 8, 0.42);
      g.after(0.42, () => { g.fx.ring(p.x, p.z, 2.3, FOGO, 0.35, 0.3); g.fx.decal('scorch', p.x, p.z, 1.7, 3); g.fx.pillar(p.x, p.z, 0.4, 2.6, 0x903008, 0.25); faisca(g, p, 0.3, 0xff7a18, 18, 6, 'ember', 0.32, 7, 6); faisca(g, p, 0.3, 0x5a3a2a, 8, 5, 'rock', 0.2, 6, 16); sfx(g, i % 2 ? 'impacto' : 'explosao', p); g.fx.shake(0.22);
        bater(c, circ(p, 2.3), { mult: 0.75, knock: 1.5, stagger: 6, color: 0xff9a40, status: { id: 'burn', dur: 3, v: 0.12 } }); });
      yield 0.14;
    }
  })(), null);
  yield 0.45;
}) };

const cc: SkillDef = { id: 'm_c', key: 'C', name: 'Olho do Abismo', desc: 'Abre uma singularidade que arrasta os inimigos para o centro e depois explode. Quebra muito a barra dos chefes.', icon: 'arcano', cd: 18, cost: 34, unlock: 14, range: 13, lock: 0.7, moveMul: 0, tags: ['Puxar', 'Quebra', 'Área'], run: protegido(() => cc, 'singular', function* (c) {
  const { game: g, me, aim } = c; me.model?.play('singular', { dur: 0.85, fade: 0.05 }); sfx(g, 'portal', me); yield 0.35;
  const t0 = g.col.ray(me.x, me.z, aim.x, aim.z), p = { x: me.x + (aim.x - me.x) * Math.max(0, t0 - 0.04), z: me.z + (aim.z - me.z) * Math.max(0, t0 - 0.04) };
  g.run((function* () {
    vazio(g, p.x, p.z, 2.0); sombra(g, p.x, p.z, 3.6, 2.2, 0.62); g.telegraph(circ(p, 5.5), 1.9, undefined, { color: ROXO }); sfx(g, 'arcano', p);
    for (let i = 0; i < 38; i++) {
      for (const a of g.foes(me)) { if (!leve(a)) continue; const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz); if (d > 7 || d < 0.6) continue; const s = Math.min(d - 0.6, 0.05 * (1.6 + (7 - d) * 0.5)); g.col.move(a, (dx / d) * s, (dz / d) * s, a.r); }
      if (i % 6 === 0) { g.fx.ring(p.x, p.z, 5.5 - (i % 12) * 0.2, i % 12 ? RUNA : ROXO, 0.3, 0.05); bater(c, circ(p, 5.5), { mult: 0.28, stagger: 4, color: 0xc89aff }); }
      if (i % 2 === 0) { const a = i * 0.9, rr = 4; g.fx.beam(em(g, { x: p.x + Math.sin(a) * rr, z: p.z + Math.cos(a) * rr }, 0.3), em(g, p, 1.6), i % 4 ? RUNA : ROXO, 0.05, 0.2); }
      yield 0.05;
    }
    g.fx.ring(p.x, p.z, 6.5, ROXO, 0.5, 0.3); g.fx.ring(p.x, p.z, 4, CLARO, 0.35, 0.2); g.fx.pillar(p.x, p.z, 1.1, 8, ROXO, 0.5); g.fx.decal('crack', p.x, p.z, 4, 3, ROXO);
    faisca(g, p, 1.6, 0xb070ff, 60, 13, 'spark', 0.3, 5); faisca(g, p, 1.2, CLARO, 30, 8, 'glow', 0.3, 6); sfx(g, 'explosao', p); g.fx.shake(0.65); g.fx.punch(0.6);
    bater(c, circ(p, 5.5), { mult: 3, knock: 7, stagger: 40, color: 0xc89aff, hitstop: 0.075 });
  })(), null);
  yield 0.35;
}) };

const v: SkillDef = { id: 'm_v', key: 'V', name: 'Eclipse da Baía', desc: 'DESPERTAR. O céu escurece sobre a baía e uma estrela inteira cai na mira, rachando o chão. Você fica invulnerável.', icon: 'sol', cd: 90, cost: 40, unlock: 18, range: 13, lock: 2.5, moveMul: 0, tags: ['Despertar', 'Área', 'Quebra'], run: protegido(() => v, 'eclipse', function* (c) {
  const { game: g, me, aim } = c, p = { x: aim.x, z: aim.z }; g.status(me, 'invuln', 2.8, 0, me); me.model?.play('eclipse', { dur: 2.6, fade: 0.06 }); sfx(g, 'sino', me); g.fx.decal('rune', me.x, me.z, 3.2, 2.6, 0x083048);
  sombra(g, p.x, p.z, 15, 3.1, 0.55); sombra(g, me.x, me.z, 3, 2.6, 0.3);
  g.fx.pillar(me.x, me.z, 0.45, 18, RUNA, 1.3); g.fx.pillar(me.x, me.z, 1.3, 18, 0x0a3050, 1.3);
  solNegro(g, p.x, g.height(p.x, p.z) + 4.5, p.z - 3.5, 2.0);
  for (let i = 0; i < 8; i++) { g.fx.ring(me.x, me.z, 4 - i * 0.3, i % 2 ? RUNA : OURO, 0.3, 0.1); faisca(g, me, 0.2, i % 2 ? CLARO : 0xffc050, 10, 1.5, 'ember', 0.22, 8, -3); yield 0.1; }
  g.telegraph(circ(p, 9), 1.0, undefined, { color: 0xc06a10 }); sfx(g, 'rugido', p);
  meteoro(g, p.x, p.z, 1.8, 13, 1.0, true); yield 0.7;
  g.fx.pillar(p.x, p.z, 0.5, 20, OURO, 0.4); yield 0.3;
  fendas(g, p.x, p.z, 9.5, 4); g.fx.decal('scorch', p.x, p.z, 7, 5); g.fx.ring(p.x, p.z, 11, OURO, 0.7, 0.14); g.fx.ring(p.x, p.z, 7, FOGO, 0.5, 0.35); g.fx.pillar(p.x, p.z, 2, 22, 0xa04a08, 0.8); g.fx.pillar(p.x, p.z, 0.7, 26, 0xffd890, 0.6);
  faisca(g, p, 1, 0xff7a18, 90, 17, 'ember', 0.5, 12, 7); faisca(g, p, 1, 0xffd060, 60, 22, 'spark', 0.35, 8); faisca(g, p, 0.5, 0x4a3028, 40, 9, 'rock', 0.35, 13, 18); faisca(g, p, 0.6, 0x2a1c18, 24, 8, 'smoke', 1.7, 4, -1);
  sfx(g, 'explosao', p); sfx(g, 'quebra', p); g.fx.shake(1); g.fx.punch(1);
  bater(c, circ(p, 9), { mult: 10, knock: 10, stagger: 60, color: 0xffb040, hitstop: 0.08, status: { id: 'burn', dur: 4, v: 0.2 } });
  for (let i = 0; i < 2; i++) { yield 0.25; g.fx.ring(p.x, p.z, 10 + i, i ? RUNA : ROXO, 0.6, 0.12); faisca(g, p, 0.4, i ? CLARO : 0xb070ff, 30, 12, 'spark', 0.25, 4); sfx(g, 'impacto', p); g.fx.shake(0.4); bater(c, circ(p, 9), { mult: 2, stagger: 15, color: 0xc89aff }); }
}) };

export const hero: HeroDef = { id: 'mago', name: 'Mago', title: 'Guardião das Marés', desc: 'Túnica azul de lua e estrelas, chapéu pontudo e um cajado que ninguém mais acende. Ataca de longe com fogo, gelo, raio e maré; é frágil, mas ninguém controla o campo como ele.', color: 0x46d5ff,
  base: { hp: 170, mp: 140, atk: 23, def: 7, speed: 6.0, crit: 0.14 }, resource: 'Mana', model: modeloMago, skills: [atk, q, e, r, f, z, x, cc, v] };
