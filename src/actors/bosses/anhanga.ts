/** Anhangá, Senhor do Caos (nível 30, chefe final). Três fases. */
import * as THREE from 'three';
import type { Actor, BossDef, Script, Shape } from '../../core/types';
import type { Game } from '../../game/game';
import { zoneAt } from '../../game/zones';
import { TAU, hypot } from '../../core/math';
import { anhangaModelo, RELIQUIAS } from './anhanga_modelo';
import { arremesso, ativo, bate, boom, cinematica, circ, dano, dentro, escolher, olhar, som, vigiar } from './cuca_comum';

const ROXO = 0x9a4bff, CIANO = 0x46d5ff, BRANCO = 0xdfe8ff, ROSA = 0xff4fd0;
const COR = RELIQUIAS.map((c) => parseInt(c.slice(1), 16));
const rect = (x: number, z: number, yaw: number, len: number, wid: number): Shape => ({ kind: 'rect', x, z, yaw, len, wid });
const cone = (x: number, z: number, yaw: number, r: number, angle: number): Shape => ({ kind: 'cone', x, z, yaw, r, angle });

/** fissura brilhando no chão: faíscas, raio e marcas ao longo de uma linha */
function rasgo(g: Game, x: number, z: number, yaw: number, len: number, cor: number) {
  const sx = Math.sin(yaw), sz = Math.cos(yaw); let px = x, pz = z;
  for (let d = 2; d <= len; d += 2.2) { const q = (g.rand() - 0.5) * 1.2, nx = x + sx * d + sz * q, nz = z + sz * d - sx * q; g.fx.lightning({ x: px, y: g.height(px, pz) + 0.4, z: pz }, { x: nx, y: g.height(nx, nz) + 0.4, z: nz }, cor, 0.3); g.fx.burst({ x: nx, y: g.height(nx, nz) + 0.2, z: nz, color: cor, n: 7, speed: 2, up: 8, size: 0.45, life: 0.6 }); g.fx.decal('crack', nx, nz, 1.4, 2.5, cor); px = nx; pz = nz; }
}

