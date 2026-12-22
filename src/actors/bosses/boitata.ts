/** Boitatá, "Serpente dos Mil Olhos" — Praça Cairu. */
import type { Actor, BossDef, Script, Shape } from '../../core/types';
import type { Game } from '../../game/game';
import { boitataModelo, corpo, N, raio } from './boitata_modelo';

const FOGO = 0xff7a1e, OURO = 0xffc92e, AZUL = 0x3f8dff, BRANCO = 0xfff3c0, CONTRA = 0x2f8bff;
// golpe comum ≈ 9–13% da vida no nível 21 com equipamento comum
const M = { bote: 3.2, cauda: 3, anel: 3.2, sopro: 3, orbe: 1.8, erupcao: 2.8, feixe: 2, olhar: 13 };

const fw = (yaw: number) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
const sfx = (g: Game, id: string, a: { x: number; z: number }) => g.bus.emit('sfx', { id, x: a.x, z: a.z });
const rumo = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(b.x - a.x, b.z - a.z);
const anim = (b: Actor, n: string, dur: number, hold = false) => b.model?.play(n, { dur, hold });
function dentro(g: Game, x: number, z: number, folga = 2) { const c = g.boss.center, d = Math.hypot(x - c.x, z - c.z), m = c.r - folga; return d > m ? { x: c.x + ((x - c.x) / d) * m, z: c.z + ((z - c.z) / d) * m } : { x, z }; }
function labaredas(g: Game, x: number, z: number, r: number, n = 14) {
  const y = g.height(x, z); g.fx.burst({ x, y: y + 0.3, z, color: FOGO, color2: OURO, n, speed: r * 1.6, up: 6, life: 0.6, kind: 'ember', size: 0.45 }); g.fx.burst({ x, y: y + 0.4, z, color: OURO, color2: 0xd8321a, n: n >> 1, speed: r, up: 4, life: 0.45 });
}
function boca(g: Game, b: Actor) { const f = fw(b.yaw); return { x: b.x + f.x * 3, y: b.y + 2.3, z: b.z + f.z * 3 }; }

