/** Vitória / Campo Grande: careta e careta-mor */
import * as THREE from 'three';
import type { Actor, MobDef, Script } from '../../core/types';
import type { Game } from '../../game/game';
import { HUMAN, RigBuilder, type Clip, type Pose } from '../rig';
import type { Kit } from '../../world/kit';
import { TAU } from '../../core/math';
import { CAOS, RUNA, avanco, clip, osso, parado, rumo } from './lote1_util';

const S = Math.sin, LADOS = [['L', 1], ['R', -1]] as const;
const RETALHO = ['#e8303c', '#ffc414', '#1f9e58', '#2a6fd6', '#ff7a1a', '#d6379c', '#f4efe2'];
/** tubo de retalhos: cada faixa do perfil é dividida em gomos de cores diferentes */
function retalho(k: Kit, x: number, perfil: [number, number][], fundo: number, ini: number, gomos = 4) {
  k.at({ p: [x, 0, 0], s: [1, 1, fundo] }, () => { for (let i = 0; i < perfil.length - 1; i++) for (let j = 0; j < gomos; j++) k.geo(new THREE.LatheGeometry([new THREE.Vector2(...perfil[i]), new THREE.Vector2(...perfil[i + 1])], 2, (j / gomos) * TAU + i * 0.55, TAU / gomos), RETALHO[(ini + i * 3 + j * 2) % RETALHO.length], {}, { rough: 0.9 }); });
}
const guizo = (k: Kit, x: number, y: number, z: number, r = 0.032) => { k.sphere(r, '#ffd34d', [x, y, z], { seg: 6, metal: 0.85, rough: 0.25 }); k.box(r * 1.4, r * 0.3, r * 0.5, '#4a3010', [x, y - r * 0.75, z + r * 0.6]); };
/** corpo comum: macacão de retalhos com babados e guizos */
function folioa(b: RigBuilder, gola: string) {
  const y = (n: string) => b.at(n).y, hy = y('hips'), sy = y('upArmL');
  b.soft(['hips', 'spine', 'chest'], (k) => retalho(k, 0, [[0.03, hy - 0.11], [0.165, hy - 0.04], [0.135, hy + 0.13], [0.155, hy + 0.25], [0.2, sy - 0.1], [0.17, sy + 0.02], [0.07, sy + 0.08]], 0.75, 0, 6), 0.09);
  for (const [s, q] of LADOS) {
    const sh = b.at('upArm' + s), el = b.at('loArm' + s), wr = b.at('hand' + s), hp = b.at('upLeg' + s), kn = b.at('loLeg' + s), an = b.at('foot' + s), c = q > 0 ? 1 : 4;
    b.soft(['upArm' + s, 'loArm' + s], (k) => { retalho(k, sh.x, [[0.062, el.y], [0.092, sh.y - 0.14], [0.085, sh.y], [0.01, sh.y + 0.07]], 1, c); retalho(k, wr.x, [[0.045, wr.y], [0.098, wr.y + 0.07], [0.062, el.y]], 1, c + 2); }, 0.05);
    b.part('hand' + s, (k) => { k.sphere(0.06, '#f4efe2', [0, -0.06, 0], { seg: 8 }); guizo(k, q * 0.07, 0.01, 0.02); guizo(k, -q * 0.02, 0.01, 0.075); });
    b.soft(['upLeg' + s, 'loLeg' + s], (k) => { retalho(k, hp.x, [[0.075, kn.y], [0.12, hp.y - 0.2], [0.09, hp.y + 0.02]], 1, c + 3); retalho(k, an.x, [[0.055, an.y], [0.125, an.y + 0.1], [0.075, kn.y + 0.02]], 1, c + 5); }, 0.06);
    b.part('foot' + s, (k) => { k.sphere(0.075, q > 0 ? '#2a6fd6' : '#e8303c', [0, -0.012, 0.05], { seg: 8, s: [0.95, 0.65, 1.7] }); osso(k, [0, -0.01, 0.15], [0, 0.07, 0.23], 0.035, 0.008, '#ffc414', {}, 6); guizo(k, 0, 0.08, 0.235); });
  }
  b.part('chest', (k) => { // gola de babados pontudos
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, x = S(a), z = Math.cos(a); osso(k, [x * 0.07, 0.25, z * 0.06], [x * 0.3, 0.14, z * 0.24], 0.085, 0.004, i % 2 ? gola : RETALHO[(i * 2) % 7], {}, 5); if (i % 2 === 0) guizo(k, x * 0.29, 0.13, z * 0.23, 0.028); }
  });
  b.part('hips', (k) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; guizo(k, S(a) * 0.17, 0.02, Math.cos(a) * 0.13); } });
}
/** fitas penduradas na cabeça */
const fitas = (k: Kit, n: number, raio: number, y: number, comp: number) => { for (let i = 0; i < n; i++) { const a = Math.PI * 0.45 + (i / (n - 1)) * Math.PI * 1.1, x = S(a), z = Math.cos(a), c = RETALHO[i % 7]; osso(k, [x * raio, y, z * raio], [x * (raio + 0.09), y - comp * 0.5, z * (raio + 0.1)], 0.022, 0.02, c, {}, 4); osso(k, [x * (raio + 0.09), y - comp * 0.5, z * (raio + 0.1)], [x * (raio + 0.07), y - comp, z * (raio + 0.14)], 0.02, 0.004, c, {}, 4); } };

