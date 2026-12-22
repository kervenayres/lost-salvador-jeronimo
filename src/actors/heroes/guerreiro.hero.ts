/** Classe GUERREIRO: espada e escudo, combo pesado, controle de grupo e o Despertar "Fúria de Dois de Julho". */
import * as THREE from 'three';
import type { Actor, HeroDef, HitOpts, Script, SkillCtx, SkillDef } from '../../core/types';
import type { Game } from '../../game/game';
import { Kit } from '../../world/kit';
import { modeloGuerreiro } from './guerreiro_modelo';

const OURO = 0xffb52e, RUNA = 0x46d5ff, FOGO = 0xc2410c, PEDRA = 0xb89a78;
type P = { x: number; z: number };
const frente = (yaw: number, d: number, lado = 0) => ({ x: Math.sin(yaw) * d + Math.cos(yaw) * lado, z: Math.cos(yaw) * d - Math.sin(yaw) * lado });
const no = (me: P, yaw: number, d: number, lado = 0) => { const f = frente(yaw, d, lado); return { x: me.x + f.x, z: me.z + f.z }; };
const esc = (c: SkillCtx, mult: number) => mult * (1 + 0.12 * (c.level - 1));
const sfx = (g: Game, id: string, a: P) => g.bus.emit('sfx', { id, x: a.x, z: a.z });
const bater = (c: SkillCtx, shape: Parameters<Game['hit']>[1], o: HitOpts) => c.game.hit(c.me, shape, { ...o, mult: esc(c, o.mult) });

/** Roda o roteiro fora do cancelamento automático, para sempre limpar (altura, pose) se houver esquiva ou morte. */
function protegido(skill: () => SkillDef, anims: string[], body: (c: SkillCtx) => Script) {
  return function* (c: SkillCtx): Script {
    const g = c.game, me = c.me, s = skill();
    g.run((function* () {
      const it = body(c);
      for (;;) {
        if (me.dead || g.player.dashT > 0 || (g.player.current && g.player.current !== s)) break;
        const r = it.next(); if (r.done) return; yield r.value as number;
      }
      me.lift = 0; const m = me.model as any; if (m && anims.includes(m.playing)) m.stop(0.1);
    })(), null);
  };
}
/** desloca o herói `dist` m na direção yaw em `dur` s */
function* avanco(g: Game, me: Actor, yaw: number, dist: number, dur: number): Script { const n = Math.max(1, Math.round(dur * 60)), f = frente(yaw, dist / n); for (let i = 0; i < n; i++) { g.col.move(me, f.x, f.z, me.r); yield dur / n; } }
const leve = (a: Actor) => a.kind !== 'boss' && (a.def_ as any)?.tier !== 'elite';
/** arremessa para o alto (sem prender: sempre volta a 0) */
function lancar(g: Game, alvos: Actor[], h: number, dur = 0.55) { for (const a of alvos) if (leve(a)) g.run((function* () { for (let t = 0; t < dur && !a.dead; t += 1 / 60) { a.lift = Math.sin((t / dur) * Math.PI) * h; yield 1 / 60; } a.lift = 0; })(), null); }
/** arrasta inimigos leves até perto de um ponto */
function puxar(g: Game, alvos: Actor[], para: () => P, parar: number, dur = 0.22) { g.run((function* () { const n = Math.round(dur * 60); for (let i = 0; i < n; i++) { const p = para(); for (const a of alvos) { if (a.dead || !leve(a)) continue; const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz); if (d <= parar) continue; const s = (d - parar) / (n - i); g.col.move(a, (dx / d) * s, (dz / d) * s, a.r); } yield 1 / 60; } })(), null); }
function poeira(g: Game, x: number, z: number, n: number, speed: number, color = PEDRA) { const y = g.height(x, z) + 0.2; g.fx.burst({ x, y, z, color: 0x8a7a68, n, speed, up: 2, size: 0.55, life: 0.55, grav: 1, kind: 'smoke' }); g.fx.burst({ x, y, z, color, n, speed: speed * 1.2, up: 6, size: 0.2, life: 0.6, grav: 16, kind: 'rock' }); }
/** rastro da lâmina: dois arcos sobrepostos (ouro por fora, runa por dentro) */
function arco(g: Game, me: Actor, yaw: number, r: number, ang: number, dir: 1 | -1 = 1, tilt = 0, cor = OURO) { const y = g.height(me.x, me.z) + me.lift + 1.05; g.fx.slash({ x: me.x, y, z: me.z, yaw, r, arc: ang, color: cor, dur: 0.22, dir, tilt, width: 0.2 }); g.fx.slash({ x: me.x, y: y + 0.06, z: me.z, yaw, r: r * 0.86, arc: ang * 0.85, color: RUNA, dur: 0.16, dir, tilt, width: 0.1 }); }
function impacto(g: Game, x: number, z: number, r: number, forte = 1) { g.fx.ring(x, z, r, OURO, 0.4, 0.22); g.fx.ring(x, z, r * 0.6, 0x9a6a20, 0.25, 0.14); g.fx.decal('crack', x, z, r * 0.85, 2.5); poeira(g, x, z, Math.round(14 * forte), 6 * forte); g.fx.light(x, g.height(x, z) + 1, z, OURO, 30 * forte, 0.25); sfx(g, 'pesado', { x, z }); }

