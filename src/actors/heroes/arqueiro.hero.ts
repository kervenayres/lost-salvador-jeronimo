/** Classe ARQUEIRO: flechas rápidas, mobilidade, armadilha, carcará e o Despertar "Flecha do Sertão". */
import * as THREE from 'three';
import type { HeroDef, HitOpts, Script, SkillCtx, SkillDef, Actor } from '../../core/types';
import type { Game } from '../../game/game';
import { modeloArqueiro } from './arqueiro_modelo';
import { carcara, flecha, mandacaru, redemoinho } from './arqueiro_fx';

const OURO = 0xc89018, VERDE = 0x169a5a, CLARO = 0x8affc0, PO = 0x8a7a68;
type P = { x: number; z: number };
const no = (me: P, yaw: number, d: number, lado = 0) => ({ x: me.x + Math.sin(yaw) * d + Math.cos(yaw) * lado, z: me.z + Math.cos(yaw) * d - Math.sin(yaw) * lado });
const esc = (c: SkillCtx, mult: number) => mult * (1 + 0.12 * (c.level - 1));
const sfx = (g: Game, id: string, a: P) => g.bus.emit('sfx', { id, x: a.x, z: a.z });
/** acerto extra de crítico enquanto o Olho do Carcará está ativo */
const olhoCrit = (c: SkillCtx) => ((c.me.data.olhoAte ?? 0) > c.game.time ? 0.25 : 0);
const opts = (c: SkillCtx, o: HitOpts): HitOpts => ({ color: 0xc8ffd8, ...o, mult: esc(c, o.mult), crit: olhoCrit(c) });
const bater = (c: SkillCtx, s: Parameters<Game['hit']>[1], o: HitOpts) => c.game.hit(c.me, s, opts(c, o));
const leve = (a: Actor) => a.kind !== 'boss' && (a.def_ as any)?.tier !== 'elite';

/** Roteiro fora do cancelamento automático: em esquiva, morte ou atordoamento roda os `finally` e limpa a pose. */
function protegido(skill: () => SkillDef, anims: string[], body: (c: SkillCtx) => Script) {
  return function* (c: SkillCtx): Script {
    const g = c.game, me = c.me, s = skill();
    g.run((function* () {
      const it = body(c);
      for (;;) {
        if (me.dead || g.player.dashT > 0 || g.has(me, 'stun') || g.has(me, 'freeze') || (g.player.current && g.player.current !== s)) break;
        const r = it.next(); if (r.done) return; yield r.value as number;
      }
      it.return(); me.lift = 0; const m = me.model as any; if (m && anims.includes(m.playing)) m.stop(0.1);
    })(), null);
  };
}

function solta(c: SkillCtx, yaw: number, o: { mult: number; speed?: number; alcance?: number; escala?: number; cor?: number; pierce?: number; r?: number; hit?: Partial<HitOpts> }) {
  const g = c.game, me = c.me, speed = o.speed ?? 36, p = no(me, yaw, 0.6), cor = o.cor ?? VERDE;
  g.projectile({ src: me, x: p.x, z: p.z, yaw, speed, r: o.r ?? 0.45, life: (o.alcance ?? 15) / speed, pierce: o.pierce ?? 0, obj: flecha(o.escala ?? 1, cor), hit: opts(c, { mult: o.mult, ...o.hit }),
    onHit: (dst, pr) => { g.fx.burst({ x: pr.x, y: pr.y, z: pr.z, color: cor, n: dst ? 8 : 5, speed: 5, size: 0.18, life: 0.28, kind: 'spark' }); if (dst) sfx(g, 'flecha', pr); } });
}
/** clarão na saída da flecha */
function clarao(g: Game, me: Actor, yaw: number, cor = VERDE, n = 7) { const p = no(me, yaw, 0.9); g.fx.burst({ x: p.x, y: g.height(p.x, p.z) + me.lift + 1.4, z: p.z, color: cor, n, speed: 6, spread: 0.7, yaw, size: 0.16, life: 0.2, kind: 'spark' }); sfx(g, 'arco', me); }

