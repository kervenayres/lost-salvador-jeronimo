/** Vitória / Campo Grande: saci e assombração */
import * as THREE from 'three';
import type { MobDef } from '../../core/types';
import { RigBuilder, type BoneDef, type Clip, type Pose, type V3 } from '../rig';
import { TAU } from '../../core/math';
import { CAOS, RUNA, bola, clip, osso, parado, rumo, sumir } from './lote1_util';

const S = Math.sin, LADOS = [['L', 1], ['R', -1]] as const;
const bracos = (x: number, z: number, lo = 0): Pose => ({ bracoL: { r: [x, 0, z] }, bracoR: { r: [x, 0, -z] }, maoL: { r: [lo, 0, 0] }, maoR: { r: [lo, 0, 0] } });
const esqueleto = (alt: number): BoneDef[] => { const b: BoneDef[] = [{ name: 'body', parent: null, pos: [0, alt, 0] }, { name: 'head', parent: 'body', pos: [0, 0.5, 0] }]; for (const [s, q] of LADOS) b.push({ name: 'braco' + s, parent: 'body', pos: [q * 0.2, 0.36, 0] }, { name: 'mao' + s, parent: 'braco' + s, pos: [q * 0.04, -0.27, 0] }); return b; };

// ------------------------------------------------------------------ saci
function saci() {
  const b = new RigBuilder(esqueleto(0.72), 'saci'); b.bone('perna', 'body', [0, 0, 0]).bone('pe', 'perna', [0, -0.3, 0.02]);
  for (let i = 0; i < 3; i++) b.bone('vento' + i, null, [0, 0.1 + i * 0.28, 0]);
  const pele = '#3a2450', capa = '#4a2f66', capa2 = '#6b45a0', gorro = '#e5232e';
  b.part('body', (k) => {
    k.lathe([[0.001, -0.06], [0.19, -0.02], [0.14, 0.14], [0.19, 0.34], [0.2, 0.42], [0.07, 0.52]], capa, [0, 0, 0], { seg: 10 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; osso(k, [S(a) * 0.16, 0.02, Math.cos(a) * 0.14], [S(a) * 0.28, -0.16 - (i % 3) * 0.05, Math.cos(a) * 0.25], 0.065, 0.003, i % 2 ? capa : capa2, {}, 4); }
    k.geo(new THREE.TorusGeometry(0.16, 0.025, 5, 12), gorro, { p: [0, 0.14, 0], r: [1.5708, 0, 0] }); k.sphere(0.04, RUNA, [0, 0.3, 0.18], { seg: 6, glow: 0.52 });
  });
  b.part('head', (k) => {
    k.sphere(0.165, capa2, [0, 0.11, -0.02], { seg: 12, s: [1.05, 1.05, 1.05] }); k.sphere(0.12, '#0d0616', [0, 0.095, 0.075], { seg: 10, s: [1, 1.05, 0.75] }); // capuz com rosto de sombra
    for (const q of [-1, 1]) k.sphere(0.034, '#ffd23a', [q * 0.05, 0.11, 0.16], { seg: 7, s: [1.1, 0.75, 0.6], glow: 0.64 });
    k.geo(new THREE.TorusGeometry(0.145, 0.04, 6, 14), gorro, { p: [0, 0.22, -0.02], r: [1.42, 0, 0] }, { rough: 0.8 });
    const p: V3[] = [[0, 0.22, -0.02], [0, 0.4, -0.06], [0.03, 0.51, -0.22], [0.07, 0.45, -0.42]]; osso(k, p[0], p[1], 0.15, 0.095, gorro, {}, 10); k.sphere(0.095, gorro, p[1], { seg: 8 }); osso(k, p[1], p[2], 0.095, 0.052, gorro); k.sphere(0.052, gorro, p[2], { seg: 6 }); osso(k, p[2], p[3], 0.052, 0.012, gorro);
  });
  for (const [s, q] of LADOS) { b.part('braco' + s, (k) => { osso(k, [0, 0, 0], [q * 0.04, -0.27, 0], 0.075, 0.048, capa); }); b.part('mao' + s, (k) => { osso(k, [0, 0, 0], [0, -0.18, 0.03], 0.04, 0.032, pele); k.sphere(0.05, pele, [0, -0.21, 0.035], { seg: 7 }); for (let i = -1; i <= 1; i++) osso(k, [i * 0.025, -0.23, 0.04], [i * 0.05, -0.33, 0.07], 0.016, 0.002, pele, {}, 4); }); }
  b.part('perna', (k) => { osso(k, [0, 0.03, 0], [0, -0.3, 0.02], 0.095, 0.065, pele); k.sphere(0.066, pele, [0, -0.3, 0.02], { seg: 7 }); });
  b.part('pe', (k) => { osso(k, [0, 0, 0], [0, -0.27, -0.02], 0.06, 0.035, pele); k.sphere(0.07, pele, [0, -0.3, 0.04], { seg: 8, s: [0.9, 0.6, 1.6] }); });
  // redemoinho: arcos de vento que giram em volta
  for (let i = 0; i < 3; i++) b.part('vento' + i, (k) => {
    const r = [0.26, 0.42, 0.6][i], cores = ['#e8f6ff', '#bfe8f2', '#cdbcff'];
    for (let j = 0; j < 3; j++) { const arco = 1.5 - j * 0.12, g = new THREE.TorusGeometry(r * (1 - j * 0.05), 0.024 + i * 0.005, 4, 10, arco); const pos = g.attributes.position; for (let v = 0; v < pos.count; v++) { const a = Math.atan2(pos.getY(v), pos.getX(v)), f = Math.max(0, Math.min(1, a / arco)), th = 0.15 + 0.85 * S(f * Math.PI), cx = Math.cos(a) * r * (1 - j * 0.05), cy = S(a) * r * (1 - j * 0.05); pos.setXYZ(v, cx + (pos.getX(v) - cx) * th, cy + (pos.getY(v) - cy) * th, pos.getZ(v) * th + f * 0.16); } g.computeVertexNormals(); k.geo(g, cores[(i + j) % 3], { r: [-1.5708, (j / 3) * TAU, 0] }, { glow: 0.14, rough: 1 }); }
    for (let j = 0; j < 4; j++) { const a = j * 1.7 + i; k.box(0.07, 0.012, 0.04, j % 2 ? '#6a8a3a' : '#c4803a', [S(a) * r * 1.05, 0.05 + j * 0.04, Math.cos(a) * r * 1.05], {}, [a, a, 0.5]); }
  });
  const voo = (inc: number, amp: number): Clip => ({ dur: 1, loop: true, fn: (_t, p, s) => { const a = s.time * 7; p.pos('body', S(a * 0.5) * 0.04, Math.abs(S(a * 0.5)) * amp, 0).rot('body', inc, S(a * 0.5) * 0.2, S(a * 0.5) * 0.08).rot('head', -inc * 0.7, 0, -S(a * 0.5) * 0.1).rot('perna', -0.35 + S(a) * 0.12).rot('pe', 0.7); for (const [n, q] of LADOS) p.rot('braco' + n, -0.2 + inc * 1.6, 0, q * (0.9 + S(a + q) * 0.25)).rot('mao' + n, -0.7); } });
  return b.build({ height: 1.6, runSpeed: 4.8, scale: 1.08, post: (bn, t) => { for (let i = 0; i < 3; i++) { const v = bn['vento' + i]; v.rotation.y = t * (11 - i * 2.5) + i * 2; v.rotation.x = S(t * 5 + i) * 0.08; const s = 1 + S(t * 6 + i * 2) * 0.07; v.scale.set(s, 1, s); } }, anims: {
    idle: voo(0.05, 0.09), walk: voo(0.3, 0.07), run: voo(0.45, 0.07),
    attack: clip(1.5, { 0.42: { body: { r: [-0.35, -0.8, 0], p: [0, 0.18, -0.1] }, perna: { r: [-1.2, 0, 0] }, pe: { r: [1.6, 0, 0] }, ...bracos(0.6, 1.5, -0.4) }, 0.54: { body: { r: [0.45, 0.2, 0], p: [0, -0.05, 0.2] }, perna: { r: [0.4, 0, 0] }, ...bracos(-1.7, 0.1, -0.1) }, 0.76: { body: { r: [0.35, 0.1, 0], p: [0, -0.02, 0.14] }, ...bracos(-1.5, 0.15, -0.1) } }),
    giro: { dur: 1, fn: (t, p) => { const k = Math.min(1, t / 0.75); p.rot('body', 0.1, k * TAU * 3 * (1 - (1 - k) * 0.3), 0).pos('body', 0, S(k * Math.PI) * 0.2, 0).rot('perna', -0.9 * S(k * Math.PI)).rot('pe', 0.8).rot('bracoL', 0, 0, 1.5).rot('bracoR', 0, 0, -1.5); } },
    hit: clip(0.3, { 0.3: { body: { r: [-0.4, 0.5, 0.2], p: [0, 0, -0.1] }, ...bracos(0.2, 1.2) } }),
    die: clip(0.9, { 0.45: { body: { r: [0.2, 4, 0.3], p: [0, 0.3, 0] }, ...bracos(-0.5, 2) }, 1: { body: { r: [1.45, TAU + 1, 0.2], p: [0, -0.56, 0] }, perna: { r: [0.2, 0, 0] }, head: { r: [-0.4, 0.5, 0] }, vento0: { r: [0, 0, 0], s: 0.01 }, vento1: { r: [0, 0, 0], s: 0.01 }, vento2: { r: [0, 0, 0], s: 0.01 }, ...bracos(-0.4, 1.4) } }, true),
    stun: { dur: 1.2, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('body', 0, -0.12, 0).rot('body', 0.25, 0, a * 0.3).rot('head', 0.45, 0, a * 0.4).rot('bracoL', 0, 0, 0.25).rot('bracoR', 0, 0, -0.25).rot('perna', -0.2).rot('pe', 0.4); } },
  } });
}

