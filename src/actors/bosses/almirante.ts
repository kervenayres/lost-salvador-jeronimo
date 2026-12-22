/** Almirante Fantasma, "Sombra de 1624" — Terreiro de Jesus. */
import type { Actor, BossDef, Script, Shape } from '../../core/types';
import type { Game } from '../../game/game';
import { almiranteModelo, bala, destroco, navio } from './almirante_modelo';

const CIANO = 0x46d5ff, ESPECTRO = 0x8ff0ff, ROXO = 0x8a4bff, AZUL = 0x2f8bff;
// multiplicadores: golpe comum ≈ 9–13% da vida no nível 18 com equipamento comum
const M = { corte: 2.4, corte3: 3, tiro: 3.2, bomba: 2.6, passo: 2.8, estocada: 3.4, giro: 3, navio: 3.4, canhonada: 14 };

const fw = (yaw: number) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
const sfx = (g: Game, id: string, a: { x: number; z: number }) => g.bus.emit('sfx', { id, x: a.x, z: a.z });
const rumo = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(b.x - a.x, b.z - a.z);
const anim = (b: Actor, n: string, dur: number, hold = false) => b.model?.play(n, { dur, hold });
/** ponto puxado para dentro da arena */
function dentro(g: Game, x: number, z: number, folga = 1.5) { const c = g.boss.center, d = Math.hypot(x - c.x, z - c.z), m = c.r - folga; return d > m ? { x: c.x + ((x - c.x) / d) * m, z: c.z + ((z - c.z) / d) * m } : { x, z }; }
/** avança `d` metros em `t` segundos sem atravessar o jogador */
function* avanco(g: Game, b: Actor, d: number, t: number): Script { const f = fw(b.yaw); for (let q = 0; q < t; q += 1 / 30) { const P = g.player.a; if (Math.hypot(P.x - b.x, P.z - b.z) > b.r + 2) g.col.move(b, (f.x * d / t) / 30, (f.z * d / t) / 30, 1.2); yield 1 / 30; } }

function corteFx(g: Game, b: Actor, r: number, arco: number, dir: 1 | -1) {
  g.fx.slash({ x: b.x, y: b.y + 1.8, z: b.z, yaw: b.yaw, r, arc: arco, color: ESPECTRO, dur: 0.26, dir, width: 0.45 }); g.fx.slash({ x: b.x, y: b.y + 1.6, z: b.z, yaw: b.yaw, r: r * 0.8, arc: arco, color: ROXO, dur: 0.3, dir, delay: 0.04 }); sfx(g, 'pesado', b); g.fx.shake(0.18);
}
function explosao(g: Game, x: number, z: number, r: number) {
  const y = g.height(x, z); g.fx.burst({ x, y: y + 0.4, z, color: ESPECTRO, color2: ROXO, n: 26, speed: r * 2.4, up: 7, life: 0.55 }); g.fx.burst({ x, y: y + 0.3, z, color: 0x2b3a4a, n: 14, speed: r, up: 3, life: 0.9, size: 1.2, kind: 'smoke' }); g.fx.burst({ x, y: y + 0.2, z, color: 0x8a7a66, n: 10, speed: 5, up: 7, kind: 'rock' });
  g.fx.ring(x, z, r, CIANO, 0.35, 0.25); g.fx.decal('scorch', x, z, r * 0.8, 3, CIANO); g.fx.light(x, y + 2, z, CIANO, 40, 0.3, 14); sfx(g, 'explosao', { x, z }); g.fx.shake(0.22);
}
/** bala que cai do céu sobre (x,z) em `t` segundos, saindo de (ox,oy,oz) */
function obus(g: Game, ox: number, oy: number, oz: number, x: number, z: number, t: number) {
  const o = bala(), y = g.height(x, z); o.position.set(ox, oy, oz);
  g.fx.object(o, t, (k) => { o.position.set(ox + (x - ox) * k, oy + (y - oy) * k + Math.sin(k * Math.PI) * 9, oz + (z - oz) * k); o.rotation.x = k * 9; });
  g.fx.trail((p) => p.copy(o.position), CIANO, t, 0.45);
}
/** navio fantasma parado fora da arena, atirando para dentro */
function navioParado(g: Game, ang: number, dur: number) {
  const c = g.boss.center, n = navio(), x = c.x + Math.sin(ang) * (c.r + 4), z = c.z + Math.cos(ang) * (c.r + 4), y = g.height(x, z);
  n.rotation.y = ang + Math.PI / 2; n.scale.setScalar(0.75); n.position.set(x, y - 6, z);
  g.fx.object(n, dur, (k) => { const e = Math.min(1, k * dur / 0.6, (1 - k) * dur / 0.6); n.position.y = y - 7 * (1 - e) + Math.sin(k * 14) * 0.12; n.rotation.z = Math.sin(k * 9) * 0.04; });
  sfx(g, 'sino', { x, z }); g.fx.burst({ x, y: y + 1, z, color: 0x6fb8cc, n: 30, speed: 6, life: 1.4, size: 2, kind: 'smoke' });
  return { x, y: y + 2.4, z };
}