const atk: SkillDef = { id: 'a_atk', key: 'RMB', name: 'Disparo', desc: 'Sequência de flechas velozes; a terceira é pesada e atravessa os inimigos. Dá para andar atirando.', icon: 'flecha', cd: 0.4, cost: 0, unlock: 1, range: 15, lock: 0.34, moveMul: 0.55, *run(c) {
  const { game: g, me, aim } = c, i = g.player.combo % 3;
  if (i < 2) { me.model?.play(i ? 'a2' : 'a1', { dur: 0.42, fade: 0.05 }); yield 0.12; clarao(g, me, aim.yaw); solta(c, aim.yaw, { mult: 0.8 }); }
  else {
    g.player.lockT += 0.16; g.player.cds.a_atk += 0.2; me.model?.play('a3', { dur: 0.6, fade: 0.05 }); yield 0.23; clarao(g, me, aim.yaw, OURO, 14); g.fx.shake(0.12); g.fx.punch(0.15);
    solta(c, aim.yaw, { mult: 1.4, escala: 1.6, cor: OURO, pierce: 6, r: 0.6, speed: 40, hit: { knock: 4, stagger: 6, hitstop: 0.03 } });
  }
} };

const q: SkillDef = { id: 'a_q', key: 'Q', name: 'Tiro Carregado', desc: 'Segure para puxar a corda até o limite. Quanto mais tempo, mais forte a flecha, que atravessa tudo.', icon: 'mira', cd: 6, cost: 12, unlock: 1, range: 18, lock: 0.5, moveMul: 0.25, tags: ['Carregar', 'Perfurante'], run: protegido(() => q, ['carga', 'solta'], function* (c) {
  const { game: g, me } = c; me.model?.play('carga', { dur: 1.2, hold: true, fade: 0.07 }); sfx(g, 'arco', me);
  let t = 0, yaw = c.aim.yaw, cheio = false; const luz = redemoinhoCarga(g);
  try {
    while (t < 1.2 && (t < 0.22 || c.held())) { g.player.lockT = 0.2; yaw = g.player.aim.yaw; me.yaw = yaw; const k = Math.min(1, t / 1.2); luz(me, yaw, k);
      if (!cheio && k >= 0.98) { cheio = true; g.fx.ring(me.x, me.z, 1.4, OURO, 0.3); sfx(g, 'sino', me); } yield 1 / 30; t += 1 / 30; }
  } finally { luz(me, yaw, -1); }
  const k = Math.min(1, t / 1.2); g.player.lockT = 0.3; me.model?.play('solta', { dur: 0.45, fade: 0.03 }); clarao(g, me, yaw, OURO, 10 + Math.round(k * 16)); g.fx.shake(0.12 + 0.35 * k); g.fx.punch(0.5 * k); sfx(g, 'raio', me);
  if (k > 0.6) { const a = no(me, yaw, 0.8), b = no(me, yaw, 7), y = g.height(me.x, me.z) + 1.3; g.fx.beam({ x: a.x, y, z: a.z }, { x: b.x, y, z: b.z }, 0x205a38, 0.08 * k, 0.16); }
  solta(c, yaw, { mult: 1.6 + 2.0 * k, escala: 1.4 + k * 1.3, cor: k > 0.95 ? OURO : VERDE, pierce: 99, r: 0.5 + k * 0.4, speed: 46, alcance: 12 + 6 * k, hit: { knock: 3 + 5 * k, stagger: 8 + 14 * k, hitstop: 0.02 + 0.05 * k } });
}) };
/** brasas convergindo para a ponta da flecha enquanto carrega; k<0 apaga */
function redemoinhoCarga(g: Game) {
  let o: THREE.Mesh | null = null, n = 0;
  return (me: Actor, yaw: number, k: number) => {
    if (k < 0) { o?.removeFromParent(); o?.geometry.dispose(); (o?.material as THREE.Material | undefined)?.dispose(); o = null; return; }
    if (!o) { o = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(CLARO).multiplyScalar(1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); g.stage.scene.add(o); }
    const p = no(me, yaw, 1.0), y = g.height(me.x, me.z) + me.lift + 1.42; o.position.set(p.x, y, p.z); o.scale.setScalar(0.4 + k * 1.4); o.rotation.y += 0.4; o.rotation.x += 0.27;
    if (++n % 3 === 0) g.fx.burst({ x: p.x, y, z: p.z, color: k > 0.8 ? OURO : VERDE, n: 2 + Math.round(k * 3), speed: 2.5, size: 0.12, life: 0.25, grav: 0, kind: 'glow' });
  };
}