// ------------------------------------------------------------ padrões
function* bote(g: Game, b: Actor): Script {
  const d = b.data;
  yield* g.boss.chase(9, 1.6, 1.1); yield* g.boss.face(0.3, 14);
  const contra = d.botes++ % 2 === 0;
  anim(b, 'bote_prep', contra ? 1.0 : 1.1, true); sfx(g, contra ? 'aviso' : 'rugido', b);
  const P = g.player.a, len = Math.max(10, Math.min(17, Math.hypot(P.x - b.x, P.z - b.z) + 5));
  const s: Shape = { kind: 'rect', x: b.x, z: b.z, yaw: b.yaw, len, wid: 4 };
  g.telegraph(s, 1.1, undefined, { owner: b, color: contra ? CONTRA : 0xff3b22 });
  if (contra) { g.boss.announce('Brilho azul: CONTRA-ATAQUE antes do bote!', 1.1); if (yield* g.boss.counterWindow(1.1)) return; }
  else yield 1.1;
  anim(b, 'bote', 1.0); sfx(g, 'pesado', b);
  const f = fw(b.yaw), alvo = dentro(g, b.x + f.x * (len - 3), b.z + f.z * (len - 3));
  g.run((function* () { for (let i = 1; i <= 6; i++) { const x = s.x + f.x * len * i / 6, z = s.z + f.z * len * i / 6; labaredas(g, x, z, 1.6, 10); g.fx.decal('scorch', x, z, 2, 3, FOGO); yield 0.035; } })());
  g.hit(b, s, { mult: M.bote, knock: 11 }); g.fx.shake(0.45);
  yield* g.boss.leap(alvo.x, alvo.z, 0.28, 0);
  yield 0.6;
}
/** a cauda se estica e varre um arco enorme; sobra uma fatia segura */
function* cauda(g: Game, b: Actor): Script {
  yield* g.boss.chase(7, 1.4, 1.1); yield* g.boss.face(0.3, 14);
  const c = corpo(b.model), dir = g.rand() < 0.5 ? 1 : -1, meio = b.yaw + dir * 0.5, abre = 4.4, ini = meio - dir * abre / 2;
  c.modo = 'cauda'; c.ang = ini; sfx(g, 'arco', b); anim(b, 'varrer', 2.2);
  const s: Shape = { kind: 'cone', x: b.x, z: b.z, yaw: meio, r: 11.5, angle: abre };
  yield* g.boss.strike(s, 1.25, { mult: 0, noFx: true });
  sfx(g, 'pesado', b); let pegou = false;
  for (let t = 0; t <= 0.55; t += 1 / 30) {
    const k = t / 0.55; c.ang = ini + dir * abre * k;
    for (const d of [5, 8, 10.8]) labaredas(g, b.x + Math.sin(c.ang) * d, b.z + Math.cos(c.ang) * d, 0.8, 3);
    g.fx.slash({ x: b.x, y: b.y + 0.9, z: b.z, yaw: c.ang, r: 11, arc: 0.5, color: FOGO, dur: 0.22, width: 0.5 });
    const P = g.player.a; if (!pegou && g.inShape({ kind: 'cone', x: b.x, z: b.z, yaw: c.ang, r: 11.5, angle: 0.55 }, P.x, P.z, P.r)) { pegou = true; g.hit(b, s, { mult: M.cauda, knock: 12 }); }
    g.fx.shake(0.1); yield 1 / 30;
  }
  yield 0.35; c.modo = 'trilha';
}
/** enrola o corpo na borda e fecha: só o miolo é seguro */
function* anel(g: Game, b: Actor): Script {
  const c = g.boss.center, a0 = rumo(c, b), ini = { x: c.x + Math.sin(a0) * 14, z: c.z + Math.cos(a0) * 14 };
  g.boss.announce('Fique no centro!', 3.6); anim(b, 'rugido', 1.2); sfx(g, 'rugido', b);
  yield* g.boss.leap(ini.x, ini.z, 0.6, 2);
  const R = 9, aviso: Shape = { kind: 'ring', x: c.x, z: c.z, r0: R, r: c.r };
  g.telegraph(aviso, 3.3, undefined, { owner: b });
  b.data.ghost = true; const dur = 3.3, voltas = 2.1; let marca = 0;
  for (let t = 0; t < dur; t += 1 / 60) {
    const k = t / dur, a = a0 + k * voltas * 6.283, r = 16 - 5.5 * k;
    b.x = c.x + Math.sin(a) * r; b.z = c.z + Math.cos(a) * r; b.yaw = a + 1.5708;
    if (++marca % 3 === 0) { g.fx.burst({ x: b.x, y: b.y + 0.3, z: b.z, color: FOGO, color2: AZUL, n: 4, speed: 1, up: 3, life: 1.2, kind: 'ember', size: 0.5 }); g.fx.decal('scorch', b.x, b.z, 1.8, 2.2, FOGO); }
    b.model?.setMove(8); yield 1 / 60;
  }
  for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.283, r = R + 1 + (i % 3) * 3, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; labaredas(g, x, z, 1.6, 6); if (i % 3 === 0) g.fx.pillar(x, z, 1.2, 6, FOGO, 0.6); }
  g.fx.ring(c.x, c.z, R, OURO, 0.5, 0.6); g.hit(b, aviso, { mult: M.anel, knock: 5, status: { id: 'burn', dur: 2, v: 0.15 } }); sfx(g, 'fogo', c); sfx(g, 'explosao', c); g.fx.shake(0.6);
  b.data.ghost = false; b.model?.setMove(0); b.yaw = rumo(b, g.player.a); yield 0.8;
}
function* sopro(g: Game, b: Actor): Script {
  yield* g.boss.chase(8, 1.4, 1.1); yield* g.boss.face(0.25, 14);
  const dir = g.rand() < 0.5 ? 1 : -1, giro = g.boss.phase < 0.5 ? 2.6 : 2.0, ini = b.yaw - dir * 0.75, angle = 0.8, r = 14, dur = 2.2;
  b.yaw = ini; anim(b, 'sopro', dur + 1.6); sfx(g, 'aviso', b);
  yield* g.boss.strike({ kind: 'cone', x: b.x, z: b.z, yaw: ini, r, angle }, 1.05, { mult: 0, noFx: true });
  let pegou = false, q = 0;
  for (let t = 0; t < dur; t += 1 / 30) {
    b.yaw = ini + dir * giro * (t / dur); const m = boca(g, b);
    g.fx.burst({ ...m, color: OURO, color2: 0xe8421a, n: 10, speed: 17, up: 0.3, yaw: b.yaw, spread: angle * 0.8, life: 0.7, size: 0.75, grav: 1, drag: 0.4 });
    if (q++ % 3 === 0) { const d = 4 + g.rand() * 8, a = b.yaw + (g.rand() - 0.5) * angle * 0.7; g.fx.decal('scorch', b.x + Math.sin(a) * d, b.z + Math.cos(a) * d, 1.6, 2, FOGO); g.fx.light(m.x, m.y, m.z, FOGO, 30, 0.2, 14); }
    if (q % 9 === 0) sfx(g, 'fogo', b);
    const cone: Shape = { kind: 'cone', x: b.x, z: b.z, yaw: b.yaw, r, angle };
    // aviso curto adiantado mostra para onde o fogo vai
    if (q % 8 === 1 && t < dur - 0.6) g.fx.telegraph({ ...cone, yaw: b.yaw + dir * giro * 0.6 / dur }, 0.6, 0xff8a2a);
    const P = g.player.a; if (!pegou && t > 0.15 && g.inShape(cone, P.x, P.z, P.r * 0.5)) { pegou = true; g.hit(b, cone, { mult: M.sopro, knock: 4, status: { id: 'burn', dur: 2, v: 0.12 } }); }
    yield 1 / 30;
  }
  yield 0.6;
}
/** olhos soltos que perseguem devagar */
function* orbes(g: Game, b: Actor): Script {
  anim(b, 'rugido', 1.5); sfx(g, 'arcano', b);
  const n = g.boss.phase < 0.5 ? 6 : 4;
  const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + g.rand(); return dentro(g, b.x + Math.sin(a) * 4.5, b.z + Math.cos(a) * 4.5); });
  for (const p of pts) g.fx.telegraph({ kind: 'circle', x: p.x, z: p.z, r: 1 }, 0.9, OURO);
  yield 0.9;
  for (const p of pts) {
    const P = g.player.a, o = g.fx.orb(OURO, 0.6);
    g.projectile({ src: b, x: p.x, z: p.z, y: g.height(p.x, p.z) + 1.3, yaw: rumo(p, P), speed: 5.2, r: 0.55, life: 5, homing: 1.5, target: P, wall: false, obj: o, hit: { mult: M.orbe, knock: 3, color: OURO }, onHit: () => { g.fx.burst({ x: o.position.x, y: o.position.y, z: o.position.z, color: OURO, n: 18, speed: 6 }); } });
    yield 0.18;
  }
  yield 1.0;
}
/** mergulha no chão e irrompe em colunas de luz */
function* mergulho(g: Game, b: Actor): Script {
  const c = corpo(b.model); sfx(g, 'rugido', b); anim(b, 'bote', 0.9);
  g.fx.ring(b.x, b.z, 5, FOGO, 0.5, 0.5); b.data.ghost = true;
  for (let t = 0; t < 0.6; t += 1 / 30) { c.mergulho = t / 0.6; labaredas(g, b.x, b.z, 2.5, 4); yield 1 / 30; }
  c.mergulho = 1; b.model!.root.visible = false; g.status(b, 'invuln', 9);
  const n = g.boss.phase < 0.5 ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const P = g.player.a, q = dentro(g, P.x, P.z, 1), s: Shape = { kind: 'circle', x: q.x, z: q.z, r: 3.2 };
    const ult = i === n - 1;
    g.telegraph(s, 0.95, () => { g.fx.pillar(q.x, q.z, 2.6, 11, i % 2 ? AZUL : OURO, 0.7); labaredas(g, q.x, q.z, 3, 24); g.fx.decal('crack', q.x, q.z, 3, 3, FOGO); sfx(g, 'explosao', q); g.fx.shake(0.35); g.hit(b, s, { mult: M.erupcao, knock: 6 }); }, { owner: b });
    if (ult) { yield 0.95; b.x = q.x; b.z = q.z; } else yield 0.6;
  }
  c.seg.length = 0; c.trilha.length = 0; b.statuses = b.statuses.filter((s) => s.id !== 'invuln'); b.data.ghost = false; b.yaw = rumo(b, g.player.a); b.model!.root.visible = true; anim(b, 'rugido', 1.2);
  for (let t = 0; t < 0.45; t += 1 / 30) { c.mergulho = 1 - t / 0.45; yield 1 / 30; }
  c.mergulho = 0; yield 0.8;
}
/** fase 2: três feixes giratórios saem dos olhos; ande junto, no corredor */
function* feixes(g: Game, b: Actor): Script {
  const c = g.boss.center; anim(b, 'rugido', 0.9);
  yield* g.boss.leap(c.x, c.z, 0.7, 4); g.boss.announce('Os Mil Olhos se abrem: corra nos corredores!', 2.5);
  const dur = 5, vel = (g.rand() < 0.5 ? 1 : -1) * 0.55, base = rumo(b, g.player.a) + 1.047, len = c.r + 1;
  anim(b, 'encarar', dur + 1.6); sfx(g, 'arcano', b);
  const rect = (a: number): Shape => ({ kind: 'rect', x: b.x, z: b.z, yaw: a, len, wid: 2 });
  for (let i = 0; i < 3; i++) g.telegraph(rect(base + i * 2.094), 1.3, undefined, { owner: b });
  yield 1.3;
  let prox = 0, q = 0;
  for (let t = 0; t < dur; t += 1 / 30) {
    const a = base + vel * t; b.yaw = a; q++;
    for (let i = 0; i < 3; i++) {
      const y = a + i * 2.094, f = fw(y), olho = { x: b.x + f.x * 1.6, y: b.y + 3.6, z: b.z + f.z * 1.6 }, fim = { x: b.x + f.x * len, y: g.height(b.x + f.x * len, b.z + f.z * len) + 0.3, z: b.z + f.z * len }, pe = { x: b.x + f.x * 2, y: b.y + 0.4, z: b.z + f.z * 2 };
      g.fx.beam(pe, fim, OURO, 1.1, 0.08); g.fx.beam(pe, fim, BRANCO, 0.4, 0.08); g.fx.beam(olho, { x: b.x + f.x * 7, y: fim.y, z: b.z + f.z * 7 }, FOGO, 0.5, 0.08);
      if (q % 4 === i) g.fx.burst({ x: b.x + f.x * (3 + g.rand() * 13), y: b.y + 0.3, z: b.z + f.z * (3 + g.rand() * 13), color: OURO, n: 4, speed: 2, up: 3, kind: 'ember' });
      const P = g.player.a; if (t > prox && g.inShape(rect(y), P.x, P.z, P.r * 0.4)) { prox = t + 1.1; g.damage(b, P, { mult: M.feixe, color: OURO }); }
    }
    if (q % 10 === 0) sfx(g, 'raio', b);
    yield 1 / 30;
  }
  yield 0.9;
}
/** mecânica: clarão total; quem estiver olhando para a serpente é fulminado */
function* naoOlhe(g: Game, b: Actor): Script {
  const c = corpo(b.model);
  yield* g.boss.face(0.3, 14);
  const dur = 2.8; g.boss.announce('NÃO OLHE! Vire as costas para o Boitatá!', dur);
  anim(b, 'encarar', dur + 0.6); sfx(g, 'aviso', b);
  // sem tapete amarelo na arena: um círculo sob a serpente marca o tempo e o fio do olhar diz se o herói está seguro (verde) ou não (vermelho)
  g.fx.telegraph({ kind: 'circle', x: b.x, z: b.z, r: 4.5 }, dur, 0xffb000);
  const vendo = () => { const p = g.player.a, f = fw(p.yaw), dx = b.x - p.x, dz = b.z - p.z, l = Math.hypot(dx, dz) || 1; return (f.x * dx + f.z * dz) / l > -0.15; };
  for (let t = 0; t < dur; t += 0.1) {
    { const p = g.player.a, cor = vendo() ? 0xff2a1a : 0x2bff6a; g.fx.beam({ x: b.x, y: b.y + 3, z: b.z }, { x: p.x, y: p.y + 0.3, z: p.z }, cor, 0.22, 0.12); g.fx.ring(p.x, p.z, 1.4, cor, 0.16, 0.14); }
    const k = t / dur; c.brilho = k; b.yaw = rumo(b, g.player.a); const h = { x: b.x, y: b.y + 4.2, z: b.z };
    g.fx.burst({ ...h, color: BRANCO, color2: OURO, n: 1 + (k * 4 | 0), speed: 1 + k * 4, up: 2, life: 0.35, size: 0.2 + k * 0.2 }); g.fx.light(h.x, h.y, h.z, OURO, 8 + k * 18, 0.15, 14);
    if ((t * 10 | 0) % 5 === 0) { g.fx.ring(b.x, b.z, 3 + k * 8, OURO, 0.4, 0.07); sfx(g, 'sino', b); }
    yield 0.1;
  }
  c.brilho = 0; const P = g.player.a, olhando = vendo();
  g.fx.pillar(b.x, b.z, 1.2, 9, OURO, 0.45); g.fx.ring(b.x, b.z, g.boss.center.r + 4, OURO, 0.6, 0.08); g.fx.light(b.x, b.y + 5, b.z, OURO, 35, 0.35, 18); g.fx.shake(0.7); g.fx.punch(0.35); sfx(g, 'raio', b);
  b.data.ultimoOlhar = !olhando;
  if (olhando) { g.damage(b, P, { mult: M.olhar, color: OURO }); g.status(P, 'stun', 1.8, 0, b); } else g.bus.emit('sfx', { id: 'cura', x: P.x, z: P.z });
  yield 1.1;
}