// ------------------------------------------------------------ padrões
function* combo(g: Game, b: Actor): Script {
  yield* g.boss.chase(4, 1.8, 1.2);
  const passos = [['corte1', 0.75, 2.2, 1, M.corte], ['corte2', 0.62, 2.2, -1, M.corte], ['corte3', 0.9, 1.5, 1, M.corte3]] as const;
  for (const [n, wind, arco, dir, mult] of passos) {
    yield* g.boss.face(0.18, 14);
    anim(b, n, wind / 0.66); g.run(avanco(g, b, n === 'corte3' ? 3 : 2, wind * 0.8), b);
    // o aviso acompanha o fim do avanço
    const f = fw(b.yaw), P = g.player.a, dist = Math.hypot(P.x - b.x, P.z - b.z), ad = Math.max(0, Math.min(n === 'corte3' ? 3 : 2, dist - b.r - 2));
    const s: Shape = n === 'corte3' ? { kind: 'rect', x: b.x + f.x * ad, z: b.z + f.z * ad, yaw: b.yaw, len: 9, wid: 3.6 } : { kind: 'cone', x: b.x + f.x * ad, z: b.z + f.z * ad, yaw: b.yaw, r: 6.4, angle: arco };
    yield* g.boss.strike(s, wind, { mult, knock: 4 }, () => {
      corteFx(g, b, 6.4, arco, dir);
      if (n === 'corte3') for (let i = 1; i <= 4; i++) { const x = s.x + f.x * i * 2.1, z = s.z + f.z * i * 2.1; g.fx.pillar(x, z, 0.8, 3.5, ESPECTRO, 0.35); g.fx.decal('crack', x, z, 1.4, 2.5, ROXO); }
    });
    yield 0.12;
  }
}
function* canhao(g: Game, b: Actor): Script {
  const tiros = g.boss.phase < 0.5 ? 2 : 1;
  for (let i = 0; i < tiros; i++) {
    anim(b, 'tiro', 1.6); yield* g.boss.face(0.3, 14);
    const s: Shape = { kind: 'rect', x: b.x, z: b.z, yaw: b.yaw, len: 26, wid: 3 };
    yield* g.boss.strike(s, 0.85, { mult: M.tiro, knock: 8 }, () => {
      const f = fw(b.yaw), y = b.y + 2.4, a = { x: b.x + f.x * 2, y, z: b.z + f.z * 2 }, z = { x: b.x + f.x * 26, y: y - 0.6, z: b.z + f.z * 26 };
      g.fx.beam(a, z, CIANO, 0.65, 0.26); g.fx.beam(a, z, 0xffffff, 0.2, 0.16); g.fx.burst({ ...a, color: ESPECTRO, n: 30, speed: 9, yaw: b.yaw, spread: 0.8, life: 0.4 }); g.fx.burst({ ...a, color: 0x394552, n: 12, speed: 3, life: 1, size: 1.3, kind: 'smoke' });
      const o = bala(); g.fx.object(o, 0.25, (k) => o.position.set(a.x + (z.x - a.x) * k, y, a.z + (z.z - a.z) * k));
      for (let d = 4; d < 26; d += 4) g.fx.ring(b.x + f.x * d, b.z + f.z * d, 1.5, CIANO, 0.3); g.fx.light(a.x, y, a.z, CIANO, 50, 0.25, 16); sfx(g, 'explosao', b); g.fx.shake(0.4);
      g.col.move(b, -f.x * 0.8, -f.z * 0.8, 1.2);
    });
    yield 0.3;
  }
}
function* artilharia(g: Game, b: Actor): Script {
  anim(b, 'ordem', 2.2); sfx(g, 'grito_guerra', b);
  const c = g.boss.center, ang = rumo(c, b) + Math.PI + (g.rand() - 0.5) * 2, n = g.boss.phase < 0.5 ? 9 : 6, dur = n * 0.28 + 2.6, origem = navioParado(g, ang, dur);
  yield 0.7;
  for (let i = 0; i < n; i++) {
    const P = g.player.a, a = g.rand() * 6.28, d = i % 3 === 0 ? 0 : 3 + g.rand() * 6, q = dentro(g, P.x + Math.sin(a) * d, P.z + Math.cos(a) * d, 1), r = 3, t = 1.25;
    const s: Shape = { kind: 'circle', x: q.x, z: q.z, r };
    g.telegraph(s, t, () => { explosao(g, q.x, q.z, r); g.hit(b, s, { mult: M.bomba, knock: 5 }); }, { owner: b });
    obus(g, origem.x, origem.y, origem.z, q.x, q.z, t);
    yield 0.28;
  }
  yield 1.1;
}
function* passo(g: Game, b: Actor): Script {
  anim(b, 'sumir', 0.45, true); sfx(g, 'portal', b); yield 0.45;
  g.fx.burst({ x: b.x, y: b.y + 2, z: b.z, color: 0x6fb8cc, n: 30, speed: 4, life: 0.8, size: 1.6, kind: 'smoke' }); g.fx.pillar(b.x, b.z, 1.4, 5, ESPECTRO, 0.4);
  b.model!.root.visible = false; b.data.ghost = true; yield 0.55;
  const P = g.player.a, f = fw(P.yaw), q = dentro(g, P.x - f.x * 3.6, P.z - f.z * 3.6, 2), o = g.col.resolve(q.x, q.z, 1.2, { x: 0, z: 0, blocked: false });
  b.x = o.x; b.z = o.z; b.yaw = rumo(b, P); b.data.ghost = false;
  g.fx.burst({ x: b.x, y: b.y + 2, z: b.z, color: 0x6fb8cc, n: 30, speed: 4, life: 0.8, size: 1.6, kind: 'smoke' }); g.fx.ring(b.x, b.z, 3, ROXO, 0.4); sfx(g, 'porta', b);
  b.model!.root.visible = true; anim(b, 'corte3', 0.8 / 0.66);
  yield* g.boss.strike({ kind: 'circle', x: b.x, z: b.z, r: 5 }, 0.8, { mult: M.passo, knock: 7 }, () => { corteFx(g, b, 5.5, 6.2, 1); g.fx.decal('crack', b.x, b.z, 4, 3, ROXO); });
  yield 0.35;
}
function* estocada(g: Game, b: Actor): Script {
  yield* g.boss.chase(6, 1.4, 1.2); yield* g.boss.face(0.25, 16);
  anim(b, 'estocada_prep', 1.1, true); sfx(g, 'aviso', b);
  const s: Shape = { kind: 'rect', x: b.x, z: b.z, yaw: b.yaw, len: 12, wid: 3.2 };
  g.telegraph(s, 1.1, undefined, { owner: b, color: AZUL });
  g.boss.announce('Brilho azul: CONTRA-ATAQUE pela frente!', 1.1);
  if (yield* g.boss.counterWindow(1.1)) return;
  anim(b, 'estocada', 0.8); const f = fw(b.yaw);
  g.hit(b, s, { mult: M.estocada, knock: 10 }); sfx(g, 'corte', b); g.fx.shake(0.3);
  g.fx.beam({ x: b.x, y: b.y + 2, z: b.z }, { x: b.x + f.x * 12, y: b.y + 1.6, z: b.z + f.z * 12 }, ESPECTRO, 0.8, 0.25);
  for (let i = 0; i < 6; i++) { g.col.move(b, f.x * 1.2, f.z * 1.2, 1.2); g.fx.burst({ x: b.x, y: b.y + 1.2, z: b.z, color: 0x6fb8cc, n: 5, speed: 2, life: 0.5, size: 1.2, kind: 'smoke' }); yield 1 / 30; }
  yield 0.6;
}
function* giro(g: Game, b: Actor): Script {
  yield* g.boss.chase(5, 1.5, 1.2);
  const fora = g.rand() < 0.5; // primeiro anel por fora ou miolo, depois o inverso
  const area = (dentroR: boolean): Shape => dentroR ? { kind: 'circle', x: b.x, z: b.z, r: 4.6 } : { kind: 'ring', x: b.x, z: b.z, r0: 4.6, r: 11 };
  for (let i = 0; i < 2; i++) {
    const miolo = fora ? i === 1 : i === 0, t = i ? 0.8 : 1.1;
    anim(b, 'giro_prep', t, true); sfx(g, 'arco', b);
    yield* g.boss.strike(area(miolo), t, { mult: M.giro, knock: miolo ? 9 : 4 }, () => {
      anim(b, 'giro', 0.55); const R = miolo ? 4.6 : 11; sfx(g, 'pesado', b); g.fx.shake(0.3);
      for (let j = 0; j < 4; j++) { g.fx.slash({ x: b.x, y: b.y + 2 - j * 0.3, z: b.z, yaw: j * 1.57, r: R, arc: 2.4, color: j % 2 ? ROXO : ESPECTRO, dur: 0.35, width: 0.25, delay: j * 0.05 }); g.fx.beam({ x: b.x, y: b.y + 2, z: b.z }, { x: b.x + Math.sin(j * 1.57 + 0.6) * R, y: b.y + 0.4, z: b.z + Math.cos(j * 1.57 + 0.6) * R }, 0x9fb8c4, 0.18, 0.3); }
      g.fx.ring(b.x, b.z, R, CIANO, 0.45, 0.4);
    });
    yield 0.45;
  }
}
/** proa do navio atravessa a arena numa faixa larga */
function* abordagem(g: Game, b: Actor): Script {
  const c = g.boss.center, P = g.player.a, yaw = g.rand() * 6.28, f = fw(yaw), lado = (P.x - c.x) * f.z - (P.z - c.z) * f.x, ox = c.x + f.z * lado, oz = c.z - f.x * lado;
  const s: Shape = { kind: 'rect', x: ox - f.x * c.r, z: oz - f.z * c.r, yaw, len: c.r * 2, wid: 8.5 };
  anim(b, 'ordem', 2.4); sfx(g, 'sino', b); g.boss.announce('Saia da rota do navio!', 1.8);
  yield* g.boss.strike(s, 1.8, { mult: 0, noFx: true });
  const n = navio(), L = c.r * 2 + 22, dur = 1.8, y = g.height(c.x, c.z); n.rotation.y = yaw; n.position.set(ox - f.x * L / 2, y - 1, oz - f.z * L / 2); n.scale.setScalar(1.15);
  g.fx.object(n, dur, (k) => { const d = -L / 2 + L * k, x = ox + f.x * d, z = oz + f.z * d; n.position.set(x, y - 1 - Math.max(0, Math.abs(d) - c.r) * 0.5 + Math.sin(k * 20) * 0.15, z); n.rotation.z = Math.sin(k * 16) * 0.05; });
  sfx(g, 'agua', b); sfx(g, 'rugido', b);
  let pegou = false;
  for (let t = 0; t < dur; t += 1 / 30) {
    const d = -L / 2 + L * (t / dur) + 8, px = ox + f.x * d, pz = oz + f.z * d;
    if (Math.abs(d) < c.r + 2) { g.fx.burst({ x: px, y: y + 0.5, z: pz, color: 0x8fe9ff, n: 6, speed: 8, up: 5, life: 0.5 }); g.fx.shake(0.12); if ((t * 30 | 0) % 4 === 0) { g.fx.decal('water', px, pz, 4, 2.5); g.fx.ring(px, pz, 4.5, CIANO, 0.4); } }
    const proa: Shape = { kind: 'rect', x: px - f.x * 4, z: pz - f.z * 4, yaw, len: 4, wid: 8.5 };
    if (!pegou && g.inShape(proa, P.x, P.z, P.r) && g.inShape(s, P.x, P.z, P.r)) { pegou = true; g.hit(b, proa, { mult: M.navio, knock: 14 }); }
    yield 1 / 30;
  }
}
function* invocar(g: Game, b: Actor): Script {
  anim(b, 'rugido', 1.6); sfx(g, 'grito_guerra', b); g.fx.ring(b.x, b.z, 12, CIANO, 0.8, 0.4); yield 0.8;
  g.boss.summon('soldado_holandes', 2, 7); g.boss.summon('mosqueteiro_holandes', 2, 10); yield 0.6;
}
/** mecânica: destroços caem; só quem está atrás de um deles (em relação ao chefe) escapa da canhonada */
function* esconder(g: Game, b: Actor): Script {
  const c = g.boss.center;
  g.boss.announce('Esconda-se atrás dos destroços!', 5); sfx(g, 'sino', b);
  anim(b, 'sumir', 0.5, true); yield 0.5;
  yield* g.boss.leap(c.x, c.z, 0.7, 5); g.fx.shake(0.4);
  anim(b, 'ordem', 6); const base = rumo(b, g.player.a) + 0.9;
  const pilhas = [0, 1, 2].map((i) => { const a = base + i * 2.094 + (g.rand() - 0.5) * 0.4, d = 8 + g.rand() * 1.5; return { x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d, a }; });
  const vida = 4.6 + 0.6; b.data.pilhas = pilhas;
  for (const p of pilhas) {
    const o = destroco(), y = g.height(p.x, p.z); o.position.set(p.x, y + 20, p.z); o.rotation.y = p.a; o.scale.setScalar(1.2);
    g.fx.telegraph({ kind: 'circle', x: p.x, z: p.z, r: 1.8 }, 0.7, 0x9a8a70);
    g.fx.object(o, vida, (k) => { const t = k * vida; o.position.y = t < 0.7 ? y + 20 * (1 - (t / 0.7) ** 2) : y - Math.max(0, t - vida + 0.5) * 4; });
    // área segura, em azul
    g.run((function* () { yield 0.7; explosao(g, p.x, p.z, 2); g.telegraph({ kind: 'rect', x: p.x + Math.sin(p.a) * 0.9, z: p.z + Math.cos(p.a) * 0.9, yaw: p.a, len: 4.5, wid: 3.6 }, 2.9, undefined, { owner: b, color: AZUL }); })(), b);
  }
  yield 1.2;
  const origem = navioParado(g, base + 1.05, 4);
  g.telegraph({ kind: 'ring', x: c.x, z: c.z, r0: c.r - 3, r: c.r }, 2.4, undefined, { owner: b }); // só a borda: um disco cheio escondia as áreas seguras
  yield 1.2;
  for (let i = 0; i < 14; i++) { const a = g.rand() * 6.28, d = 5 + g.rand() * 12; obus(g, origem.x, origem.y, origem.z, c.x + Math.sin(a) * d, c.z + Math.cos(a) * d, 1.2); }
  yield 1.2;
  const P = g.player.a;
  const salvo = pilhas.some((p) => { const vx = p.x - b.x, vz = p.z - b.z, L = Math.hypot(vx, vz), along = ((P.x - b.x) * vx + (P.z - b.z) * vz) / L, side = Math.abs((P.x - b.x) * vz - (P.z - b.z) * vx) / L; return along > L + 0.2 && along < L + 6 && side < 2.3; });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28 * 3, d = 3 + (i / 26) * (c.r - 3), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; g.after(i * 0.02, () => { if (i % 3 === 0) explosao(g, x, z, 3); else { g.fx.ring(x, z, 3, CIANO, 0.35, 0.07); g.fx.burst({ x, y: g.height(x, z) + 0.3, z, color: 0x8a7a66, n: 8, speed: 6, up: 7, kind: 'rock' }); } }); }
  g.fx.shake(0.9); g.fx.punch(0.7); b.data.ultimaCanhonada = salvo;
  if (!salvo) g.damage(b, P, { mult: M.canhonada, knock: 9, knockFrom: c });
  yield 1.4;
}