const e: SkillDef = { id: 'a_e', key: 'E', name: 'Chute Giratório', desc: 'Um rodopio de capoeira que derruba quem está perto, contra-ataca chefes brilhando em azul e joga você para trás.', icon: 'vento', cd: 9, cost: 10, unlock: 2, range: 3, lock: 0.62, moveMul: 0, tags: ['Contra-ataque', 'Mobilidade'], run: protegido(() => e, ['chute'], function* (c) {
  const { game: g, me, aim } = c; me.model?.play('chute', { dur: 0.55, fade: 0.04 }); sfx(g, 'esquiva', me);
  for (let i = 0; i < 6; i++) { const p = no(me, aim.yaw + 0.3, 0.15); g.col.move(me, p.x - me.x, p.z - me.z, me.r); yield 1 / 40; }
  const y = g.height(me.x, me.z) + 0.9; g.fx.slash({ x: me.x, y, z: me.z, yaw: aim.yaw, r: 2.9, arc: 5.4, color: VERDE, dur: 0.25, width: 0.3 }); g.fx.slash({ x: me.x, y: y + 0.08, z: me.z, yaw: aim.yaw, r: 2.3, arc: 4.5, color: OURO, dur: 0.18, width: 0.12 }); g.fx.ring(me.x, me.z, 3, VERDE, 0.3, 0.12);
  if (bater(c, { kind: 'circle', x: me.x, z: me.z, r: 3 }, { mult: 1.5, knock: 12, stagger: 14, counter: true, hitstop: 0.06, status: { id: 'stun', dur: 0.6 } }).length) { sfx(g, 'impacto', me); g.fx.shake(0.35); g.fx.punch(0.35); }
  yield 0.09; g.status(me, 'invuln', 0.35, 0, me); g.fx.burst({ x: me.x, y: g.height(me.x, me.z) + 0.2, z: me.z, color: PO, n: 14, speed: 4, up: 2, size: 0.5, life: 0.5, kind: 'smoke' });
  const n = 22, d = 5 / n; for (let i = 1; i <= n; i++) { g.col.move(me, -Math.sin(aim.yaw) * d, -Math.cos(aim.yaw) * d, me.r); me.lift = Math.sin((i / n) * Math.PI) * 1.5; yield 0.32 / n; }
  me.lift = 0;
}) };

const r: SkillDef = { id: 'a_r', key: 'R', name: 'Leque de Flechas', desc: 'Sete flechas de uma vez, abertas em cone. De perto, várias acertam o mesmo alvo.', icon: 'arco', cd: 8, cost: 20, unlock: 4, range: 13, lock: 0.55, moveMul: 0, tags: ['Área'], run: protegido(() => r, ['leque'], function* (c) {
  const { game: g, me, aim } = c; me.model?.play('leque', { dur: 0.65, fade: 0.05 }); g.telegraph({ kind: 'cone', x: me.x, z: me.z, yaw: aim.yaw, r: 9, angle: 1.25 }, 0.22, undefined, { owner: me, color: VERDE }); yield 0.24;
  clarao(g, me, aim.yaw, OURO, 18); g.fx.shake(0.22); g.fx.punch(0.25);
  for (let i = -3; i <= 3; i++) solta(c, aim.yaw + i * 0.19, { mult: 0.62, escala: 1.1, cor: i % 2 ? OURO : VERDE, alcance: 13, speed: 30, hit: { knock: 1.5, stagger: 3 } });
}) };