// ---------------------------------------------------------------- padrões
/** garras em cone duplo (um lado, depois o outro, depois os dois) */
function* garras(g: Game, a: Actor, pressa: number): Script {
  yield* g.boss.chase(5, 1.8, 1.4);
  const passos: [string, number[], number][] = [['garraL', [-0.6], 0.8], ['garraR', [0.6], 0.72], ['esmagar', [-0.85, 0.85], 0.9]];
  for (const [anim, offs, w0] of passos) {
    const w = w0 * pressa, P = g.player.a; a.yaw = olhar(a, P);
    const cs = offs.map((o) => cone(a.x, a.z, a.yaw + o, 9, 1.55)); a.model?.play(anim, { dur: w / 0.5 }); for (const s of cs) g.telegraph(s, w, undefined, { owner: a }); yield w;
    for (const s of cs as Extract<Shape, { kind: 'cone' }>[]) g.fx.slash({ x: s.x, y: a.y + 2, z: s.z, yaw: s.yaw, r: s.r, arc: s.angle, color: offs.length > 1 ? ROXO : CIANO, dur: 0.3, width: 0.4 });
    som(g, 'pesado', a); g.fx.shake(0.35);
    const hit = cs.find((s) => g.inShape(s, P.x, P.z, P.r)); if (hit) bate(g, a, hit, offs.length > 1 ? 0.14 : 0.11, { knock: 7 });
    const d = Math.min(3, Math.max(0, hypot(P.x - a.x, P.z - a.z) - 4));
    for (let i = 0; i < 6; i++) { g.col.move(a, Math.sin(a.yaw) * d / 6, Math.cos(a.yaw) * d / 6, 1.2); yield 0.03; }
  }
  yield 0.4;
}
/** investida com a galhada em linha; o brilho azul antes dela permite contra-atacar */
function* investida(g: Game, a: Actor, vezes: number): Script {
  for (let n = 0; n < vezes; n++) {
    yield* g.boss.face(0.45, 9);
    a.model?.play('baixar', { dur: 2.6 }); g.boss.announce('Ele abaixa a galhada: contra-ataque!', 1.4);
    if (yield* g.boss.counterWindow(1.15)) return;
    const yaw = olhar(a, g.player.a), c = g.boss.center; a.yaw = yaw;
    // comprimento: até a borda da arena
    let len = 4; while (len < 40 && hypot(a.x + Math.sin(yaw) * (len + 1) - c.x, a.z + Math.cos(yaw) * (len + 1) - c.z) < c.r - 1.5) len++;
    const s = rect(a.x, a.z, yaw, len + 2, 4.6); g.telegraph(s, 0.75, undefined, { owner: a }); yield 0.75;
    a.model?.play('investida', { loop: true }); som(g, 'rugido', a); a.data.ghost = true; bate(g, a, s, 0.14, { knock: 14 });
    for (let d = 0; d < len - 1; d += 1.3) { g.col.move(a, Math.sin(yaw) * 1.3, Math.cos(yaw) * 1.3, 1.2); g.fx.burst({ x: a.x, y: a.y + 0.5, z: a.z, color: n % 2 ? ROXO : CIANO, n: 12, speed: 4, up: 4, size: 0.6, life: 0.6 }); g.fx.decal('scorch', a.x, a.z, 1.8, 2, ROXO); yield 1 / 30; }
    a.data.ghost = false; g.fx.shake(0.6); boom(g, a.x, a.z, 3, ROXO, 0.3); a.model?.stop(0.25); yield 0.45;
  }
  yield 0.6;
}
/** salto sobre o herói, seguido de ondas de choque em anéis */
function* salto(g: Game, a: Actor, pressa: number): Script {
  const P = g.player.a, p = dentro(g, P.x, P.z, 2.5);
  a.yaw = olhar(a, p); a.model?.play('salto', { dur: 1.6 }); g.telegraph(circ(p.x, p.z, 5), 1.2, undefined, { owner: a }); yield 0.45;
  yield* g.boss.leap(p.x, p.z, 0.75, 8);
  boom(g, p.x, p.z, 5, CIANO, 0.9); som(g, 'explosao', p); g.fx.decal('crack', p.x, p.z, 5, 4, ROXO); bate(g, a, circ(p.x, p.z, 5), 0.13, { knock: 9 });
  for (let i = 0; i < 3; i++) {
    const s: Shape = { kind: 'ring', x: p.x, z: p.z, r0: 5 + i * 4.5, r: 9.5 + i * 4.5 }; g.telegraph(s, 0.75 * pressa, undefined, { owner: a }); yield 0.75 * pressa;
    g.fx.ring(p.x, p.z, s.r, i % 2 ? ROXO : CIANO, 0.5, 0.4); g.fx.shake(0.25); som(g, 'impacto', p); bate(g, a, s, 0.11);
    for (let j = 0; j < 20 + i * 8; j++) { const t = (j / (20 + i * 8)) * TAU, x = p.x + Math.sin(t) * (s.r - 1.5), z = p.z + Math.cos(t) * (s.r - 1.5); g.fx.burst({ x, y: g.height(x, z) + 0.2, z, color: i % 2 ? ROXO : CIANO, n: 3, speed: 1, up: 5, size: 0.4, life: 0.4 }); }
  }
  yield 0.8;
}
/** lanças de luz em leque: a segunda leva cai nas brechas da primeira */
function* lancas(g: Game, a: Actor, levas: number): Script {
  yield* g.boss.face(0.35, 9);
  const yaw = olhar(a, g.player.a); a.yaw = yaw;
  for (let n = 0; n < levas; n++) {
    const off = (n % 2) * 0.17, ls = [-3, -2, -1, 0, 1, 2, 3].map((i) => rect(a.x, a.z, yaw + i * 0.34 + off, 26, 1.7)), w = n ? 0.75 : 0.95;
    a.model?.play('lanca', { dur: w / 0.5 }); for (const s of ls) g.telegraph(s, w, undefined, { owner: a, color: 0xff5a2a }); yield w;
    for (const s of ls as Extract<Shape, { kind: 'rect' }>[]) { const y = g.height(s.x, s.z), ex = s.x + Math.sin(s.yaw) * s.len, ez = s.z + Math.cos(s.yaw) * s.len; g.fx.beam({ x: s.x, y: y + 3.6, z: s.z }, { x: ex, y: g.height(ex, ez) + 0.5, z: ez }, BRANCO, 1.0, 0.3); g.fx.burst({ x: ex, y: g.height(ex, ez) + 0.5, z: ez, color: CIANO, n: 8, speed: 3, up: 3, size: 0.4, life: 0.5 }); }
    const P = g.player.a, hit = ls.find((s) => g.inShape(s, P.x, P.z, P.r)); if (hit) bate(g, a, hit, 0.11);
    som(g, 'raio', a); g.fx.light(a.x, a.y + 4, a.z, BRANCO, 40, 0.3, 18); yield 0.25;
  }
  yield 0.7;
}
/** raízes brotam onde o herói está e prendem */
function* raizes(g: Game, a: Actor): Script {
  a.model?.play('esmagar', { dur: 1.9 });
  for (let n = 0; n < 3; n++) {
    const P = g.player.a, pts = [{ x: P.x, z: P.z }]; for (let i = 0; i < 4; i++) { const t = g.rand() * TAU, d = 4 + g.rand() * 5; pts.push(dentro(g, P.x + Math.sin(t) * d, P.z + Math.cos(t) * d)); }
    for (const p of pts) g.telegraph(circ(p.x, p.z, 2.2), 0.95, undefined, { owner: a, color: 0x6fdc4a }); yield 0.95;
    for (const p of pts) { const y = g.height(p.x, p.z); g.fx.burst({ x: p.x, y, z: p.z, color: 0x3f6b2a, color2: 0x241a10, n: 24, speed: 2.5, up: 8, size: 0.45, life: 0.9, kind: 'leaf', spread: 1.6 }); g.fx.pillar(p.x, p.z, 0.9, 2.6, 0x62d84a, 0.6); g.fx.decal('crack', p.x, p.z, 2.2, 2, 0x62d84a); }
    const hit = pts.map((p) => circ(p.x, p.z, 2.2)).find((s) => g.inShape(s, P.x, P.z, P.r)); if (hit) { bate(g, a, hit, 0.09); g.status(P, 'slow', 1.3, 0.7, a); }
    som(g, 'corte', P); yield 0.45;
  }
  yield 0.7;
}
/** explosão leve para salvas grandes: estilhaços e anel fino, sem coluna nem luz (dezenas juntas estouravam a tela em branco) */
function estouro(g: Game, x: number, z: number, r: number, cor: number) {
  const y = g.height(x, z); g.fx.ring(x, z, r, cor, 0.35, 0.07);
  g.fx.burst({ x, y: y + 0.3, z, color: cor, n: 7, speed: r * 1.8, up: 6, size: 0.3, life: 0.5 });
  g.fx.burst({ x, y: y + 0.2, z, color: 0x4a3c55, n: 5, speed: r * 1.3, up: 5, size: 0.3, life: 0.7, kind: 'rock' });
}
/** meteoro: aviso, bola caindo, cratera */
function meteoro(g: Game, a: Actor, p: { x: number; z: number }, r: number) {
  g.telegraph(circ(p.x, p.z, r), 1.25, undefined, { owner: a });
  arremesso(g, new THREE.Vector3(p.x + 8, g.height(p.x, p.z) + 22, p.z - 10), p, 1.25, ROSA, 0.8, 0);
  g.after(1.25, () => { boom(g, p.x, p.z, r, ROSA, 0.3); som(g, 'explosao', p); g.fx.decal('scorch', p.x, p.z, r, 4, ROXO); bate(g, a, circ(p.x, p.z, r), 0.12); }, a);
}
function* meteoros(g: Game, a: Actor, n: number): Script {
  g.boss.announce('O céu está caindo!', 2); a.model?.play('canalizar', { loop: true }); som(g, 'arcano', a);
  for (let i = 0; i < n; i++) {
    const P = g.player.a, c = g.boss.center, t = g.rand() * TAU, d = Math.sqrt(g.rand()) * (c.r - 3);
    meteoro(g, a, i % 3 === 0 ? dentro(g, P.x, P.z) : { x: c.x + Math.sin(t) * d, z: c.z + Math.cos(t) * d }, 3.2);
    yield 0.28;
  }
  yield 1.3; a.model?.stop(0.3); yield 0.6;
}
/** fendas do Caos abrindo em leque a partir dele */
function* fendas(g: Game, a: Actor): Script {
  for (let n = 0; n < 3; n++) {
    const base = olhar(a, g.player.a) + (n % 2) * 0.5; a.yaw = base;
    const ls = Array.from({ length: 5 }, (_, i) => rect(a.x, a.z, base + (i * TAU) / 5, 24, 2.8));
    a.model?.play('esmagar', { dur: 2 }); for (const s of ls) g.telegraph(s, 1.0, undefined, { owner: a, color: 0xb040ff }); yield 1.0;
    for (const s of ls as Extract<Shape, { kind: 'rect' }>[]) rasgo(g, s.x, s.z, s.yaw, s.len, ROXO);
    const P = g.player.a, hit = ls.find((s) => g.inShape(s, P.x, P.z, P.r)); if (hit) bate(g, a, hit, 0.12);
    som(g, 'quebra', a); g.fx.shake(0.45); yield 0.4;
  }
  yield 0.7;
}
/** rastros em cruz que giram em passos: ande junto com o giro */
function* cruz(g: Game, a: Actor, passos: number): Script {
  const c = g.boss.center; yield* g.boss.leap(c.x, c.z, 0.6, 4);
  a.model?.play('canalizar', { loop: true }); g.boss.announce('Cruz do Caos: gire junto com ela', 2.2);
  const dir = g.rand() < 0.5 ? 1 : -1; let yaw = olhar(a, g.player.a) + 0.785;
  for (let n = 0; n < passos; n++) {
    const ls = [0, 1, 2, 3].map((i) => rect(a.x, a.z, yaw + (i * TAU) / 4, 22, 2.6)), w = n ? 0.7 : 1.3;
    for (const s of ls) g.telegraph(s, w, undefined, { owner: a, color: 0xb040ff }); yield w;
    for (const s of ls as Extract<Shape, { kind: 'rect' }>[]) rasgo(g, s.x, s.z, s.yaw, s.len, n % 2 ? CIANO : ROXO);
    const P = g.player.a, hit = ls.find((s) => g.inShape(s, P.x, P.z, P.r)); if (hit) bate(g, a, hit, 0.11);
    som(g, 'raio', a); g.fx.shake(0.2); yaw += dir * 0.4;
  }
  a.model?.stop(0.3); yield 0.9;
}
/** buracos do vazio puxam o herói e implodem */
function* vazio(g: Game, a: Actor): Script {
  const P = g.player.a, t0 = g.rand() * TAU, hs = [0, 1, 2].map((i) => dentro(g, P.x + Math.sin(t0 + (i * TAU) / 3) * 7, P.z + Math.cos(t0 + (i * TAU) / 3) * 7, 3)), DUR = 3.6;
  a.model?.play('canalizar', { loop: true }); g.boss.announce('Buracos do vazio: resista ao puxão!', 2); som(g, 'portal', a);
  for (const h of hs) { g.fx.decal('scorch', h.x, h.z, 3.2, DUR + 0.5, 0x5a14b0); g.fx.telegraph(circ(h.x, h.z, 3.2), DUR, 0x8a2bff); }
  for (let t = 0; t < DUR; t += 1 / 30) {
    for (const h of hs) { const dx = h.x - P.x, dz = h.z - P.z, d = hypot(dx, dz); if (d < 9 && d > 0.3) g.col.move(P, (dx / d) * 2.1 / 30, (dz / d) * 2.1 / 30, P.r); if (g.rand() < 0.25) { const q = g.rand() * TAU; g.fx.beam({ x: h.x + Math.sin(q) * 4, y: g.height(h.x, h.z) + 0.3, z: h.z + Math.cos(q) * 4 }, { x: h.x, y: g.height(h.x, h.z) + 1.2, z: h.z }, ROXO, 0.18, 0.2); } if (g.rand() < 0.15) g.fx.burst({ x: h.x, y: g.height(h.x, h.z) + 1, z: h.z, color: 0x160428, n: 4, speed: 1, up: 0.5, size: 1.8, life: 0.7, kind: 'smoke' }); }
    yield 1 / 30;
  }
  for (const h of hs) boom(g, h.x, h.z, 3.2, ROXO, 0.4);
  const hit = hs.map((h) => circ(h.x, h.z, 3.2)).find((s) => g.inShape(s, P.x, P.z, P.r)); if (hit) bate(g, a, hit, 0.11, { knock: 10 });
  som(g, 'explosao', P); a.model?.stop(0.3); yield 0.9;
}