/** gradil dourado que aparece na Muralha */
function gradil(g: Game, me: Actor, yaw: number) {
  const k = new Kit(), o = { metal: 0.6, rough: 0.3, glow: 0.45 };
  for (let i = -4; i <= 4; i++) { const x = i * 0.26, h = 1.75 - i * i * 0.035, z = -i * i * 0.028; k.cyl(0.028, 0.028, h, '#e8b84a', [x, 0, z], { seg: 5, ...o }); k.cyl(0.07, 0.001, 0.2, '#ffe09a', [x, h, z], { seg: 4, ...o }); }
  for (const y of [0.35, 1.25]) for (let i = -4; i < 4; i++) { const x = (i + 0.5) * 0.26, z = -((i * i + (i + 1) ** 2) / 2) * 0.028; k.box(0.27, 0.05, 0.05, '#46d5ff', [x, y, z], { glow: 0.9 }, [0, Math.atan((2 * i + 1) * 0.028 / 0.26), 0]); }
  for (const x of [-0.52, 0, 0.52]) k.geo(new THREE.TorusGeometry(0.19, 0.028, 5, 14), '#ffd36a', { p: [x, 0.8, -x * x * 0.4] }, o);
  const m = k.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#c8861e', emissiveIntensity: 0.55, transparent: true, metalness: 0.5, roughness: 0.35 }), false), f = frente(yaw, 1.15), y = g.height(me.x, me.z);
  m.rotation.y = yaw; g.fx.object(m, 0.75, (t) => { const push = t < 0.35 ? 0 : Math.min(1, (t - 0.35) / 0.15), d = frente(yaw, push * 0.7); m.position.set(me.x + f.x + d.x, y - 0.6 * Math.max(0, 1 - t * 8), me.z + f.z + d.z); m.scale.setScalar(0.6 + 0.4 * Math.min(1, t * 7)); (m.material as THREE.MeshStandardMaterial).opacity = Math.min(1, (1 - t) * 3); });
}
/** espinho de rocha que brota e afunda */
function rocha(g: Game, x: number, z: number, s: number) {
  const k = new Kit(); for (let i = 0; i < 4; i++) { const a = i * 1.9 + x, r = i ? 0.45 * s : 0, h = s * (i ? 0.8 : 1.6); k.cyl(0.3 * s, 0.02, h, i % 2 ? '#7a6654' : '#9b8468', [Math.cos(a) * r, -0.1, Math.sin(a) * r], { seg: 5, flat: true, rough: 0.95, jitter: 0.2 }, [Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35]); k.box(0.05 * s, h * 0.5, 0.05 * s, '#46d5ff', [Math.cos(a) * r * 1.2, 0, Math.sin(a) * r * 1.2], { glow: 1 }, [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]); }
  const m = k.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })), y = g.height(x, z);
  g.fx.object(m, 1.0, (t) => { m.position.set(x, y, z); m.scale.set(1, t < 0.12 ? t / 0.12 : t > 0.65 ? Math.max(0.01, 1 - (t - 0.65) / 0.35) : 1, 1); });
}