/** flecha cravada caindo do céu */
function caindo(g: Game, x: number, z: number, cor: number, escala = 1.1) {
  const m = flecha(escala, cor, 2.2), y = g.height(x, z), dx = 1.4; m.rotation.order = 'YXZ'; m.rotation.set(1.38, -Math.PI / 2, 0);
  g.fx.object(m, 0.9, (t) => { const k = Math.min(1, t / 0.3); m.position.set(x - dx * (1 - k), y + 0.35 + (1 - k) * 9, z); m.children[1].visible = m.children[2].visible = k < 1; if (t > 0.75) m.position.y -= (t - 0.75) * 2.5; });
}
const f: SkillDef = { id: 'a_f', key: 'F', name: 'Chuva de Flechas', desc: 'Dispara para o céu e faz chover flechas na mira. Fere várias vezes e deixa os inimigos lentos.', icon: 'chuva', cd: 14, cost: 28, unlock: 6, range: 14, lock: 0.7, moveMul: 0, tags: ['Área', 'Lentidão'], run: protegido(() => f, ['chuva'], function* (c) {
  const { game: g, me, aim } = c, R = 3.8; me.model?.play('chuva', { dur: 0.8, fade: 0.05 }); g.telegraph({ kind: 'circle', x: aim.x, z: aim.z, r: R }, 0.55, undefined, { owner: me, color: VERDE }); yield 0.32;
  const sobe = () => { sfx(g, 'arco', me); const y = g.height(me.x, me.z) + 2; for (let i = -1; i <= 1; i++) { const a = no(me, aim.yaw, 0.6, i * 0.2), b = no(me, aim.yaw, 4, i * 1.4); g.fx.beam({ x: a.x, y, z: a.z }, { x: b.x, y: y + 9, z: b.z }, 0x2a7a50, 0.05, 0.18); } };
  sobe(); yield 0.22; sobe();
  g.run((function* () {
    yield 0.1; g.fx.decal('rune', aim.x, aim.z, R * 0.7, 2.4, 0x0f5a34);
    for (let w = 0; w < 9; w++) {
      for (let i = 0; i < 6; i++) { const a = g.rand() * 6.283, d = Math.sqrt(g.rand()) * (R - 0.3); caindo(g, aim.x + Math.cos(a) * d, aim.z + Math.sin(a) * d, i % 3 ? VERDE : OURO); }
      yield 0.2; if (w % 2 === 0) sfx(g, 'flecha', aim); g.fx.ring(aim.x, aim.z, R, w % 2 ? OURO : VERDE, 0.25, 0.07); g.fx.burst({ x: aim.x, y: g.height(aim.x, aim.z) + 0.2, z: aim.z, color: PO, n: 9, speed: 7, up: 1, size: 0.4, life: 0.4, kind: 'smoke' });
      if (bater(c, { kind: 'circle', x: aim.x, z: aim.z, r: R }, { mult: 0.42, stagger: 4, status: { id: 'slow', dur: 1.2, v: 0.45 } }).length) g.fx.shake(0.07);
    }
  })(), null);
}) };