// ---------------------------------------------------------------- mecânicas
const QUAD = ['#2f7dff', '#ff6a1f', '#35e07a', '#ffe04a'].map((c) => parseInt(c.slice(1), 16));
/** "Siga a luz das Relíquias": memorize a ordem dos quadrantes seguros */
function* reliquias(g: Game, a: Actor): Script {
  const c = g.boss.center; g.status(a, 'invuln', 40);
  yield* g.boss.leap(c.x, c.z, 0.8, 5); a.yaw = 0; a.model?.play('canalizar', { loop: true });
  const ordem: number[] = []; while (ordem.length < 4) { const q = Math.floor(g.rand() * 4); if (q !== ordem[ordem.length - 1]) ordem.push(q); }
  a.data.ordem = ordem;
  const quad = (q: number) => cone(c.x, c.z, Math.PI / 4 + (q * Math.PI) / 2, c.r, Math.PI / 2);
  const meio = (q: number, r = 12) => ({ x: c.x + Math.sin(Math.PI / 4 + (q * Math.PI) / 2) * r, z: c.z + Math.cos(Math.PI / 4 + (q * Math.PI) / 2) * r });
  g.boss.announce('Siga a luz das Relíquias! Memorize a ordem', 5.5); yield 1.2;
  for (let i = 0; i < 4; i++) {
    const q = ordem[i], m = meio(q), y = g.height(m.x, m.z);
    g.boss.announce(`Luz ${i + 1} de 4`, 1); g.fx.telegraph(quad(q), 0.85, QUAD[q]); g.fx.pillar(m.x, m.z, 2.6, 14, QUAD[q], 0.85); g.fx.light(m.x, y + 4, m.z, QUAD[q], 60, 0.8, 16); g.fx.burst({ x: m.x, y: y + 1, z: m.z, color: QUAD[q], n: 30, speed: 5, up: 7, size: 0.55, life: 0.8 }); som(g, 'sino', m);
    yield 1.1;
  }
  g.boss.announce('Agora fique onde cada luz brilhou!', 3); yield 1.0;
  for (let i = 0; i < 4; i++) {
    const w = i ? 1.9 : 2.3; g.boss.announce(`Explosão ${i + 1} de 4`, w);
    g.fx.telegraph({ kind: 'ring', x: c.x, z: c.z, r0: c.r - 2, r: c.r }, w, 0x6a5a88); // só o tempo: não entrega o quadrante
    a.model?.flash(0x9a4bff, 0.3); yield w;
    for (let q = 0; q < 4; q++) if (q !== ordem[i]) for (const [r, da] of [[6, 0], [13, -0.4], [13, 0.4], [18, 0]]) { const t = Math.PI / 4 + (q * Math.PI) / 2 + da; estouro(g, c.x + Math.sin(t) * r, c.z + Math.cos(t) * r, 3.4, ROXO); }
    const m = meio(ordem[i]); g.fx.pillar(m.x, m.z, 2, 10, QUAD[ordem[i]], 0.6); g.fx.shake(0.6); som(g, 'explosao', c);
    const P = g.player.a, seguro = g.inShape(quad(ordem[i]), P.x, P.z);
    if (!seguro) bate(g, a, circ(c.x, c.z, c.r), 0.26, { status: { id: 'slow', dur: 0.6, v: 0.3 } });
    (a.data.memoria ??= []).push(seguro);
  }
  a.statuses = a.statuses.filter((s) => s.id !== 'invuln'); a.model?.stop(0.3); yield 1.2;
}
/** teste de quebra: 10 s para zerar a barra roxa */
function* quebra(g: Game, a: Actor): Script {
  const c = g.boss.center; yield* g.boss.leap(c.x, c.z, 0.7, 4);
  a.data.stagger = a.data.staggerMax = boss.stagger * 0.35; a.data.testando = true;
  a.model?.play('canalizar', { loop: true }); g.boss.announce('Anhangá concentra o Caos: QUEBRE a barra roxa!', 10); som(g, 'rugido', a);
  for (let t = 0; t < 10; t += 0.25) {
    const y = a.y + 4.5, q = g.rand() * TAU; for (let i = 0; i < 2; i++) g.fx.beam({ x: a.x + Math.sin(q + i * 3) * 9, y: a.y + 0.3, z: a.z + Math.cos(q + i * 3) * 9 }, { x: a.x, y, z: a.z }, i ? CIANO : ROXO, 0.12 + t * 0.02, 0.3);
    if (t % 1 === 0) { g.fx.ring(a.x, a.z, 12 - t, ROXO, 0.8, 0.2); g.fx.light(a.x, y, a.z, ROXO, 20 + t * 6, 0.5, 20); }
    if (t === 8) g.fx.telegraph(circ(a.x, a.z, c.r + 3), 2, 0xff2a5a);
    yield 0.25;
  }
  // não quebrou a tempo (quebrar cancela este roteiro)
  a.data.testando = false; a.data.stagger = a.data.staggerMax = boss.stagger;
  boom(g, a.x, a.z, c.r, ROSA, 1); g.fx.pillar(a.x, a.z, 6, 30, ROXO, 1); som(g, 'explosao', a); bate(g, a, circ(a.x, a.z, c.r + 3), 0.55, { knock: 12 });
  a.model?.stop(0.3); yield 1.5;
}
/** final: explosão total com zona segura pequena que se move */
function* apocalipse(g: Game, a: Actor): Script {
  const c = g.boss.center; g.status(a, 'invuln', 20);
  yield* g.boss.leap(c.x, c.z, 0.8, 7); a.model?.play('canalizar', { loop: true }); som(g, 'rugido', a); g.fx.shake(1);
  for (let n = 0; n < 2; n++) {
    let ang = olhar(a, g.player.a) + (n ? 1.4 : 0); const dir = n ? -1 : 1, raio = 8.5;
    g.boss.announce('Siga a luz que caminha!', 5);
    const seguro = () => ({ x: c.x + Math.sin(ang) * raio, z: c.z + Math.cos(ang) * raio });
    for (let t = 0; t < 4.4; t += 0.2) { // a luz caminha
      ang += dir * (t < 1 ? 0.01 : 0.07); const p = seguro(); a.data.luz = p;
      g.fx.ring(p.x, p.z, 3.4, 0xaaffee, 0.3, 0.2); g.fx.pillar(p.x, p.z, 0.7, 9, 0x9affe8, 0.3); g.fx.light(p.x, g.height(p.x, p.z) + 3, p.z, 0x9affe8, 30, 0.3, 9);
      if (g.rand() < 0.6) { const q = g.rand() * TAU, d = g.rand() * c.r; g.fx.burst({ x: c.x + Math.sin(q) * d, y: a.y + 8, z: c.z + Math.cos(q) * d, color: ROSA, n: 6, speed: 1, up: -6, size: 0.5, life: 0.9 }); }
      yield 0.2;
    }
    const p = seguro(), s: Shape = { kind: 'ring', x: p.x, z: p.z, r0: 3.4, r: 60 };
    g.telegraph(s, 1.3, undefined, { owner: a, color: 0xff2a5a }); g.fx.pillar(p.x, p.z, 0.9, 12, 0x9affe8, 1.3); yield 1.3;
    for (let i = 0; i < 46; i++) { const q = g.rand() * TAU, d = Math.sqrt(g.rand()) * c.r, x = c.x + Math.sin(q) * d, z = c.z + Math.cos(q) * d; if (hypot(x - p.x, z - p.z) > 5) estouro(g, x, z, 2.6, i % 2 ? ROSA : ROXO); }
    g.fx.shake(1); g.fx.punch(0.35); som(g, 'explosao', c); bate(g, a, s, 0.65); yield 1.0;
  }
  a.statuses = a.statuses.filter((s) => s.id !== 'invuln'); a.data.luz = null; a.model?.play('stun', { loop: true }); yield 2.2; a.model?.stop(0.3);
}
function* virada(g: Game, a: Actor, fase: number): Script {
  a.data.fase = fase; g.status(a, 'invuln', 3);
  g.stage.setAtmos(fase === 2 ? 'itapagipe' : 'comercio');
  const c = g.boss.center; yield* g.boss.leap(c.x, c.z, 0.8, 6); a.yaw = olhar(a, g.player.a);
  a.model?.play('roar'); som(g, 'rugido', a); g.fx.shake(1); g.fx.ring(a.x, a.z, c.r, fase === 2 ? ROXO : ROSA, 1, 0.5); g.fx.pillar(a.x, a.z, 3, 26, ROXO, 1.6);
  g.boss.announce(fase === 2 ? 'O Caos engole o céu!' : 'Desespero: a Arca vai se abrir!', 2.5);
  g.fx.burst({ x: a.x, y: a.y + 4, z: a.z, color: ROXO, n: 120, speed: 18, up: 6, size: 0.6, life: 1.2 });
  yield 2; a.statuses = a.statuses.filter((s) => s.id !== 'invuln');
}
/** morte: as seis Relíquias sobem e a luz limpa o céu */
function* morte(g: Game, a: Actor): Script {
  const x = a.x, z = a.z, y = g.height(x, z), orbes = COR.map((c) => g.fx.orb(c, 0.65)), look = new THREE.Vector3(x, y + 5, z), pos = new THREE.Vector3(x + 3, y + 14, z + 21);
  som(g, 'rugido', a);
  orbes.forEach((o, i) => g.fx.object(o, 8.5, (k) => { const t = k * 8.5, sobe = Math.min(1, t / 5), q = (i / 6) * TAU + t * (0.7 + t * 0.12), r = 6 * (1 - Math.max(0, t - 5.5) / 3); o.position.set(x + Math.sin(q) * r, y + 1 + sobe * sobe * 9 + Math.max(0, t - 6.5) * 6, z + Math.cos(q) * r); }));
  for (let t = 0; t < 8.5; t += 1 / 30) {
    const w = Math.min(1, t / 1.2, (8.5 - t) / 1); g.stage.cine = { pos, look, w: Math.max(0, w) }; look.y = y + 4 + Math.min(1, t / 6) * 5;
    const n = Math.round(t * 30);
    if (t < 4 && n % 12 === 0) { estouro(g, x + (g.rand() - 0.5) * 5, z + (g.rand() - 0.5) * 5, 2.5, g.rand() < 0.5 ? ROXO : ROSA); g.fx.shake(0.3); }
    if (n % 30 === 0 && t < 6) { const i = n / 30; som(g, 'sino', a); g.fx.pillar(x, z, 0.3 + i * 0.06, 12, COR[i % 6], 0.8); g.fx.ring(x, z, 3 + i * 2.5, COR[i % 6], 0.9, 0.08); }
    if (n === 180) { g.stage.setAtmos('tarde'); g.fx.pillar(x, z, 0.6, 30, 0xd9a836, 1.2); g.fx.ring(x, z, 30, 0xd9a836, 1.4, 0.06); g.fx.light(x, y + 8, z, 0xd9a836, 18, 1.2, 30); g.fx.burst({ x, y: y + 5, z, color: 0xd9a836, n: 50, speed: 20, up: 10, size: 0.22, life: 1.6 }); som(g, 'nivel', a); g.fx.shake(1); g.boss.announce('As Relíquias voltaram ao céu', 3); }
    yield 1 / 30;
  }
  g.stage.cine = null; g.stage.setAtmos(zoneAt(x, z).atmos);
}