const combo: SkillDef = { id: 'g_atk', key: 'RMB', name: 'Lâmina do Recôncavo', desc: 'Combo de três golpes: corte, revés e um salto curto com pancada que racha o chão.', icon: 'espada', cd: 0.5, cost: 0, unlock: 1, range: 3.4, lock: 0.46, moveMul: 0.25, *run(c) {
  const { game: g, me, aim } = c, i = g.player.combo % 3;
  if (i < 2) {
    me.model?.play(i ? 'a2' : 'a1', { dur: 0.5, fade: 0.09 }); yield 0.15; sfx(g, 'corte', me); g.run(avanco(g, me, aim.yaw, 0.35, 0.08), me); yield 0.04;
    arco(g, me, aim.yaw, 3.2, 2.7, i ? -1 : 1, i ? 0.18 : -0.08);
    if (bater(c, { kind: 'cone', x: me.x, z: me.z, yaw: aim.yaw, r: 3.2, angle: 2.5 }, { mult: 0.9, knock: 2.5, hitstop: 0.035 }).length) g.fx.shake(0.12);
  } else {
    g.player.lockT += 0.2; g.player.cds.g_atk += 0.18; me.model?.play('a3', { dur: 0.66, fade: 0.09 }); yield 0.2; g.run(avanco(g, me, aim.yaw, 0.6, 0.1), me); yield 0.09;
    const p = no(me, aim.yaw, 2); sfx(g, 'corte', me); impacto(g, p.x, p.z, 2.3); g.fx.shake(0.35); g.fx.punch(0.35);
    bater(c, { kind: 'circle', x: p.x, z: p.z, r: 2.3 }, { mult: 1.5, knock: 5, stagger: 8, hitstop: 0.065, color: OURO });
  }
} };

const q: SkillDef = { id: 'g_q', key: 'Q', name: 'Corte do Farol', desc: 'Investida curta seguida de um corte amplo que varre tudo à frente como o facho do farol.', icon: 'corte', cd: 6, cost: 10, unlock: 1, range: 5, lock: 0.55, moveMul: 0, tags: ['Mobilidade', 'Área'], run: protegido(() => q, ['q'], function* (c) {
  const { game: g, me, aim } = c; me.model?.play('q', { dur: 0.62, fade: 0.05 }); yield 0.12; sfx(g, 'passo', me); g.fx.dash(me, Math.sin(aim.yaw), Math.cos(aim.yaw)); yield* avanco(g, me, aim.yaw, Math.min(3, Math.max(1, aim.dist - 1.6)), 0.15);
  sfx(g, 'corte', me); arco(g, me, aim.yaw, 4.3, 3.1, 1, -0.06, OURO); const y = g.height(me.x, me.z); for (let i = -2; i <= 2; i++) g.fx.beam({ x: me.x, y: y + 0.9, z: me.z }, { ...no(me, aim.yaw + i * 0.45, 4.6), y: y + 0.9 }, 0x806018, 0.03, 0.18);
  if (bater(c, { kind: 'cone', x: me.x, z: me.z, yaw: aim.yaw, r: 4.3, angle: 2.4 }, { mult: 2.2, knock: 6, stagger: 10, hitstop: 0.06, color: OURO }).length) g.fx.shake(0.3); g.fx.punch(0.25); poeira(g, me.x, me.z, 8, 4);
}) };

const e: SkillDef = { id: 'g_e', key: 'E', name: 'Muralha do Forte', desc: 'Ergue o escudo e um gradil de luz, ganha proteção e explode numa escudada que contra-ataca chefes brilhando em azul.', icon: 'escudo', cd: 10, cost: 15, unlock: 2, range: 4, lock: 0.75, moveMul: 0.15, tags: ['Contra-ataque', 'Defesa'], run: protegido(() => e, ['muralha'], function* (c) {
  const { game: g, me, aim } = c; me.model?.play('muralha', { dur: 0.85, fade: 0.05 }); g.status(me, 'shield', 5, me.hpMax * 0.18, me); g.status(me, 'armor', 1, 0.4, me); gradil(g, me, aim.yaw); sfx(g, 'sino', me); g.fx.ring(me.x, me.z, 1.6, RUNA, 0.35);
  yield 0.3; yield* avanco(g, me, aim.yaw, 1.2, 0.09);
  const p = no(me, aim.yaw, 1.8); g.fx.ring(p.x, p.z, 2.4, 0x2060a0, 0.35); g.fx.burst({ x: p.x, y: g.height(p.x, p.z) + 1, z: p.z, color: OURO, n: 24, speed: 9, life: 0.35, kind: 'spark' }); poeira(g, p.x, p.z, 8, 5); sfx(g, 'impacto', p);
  if (bater(c, { kind: 'cone', x: me.x, z: me.z, yaw: aim.yaw, r: 3.6, angle: 2.2 }, { mult: 1.6, knock: 11, stagger: 14, counter: true, hitstop: 0.07, status: { id: 'stun', dur: 0.8 } }).length) { g.fx.shake(0.4); g.fx.punch(0.4); }
}) };