// ------------------------------------------------------------ névoa, limpeza e morte
function vigia(g: Game, b: Actor) {
  g.run((function* () {
    let t = 0;
    while (g.boss.active === b && !b.dead) {
      const m = b.model; if (!m) break;
      if (g.boss.staggered > 0) { m.root.visible = true; b.data.ghost = false; }
      if (m.root.visible && (t += 1) % 2 === 0) { const a = g.rand() * 6.28; g.fx.burst({ x: b.x + Math.sin(a) * 1.1, y: b.y + 0.25, z: b.z + Math.cos(a) * 1.1, color: 0x5fb4c8, n: 1, speed: 0.6, up: 0.5, life: 1.1, size: 1.1, kind: 'smoke' }); g.fx.burst({ x: b.x + Math.sin(a) * 0.8, y: b.y + 0.3 + g.rand() * 1.4, z: b.z + Math.cos(a) * 0.8, color: CIANO, n: 1, speed: 0.3, up: 1.2, life: 0.9, size: 0.18, kind: 'ember' }); }
      yield 0.08;
    }
    g.stage.cine = null; if (b.model) b.model.root.visible = true;
    if (b.hp > 0) return;
    // morte: a alma se desfaz em colunas de luz e o navio vem buscá-lo
    g.fx.shake(0.9); sfx(g, 'rugido', b);
    for (let i = 0; i < 14; i++) { const a = g.rand() * 6.28, d = g.rand() * 3, x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d; g.fx.pillar(x, z, 0.5, 6 + g.rand() * 4, i % 3 ? CIANO : ROXO, 0.8); g.fx.burst({ x, y: b.y + 1 + g.rand() * 3, z, color: ESPECTRO, color2: ROXO, n: 20, speed: 5, up: 6, life: 1 }); sfx(g, i % 3 ? 'gelo' : 'arcano', b); yield 0.18; }
    g.fx.ring(b.x, b.z, 16, CIANO, 1.1, 0.8); g.fx.pillar(b.x, b.z, 3, 18, 0xdffaff, 1.6); g.fx.light(b.x, b.y + 4, b.z, CIANO, 80, 1.5, 30); g.fx.shake(1); g.fx.punch(0.8); sfx(g, 'sino', b);
  })());
}