// ------------------------------------------------------------ fogo no corpo, limpeza e morte
function vigia(g: Game, b: Actor) {
  g.run((function* () {
    let q = 0; const c = corpo(b.model);
    while (g.boss.active === b && !b.dead) {
      if (g.boss.staggered > 0) { c.modo = 'trilha'; c.mergulho = 0; c.brilho = 0; b.data.ghost = false; if (b.model) b.model.root.visible = true; }
      const p = c.seg[(q++ * 7) % N]; if (p && b.model?.root.visible) g.fx.burst({ x: p.x, y: b.y + p.y + 0.5, z: p.z, color: q % 3 ? FOGO : AZUL, n: 2, speed: 0.6, up: 2.2, life: 0.8, size: 0.35, kind: 'ember' });
      yield 0.06;
    }
    g.stage.cine = null; if (b.model) b.model.root.visible = true; c.modo = 'trilha'; c.mergulho = 0; c.brilho = 0;
    if (b.hp > 0) return;
    c.morto = 1; g.fx.shake(0.8); sfx(g, 'rugido', b);
    yield 1.0;
    // o fogo sai do corpo, da cauda à cabeça
    for (let i = N - 1; i >= 0; i--) { const p = c.seg[i]; if (!p) continue; g.fx.pillar(p.x, p.z, raio(i) * 1.3, 5 + raio(i) * 4, i % 3 ? OURO : AZUL, 0.8); labaredas(g, p.x, p.z, 2, 14); g.fx.decal('scorch', p.x, p.z, raio(i) * 2, 5, FOGO); if (i % 2) sfx(g, 'fogo', p); g.fx.shake(0.15); yield 0.09; }
    g.fx.pillar(b.x, b.z, 3.5, 22, BRANCO, 1.8); g.fx.ring(b.x, b.z, 18, OURO, 1.2, 1); g.fx.light(b.x, b.y + 4, b.z, OURO, 100, 1.6, 36); g.fx.shake(1); g.fx.punch(0.9); sfx(g, 'sino', b); sfx(g, 'explosao', b);
    for (let i = 0; i < 24; i++) { g.fx.burst({ x: b.x + (g.rand() - 0.5) * 8, y: b.y + 1, z: b.z + (g.rand() - 0.5) * 8, color: OURO, color2: BRANCO, n: 6, speed: 1, up: 7, life: 2, size: 0.3, kind: 'ember' }); yield 0.07; }
  })());
}