const r: SkillDef = { id: 'g_r', key: 'R', name: 'Redemoinho de Iemanjá', desc: '', icon: 'giro', cd: 10, cost: 25, unlock: 4, range: 3.5, lock: 1.6, moveMul: 0.75, tags: ['Área', 'Mobilidade'], run: protegido(() => r, ['redemoinho'], function* (c) {
  const { game: g, me } = c; me.model?.play('redemoinho', { dur: 0.375, loop: true, fade: 0.06 });
  for (let i = 0; i < 8; i++) {
    const yaw = me.yaw + i * 2.4; arco(g, me, yaw, 3.4, 4.6, 1, 0, i % 2 ? OURO : 0x7fdcff); if (i % 2 === 0) { sfx(g, 'corte', me); g.fx.ring(me.x, me.z, 3.5, RUNA, 0.3, 0.1); poeira(g, me.x, me.z, 5, 6); }
    const hit = bater(c, { kind: 'circle', x: me.x, z: me.z, r: 3.4 }, { mult: i === 7 ? 0.8 : 0.4, knock: i === 7 ? 7 : 0, stagger: 3, hitstop: i === 7 ? 0.06 : 0 }); puxar(g, hit, () => me, 1.8, 0.12); if (hit.length) g.fx.shake(0.08);
    yield 0.1875;
  }
  me.model?.stop(0.08);
}) };
r.name = 'Redemoinho da Baía'; r.desc = 'Gira com a espada aberta por um segundo e meio, puxando os inimigos para o fio. Dá para andar enquanto gira.';

const f: SkillDef = { id: 'g_f', key: 'F', name: 'Salto da Ladeira', desc: 'Salta até a mira e desaba com a espada, atordoando quem estiver embaixo.', icon: 'salto', cd: 12, cost: 20, unlock: 6, range: 9, lock: 0.9, moveMul: 0, tags: ['Mobilidade', 'Atordoar', 'Área'], run: protegido(() => f, ['salto'], function* (c) {
  const { game: g, me, aim } = c; me.model?.play('salto', { dur: 0.95, fade: 0.05 }); g.telegraph({ kind: 'circle', x: aim.x, z: aim.z, r: 3.4 }, 0.6, undefined, { owner: me, color: OURO } as any); yield 0.14;
  poeira(g, me.x, me.z, 10, 5); sfx(g, 'esquiva', me); const n = 27, sx = (aim.x - me.x) / n, sz = (aim.z - me.z) / n;
  for (let i = 1; i <= n; i++) { g.col.move(me, sx, sz, me.r); me.lift = Math.sin((i / n) ** 0.85 * Math.PI) * 3.6; yield 0.45 / n; }
  me.lift = 0; impacto(g, me.x, me.z, 3.6, 1.6); g.fx.pillar(me.x, me.z, 0.25, 6, 0x8a6a20, 0.3); g.fx.shake(0.65); g.fx.punch(0.6);
  lancar(g, bater(c, { kind: 'circle', x: me.x, z: me.z, r: 3.6 }, { mult: 2.6, knock: 4, stagger: 18, hitstop: 0.075, status: { id: 'stun', dur: 1.6 }, color: OURO }), 0.8, 0.4);
}) };