const z: SkillDef = { id: 'a_z', key: 'Z', name: 'Olho do Carcará', desc: 'Um carcará de luz marca o inimigo mais próximo, mergulha sobre as presas e afia sua mira e seus reflexos por 10 segundos.', icon: 'falcao', cd: 22, cost: 20, unlock: 8, range: 20, lock: 0.5, moveMul: 0.3, tags: ['Buff', 'Marca'], run: protegido(() => z, ['olho'], function* (c) {
  const { game: g, me } = c, dur = 10; me.model?.play('olho', { dur: 0.75, fade: 0.06 }); yield 0.28;
  sfx(g, 'missao', me); g.status(me, 'haste', dur, 0.2 + 0.015 * (c.level - 1), me); g.status(me, 'power', dur, 0.12, me); me.data.olhoAte = g.time + dur;
  g.fx.pillar(me.x, me.z, 0.3, 9, 0x8a6a18, 0.5); g.fx.ring(me.x, me.z, 3, OURO, 0.5);
  const marcar = () => { const t = g.nearest(me, me, 20); if (t) { g.status(t, 'mark', dur, 0, me); g.fx.ring(t.x, t.z, t.r + 1, 0xc0301c, 0.6, 0.16); g.fx.pillar(t.x, t.z, 0.1, 5, 0x902010, 0.5); } return t; };
  let alvo = marcar();
  const ave = carcara(); g.stage.scene.add(ave.obj);
  g.run((function* () { // o carcará segue mesmo que o herói esquive
    const pos = new THREE.Vector3(me.x, g.height(me.x, me.z) + 7, me.z), para = new THREE.Vector3(), ant = new THREE.Vector3(); let proximo = 0.9, mergulho = 0, presa: Actor | null = null, a = 0, anel = 0;
    try {
      for (let t = 0; t < dur && !me.dead; t += 1 / 60) {
        a += 3.1 / 60; proximo -= 1 / 60; anel -= 1 / 60;
        if (!alvo || alvo.dead) alvo = marcar();
        if (proximo <= 0 && !presa) { presa = alvo && !alvo.dead && Math.hypot(alvo.x - me.x, alvo.z - me.z) < 14 ? alvo : g.nearest(me, me, 12); if (presa) { mergulho = 0; sfx(g, 'arco', me); } else proximo = 0.5; }
        ant.copy(pos);
        if (presa) { mergulho += 1 / 60; para.set(presa.x, g.height(presa.x, presa.z) + 1.1, presa.z); pos.lerp(para, Math.min(1, mergulho * 0.55));
          if (pos.distanceTo(para) < 0.8 || presa.dead) { if (!presa.dead) { g.damage(me, presa, opts(c, { mult: 0.6, stagger: 4, color: OURO })); g.fx.burst({ x: para.x, y: para.y, z: para.z, color: OURO, n: 14, speed: 6, size: 0.2, life: 0.35, kind: 'spark' }); sfx(g, 'corte', presa); } presa = null; proximo = 1.4; } }
        else { para.set(me.x + Math.cos(a) * 1.9, g.height(me.x, me.z) + me.lift + 2.7 + Math.sin(a * 2.3) * 0.25, me.z + Math.sin(a) * 1.9); pos.lerp(para, 0.13); }
        ave.obj.position.copy(pos); const vx = pos.x - ant.x, vz = pos.z - ant.z; if (vx * vx + vz * vz > 1e-6) ave.obj.rotation.y = Math.atan2(vx, vz); ave.bater(t);
        if (alvo && !alvo.dead && anel <= 0) { anel = 0.7; g.fx.ring(alvo.x, alvo.z, alvo.r + 0.5, 0xa02818, 0.6, 0.12); }
        if ((t * 60) % 5 < 1) g.fx.burst({ x: pos.x, y: pos.y, z: pos.z, color: OURO, n: 1, speed: 0.4, size: 0.14, life: 0.4, grav: 0, kind: 'glow' });
        yield 1 / 60;
      }
    } finally { ave.dispose(); me.data.olhoAte = 0; }
  })(), null);
}) };