export const boss: BossDef = {
  id: 'anhanga', name: 'Anhangá', title: 'Senhor do Caos', desc: 'O cervo espectral que roubou as Relíquias e quer abrir a Arca na Colina Sagrada.',
  hp: 4400, atk: 22, def: 14, speed: 5.2, r: 2.2, xp: 2000, aggro: 40, stagger: 170, bars: 100, arena: 21, music: 'final',
  model: anhangaModelo,
  *intro(g, a) {
    g.stage.setAtmos('comercio');
    vigiar(g, a, (venceu) => { if (venceu) g.run(morte(g, a), null); else g.stage.setAtmos(zoneAt(a.x, a.z).atmos); });
    a.model?.play('canalizar', { loop: true });
    for (let i = 0; i < 5; i++) g.fx.pillar(a.x + Math.sin((i / 5) * TAU) * 7, a.z + Math.cos((i / 5) * TAU) * 7, 0.35, 11, COR[i], 2.4);
    yield* cinematica(g, a, 6.4, 3.5, 1.5, ROXO);
  },
  *brain(g, a) {
    a.data.ghost = false; const d = a.data, hp = g.boss.phase;
    if (d.testando) { d.testando = false; } d.staggerMax = boss.stagger; d.stagger = Math.min(d.stagger || boss.stagger, boss.stagger);
    d.fase ??= 1;
    if (d.fase === 1 && hp < 0.66) { yield* virada(g, a, 2); return; }
    if (d.fase === 2 && hp < 0.33) { yield* virada(g, a, 3); return; }
    // mecânicas marcadas pela vida (uma vez cada)
    const feitas: Set<string> = (d.feitas ??= new Set<string>());
    const marcos: [string, number, () => Script][] = [['reliquias', 0.8, () => reliquias(g, a)], ['quebra', 0.52, () => quebra(g, a)], ['reliquias2', 0.42, () => reliquias(g, a)], ['quebra2', 0.2, () => quebra(g, a)], ['apocalipse', 0.1, () => apocalipse(g, a)]];
    const m = marcos.find(([id, lim]) => d.force === id || (hp < lim && !feitas.has(id)));
    if (m) { d.force = undefined; feitas.add(m[0]); (d.log ??= []).push(m[0]); yield* m[2](); return; }
    const f = d.fase as number, pressa = f === 3 ? 0.85 : 1, longe = hypot(g.player.a.x - a.x, g.player.a.z - a.z) > 10;
    const ops: [string, number][] = [['garras', longe ? 1.5 : 3], ['investida', longe ? 3 : 1.5], ['salto', longe ? 2.5 : 1.5], ['lancas', 2], ['raizes', f === 1 ? 2 : 0.8]];
    if (f >= 2) ops.push(['meteoros', 2], ['cruz', 2], ['vazio', 1.6], ['fendas', 1.8]);
    switch (escolher(g, a, ops)) {
      case 'garras': yield* garras(g, a, pressa); break;
      case 'investida': yield* investida(g, a, f === 3 ? 2 : 1); break;
      case 'salto': yield* salto(g, a, pressa); break;
      case 'lancas': yield* lancas(g, a, f); break;
      case 'raizes': yield* raizes(g, a); break;
      case 'meteoros': yield* meteoros(g, a, f === 3 ? 18 : 12); break;
      case 'cruz': yield* cruz(g, a, f === 3 ? 9 : 7); break;
      case 'vazio': yield* vazio(g, a); break;
      case 'fendas': yield* fendas(g, a); break;
    }
    // desespero: meteoros soltos entre os golpes
    if (f === 3) for (let i = 0; i < 3; i++) { const P = g.player.a, t = g.rand() * TAU; meteoro(g, a, dentro(g, P.x + Math.sin(t) * 5, P.z + Math.cos(t) * 5), 2.8); yield 0.25; }
    a.model?.stop(0.25);
    yield* g.boss.chase(7, f === 3 ? 0.4 : 0.8);
    yield f === 3 ? 0.6 : 0.8;
  },
};