const z: SkillDef = { id: 'g_z', key: 'Z', name: 'Grito de Guerra', desc: 'Um brado que arrasta os inimigos para perto e aumenta seu poder e sua armadura por 8 segundos.', icon: 'grito', cd: 20, cost: 20, unlock: 8, range: 9, lock: 0.7, moveMul: 0, tags: ['Buff', 'Puxar'], run: protegido(() => z, ['grito'], function* (c) {
  const { game: g, me } = c; me.model?.play('grito', { dur: 0.95 }); yield 0.33;
  sfx(g, 'grito_guerra', me); g.status(me, 'power', 8, 0.25 + 0.02 * (c.level - 1), me); g.status(me, 'armor', 8, 0.3, me);
  for (let i = 0; i < 3; i++) g.fx.ring(me.x, me.z, 9 - i * 2.5, i % 2 ? OURO : 0x902008, 0.5, 0.06); g.fx.pillar(me.x, me.z, 0.3, 8, 0x8a3008, 0.6); g.fx.burst({ x: me.x, y: me.y + 1, z: me.z, color: FOGO, n: 40, speed: 4, up: 6, grav: -2, life: 0.9, kind: 'ember' }); g.fx.shake(0.4); g.fx.punch(0.5);
  puxar(g, bater(c, { kind: 'circle', x: me.x, z: me.z, r: 9 }, { mult: 0.4, stagger: 6, status: { id: 'slow', dur: 2, v: 0.4 } }), () => me, 2, 0.3);
}) };

const x: SkillDef = { id: 'g_x', key: 'X', name: 'Fenda de Pedra', desc: 'Crava a espada e abre uma onda de rocha em linha que lança os inimigos. Quebra muito a barra dos chefes.', icon: 'terra', cd: 14, cost: 30, unlock: 11, range: 12, lock: 0.85, moveMul: 0, tags: ['Área', 'Quebra'], run: protegido(() => x, ['fenda'], function* (c) {
  const { game: g, me, aim } = c; me.model?.play('fenda', { dur: 1.0, fade: 0.05 }); g.telegraph({ kind: 'rect', x: me.x, z: me.z, yaw: aim.yaw, len: 12, wid: 3.2 }, 0.45, undefined, { owner: me, color: OURO } as any); yield 0.48;
  const o = { x: me.x, z: me.z }, p0 = no(o, aim.yaw, 1.4); impacto(g, p0.x, p0.z, 2, 1.2); g.fx.shake(0.6); g.fx.punch(0.5); const ja = new Set<number>();
  g.run((function* () { // a onda segue mesmo se o herói esquivar
    for (let i = 0; i < 7; i++) {
      const d = 1.8 + i * 1.65, p = no(o, aim.yaw, d); rocha(g, p.x, p.z, 0.75 + i * 0.11); poeira(g, p.x, p.z, 8, 5); g.fx.decal('crack', p.x, p.z, 1.6, 2.5); sfx(g, i % 2 ? 'quebra' : 'impacto', p); g.fx.shake(0.18);
      const novos = g.foes(me).filter((a) => !ja.has(a.id) && g.inShape({ kind: 'circle', x: p.x, z: p.z, r: 1.8 }, a.x, a.z, a.r)); for (const a of novos) { ja.add(a.id); g.damage(me, a, { mult: esc(c, 3), knockFrom: o, knock: 2, stagger: 40, hitstop: 0.06, status: { id: 'stun', dur: 1 }, color: OURO }); } lancar(g, novos, 2.2, 0.7);
      yield 0.06;
    }
  })(), null);
}) };