const armadilhas: { viva: boolean }[] = [];
const x: SkillDef = { id: 'a_x', key: 'X', name: 'Espinhos de Mandacaru', desc: 'Planta uma armadilha na mira. Quem pisar fica preso entre os espinhos e sangra. Até duas ao mesmo tempo.', icon: 'armadilha', cd: 12, cost: 18, unlock: 11, range: 9, lock: 0.5, moveMul: 0, tags: ['Armadilha', 'Atordoar'], run: protegido(() => x, ['armadilha'], function* (c) {
  const { game: g, me, aim } = c; me.model?.play('armadilha', { dur: 0.65, fade: 0.05 }); yield 0.3; sfx(g, 'item', aim);
  const eu = { viva: true }; armadilhas.push(eu); while (armadilhas.length > 2) armadilhas.shift()!.viva = false;
  g.run((function* () {
    const y = g.height(aim.x, aim.z), m = mandacaru(false); m.position.set(aim.x, y, aim.z); g.stage.scene.add(m); g.fx.ring(aim.x, aim.z, 1.2, VERDE, 0.4, 0.14);
    let pisou = false;
    try {
      yield 0.35;
      for (let t = 0; t < 25 && eu.viva && !pisou; t += 0.08) { pisou = g.foes(me).some((a) => a.lift < 0.5 && Math.hypot(a.x - aim.x, a.z - aim.z) < 1.3 + a.r); yield 0.08; }
    } finally { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); const i = armadilhas.indexOf(eu); if (i >= 0) armadilhas.splice(i, 1); }
    if (!pisou) return;
    const big = mandacaru(true); big.position.set(aim.x, y, aim.z); g.fx.object(big, 2.2, (t) => { const s = t < 0.07 ? (t / 0.07) * 1.15 : t < 0.14 ? 1.15 - ((t - 0.07) / 0.07) * 0.15 : 1; big.scale.set(t < 0.07 ? 0.7 + t * 4 : 1, t > 0.85 ? Math.max(0.01, 1 - (t - 0.85) / 0.15) : s, t < 0.07 ? 0.7 + t * 4 : 1); });
    sfx(g, 'quebra', aim); g.fx.shake(0.3); g.fx.decal('crack', aim.x, aim.z, 2, 2.5); g.fx.burst({ x: aim.x, y: y + 0.8, z: aim.z, color: 0x4aa050, color2: 0xffe0a0, n: 30, speed: 7, up: 4, size: 0.16, life: 0.5, grav: 12, kind: 'rock' }); g.fx.ring(aim.x, aim.z, 2.8, VERDE, 0.35);
    for (const a of bater(c, { kind: 'circle', x: aim.x, z: aim.z, r: 2.6 }, { mult: 1.6, stagger: 16, hitstop: 0.04 })) { if (a.dead) continue; g.status(a, 'stun', leve(a) ? 2 : 0.8, 0, me); g.status(a, 'bleed', 5, esc(c, 0.16), me); }
  })(), null);
}) };

const cc: SkillDef = { id: 'a_c', key: 'C', name: 'Vendaval', desc: 'Solta, em movimento, uma flecha-tornado lenta que suga os inimigos para o olho do vento e os retalha. Quebra bem a barra dos chefes.', icon: 'tempestade', cd: 16, cost: 30, unlock: 14, range: 12, lock: 0.5, moveMul: 0.6, tags: ['Puxar', 'Quebra', 'Área'], run: protegido(() => cc, ['vendaval'], function* (c) {
  const { game: g, me, aim } = c; me.model?.play('vendaval', { dur: 0.55, fade: 0.04 }); yield 0.2; clarao(g, me, aim.yaw, CLARO, 20); sfx(g, 'arcano', me); g.fx.shake(0.2);
  const p = no(me, aim.yaw, 1.6), v = redemoinho(), ponta = flecha(2.4, CLARO, 1.8); ponta.position.y = 1.2; v.obj.add(ponta); ponta.rotation.y = aim.yaw; g.stage.scene.add(v.obj);
  g.run((function* () {
    const dur = 2.1, vel = 6.5; let t = 0, tique = 0.05;
    try {
      while (t < dur) {
        const dt = 1 / 60; t += dt; tique -= dt; const k = g.col.ray(p.x, p.z, p.x + Math.sin(aim.yaw) * vel * dt, p.z + Math.cos(aim.yaw) * vel * dt); if (k >= 1) { p.x += Math.sin(aim.yaw) * vel * dt; p.z += Math.cos(aim.yaw) * vel * dt; }
        const y = g.height(p.x, p.z); v.obj.position.set(p.x, y, p.z); v.girar(t, Math.min(1, t * 5, (dur - t) * 3)); ponta.rotation.z = t * 20;
        for (const a of g.foes(me)) { if (!leve(a)) continue; const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz); if (d > 3.8 || d < 0.3) continue; const s = Math.min(d, 9 * dt); g.col.move(a, (dx / d) * s, (dz / d) * s, a.r); }
        if (tique <= 0) { tique += 0.25; bater(c, { kind: 'circle', x: p.x, z: p.z, r: 2.4 }, { mult: 0.38, stagger: 9, color: CLARO }); sfx(g, 'corte', p); g.fx.burst({ x: p.x, y: y + 0.4, z: p.z, color: PO, n: 8, speed: 5, up: 4, size: 0.4, life: 0.5, grav: -1, kind: 'smoke' }); g.fx.burst({ x: p.x, y: y + 1, z: p.z, color: VERDE, n: 8, speed: 6, up: 3, size: 0.14, life: 0.45, kind: 'ember' }); }
        yield dt;
      }
    } finally { v.obj.removeFromParent(); v.obj.traverse((o: any) => { if (!o.userData.shared) { o.geometry?.dispose(); o.material?.dispose?.(); } }); }
    g.fx.ring(p.x, p.z, 4, VERDE, 0.4); g.fx.burst({ x: p.x, y: g.height(p.x, p.z) + 1.2, z: p.z, color: CLARO, n: 30, speed: 9, life: 0.4, kind: 'spark' });
  })(), null);
}) };