// ------------------------------------------------------------------ animações
const gingado = (amp: number, pulo: number): Clip => ({ dur: 1, loop: true, fn: (t, p) => { const a = t * TAU; p.pos('hips', 0, Math.abs(S(a)) * pulo - 0.05, 0).rot('hips', 0, S(a) * 0.25).rot('spine', 0.18, 0, S(a) * 0.14).rot('chest', 0, -S(a) * 0.4).rot('head', -0.15, 0, -S(a) * 0.2);
  for (const [s, q] of LADOS) { const c = S(a) * q; p.rot('upLeg' + s, -c * amp - 0.15, 0, q * 0.08).rot('loLeg' + s, 0.2 + Math.max(0, S(a + (q > 0 ? 1.9 : 5.04))) * amp * 1.4).rot('upArm' + s, c * 0.9 - 0.3, 0, q * (0.9 + S(a * 2) * 0.25)).rot('loArm' + s, -1.1 - c * 0.4); } } });
const idleC: Clip = { dur: 1.6, loop: true, fn: (t, p) => { const a = S(t * TAU), b = Math.abs(S(t * TAU)); p.pos('hips', a * 0.05, -0.07 + b * 0.05, 0).rot('spine', 0.1, 0, a * 0.1).rot('head', 0, a * 0.3, -a * 0.25); for (const [s, q] of LADOS) p.rot('upLeg' + s, -0.2, 0, q * 0.18).rot('loLeg' + s, 0.35).rot('upArm' + s, -0.5 + a * q * 0.35, 0, q * 0.8).rot('loArm' + s, -1.3 - a * q * 0.3); } };
const pose = (o: Record<string, [number, number?, number?]>, hy = 0, hz = 0): Pose => { const p: Pose = {}; for (const k in o) p[k] = { r: [o[k][0], o[k][1] ?? 0, o[k][2] ?? 0] }; if (hy || hz) p.hips = { r: p.hips?.r ?? [0, 0, 0], p: [0, hy, hz] }; return p; };
const reacoes: Record<string, Clip> = {
  hit: clip(0.3, { 0.3: pose({ chest: [-0.4, 0.3], head: [-0.35, 0, 0.3], upArmL: [0.2, 0, 1], upArmR: [0.2, 0, -1] }) }),
  die: clip(1, { 0.4: { hips: { r: [-0.2, 2.6, 0], p: [0, 0.15, -0.15] }, ...pose({ upArmL: [-1, 0, 1.6], upArmR: [-1, 0, -1.6] }) }, 1: { hips: { r: [-1.5, TAU, 0], p: [0, -0.8, -0.45] }, ...pose({ upArmL: [-0.4, 0, 1.4], upArmR: [-0.2, 0, -1.2], upLegL: [-0.1, 0, 0.35], upLegR: [0.1, 0, -0.3], head: [0.1, 0.5] }) } }, true),
  stun: { dur: 1.2, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('hips', 0, -0.12).rot('spine', 0.2, a * 0.2, a * 0.2).rot('head', 0.4, 0, a * 0.4).rot('upArmL', 0.1, 0, 0.3).rot('upArmR', 0.1, 0, -0.3).rot('upLegL', -0.3, 0, 0.1).rot('upLegR', -0.3, 0, -0.1).rot('loLegL', 0.55).rot('loLegR', 0.55); } },
};