const cc: SkillDef = { id: 'g_c', key: 'C', name: 'Corrente do Cais', desc: 'Lança uma corrente de âncora que arrasta o alvo até você e emenda um golpe devastador.', icon: 'corrente', cd: 16, cost: 25, unlock: 14, range: 11, lock: 0.9, moveMul: 0, tags: ['Puxar', 'Atordoar'], run: protegido(() => cc, ['corrente'], function* (c) {
  const { game: g, me, aim } = c; me.model?.play('corrente', { dur: 1.0, fade: 0.05 }); yield 0.22;
  const linha = { kind: 'rect' as const, x: me.x, z: me.z, yaw: aim.yaw, len: 11, wid: 2.6 };
  const alvo = g.foes(me).filter((a) => g.inShape(linha, a.x, a.z, a.r)).sort((a, b) => Math.hypot(a.x - aim.x, a.z - aim.z) - Math.hypot(b.x - aim.x, b.z - aim.z))[0];
  const ponto = () => (alvo ? { x: alvo.x, z: alvo.z } : no(me, aim.yaw, 10));
  const elos = new THREE.Group(), geo = new THREE.TorusGeometry(0.13, 0.038, 5, 10), mat = new THREE.MeshStandardMaterial({ color: '#8f9ab0', metalness: 0.6, roughness: 0.35, emissive: '#1d6a88', emissiveIntensity: 0.8 });
  for (let i = 0; i < 40; i++) elos.add(new THREE.Mesh(geo, mat));
  const hand = new THREE.Vector3(), end = new THREE.Vector3(), dir = new THREE.Vector3();
  g.fx.object(elos, 0.42, (t) => { me.model?.anchor('handL', hand); const p = ponto(); end.set(p.x, g.height(p.x, p.z) + 1, p.z); const ext = t < 0.25 ? t / 0.25 : 1; dir.subVectors(end, hand).multiplyScalar(ext); const L = dir.length(); elos.children.forEach((q, i) => { const k = i * 0.22; q.visible = k <= L; q.position.copy(hand).addScaledVector(dir, L ? k / L : 0); q.lookAt(end); q.rotateY(Math.PI / 2); if (i % 2) q.rotateX(Math.PI / 2); }); });
  sfx(g, 'flecha', me); yield 0.1;
  if (alvo) { g.damage(me, alvo, { mult: esc(c, 0.7), stagger: 8, status: { id: 'stun', dur: 1.4 }, color: RUNA }); sfx(g, 'sino', alvo);
    if (leve(alvo)) puxar(g, [alvo], () => me, 1.6, 0.2); else { const d = Math.hypot(alvo.x - me.x, alvo.z - me.z); g.run(avanco(g, me, Math.atan2(alvo.x - me.x, alvo.z - me.z), Math.max(0, d - alvo.r - 1.6), 0.2), me); } }
  yield 0.32; const yaw = alvo && !alvo.dead ? Math.atan2(alvo.x - me.x, alvo.z - me.z) : aim.yaw; me.yaw = yaw; const p = no(me, yaw, 1.9);
  impacto(g, p.x, p.z, 2.5, 1.3); arco(g, me, yaw, 3.6, 2.4, 1, 0.5); g.fx.shake(0.5); g.fx.punch(0.45);
  bater(c, { kind: 'circle', x: p.x, z: p.z, r: 2.5 }, { mult: 2.6, knock: 6, stagger: 20, hitstop: 0.075, color: OURO });
}) };