// ------------------------------------------------------------------ assombração
function assombracao() {
  const b = new RigBuilder(esqueleto(1.05), 'assombracao'); b.bone('saia', 'body', [0, 0, 0]).bone('cauda', 'saia', [0, -0.5, -0.05]);
  const veu = '#b9c8ee', sombra = '#7388cc', fundo = '#4a58a0';
  b.part('body', (k) => {
    k.lathe([[0.001, -0.06], [0.15, -0.02], [0.11, 0.08], [0.16, 0.28], [0.19, 0.38], [0.06, 0.5]], veu, [0, 0, 0], { seg: 12, glow: 0.02 });
    k.geo(new THREE.TorusGeometry(0.125, 0.024, 5, 14), fundo, { p: [0, 0.06, 0], r: [1.5708, 0, 0] }, { glow: 0.05 });
    k.sphere(0.052, CAOS, [0, 0.29, 0.155], { seg: 7, s: [0.8, 1.2, 0.6], glow: 0.52 });
  });
  b.part('saia', (k) => {
    k.lathe([[0.33, -0.68], [0.28, -0.45], [0.18, -0.18], [0.12, 0.04]], veu, [0, 0, 0], { seg: 14, glow: 0.02 }); k.lathe([[0.4, -0.78], [0.32, -0.5], [0.2, -0.2]], sombra, [0, 0, 0], { seg: 14, glow: 0.02 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; osso(k, [S(a) * 0.34, -0.7, Math.cos(a) * 0.34], [S(a) * 0.48, -0.98 + (i % 3) * 0.09, Math.cos(a) * 0.45 - 0.06], 0.085, 0.002, i % 2 ? sombra : veu, { glow: 0.02 }, 4); }
  });
  b.part('cauda', (k) => { for (let i = -2; i <= 2; i++) { const p: V3[] = [[i * 0.12, 0, -0.22], [i * 0.19, -0.22, -0.55], [i * 0.22 + S(i * 2) * 0.1, -0.3, -0.95 + Math.abs(i) * 0.12]]; osso(k, p[0], p[1], 0.09, 0.055, i % 2 ? veu : sombra, { glow: 0.05 }, 5); osso(k, p[1], p[2], 0.055, 0.002, fundo, { glow: 0.25 }, 5); } });
  b.part('head', (k) => {
    k.sphere(0.125, '#aab8e4', [0, 0.1, 0.01], { seg: 12, s: [0.92, 1.08, 0.95], glow: 0.03 });
    for (const q of [-1, 1]) { k.sphere(0.042, '#171033', [q * 0.048, 0.115, 0.11], { seg: 7, s: [1, 1.2, 0.5] }); k.sphere(0.022, RUNA, [q * 0.048, 0.11, 0.135], { seg: 6, glow: 0.68 }); }
    k.sphere(0.028, '#171033', [0, 0.03, 0.11], { seg: 6, s: [0.8, 1.5, 0.5] });
    k.geo(new THREE.SphereGeometry(0.16, 14, 8, 0, TAU, 0, Math.PI * 0.55), veu, { p: [0, 0.12, -0.02], r: [-0.55, 0, 0] }, { glow: 0.02 }); // véu
    for (let i = -4; i <= 4; i++) { const x = i * 0.035; osso(k, [x * 1.6, 0.17, -0.11], [x * 2.6, -0.12, -0.2], 0.035, 0.028, i % 2 ? veu : sombra, { glow: 0.02 }, 5); osso(k, [x * 2.6, -0.12, -0.2], [x * 3.4, -0.45 - (i & 1) * 0.12, -0.28], 0.028, 0.001, sombra, { glow: 0.18 }, 5); }
  });
  for (const [s, q] of LADOS) { b.part('braco' + s, (k) => { osso(k, [0, 0, 0], [q * 0.04, -0.27, 0], 0.06, 0.07, veu, { glow: 0.02 }); }); b.part('mao' + s, (k) => { osso(k, [0, 0, 0], [0, -0.16, 0], 0.07, 0.12, sombra, { glow: 0.03 }); osso(k, [0, -0.1, 0], [0, -0.27, 0.02], 0.025, 0.018, '#aab8e4', {}, 5); for (let i = -1; i <= 1; i++) osso(k, [0, -0.26, 0.02], [i * 0.045, -0.38, 0.05], 0.013, 0.001, '#aab8e4', { glow: 0.3 }, 4); osso(k, [q * 0.06, -0.14, -0.04], [q * 0.12, -0.42, -0.14], 0.05, 0.001, veu, { glow: 0.05 }, 4); }); }
  const flut = (inc: number, rastro: number): Clip => ({ dur: 1, loop: true, fn: (_t, p, s) => { const a = s.time * 2.2; p.pos('body', 0, S(a) * 0.09, 0).rot('body', inc, 0, S(a * 0.7) * 0.05).rot('head', -inc * 0.8, S(a * 0.6) * 0.25, 0.14).rot('saia', rastro + S(a - 1) * 0.07, S(a * 0.5) * 0.15).rot('cauda', rastro * 0.6 + S(a * 1.6) * 0.15, S(a * 1.2) * 0.2); for (const [n, q] of LADOS) p.rot('braco' + n, -0.5 - inc + S(a + q) * 0.15, 0, q * 0.55).rot('mao' + n, -0.5 + S(a * 1.3 + q) * 0.2); } });
  const m = b.build({ height: 1.95, runSpeed: 3.6, anims: {
    idle: flut(0.05, 0.02), walk: flut(0.22, 0.2), run: flut(0.3, 0.32),
    attack: clip(1.6, { 0.45: { body: { r: [-0.3, 0, 0], p: [0, 0.2, -0.1] }, head: { r: [-0.4, 0, 0] }, ...bracos(-0.3, 1.9, -0.6) }, 0.55: { body: { r: [0.3, 0, 0], p: [0, 0, 0.15] }, head: { r: [-0.1, 0, 0] }, saia: { r: [0.25, 0, 0] }, ...bracos(-1.55, 0.15, -0.05) }, 0.78: { body: { r: [0.2, 0, 0], p: [0, 0, 0.1] }, ...bracos(-1.4, 0.2) } }),
    bote: clip(1.5, { 0.4: { body: { r: [-0.25, 0, 0], p: [0, 0.3, 0] }, ...bracos(-2.8, 0.6, -0.3) }, 0.55: { body: { r: [0.55, 0, 0], p: [0, -0.25, 0.2] }, saia: { r: [0.3, 0, 0] }, ...bracos(-0.9, 0.3, -0.5) }, 0.75: { body: { r: [0.4, 0, 0], p: [0, -0.15, 0.1] }, ...bracos(-0.7, 0.4, -0.3) } }),
    hit: clip(0.3, { 0.3: { body: { r: [-0.45, 0.3, 0.15], p: [0, 0.05, -0.15] }, ...bracos(0.3, 1.1) } }),
    die: clip(1.3, { 0.35: { body: { r: [-0.3, 2, 0], p: [0, 0.45, 0] }, head: { r: [-0.6, 0, 0] }, ...bracos(-2.8, 0.7) }, 1: { body: { r: [0.3, 7, 0], p: [0, -0.8, 0], s: 0.05 }, ...bracos(-1, 1.6) } }, true),
    stun: { dur: 1.3, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('body', 0, -0.15, 0).rot('body', 0.2, a * 0.4, a * 0.2).rot('head', 0.5, 0, a * 0.4).rot('bracoL', 0, 0, 0.2).rot('bracoR', 0, 0, -0.2); } },
  } });
  m.material.transparent = true; m.material.opacity = 0.74; m.mesh.castShadow = false; return m;
}