export const boss: BossDef = {
  id: 'boitata', name: 'Boitatá', title: 'Serpente dos Mil Olhos', desc: 'O fogo que guardava as matas, agora cego de Caos.',
  hp: 3800, atk: 20, def: 12, speed: 5.5, r: 2, xp: 900, aggro: 30, bars: 35, stagger: 85, arena: 18, model: boitataModelo,
  *intro(g, b) {
    vigia(g, b); const c = corpo(b.model), y = b.y; b.yaw = rumo(b, g.player.a); const f = fw(b.yaw), lado = { x: f.z, z: -f.x };
    b.model!.root.visible = false; c.mergulho = 1;
    g.stage.cine = { pos: { x: b.x + f.x * 14 + lado.x * 5, y: y + 8, z: b.z + f.z * 14 + lado.z * 5 } as any, look: { x: b.x, y: y + 2.6, z: b.z } as any, w: 1 };
    for (let i = 0; i < 5; i++) { labaredas(g, b.x + (g.rand() - 0.5) * 6, b.z + (g.rand() - 0.5) * 6, 2, 16); g.fx.shake(0.25); yield 0.14; }
    g.fx.pillar(b.x, b.z, 3, 12, FOGO, 0.9); g.fx.ring(b.x, b.z, 9, OURO, 0.8, 0.5); sfx(g, 'explosao', b); b.model!.root.visible = true; anim(b, 'rugido', 1.8);
    for (let t = 0; t < 0.6; t += 1 / 30) { c.mergulho = 1 - t / 0.6; yield 1 / 30; }
    c.mergulho = 0; sfx(g, 'rugido', b); g.fx.shake(0.9); g.fx.ring(b.x, b.z, 16, FOGO, 1, 0.8); for (let i = 0; i < N; i += 2) { const p = c.seg[i]; if (p) g.fx.pillar(p.x, p.z, 0.8, 5, i % 4 ? AZUL : FOGO, 0.7); }
    yield 1.1; g.stage.cine = null;
  },
  *brain(g, b) {
    const k = g.boss, d = b.data, P = g.player.a, c = corpo(b.model); c.modo = 'trilha'; c.mergulho = 0; c.brilho = 0; d.ghost = false; b.model!.root.visible = true;
    d.seen ??= {}; d.botes ??= 0; const roda = function* (nome: string, s: Script): Script { d.last = nome; d.seen[nome] = (d.seen[nome] ?? 0) + 1; yield* s; };
    if (!d.p2 && k.phase < 0.5) {
      d.p2 = true; k.announce('Os Mil Olhos despertam!', 2.5); anim(b, 'rugido', 1.8); sfx(g, 'rugido', b); g.fx.shake(0.8); g.fx.ring(b.x, b.z, 16, AZUL, 1, 0.8); g.fx.pillar(b.x, b.z, 3, 14, AZUL, 1.2);
      yield 1.6; yield* roda('feixes', feixes(g, b)); return;
    }
    d.mecT ??= g.time + 30;
    if ((k.phase < 0.72 && !d.mec1) || g.time > d.mecT) { d.mec1 = true; d.mecT = g.time + 42; yield* roda('naoOlhe', naoOlhe(g, b)); yield 0.7; return; }
    const dist = Math.hypot(P.x - b.x, P.z - b.z), perto = dist < 9;
    const L: [string, number][] = [['bote', perto ? 2 : 4], ['cauda', perto ? 4 : 1], ['anel', 2], ['sopro', 3], ['orbes', 2], ['mergulho', perto ? 1 : 3]];
    if (d.p2) L.push(['feixes', 2.5]);
    let op = L.filter(([n]) => n !== d.last && !d.seen[n] && g.rand() < 0.6); if (!op.length) op = L.filter(([n]) => n !== d.last);
    const nome = (d.force as string) ?? k.pick(...op), fn = { bote, cauda, anel, sopro, orbes, mergulho, feixes, naoOlhe }[nome as 'bote'];
    yield* roda(nome, fn(g, b));
    yield* k.chase(7, d.p2 ? 0.6 : 0.95); yield* k.face(0.25);
  },
};