// ------------------------------------------------------------------ careta
function careta() {
  const b = new RigBuilder(HUMAN(1.75, { shoulder: 0.23 }), 'careta'); folioa(b, '#f4efe2');
  b.part('head', (k) => {
    k.sphere(0.135, '#d6379c', [0, 0.11, -0.02], { seg: 10 }); // capuz
    k.sphere(0.155, '#fbf3e4', [0, 0.11, 0.045], { seg: 14, s: [0.98, 1.18, 0.7], rough: 0.55 }); // máscara de pano
    for (const q of [-1, 1]) { k.sphere(0.052, '#1c0c2a', [q * 0.062, 0.15, 0.145], { seg: 8, s: [1, 1.1, 0.4] }); k.sphere(0.027, CAOS, [q * 0.062, 0.147, 0.17], { seg: 6, glow: 0.64 }); k.box(0.085, 0.022, 0.02, '#2a6fd6', [q * 0.064, 0.2, 0.15], {}, [0, q * 0.25, q * 0.45]); k.sphere(0.035, '#ff5a6e', [q * 0.095, 0.075, 0.135], { seg: 7, s: [1, 0.85, 0.4] }); }
    k.sphere(0.035, '#e8303c', [0, 0.1, 0.165], { seg: 7 }); k.geo(new THREE.TorusGeometry(0.062, 0.017, 5, 12, Math.PI), '#b3122a', { p: [0, 0.05, 0.148], r: [-0.15, 0, Math.PI] });
    for (let i = -1; i <= 1; i++) { const a: [number, number, number] = [i * 0.08, 0.23, -0.02], m: [number, number, number] = [i * 0.23, 0.38 - Math.abs(i) * 0.05, -0.04], e: [number, number, number] = [i * 0.33 + (i ? 0 : 0.08), 0.31 - (i ? 0.04 : -0.14), -0.06 + (i ? 0 : -0.14)]; const c = ['#ffc414', '#1f9e58', '#e8303c'][i + 1]; osso(k, a, m, 0.07, 0.035, c); osso(k, m, e, 0.035, 0.01, c); guizo(k, ...e, 0.04); }
    fitas(k, 9, 0.13, 0.16, 0.42);
  });
  b.part('handR', (k) => { osso(k, [0, -0.06, -0.12], [0, -0.06, 0.42], 0.028, 0.032, '#7a4a24'); k.sphere(0.075, '#ffc414', [0, -0.06, 0.46], { seg: 9 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; osso(k, [0, -0.06, 0.4], [S(a) * 0.14, -0.06 + Math.cos(a) * 0.14, 0.24], 0.016, 0.004, RETALHO[i], {}, 4); } });
  const g1 = clip(1, { 0.4: pose({ chest: [-0.1, -0.9], upArmR: [-1.4, -0.6, -1.3], loArmR: [-0.5], upArmL: [-0.6, 0, 0.9], upLegL: [-0.5], loLegL: [0.8] }, -0.1), 0.55: pose({ spine: [0.25, 0.3], chest: [0.1, 0.9], upArmR: [-1.5, 0.8, 0.1], upArmL: [0.5, 0, 0.8], upLegR: [-0.5], loLegR: [0.5] }, -0.08, 0.15), 0.78: pose({ chest: [0.1, 0.7], upArmR: [-1.1, 0.8, 0.2], upArmL: [0.3, 0, 0.6] }) });
  const g2 = clip(1, { 0.4: pose({ chest: [0, 0.9], upArmL: [-1.4, 0.6, 1.3], loArmL: [-0.5], upArmR: [-0.6, 0, -0.9], upLegR: [-0.5], loLegR: [0.8] }, -0.1), 0.55: pose({ spine: [0.25, -0.3], chest: [0.1, -0.9], upArmL: [-1.5, -0.8, -0.1], upArmR: [0.5, 0, -0.8], upLegL: [-0.5], loLegL: [0.5] }, -0.08, 0.15), 0.78: pose({ chest: [0.1, -0.7], upArmL: [-1.1, -0.8, -0.2], upArmR: [0.3, 0, -0.6] }) });
  const salto = clip(1.4, { 0.4: pose({ spine: [0.6], upLegL: [-1.2], upLegR: [-1.2], loLegL: [1.7], loLegR: [1.7], upArmL: [0.9, 0, 0.6], upArmR: [0.9, 0, -0.6] }, -0.38), 0.6: pose({ spine: [-0.3], upLegL: [-1.5, 0, 0.4], upLegR: [-1.5, 0, -0.4], loLegL: [1.9], loLegR: [1.9], upArmL: [-2.8, 0, 0.4], upArmR: [-2.9, 0, -0.4] }, 0.05), 0.75: pose({ spine: [0.55], upLegL: [-0.9], upLegR: [-0.6], loLegL: [1.2], loLegR: [1], upArmL: [-0.8, 0, 0.3], upArmR: [-0.7, 0, -0.2] }, -0.3) });
  return b.build({ height: 1.95, runSpeed: 4.8, anims: { idle: idleC, walk: gingado(0.55, 0.12), run: gingado(0.85, 0.22), attack: g1, attack2: g2, salto, ...reacoes } });
}

// ------------------------------------------------------------------ careta-mor (elite)
function mor() {
  const b = new RigBuilder(HUMAN(1.8, { shoulder: 0.27 }), 'careta_mor'); b.bone('lanca', 'handR', [0, -0.06, 0.02]); folioa(b, '#d9a836');
  const ouro = { metal: 0.75, rough: 0.3 };
  b.part('chest', (k) => { for (const q of [-1, 1]) { k.sphere(0.15, '#d9a836', [q * 0.29, 0.21, 0], { seg: 10, s: [1.1, 0.7, 1], ...ouro }); osso(k, [q * 0.33, 0.25, 0], [q * 0.52, 0.4, -0.02], 0.055, 0.002, '#ffe08a', ouro); }
    for (let i = -3; i <= 3; i++) osso(k, [i * 0.07, 0.18, -0.14], [i * 0.14, -0.55 - (i % 2 ? 0.14 : 0), -0.3], 0.07, 0.008, i % 2 ? '#7a1fa8' : '#e8303c', {}, 4); });
  b.part('head', (k) => {
    k.sphere(0.14, '#5a1a7a', [0, 0.11, -0.04], { seg: 10 });
    k.sphere(0.23, '#d9a836', [0, 0.16, 0.06], { seg: 16, s: [1, 1.2, 0.55], ...ouro }); k.geo(new THREE.TorusGeometry(0.235, 0.028, 6, 22), '#ffe08a', { p: [0, 0.16, 0.07], s: [1, 1.2, 1] }, ouro);
    for (const q of [-1, 1]) { k.sphere(0.065, '#1c0628', [q * 0.085, 0.2, 0.17], { seg: 8, s: [1.15, 0.8, 0.45] }, ); k.sphere(0.036, CAOS, [q * 0.085, 0.198, 0.2], { seg: 7, glow: 0.68 }); k.box(0.13, 0.035, 0.035, '#8a1a2a', [q * 0.095, 0.26, 0.17], {}, [0, q * 0.3, q * 0.5]);
      const p: [number, number, number][] = [[q * 0.14, 0.33, 0.04], [q * 0.34, 0.44, 0.02], [q * 0.46, 0.63, 0.0], [q * 0.42, 0.84, 0.03]]; osso(k, p[0], p[1], 0.085, 0.065, '#f4efe2'); osso(k, p[1], p[2], 0.065, 0.045, '#e8303c'); osso(k, p[2], p[3], 0.045, 0.004, '#ffe08a', ouro); guizo(k, q * 0.27, 0.0, 0.1, 0.05); osso(k, [q * 0.05, 0.02, 0.18], [q * 0.12, 0.09, 0.2], 0.022, 0.003, '#f4efe2', {}, 5); }
    k.sphere(0.04, '#e8303c', [0, 0.13, 0.2], { seg: 7, s: [1, 1.5, 1] }); k.box(0.19, 0.075, 0.03, '#2a0610', [0, 0.0, 0.165]); for (let i = -3; i <= 3; i++) osso(k, [i * 0.027, 0.074, 0.19], [i * 0.027, 0.035, 0.192], 0.012, 0.002, '#f4efe2', {}, 4);
    for (let i = -3; i <= 3; i++) { const a = i * 0.32; osso(k, [S(a) * 0.17, 0.36 + Math.cos(a) * 0.04, 0.0], [S(a) * 0.42, 0.42 + Math.cos(a) * 0.3, -0.12], 0.05, 0.004, RETALHO[(i + 3) % 7], {}, 4); }
    k.sphere(0.04, RUNA, [0, 0.38, 0.14], { seg: 7, glow: 0.52 }); fitas(k, 11, 0.17, 0.18, 0.55);
  });
  b.part('lanca', (k) => { // estandarte-lança ao longo de +y
    osso(k, [0, -0.6, 0], [0, 1.25, 0], 0.032, 0.032, '#5b3a24'); k.sphere(0.07, '#d9a836', [0, 1.26, 0], { seg: 8, ...ouro }); osso(k, [0, 1.3, 0], [0, 1.62, 0], 0.065, 0.002, '#cfd8e6', { metal: 0.8, rough: 0.25 }, 4);
    osso(k, [-0.28, 1.14, 0], [0.28, 1.14, 0], 0.022, 0.022, '#d9a836');
    k.extrude([[-0.25, 1.13], [0.25, 1.13], [0.25, 0.5], [0.13, 0.62], [0, 0.45], [-0.13, 0.62], [-0.25, 0.5]], 0.022, '#7a1fa8', { p: [0, 0, 0] });
    k.extrude([[0, 1.03], [0.13, 0.86], [0, 0.69], [-0.13, 0.86]], 0.036, '#ffc414', {}); k.sphere(0.05, CAOS, [0, 0.86, 0], { seg: 8, s: [1, 1.3, 0.55], glow: 0.6 });
    for (const q of [-1, 1]) { guizo(k, q * 0.28, 1.08, 0, 0.045); osso(k, [q * 0.28, 1.12, 0], [q * 0.36, 0.7, 0], 0.02, 0.003, '#1f9e58', {}, 4); }
  });
  const segura = (c: Clip): Clip => c; // o braço direito leva o estandarte erguido
  const marcha = (amp: number): Clip => ({ dur: 1, loop: true, fn: (t, p) => { const a = t * TAU; p.pos('hips', 0, Math.abs(S(a)) * 0.07 - 0.04, 0).rot('spine', 0.08, 0, S(a) * 0.09).rot('chest', 0, -S(a) * 0.2).rot('head', -0.08, 0, -S(a) * 0.12).rot('upArmR', -0.45, 0, -0.35).rot('loArmR', -0.8).rot('lanca', 1.25, 0, 0.25 + S(a) * 0.08).rot('upArmL', S(a) * 0.6, 0, 0.6).rot('loArmL', -0.7);
    for (const [s, q] of LADOS) p.rot('upLeg' + s, -S(a) * q * amp - 0.08, 0, q * 0.1).rot('loLeg' + s, 0.15 + Math.max(0, S(a + (q > 0 ? 1.9 : 5.04))) * amp * 1.3); } });
  const idleM: Clip = { dur: 2.6, loop: true, fn: (t, p) => { const a = S(t * TAU); p.pos('hips', 0, -0.05 + a * 0.02, 0).rot('chest', a * 0.04).rot('head', -0.05, a * 0.25, a * 0.1).rot('upArmR', -0.45, 0, -0.35).rot('loArmR', -0.8).rot('lanca', 1.25, 0, 0.25 + a * 0.04).rot('upArmL', -0.3, 0, 0.75 + a * 0.1).rot('loArmL', -1.2).rot('upLegL', -0.1, 0, 0.2).rot('upLegR', -0.1, 0, -0.2).rot('loLegL', 0.2).rot('loLegR', 0.2); } };
  return b.build({ height: 2.9, scale: 1.55, runSpeed: 4, anims: { idle: idleM, walk: marcha(0.5), run: marcha(0.75), ...reacoes,
    attack: segura(clip(1.8, { 0.42: pose({ chest: [0, -1.2], upArmR: [-1.4, -0.7, -1.1], loArmR: [-0.2], lanca: [1.6, 0, 1.3], upArmL: [-0.8, 0, 0.8], upLegL: [-0.5], loLegL: [0.6] }, -0.12), 0.55: pose({ spine: [0.2, 0.4], chest: [0.1, 1.0], upArmR: [-1.45, 0.9, -0.1], lanca: [3.0, 0, 0.1], upArmL: [0.4, 0, 1], upLegR: [-0.5], loLegR: [0.6] }, -0.15, 0.15), 0.8: pose({ chest: [0.1, 0.8], upArmR: [-1.2, 0.9, 0], lanca: [2.8, 0, 0], upArmL: [0.3, 0, 0.8] }, -0.1) })),
    estocada: clip(1.8, { 0.42: pose({ chest: [-0.1, -0.8], upArmR: [0.8, 0, -0.3], loArmR: [-1.7], lanca: [2.4], upArmL: [-1.4, 0.3, 0.3], upLegL: [-0.6], loLegL: [0.7] }, -0.12, -0.2), 0.52: pose({ spine: [0.35], chest: [0, 0.4], upArmR: [-1.55, 0, -0.1], loArmR: [-0.05], lanca: [3.15], upArmL: [0.8, 0, 0.5], upLegL: [-1.1], loLegL: [1], upLegR: [0.6] }, -0.25, 0.3), 0.75: pose({ spine: [0.3], upArmR: [-1.5], lanca: [3.1], upLegL: [-0.9], loLegL: [0.8] }, -0.2, 0.2) }),
    convocar: clip(1.8, { 0.4: pose({ spine: [-0.3], head: [-0.4], upArmR: [-2.9, 0, -0.2], lanca: [2.9], upArmL: [-2.6, 0, 0.7] }, 0.03), 0.52: pose({ spine: [0.25], upArmR: [-2.4, 0, -0.2], lanca: [2.4], upArmL: [-1, 0, 1.3], upLegL: [-0.4], loLegL: [0.9] }, -0.18), 0.82: pose({ spine: [-0.15], upArmR: [-2.9, 0, -0.2], lanca: [2.9], upArmL: [-2.4, 0, 0.9] }) }) } });
}

// ------------------------------------------------------------------ ataques
function* combo(g: Game, m: Actor, t: Actor): Script {
  m.data.busy = 2.3;
  const golpes = [{ a: 'attack', w: 0.55, mult: 0.6, passo: 0.6 }, { a: 'attack2', w: 0.45, mult: 0.6, passo: 0.9 }, { a: 'salto', w: 0.6, mult: 0.9, passo: 1.3 }];
  for (const q of golpes) {
    if (parado(g, m)) break; const yaw = rumo(m, t); m.yaw = yaw; m.model?.play(q.a, { dur: q.w / 0.55, fade: 0.06 });
    const d = Math.min(q.passo, Math.max(0, Math.hypot(t.x - m.x, t.z - m.z) - 1)), s = { kind: 'cone' as const, x: m.x + Math.sin(yaw) * d, z: m.z + Math.cos(yaw) * d, yaw, r: 2, angle: 1.9 };
    g.telegraph(s, q.w, undefined, { owner: m }); yield q.w - 0.18;
    yield* avanco(g, m, yaw, d, 0.18, (k) => { m.lift = S(k * Math.PI) * 0.6; }); m.lift = 0; if (parado(g, m)) break;
    g.fx.slash({ x: m.x, y: m.y + 1, z: m.z, yaw, r: 2, arc: 1.9, color: [0xffc414, 0x46d5ff, 0xd6379c][golpes.indexOf(q)], dur: 0.2 }); g.bus.emit('sfx', { id: 'corte', x: m.x, z: m.z }); g.hit(m, s, { mult: q.mult, knock: q.a === 'salto' ? 5 : 1 }); yield 0.1;
  }
  m.lift = 0; m.data.busy = 0.35;
}
function* pulo(g: Game, m: Actor, t: Actor): Script {
  m.data.busy = 1.5; const yaw = rumo(m, t), d = Math.min(7, Math.hypot(t.x - m.x, t.z - m.z)), s = { kind: 'circle' as const, x: m.x + Math.sin(yaw) * d, z: m.z + Math.cos(yaw) * d, r: 1.8 }; m.yaw = yaw; m.model?.play('salto', { dur: 1.3 }); g.telegraph(s, 0.85, undefined, { owner: m }); yield 0.43; if (parado(g, m)) return; g.bus.emit('sfx', { id: 'esquiva', x: m.x, z: m.z });
  yield* avanco(g, m, yaw, d, 0.44, (k) => { m.lift = S(k * Math.PI) * 2.2; }); m.lift = 0; if (parado(g, m)) return; g.hit(m, { ...s, x: m.x, z: m.z }, { mult: 1.1, knock: 5 }); g.fx.ring(m.x, m.z, 2, 0xffc414, 0.35); g.bus.emit('sfx', { id: 'impacto', x: m.x, z: m.z });
  for (const c of [0xffc414, 0xd6379c, 0x46d5ff]) g.fx.burst({ x: m.x, y: m.y + 0.2, z: m.z, color: c, n: 8, speed: 4, up: 4, life: 0.5 });
}
const soltar = (_: Game, m: Actor) => { m.lift = 0; };

export const mobs: MobDef[] = [
  { id: 'careta', name: 'Careta Enfeitiçado', desc: 'Mascarado de Maragojipe preso numa folia sem fim. Ataca aos saltos, entre guizos.', tier: 'normal', hp: 75, atk: 11, def: 2, speed: 4.6, r: 0.45, xp: 10, aggro: 14, model: careta, onDeath: soltar, attacks: [
    { id: 'combo', range: 1.6, cd: 3, windup: 0.55, weight: 3, run: combo },
    { id: 'salto', range: 6.5, cd: 5.5, windup: 0.85, weight: 2, run: pulo }] },
  { id: 'careta_mor', name: 'Careta-Mor', desc: 'O puxador do cortejo corrompido. Sua máscara de ouro chama outros mascarados.', tier: 'elite', hp: 420, atk: 18, def: 8, speed: 3.5, r: 1.1, xp: 60, aggro: 15, model: mor, attacks: [
    { id: 'varrida', range: 3, cd: 3.4, windup: 0.9, weight: 3, run: function* (g, m, t) { m.data.busy = 1.6; const yaw = rumo(m, t); m.yaw = yaw; m.model?.play('attack', { dur: 1.7 }); const s = { kind: 'cone' as const, x: m.x, z: m.z, yaw, r: 4.4, angle: 3.3 }; g.telegraph(s, 0.9, undefined, { owner: m }); yield 0.92; if (parado(g, m)) return;
      g.fx.slash({ x: m.x, y: m.y + 1.3, z: m.z, yaw, r: 4.4, arc: 3.3, color: 0xffc414, dur: 0.3, width: 0.5 }); g.hit(m, s, { mult: 1.25, knock: 7 }); g.fx.shake(0.35); g.bus.emit('sfx', { id: 'pesado', x: m.x, z: m.z }); } },
    { id: 'estocada', range: 5.5, cd: 5, windup: 0.8, weight: 2, run: function* (g, m, t) { m.data.busy = 1.5; const yaw = rumo(m, t); m.yaw = yaw; m.model?.play('estocada', { dur: 1.6 }); const s = { kind: 'rect' as const, x: m.x, z: m.z, yaw, len: 7, wid: 1.8 }; g.telegraph(s, 0.8, undefined, { owner: m }); yield 0.8; if (parado(g, m)) return; g.bus.emit('sfx', { id: 'corte', x: m.x, z: m.z });
      g.hit(m, s, { mult: 1.2, knock: 6 }); for (let i = 1; i < 7; i++) g.fx.burst({ x: m.x + Math.sin(yaw) * i, y: m.y + 1.1, z: m.z + Math.cos(yaw) * i, color: 0xb98aff, n: 7, speed: 2.5, life: 0.35 }); yield* avanco(g, m, yaw, 2.2, 0.18); } },
    { id: 'convocar', range: 14, cd: 18, windup: 0.9, weight: 4, run: function* (g, m) { m.data.busy = 1.6; const vivos = (m.data.filhos ?? []).filter((a: Actor) => !a.dead && g.actors.includes(a)); m.data.filhos = vivos; if (vivos.length >= 2) { m.data.busy = 0; m.data.gcd = 0; return; } m.model?.play('convocar', { dur: 1.7 });
      const pts = [-1.6, 1.6].slice(vivos.length).map((q) => ({ x: m.x + Math.sin(m.yaw + q) * 2.8, z: m.z + Math.cos(m.yaw + q) * 2.8 })); for (const p of pts) g.telegraph({ kind: 'circle', x: p.x, z: p.z, r: 0.9 }, 0.9, undefined, { owner: m, color: 0x8a4bff }); g.bus.emit('sfx', { id: 'portal', x: m.x, z: m.z }); yield 0.92; if (parado(g, m)) return;
      for (const p of pts) { const a = g.spawnMob('careta', p.x, p.z, m.level); if (!a) continue; a.data.state = 'fight'; a.data.pack = m.data.pack; a.data.gcd = 1; vivos.push(a); g.fx.spawn(a.x, a.z); } } }] },
];