export const mobs: MobDef[] = [
  { id: 'saci', name: 'Saci do Vendaval', desc: 'Um redemoinho de gorro vermelho. Some no vento e volta onde você menos espera.', tier: 'normal', hp: 70, atk: 10, def: 2, speed: 4.8, r: 0.45, xp: 10, aggro: 14, keep: 4.5, model: saci, attacks: [
    { id: 'rajada', range: 8, cd: 3, windup: 0.7, weight: 3, run: function* (g, m, t) { m.data.busy = 1.1; const yaw = rumo(m, t); m.yaw = yaw; m.model?.play('attack', { dur: 1.35 }); const s = { kind: 'rect' as const, x: m.x, z: m.z, yaw, len: 9, wid: 1.5 }; g.telegraph(s, 0.7, undefined, { owner: m }); yield 0.72; if (parado(g, m)) return; g.bus.emit('sfx', { id: 'flecha', x: m.x, z: m.z });
      for (let i = 1; i <= 9; i++) g.fx.burst({ x: m.x + Math.sin(yaw) * i, y: m.y + 0.8, z: m.z + Math.cos(yaw) * i, color: i % 2 ? 0xcfefff : 0xb49cff, n: 8, speed: 3, up: 1.5, grav: 0, size: 0.24, life: 0.35 }); g.fx.beam({ x: m.x, y: m.y + 0.9, z: m.z }, { x: m.x + Math.sin(yaw) * 9, y: m.y + 0.9, z: m.z + Math.cos(yaw) * 9 }, 0x7fb8d8, 0.22, 0.25); g.hit(m, s, { mult: 1, knock: 6 }); } },
    { id: 'redemoinho', range: 10, cd: 6, windup: 0.75, weight: 2, run: function* (g, m, t) { m.data.busy = 1.75; const vento = (x: number, z: number) => { g.fx.burst({ x, y: g.height(x, z) + 0.5, z, color: 0xcfe4ee, n: 18, speed: 3, up: 3, grav: -2, size: 0.35, life: 0.5, kind: 'smoke' }); g.fx.ring(x, z, 1.4, 0x9fdcff, 0.35); }; g.bus.emit('sfx', { id: 'portal', x: m.x, z: m.z }); vento(m.x, m.z); sumir(g, m, true, 0.6); yield 0.4;
      const a = g.rand() * TAU, p = g.col.nearestFree(t.x + Math.sin(a) * 1.4, t.z + Math.cos(a) * 1.4, m.r, 4) ?? { x: m.x, z: m.z }, s = { kind: 'circle' as const, x: p.x, z: p.z, r: 2.2 }; g.telegraph(s, 0.75, undefined, { owner: m }); yield 0.2; m.x = p.x; m.z = p.z; m.y = g.height(p.x, p.z); sumir(g, m, false); vento(m.x, m.z); m.model?.play('giro', { dur: 0.75 }); yield 0.56; if (parado(g, m)) return;
      g.fx.slash({ x: m.x, y: m.y + 0.8, z: m.z, yaw: 0, r: 2.2, arc: TAU, color: 0x9fdcff, dur: 0.3 }); g.bus.emit('sfx', { id: 'corte', x: m.x, z: m.z }); g.hit(m, s, { mult: 1.1, knock: 5 }); }, }] },
  { id: 'assombracao', name: 'Assombração do Corredor', desc: 'Um vulto de branco que ainda vaga pelos casarões da Vitória.', tier: 'normal', hp: 72, atk: 11, def: 1, speed: 3.4, r: 0.45, xp: 10, aggro: 14, keep: 8, model: assombracao, onDeath: (_, m) => { if (m.model) m.model.root.visible = true; }, attacks: [
    { id: 'lamento', range: 11, cd: 3.6, windup: 0.8, weight: 3, run: function* (g, m, t) { m.data.busy = 1.3; const yaw = rumo(m, t); m.yaw = yaw; m.model?.play('attack', { dur: 1.5 }); g.telegraph({ kind: 'rect', x: m.x, z: m.z, yaw, len: 4.5, wid: 0.9 }, 0.8, undefined, { owner: m }); yield 0.82; if (parado(g, m)) return; g.bus.emit('sfx', { id: 'arcano', x: m.x, z: m.z });
      // teleguiado lento: dá para correr ou esquivar
      g.projectile({ src: m, x: m.x + Math.sin(yaw) * 0.6, z: m.z + Math.cos(yaw) * 0.6, yaw, speed: 4.8, r: 0.35, life: 2.8, homing: 1.3, target: t, obj: bola(0x7fc8ff, 0.25, 2), hit: { mult: 1.1, color: 0xbfe4ff }, onStep: (p) => { if (g.rand() < 0.35) g.fx.burst({ x: p.x, y: p.y, z: p.z, color: 0x8a6bff, n: 2, speed: 0.6, up: 0.6, grav: -1, size: 0.2, life: 0.45 }); }, onHit: (_, p) => g.fx.burst({ x: p.x, y: p.y, z: p.z, color: 0xbfe4ff, n: 14, speed: 3, life: 0.4 }) }); } },
    { id: 'sumico', range: 12, cd: 7, windup: 0.8, weight: 2, run: function* (g, m, t) { m.data.busy = 2; const fumo = () => g.fx.burst({ x: m.x, y: m.y + 1, z: m.z, color: 0xc8d4ff, n: 22, speed: 2, up: 2, grav: -1.5, size: 0.4, life: 0.6, kind: 'smoke' }); g.bus.emit('sfx', { id: 'arcano', x: m.x, z: m.z }); fumo(); sumir(g, m, true, 0.9); yield 0.7;
      const perto = Math.hypot(t.x - m.x, t.z - m.z) > 5, a = g.rand() * TAU, d = perto ? 1.6 : 7, p = g.col.nearestFree(t.x + Math.sin(a) * d, t.z + Math.cos(a) * d, m.r, 5) ?? { x: m.x, z: m.z }; m.x = p.x; m.z = p.z; m.y = g.height(p.x, p.z); sumir(g, m, false); fumo(); m.yaw = rumo(m, t); m.model?.play('bote', { dur: 1.5 });
      const s = { kind: 'circle' as const, x: m.x, z: m.z, r: 2.1 }; g.telegraph(s, 0.8, undefined, { owner: m }); yield 0.82; if (parado(g, m)) return; g.fx.ring(m.x, m.z, 2.2, 0xbfd4ff, 0.4); g.hit(m, s, { mult: 1, knock: 4, status: { id: 'chill', dur: 1.5, v: 0.3 } }); } }] },
];