const vv: SkillDef = { id: 'a_v', key: 'V', name: 'Flecha do Sertão', desc: 'DESPERTAR. Você salta ao céu e solta uma flecha colossal que rasga o chão em linha e explode em luz verde e dourada. Você fica invulnerável.', icon: 'olho', cd: 90, cost: 30, unlock: 18, range: 22, lock: 2.2, moveMul: 0, tags: ['Despertar', 'Área', 'Quebra'], run: protegido(() => vv, ['despertar'], function* (c) {
  const { game: g, me, aim } = c, yaw = aim.yaw, L = 24, o = { x: me.x, z: me.z };
  g.status(me, 'invuln', 2.4, 0, me); me.model?.play('despertar', { dur: 2.2, fade: 0.06 }); sfx(g, 'rugido', me); g.fx.decal('rune', me.x, me.z, 2, 2.2, 0x6a5010); g.fx.ring(me.x, me.z, 5, OURO, 0.5, 0.1);
  g.telegraph({ kind: 'rect', x: o.x, z: o.z, yaw, len: L, wid: 5 }, 1.35, undefined, { owner: me, color: OURO });
  yield 0.22; sfx(g, 'esquiva', me); g.fx.burst({ x: me.x, y: me.y + 0.2, z: me.z, color: PO, n: 30, speed: 8, up: 2, size: 0.6, life: 0.6, kind: 'smoke' }); g.fx.pillar(me.x, me.z, 0.6, 5, 0x1a6a40, 0.3);
  for (let i = 1; i <= 24; i++) { me.lift = 3.4 * (1 - (1 - i / 24) ** 2); yield 0.34 / 24; }
  const orbe = redemoinhoCarga(g);
  try { for (let i = 0; i < 40; i++) { me.lift = 3.4 + Math.sin(i / 40 * Math.PI) * 0.3; orbe(me, yaw, i / 40); const y = g.height(me.x, me.z) + me.lift + 1.4, p = no(me, yaw, 1);
    if (i % 4 === 0) { g.fx.burst({ x: p.x, y, z: p.z, color: i % 8 ? OURO : CLARO, n: 10, speed: 3, size: 0.2, life: 0.35, grav: 0, kind: 'glow' }); g.fx.ring(me.x, me.z, 3.5 - i * 0.06, i % 8 ? OURO : VERDE, 0.25, 0.08); g.fx.shake(0.1 + i * 0.004); } yield 0.72 / 40; }
  } finally { orbe(me, yaw, -1); }
  // o disparo
  sfx(g, 'raio', me); sfx(g, 'explosao', me); g.fx.shake(0.9); g.fx.punch(1);
  g.run((function* () {
    const big = flecha(6, OURO, 2.6), core = flecha(4, CLARO, 4), ini = g.height(o.x, o.z) + 4.5, voo = 0.45; big.add(core);
    const a = no(o, yaw, 1), b = no(o, yaw, L); g.fx.beam({ x: a.x, y: ini + 1, z: a.z }, { x: b.x, y: g.height(b.x, b.z) + 1, z: b.z }, 0x2a8a50, 0.5, 0.4);
    big.rotation.y = yaw; g.fx.object(big, voo + 0.08, (k) => { const q = Math.min(1, k * (voo + 0.08) / voo), p = no(o, yaw, 1.5 + q * (L - 1.5)); big.position.set(p.x, g.height(p.x, p.z) + 1.4 + (1 - Math.min(1, q * 2)) * 3.4, p.z); });
    for (let i = 0; i < 8; i++) { const p = no(o, yaw, 2 + i * 3); g.fx.decal('scorch', p.x, p.z, 2.4, 3.5); g.fx.burst({ x: p.x, y: g.height(p.x, p.z) + 0.5, z: p.z, color: i % 2 ? OURO : VERDE, n: 16, speed: 7, up: 6, size: 0.25, life: 0.6, kind: 'ember' }); yield voo / 8; }
    bater(c, { kind: 'rect', x: o.x, z: o.z, yaw, len: L, wid: 5 }, { mult: 10, knock: 6, stagger: 40, hitstop: 0.09, color: OURO });
    for (let w = 0; w < 4; w++) {
      yield 0.14; sfx(g, w % 2 ? 'explosao' : 'arcano', no(o, yaw, 6 + w * 5)); g.fx.shake(0.55); g.fx.punch(0.35);
      for (let i = 0; i < 5; i++) { const p = no(o, yaw, 2.5 + i * 4.6 + w * 1.1, ((i + w) % 3 - 1) * 1.6); g.fx.pillar(p.x, p.z, 0.45 - w * 0.06, 9 - w, (i + w) % 2 ? 0x8a6410 : 0x0f7a44, 0.5); g.fx.ring(p.x, p.z, 2.8, (i + w) % 2 ? OURO : VERDE, 0.4, 0.2); g.fx.burst({ x: p.x, y: g.height(p.x, p.z) + 0.8, z: p.z, color: OURO, color2: VERDE, n: 14, speed: 10, up: 7, size: 0.28, life: 0.6 }); }
      bater(c, { kind: 'rect', x: o.x, z: o.z, yaw, len: L, wid: 5 }, { mult: 1, stagger: 10, color: CLARO });
    }
  })(), null);
  for (let i = 1; i <= 10; i++) { g.col.move(me, -Math.sin(yaw) * 0.16, -Math.cos(yaw) * 0.16, me.r); yield 0.03; }
  yield 0.12; for (let i = 1; i <= 18; i++) { me.lift = 3.4 * (1 - (i / 18) ** 2); yield 0.34 / 18; }
  me.lift = 0; g.fx.burst({ x: me.x, y: me.y + 0.2, z: me.z, color: PO, n: 18, speed: 6, up: 1, size: 0.5, life: 0.5, kind: 'smoke' });
}) };

export const hero: HeroDef = { id: 'arqueiro', name: 'Arqueiro', title: 'Carcará do Sertão', desc: 'Veio do sertão até a beira do mar com um arco rúnico que não erra. Ágil e certeiro: mantém distância, prepara o terreno e derruba o alvo antes que ele chegue.', color: 0x2fd58a,
  base: { hp: 200, mp: 110, atk: 21, def: 8, speed: 6.8, crit: 0.2 }, resource: 'Foco', model: modeloArqueiro, skills: [atk, q, e, r, f, z, x, cc, vv] };