const v: SkillDef = { id: 'g_v', key: 'V', name: 'Fúria de Dois de Julho', desc: 'DESPERTAR. Invoca a chama da independência: quatro golpes gigantes e uma explosão dourada. Você fica invulnerável.', icon: 'explosao', cd: 90, cost: 35, unlock: 18, range: 8, lock: 3.2, moveMul: 0, tags: ['Despertar', 'Área', 'Quebra'], run: protegido(() => v, ['furia', 'a1', 'a2', 'redemoinho', 'ergue', 'salto'], function* (c) {
  const { game: g, me, aim } = c, yaw = aim.yaw; g.status(me, 'invuln', 3.3, 0, me); me.model?.play('furia', { dur: 0.75 }); sfx(g, 'rugido', me); g.fx.decal('rune', me.x, me.z, 4, 3, OURO);
  for (let i = 0; i < 6; i++) { g.fx.ring(me.x, me.z, 5 - i * 0.6, i % 2 ? OURO : 0x9a6a20, 0.3, 0.1); g.fx.burst({ x: me.x, y: me.y + 0.2, z: me.z, color: i % 2 ? OURO : FOGO, n: 18, speed: 3, up: 9, grav: -3, life: 0.8, kind: 'ember' }); g.fx.shake(0.15 + i * 0.05); yield 0.1; }
  g.fx.pillar(me.x, me.z, 0.5, 16, OURO, 0.7); g.fx.punch(1); sfx(g, 'grito_guerra', me);
  const onda = (mult: number, r: number, ang: number, dir: 1 | -1, anim: string) => {
    g.run(avanco(g, me, yaw, 0.8, 0.1), null); arco(g, me, yaw, r, ang, dir, dir * 0.12, OURO); arco(g, me, yaw, r * 0.7, ang, dir, dir * 0.3, FOGO); sfx(g, 'corte', me); sfx(g, 'fogo', me);
    for (let i = -2; i <= 2; i++) { const p = no(me, yaw + i * 0.45, r * 0.75); g.fx.burst({ x: p.x, y: g.height(p.x, p.z) + 0.3, z: p.z, color: FOGO, n: 9, speed: 3, up: 7, grav: -1, life: 0.6, kind: 'ember' }); }
    bater(c, { kind: 'cone', x: me.x, z: me.z, yaw, r, angle: ang }, { mult, knock: 2, stagger: 14, hitstop: 0.06, color: OURO }); g.fx.shake(0.4); g.fx.punch(0.35); void anim;
  };
  me.model?.play('a1', { dur: 0.36, fade: 0.05 }); yield 0.15; onda(1.5, 6, 3, 1, 'a1'); yield 0.2;
  me.model?.play('a2', { dur: 0.36, fade: 0.05 }); yield 0.15; onda(1.5, 6.5, 3, -1, 'a2'); yield 0.2;
  me.model?.play('redemoinho', { dur: 0.3, loop: true, fade: 0.04 }); for (let i = 0; i < 2; i++) { yield 0.15; arco(g, me, yaw + i * 3, 6, 5.5, 1, 0, i ? OURO : FOGO); g.fx.ring(me.x, me.z, 6.5, OURO, 0.35, 0.16); poeira(g, me.x, me.z, 16, 9); sfx(g, 'corte', me); puxar(g, bater(c, { kind: 'circle', x: me.x, z: me.z, r: 7 }, { mult: 2, stagger: 14, hitstop: 0.05, color: OURO }), () => no(me, yaw, 3), 0.8, 0.15); g.fx.shake(0.4); yield 0.15; }
  me.model?.play('salto', { dur: 0.9, fade: 0.06 }); g.telegraph({ kind: 'circle', ...no(me, yaw, 3), r: 7 }, 0.55, undefined, { owner: me, color: OURO } as any); yield 0.14;
  for (let i = 1; i <= 27; i++) { g.col.move(me, Math.sin(yaw) / 27, Math.cos(yaw) / 27, me.r); me.lift = Math.sin((i / 27) * Math.PI) * 4.5; yield 0.46 / 27; }
  me.lift = 0; const p = no(me, yaw, 2); impacto(g, p.x, p.z, 7, 2.4); g.fx.ring(p.x, p.z, 10, OURO, 0.7, 0.1); g.fx.pillar(p.x, p.z, 0.8, 22, OURO, 0.9); g.fx.light(p.x, me.y + 3, p.z, OURO, 90, 0.6, 24); sfx(g, 'explosao', p);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, q = { x: p.x + Math.cos(a) * 4.5, z: p.z + Math.sin(a) * 4.5 }; rocha(g, q.x, q.z, 0.9); g.fx.pillar(q.x, q.z, 0.25, 7, i % 2 ? OURO : FOGO, 0.6); }
  g.fx.burst({ x: p.x, y: me.y + 1, z: p.z, color: OURO, color2: FOGO, n: 90, speed: 16, up: 10, size: 0.35, life: 0.9 }); g.fx.shake(1); g.fx.punch(1);
  lancar(g, bater(c, { kind: 'circle', x: p.x, z: p.z, r: 7 }, { mult: 7, knock: 9, stagger: 60, hitstop: 0.08, status: { id: 'burn', dur: 4, v: 0.25 }, color: OURO }), 2.5, 0.8);
}) };

export const hero: HeroDef = { id: 'guerreiro', name: 'Guerreiro', title: 'Guardião do Forte', desc: 'Filho da Cidade Baixa, veste a pele do lobo e carrega a espada rúnica e o escudo dos que guardavam a cidade. Aguenta pancada, puxa a briga para si e quebra a defesa dos guardiões.', color: 0xffa040,
  base: { hp: 260, mp: 100, atk: 20, def: 14, speed: 6.2, crit: 0.12 }, resource: 'Fúria', model: modeloGuerreiro, skills: [combo, q, e, r, f, z, x, cc, v] };