export const boss: BossDef = {
  id: 'almirante', name: 'Almirante Fantasma', title: 'Sombra de 1624', desc: 'Comandou a invasão e nunca aceitou o fim dela.',
  hp: 3800, atk: 20, def: 12, speed: 5, r: 1.6, xp: 800, aggro: 30, bars: 30, stagger: 85, arena: 18, model: almiranteModelo,
  *intro(g, b) {
    vigia(g, b); const c = { x: b.x, z: b.z }, y = b.y; b.model!.root.visible = false; b.yaw = rumo(b, g.player.a);
    const f = fw(b.yaw), olhar = { x: c.x, y: y + 2.8, z: c.z };
    g.stage.cine = { pos: { x: c.x + f.x * 13, y: y + 6, z: c.z + f.z * 13 } as any, look: olhar as any, w: 1 };
    navioParado(g, b.yaw + Math.PI, 2.6); yield 0.45;
    g.fx.pillar(c.x - f.x * 2.5, c.z - f.z * 2.5, 0.6, 9, ROXO, 0.7); g.fx.ring(c.x, c.z, 7, ROXO, 0.8, 0.12); sfx(g, 'portal', b); yield 0.35;
    b.model!.root.visible = true; anim(b, 'rugido', 1.8); yield 0.5;
    sfx(g, 'rugido', b); g.fx.shake(0.8); g.fx.ring(c.x, c.z, 14, CIANO, 0.9, 0.08); g.fx.burst({ x: c.x, y: y + 3, z: c.z, color: ESPECTRO, n: 24, speed: 10, size: 0.22, life: 0.7 });
    yield 1.2; g.stage.cine = null;
  },
  *brain(g, b) {
    const k = g.boss, d = b.data, P = g.player.a; if (b.model) b.model.root.visible = true; d.ghost = false;
    d.seen ??= {}; const roda = function* (nome: string, s: Script): Script { d.last = nome; d.seen[nome] = (d.seen[nome] ?? 0) + 1; yield* s; };
    if (!d.p2 && k.phase < 0.5) {
      d.p2 = true; k.announce('O navio fantasma atende ao chamado!', 3); g.fx.pillar(b.x, b.z, 2.5, 10, ROXO, 1.2); g.fx.shake(0.7);
      yield* roda('abordagem', abordagem(g, b)); return;
    }
    d.mecT ??= g.time + 30;
    if ((k.phase < 0.75 && !d.mec1) || g.time > d.mecT) { d.mec1 = true; d.mecT = g.time + 45; yield* roda('esconder', esconder(g, b)); yield 0.9; return; }
    if (d.p2 && g.time - (d.invT ?? -99) > 40 && !g.actors.some((a) => a.data.summon && !a.dead)) { d.invT = g.time; yield* roda('invocar', invocar(g, b)); return; }
    const dist = Math.hypot(P.x - b.x, P.z - b.z), perto = dist < 8;
    const L: [string, number][] = [['combo', perto ? 4 : 2], ['canhao', perto ? 1 : 3], ['artilharia', 2], ['passo', perto ? 1 : 3], ['estocada', 2], ['giro', perto ? 3 : 1]];
    if (d.p2) L.push(['abordagem', 2]);
    let op = L.filter(([n]) => n !== d.last && (d.seen[n] ?? 0) === 0 && g.rand() < 0.6); if (!op.length) op = L.filter(([n]) => n !== d.last);
    const nome = (d.force as string) ?? k.pick(...op), fn = { combo, canhao, artilharia, passo, estocada, giro, abordagem }[nome as 'combo'];
    yield* roda(nome, fn(g, b));
    yield* k.chase(5, d.p2 ? 0.6 : 0.95); yield* k.face(0.25);
  },
};
