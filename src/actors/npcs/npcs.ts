/** Os seis moradores de Salvador que conversam com o herói. Todos sobre o corpo humano de `corpo.ts`. */
import * as THREE from 'three';
import type { ActorModel } from '../../core/types';
import { RigBuilder, HUMAN_ANIMS, type Clip, type PoseOut } from '../rig';
import { corpo, ossosCorpo, medidas, mecha, tubo, type CorpoOpts } from '../heroes/corpo';
import type { Kit } from '../../world/kit';
import { TAU } from '../../core/math';

const S = Math.sin, OURO = '#d9a836', MAD = '#7a4a26', FERRO = '#5b626e';
const ocio = (dur: number, extra: (t: number, p: PoseOut) => void): Clip => ({ dur, loop: true, fn: (t, p, s) => { (HUMAN_ANIMS.idle as any).fn((t * dur / 3.2) % 1, p, s); extra(t, p); } });
function montar(o: CorpoOpts, roupa: (b: RigBuilder, u: number) => void, idle: Clip) {
  const b = new RigBuilder(ossosCorpo(o)); corpo(b, o); roupa(b, medidas(o).u);
  return b.build({ anims: { ...HUMAN_ANIMS, idle }, height: o.altura ?? 1.8 });
}
/** colar de contas em volta do pescoço */
const colar = (k: Kit, y: number, r: number, cor: string, n = 22, conta = 0.017) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, f = Math.cos(a); k.sphere(conta, cor, [S(a) * r, y - Math.max(0, f) * r * 0.9, f * r * 0.95 + 0.01], { seg: 5, rough: 0.35 }); } };

function zefa() {
  const BR = '#cfc7b6', AZ = '#2f6fb8';
  return montar({ pele: '#5a341f', altura: 1.7, corpulencia: 1.18, sexo: 'f', cabelo: { estilo: 'careca', cor: '#1b120d' }, roupa: { tronco: BR, calca: BR, botas: '#c9a06a', manga: false } }, (b) => {
    const hy = b.at('hips').y, sy = b.at('upArmL').y;
    b.part('hips', (k) => { // saia rodada com anáguas e barrados
      k.lathe([[0.72, -hy + 0.05], [0.66, -hy + 0.2], [0.5, -hy + 0.5], [0.3, -0.12], [0.19, 0.1], [0.17, 0.16]], BR, [0, 0, 0], { seg: 24, rough: 0.85 });
      for (const [r, y, c] of [[0.715, -hy + 0.09, AZ], [0.655, -hy + 0.22, OURO], [0.555, -hy + 0.4, AZ]] as const) k.geo(new THREE.TorusGeometry(r, 0.022, 5, 36), c, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }, { rough: 0.6 });
      k.cyl(0.2, 0.21, 0.09, AZ, [0, 0.13, 0], { seg: 16 });
      // tabuleiro à frente, sobre o cavalete
      k.at({ p: [0, -hy, 0.95] }, () => {
        for (const x of [-0.5, 0.5]) for (const q of [-1, 1]) k.box(0.05, 0.86, 0.05, MAD, [x, 0.4, q * 0.02], {}, [q * 0.22, 0, 0]);
        k.box(1.25, 0.07, 0.62, MAD, [0, 0.83, 0]); k.box(1.32, 0.05, 0.69, BR, [0, 0.875, 0]); k.box(1.3, 0.22, 0.02, BR, [0, 0.77, 0.345]); k.box(1.3, 0.03, 0.025, AZ, [0, 0.71, 0.348]);
        for (let i = 0; i < 9; i++) k.sphere(0.07, i % 2 ? '#c8761f' : '#b5621a', [-0.42 + (i % 5) * 0.11, 0.94 + (i > 4 ? 0.07 : 0), 0.02 + (i > 4 ? -0.02 : 0.07)], { seg: 8, s: [1.2, 0.8, 1], rough: 0.5, jitter: 0.2 });
        for (const [x, c] of [[0.22, '#d9421e'], [0.4, '#6f9d3a'], [0.57, '#e8a23a']] as const) { k.cyl(0.085, 0.06, 0.08, '#9a4a2a', [x, 0.94, 0.03], { seg: 10 }); k.sphere(0.07, c, [x, 0.97, 0.03], { seg: 8, s: [1, 0.45, 1], jitter: 0.3 }); }
      });
    });
    b.part('chest', (k) => { const y = sy - b.at('chest').y; colar(k, y + 0.09, 0.13, AZ, 24); colar(k, y + 0.06, 0.17, OURO, 30); k.box(0.34, 0.08, 0.03, OURO, [0, y - 0.19, 0.1]); });
    for (const s of ['L', 'R']) { b.part('upArm' + s, (k) => k.sphere(0.105, BR, [0, -0.04, 0], { seg: 10, s: [1, 0.95, 1], rough: 0.9 })); b.part('hand' + s, (k) => { for (let i = 0; i < 3; i++) k.geo(new THREE.TorusGeometry(0.042, 0.009, 5, 12), OURO, { p: [0, 0.01 + i * 0.022, 0], r: [Math.PI / 2, 0, 0] }, { metal: 0.9, rough: 0.3 }); }); }
    b.part('head', (k) => { // torço
      k.sphere(0.135, BR, [0, 0.18, -0.02], { seg: 14, s: [1.05, 0.75, 1.08], rough: 0.9 });
      k.geo(new THREE.TorusGeometry(0.12, 0.033, 7, 20), BR, { p: [0, 0.175, -0.008], r: [Math.PI / 2 - 0.2, 0, 0] }); k.sphere(0.075, BR, [0.04, 0.27, -0.02], { seg: 8, s: [1.2, 0.9, 1] }); k.sphere(0.04, AZ, [0.09, 0.27, 0.01], { seg: 6, s: [1.4, 0.6, 1] });
      for (const q of [-1, 1]) k.geo(new THREE.TorusGeometry(0.035, 0.008, 5, 14), OURO, { p: [q * 0.118, 0.05, 0] , r: [0, Math.PI / 2, 0] }, { metal: 0.9, rough: 0.25 });
    });
  }, ocio(4, (t, p) => { const m = S(t * TAU); p.rot('upArmR', -0.55 - m * 0.12, 0, 0).rot('loArmR', -0.8 - S(t * TAU * 3) * 0.12).rot('upArmL', 0, 0, 0.45).rot('loArmL', -0.9, 0, -0.5).rot('head', 0.05, m * 0.15); }));
}

function tiao() {
  const BR = '#cfc7b6', C1 = '#1f7a4a', C2 = '#f2c230';
  return montar({ pele: '#6a4128', altura: 1.86, corpulencia: 0.98, cabelo: { estilo: 'curto', cor: '#d8d4cc' }, barba: true, roupa: { tronco: BR, calca: BR, botas: '#6a4128', manga: false } }, (b) => {
    const hy = b.at('hips').y;
    b.part('hips', (k) => { for (let i = 0; i < 3; i++) k.geo(new THREE.TorusGeometry(0.15, 0.016, 5, 24), i === 1 ? C2 : C1, { p: [0, 0.06 + i * 0.028, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.74, 1] }); mecha(k, [[0.11, 0.08, 0.09], [0.14, -0.12, 0.12], [0.13, -0.4, 0.11]], 0.024, C1); mecha(k, [[0.08, 0.08, 0.1], [0.07, -0.15, 0.13], [0.06, -0.34, 0.12]], 0.02, C2); void hy; });
    b.part('chest', (k) => colar(k, 0.2, 0.12, '#8a5a2a', 18, 0.02));
    b.part('handL', (k) => { // berimbau (ao longo de z local, que fica para cima com o antebraço dobrado)
      mecha(k, [[0, -0.06, -0.55], [0.03, -0.06, 0.2], [-0.02, -0.06, 0.8], [-0.1, -0.02, 1.22]], 0.02, '#b98a4a', 14, 0.6);
      mecha(k, [[0, -0.02, -0.55], [-0.09, 0.02, 1.2]], 0.005, '#cfd6dd', 2, 0.3);
      k.sphere(0.13, '#c9852f', [0.04, 0.05, -0.33], { seg: 12, s: [1, 0.95, 1], rough: 0.45 }); k.geo(new THREE.TorusGeometry(0.08, 0.02, 6, 16), '#4a2a14', { p: [0.04, 0.165, -0.33], r: [Math.PI / 2, 0, 0] });
      k.sphere(0.03, C1, [-0.1, -0.02, 1.24], { seg: 6 }); k.sphere(0.022, C2, [-0.1, -0.02, 1.29], { seg: 6 });
    });
    b.part('handR', (k) => { k.cyl(0.008, 0.008, 0.42, '#c99a5a', [0, -0.06, 0.14], { seg: 5 }, [Math.PI / 2, 0, 0]); });
  }, ocio(2.6, (t, p) => { const g = S(t * TAU); p.pos('hips', g * 0.09, -0.04 - Math.abs(g) * 0.02, 0).rot('upLegL', -0.18 * Math.max(0, g), 0, 0.14).rot('upLegR', -0.18 * Math.max(0, -g), 0, -0.14).rot('loLegL', 0.3 * Math.max(0, g) + 0.1).rot('loLegR', 0.3 * Math.max(0, -g) + 0.1).rot('foot' + 'L', -0.1).rot('chest', 0, g * 0.12, -g * 0.05).rot('upArmL', -0.25, 0, 0.18).rot('loArmL', -1.05).rot('upArmR', -0.5, 0, 0).rot('loArmR', -0.9 - Math.max(0, S(t * TAU * 4)) * 0.2); }));
}

function damiao() {
  const COU = '#5a3418', COU2 = '#7d4a22';
  return montar({ pele: '#4a2a18', altura: 1.98, corpulencia: 1.32, cabelo: { estilo: 'careca', cor: '#15100c' }, barba: true, roupa: { tronco: '#8c3326', calca: '#33303a', botas: '#2a1c12', manga: false } }, (b) => {
    const hy = b.at('hips').y;
    b.soft(['hips', 'spine', 'chest'], (k) => { k.box(0.4, 0.42, 0.05, COU, [0, hy + 0.34, 0.2]); for (const q of [-1, 1]) { k.box(0.05, 0.22, 0.03, COU2, [q * 0.14, hy + 0.6, 0.19], {}, [-0.15, 0, -q * 0.12]); k.sphere(0.022, OURO, [q * 0.16, hy + 0.52, 0.232], { seg: 6, metal: 0.9 }); } });
    b.part('hips', (k) => { k.box(0.52, 0.68, 0.045, COU, [0, -0.34, 0.2], {}, [-0.06, 0, 0]); k.box(0.3, 0.2, 0.05, COU2, [0, -0.25, 0.235]); k.cyl(0.25, 0.25, 0.09, '#2a1c12', [0, 0.06, 0], { seg: 16 }); k.box(0.1, 0.08, 0.03, OURO, [0, 0.06, 0.25], { metal: 0.9, rough: 0.3 });
      for (let i = 0; i < 3; i++) k.cyl(0.012, 0.012, 0.22, FERRO, [-0.12 + i * 0.1, -0.2, 0.27], { seg: 5, metal: 0.8, rough: 0.4 }, [0, 0, 0.1 * (i - 1)]);
      k.at({ p: [-0.95, -hy, 0.3] }, () => { k.cyl(0.24, 0.3, 0.48, MAD, [0, 0.24, 0], { seg: 10, jitter: 0.2 }); k.box(0.3, 0.12, 0.26, FERRO, [0, 0.54, 0], { metal: 0.85, rough: 0.45 }); k.box(0.6, 0.11, 0.3, '#767e8c', [0.03, 0.65, 0], { metal: 0.85, rough: 0.35 }); k.cyl(0.001, 0.11, 0.3, '#767e8c', [0.46, 0.65, 0], { seg: 8, metal: 0.85, rough: 0.35 }, [0, 0, -Math.PI / 2]); k.box(0.34, 0.035, 0.09, '#ff8a2a', [-0.02, 0.725, 0], { glow: 1.1 }); }); });
    for (const s of ['L', 'R']) b.part('loArm' + s, (k) => k.cyl(0.07, 0.058, 0.17, COU2, [0, -0.15, 0], { seg: 10 }));
    b.part('handR', (k) => { k.cyl(0.022, 0.022, 0.46, MAD, [0, -0.06, 0.12], { seg: 6 }, [Math.PI / 2, 0, 0]); k.box(0.13, 0.24, 0.13, FERRO, [0, -0.06, 0.38], { metal: 0.9, rough: 0.35 }); k.box(0.14, 0.03, 0.14, OURO, [0, -0.06, 0.38], { metal: 0.9, rough: 0.3 }); });
  }, ocio(1.9, (t, p) => { const up = t < 0.6 ? Math.sin((t / 0.6) * Math.PI * 0.5) : t < 0.7 ? 1 - (t - 0.6) * 10 : 0; p.rot('upArmR', -0.3 - up * 1.3, 0, -0.35).rot('loArmR', -0.7 - up * 0.7).rot('chest', 0.14 - up * 0.2, -0.3 - up * 0.1).rot('head', 0.2, -0.25).rot('upArmL', -0.1, 0, 0.25).rot('loArmL', -0.3); }));
}

function quiteria() {
  const m = montar({ pele: '#c9a084', altura: 1.8, corpulencia: 0.95, sexo: 'f', cabelo: { estilo: 'coque', cor: '#4a3020' }, roupa: { tronco: '#2a4a8a', calca: '#e8e4d8', botas: '#22242c', manga: true, luvas: '#f0ece0' } }, (b) => {
    const sy = b.at('upArmL').y;
    b.part('hips', (k) => { k.lathe([[0.36, -0.5], [0.3, -0.3], [0.2, 0.02], [0.17, 0.13]], '#2a4a8a', [0, 0, 0], { seg: 18 }); k.geo(new THREE.TorusGeometry(0.352, 0.018, 5, 30), OURO, { p: [0, -0.48, 0], r: [Math.PI / 2, 0, 0] }, { glow: 0.3 }); k.cyl(0.19, 0.19, 0.07, '#e8e4d8', [0, 0.11, 0], { seg: 14 });
      k.at({ p: [0.25, -0.05, -0.02], r: [0.75, 0, 0.12] }, () => { k.box(0.045, 0.82, 0.018, '#dff2ff', [0, -0.45, 0], { metal: 0.9, rough: 0.2, glow: 0.35 }); k.box(0.16, 0.035, 0.05, OURO, [0, -0.03, 0], { glow: 0.3 }); k.cyl(0.022, 0.022, 0.14, MAD, [0, 0.06, 0]); }); });
    b.part('chest', (k) => { const y = sy - b.at('chest').y; for (let i = 0; i < 4; i++) for (const q of [-1, 1]) k.sphere(0.017, OURO, [q * 0.055, y - 0.04 - i * 0.065, 0.118 - i * 0.008], { seg: 5, glow: 0.4 }); k.box(0.05, 0.56, 0.02, '#e8e4d8', [0, y - 0.13, 0.13], {}, [-0.05, 0, 0.62]); });
    for (const s of ['L', 'R'] as const) b.part('upArm' + s, (k) => { k.sphere(0.085, OURO, [0, 0.035, 0], { seg: 10, s: [1.15, 0.45, 1.1], glow: 0.25 }); for (let i = -2; i <= 2; i++) k.cyl(0.007, 0.007, 0.07, OURO, [(s === 'L' ? 1 : -1) * 0.085, -0.01, i * 0.028], { seg: 4, glow: 0.25 }); });
    b.part('head', (k) => { k.cyl(0.105, 0.125, 0.17, '#22345f', [0, 0.27, -0.015], { seg: 16 }, [-0.1, 0, 0]); k.cyl(0.13, 0.13, 0.025, OURO, [0, 0.2, -0.01], { seg: 16, glow: 0.3 }, [-0.1, 0, 0]); k.sphere(0.07, '#22345f', [0, 0.185, 0.09], { seg: 8, s: [1.4, 0.18, 1] }); mecha(k, [[0.08, 0.3, 0.02], [0.13, 0.46, -0.04], [0.1, 0.52, -0.18], [0.04, 0.46, -0.3]], 0.035, '#bfe8ff', 10); k.sphere(0.028, OURO, [0, 0.27, 0.105], { seg: 6, glow: 0.6 }); });
    b.part('cape', (k) => k.box(0.3, 0.5, 0.02, '#1d3566', [0, -0.25, -0.02])); b.part('cape2', (k) => k.box(0.34, 0.4, 0.02, '#1d3566', [0, -0.19, -0.02]));
  }, ocio(5, (t, p) => { p.pos('hips', 0, 0.14 + S(t * TAU) * 0.06, 0).rot('footL', 0.45).rot('footR', 0.3).rot('upLegR', -0.25).rot('loLegR', 0.5).rot('upArmL', 0, 0, 0.2).rot('upArmR', -0.15, 0, -0.1).rot('cape', 0.18 + S(t * TAU * 2) * 0.08).rot('cape2', 0.12 + S(t * TAU * 2 - 1) * 0.14); }));
  // espectro: tinge tudo de azul e acende
  const g = m.mesh.geometry, c = g.attributes.color, mt = g.attributes.mat;
  for (let i = 0; i < c.count; i++) { const l = c.getX(i) * 0.35 + c.getY(i) * 0.5 + c.getZ(i) * 0.15; c.setXYZ(i, 0.04 + l * 0.35, 0.16 + l * 0.75, 0.42 + l * 0.75); mt.setZ(i, mt.getZ(i) * 0.3 + 0.1); }
  m.material.transparent = true; m.material.opacity = 0.82; m.uniforms.uRim.value.set('#7fe4ff').multiplyScalar(2.4); m.mesh.castShadow = false;
  return m;
}

function bira() {
  const PALHA = '#dcb866';
  return montar({ pele: '#7a4a2c', altura: 1.78, corpulencia: 1.02, cabelo: { estilo: 'curto', cor: '#22160e' }, barba: true, roupa: { tronco: '#eee6d0', calca: '#3d6a8a', botas: '#7a4a2c', manga: false } }, (b) => {
    const hy = b.at('hips').y, sy = b.at('upArmL').y;
    b.soft(['hips', 'spine', 'chest'], (k) => { for (let i = 0; i < 6; i++) { const y = hy + 0.17 + i * 0.075, r = y > sy - 0.12 ? 0.188 : 0.14 + i * 0.011; tubo(k, 0, 0, [[r, y], [r + 0.006, y + 0.034]], '#c0392b', 0.72); } });
    b.part('hips', (k) => { k.geo(new THREE.TorusGeometry(0.15, 0.022, 5, 20), '#b98a4a', { p: [0, 0.09, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.75, 1] }); for (let i = 0; i < 4; i++) k.geo(new THREE.TorusGeometry(0.075, 0.016, 5, 14), '#c9a86a', { p: [0.19, -0.04 - i * 0.02, -0.02], r: [0, Math.PI / 2, 0] }); });
    b.part('head', (k) => { k.lathe([[0.3, 0.165], [0.27, 0.185], [0.135, 0.2], [0.115, 0.29], [0.06, 0.32], [0.001, 0.325]], PALHA, [0, 0, -0.01], { seg: 24, rough: 0.95 }); k.cyl(0.134, 0.138, 0.04, '#b0322a', [0, 0.215, -0.01], { seg: 20 }); });
    b.part('handR', (k) => { k.cyl(0.024, 0.024, 1.7, '#a8743c', [0, -0.06, 0.3], { seg: 6 }, [Math.PI / 2, 0, 0]); k.sphere(0.15, '#2f7fa8', [0, -0.06, 1.28], { seg: 10, s: [0.9, 0.16, 1.9] }); k.box(0.12, 0.05, 0.035, MAD, [0, -0.06, -0.55]); });
  }, ocio(4.4, (t, p) => { const g = S(t * TAU); p.pos('hips', g * 0.03, 0, 0).rot('upArmR', -0.15, 0, -0.45).rot('loArmR', -1.3).rot('upArmL', g > 0.6 ? -1.6 : 0, 0, 0.3).rot('loArmL', g > 0.6 ? -1.6 : -0.2).rot('head', g > 0.6 ? 0.15 : 0, g * 0.3); }));
}

function lia() {
  const CAB = '#22130c';
  return montar({ pele: '#8a5432', altura: 1.38, corpulencia: 0.85, sexo: 'f', cabelo: { estilo: 'curto', cor: CAB }, roupa: { tronco: '#f2b430', calca: '#3f7a54', botas: '#b8452e', manga: false } }, (b) => {
    b.part('head', (k) => { // boné de exploradora e duas tranças com contas
      k.sphere(0.135, '#7a5a2e', [0, 0.17, -0.012], { seg: 16, s: [1.02, 0.72, 1.06], rough: 0.95 }); k.sphere(0.085, '#7a5a2e', [0, 0.175, 0.12], { seg: 10, s: [1.1, 0.16, 0.9] });
      k.geo(new THREE.TorusGeometry(0.127, 0.012, 5, 24), '#c0392b', { p: [0, 0.165, -0.012], r: [Math.PI / 2, 0, 0], s: [1, 1.05, 1] }); k.sphere(0.022, '#46d5ff', [0, 0.215, 0.122], { seg: 6, glow: 0.8 });
      for (const q of [-1, 1]) { mecha(k, [[q * 0.1, 0.1, -0.05], [q * 0.15, -0.01, -0.02], [q * 0.14, -0.13, 0.05]], 0.032, CAB); k.sphere(0.03, '#46d5ff', [q * 0.142, -0.11, 0.043], { seg: 8, glow: 0.5 }); }
    });
    b.part('chest', (k) => { k.box(0.24, 0.28, 0.13, '#8a5a2a', [0, -0.02, -0.17]); k.box(0.25, 0.09, 0.14, '#6a401c', [0, 0.13, -0.17]); k.cyl(0.05, 0.05, 0.3, '#c0392b', [0, 0.21, -0.17], { seg: 10 }, [0, 0, Math.PI / 2]); for (const q of [-1, 1]) k.box(0.03, 0.26, 0.015, '#6a401c', [q * 0.085, 0.02, 0.1], {}, [-0.1, 0, 0]); });
    b.part('handL', (k) => { k.geo(new THREE.TorusGeometry(0.035, 0.006, 4, 10), OURO, { p: [0, -0.11, 0], r: [0, Math.PI / 2, 0] }, { metal: 0.9 }); k.cyl(0.02, 0.07, 0.05, OURO, [0, -0.17, 0], { seg: 8, metal: 0.8 }); k.cyl(0.055, 0.055, 0.11, '#7ff0ff', [0, -0.245, 0], { seg: 8, glow: 1.2 }); k.cyl(0.07, 0.05, 0.035, OURO, [0, -0.315, 0], { seg: 8, metal: 0.8 }); });
    b.part('handR', (k) => { k.cyl(0.014, 0.014, 0.3, MAD, [0, -0.06, 0.1], { seg: 6 }, [Math.PI / 2, 0, 0]); k.geo(new THREE.TorusGeometry(0.09, 0.016, 6, 18), OURO, { p: [0, -0.06, 0.34], r: [Math.PI / 2, 0, 0] }, { metal: 0.9, rough: 0.25 }); k.sphere(0.084, '#a8e8ff', [0, -0.06, 0.34], { seg: 10, s: [1, 0.12, 1], rough: 0.1, glow: 0.25 }); });
  }, ocio(3, (t, p) => { const g = S(t * TAU); p.pos('hips', 0, Math.max(0, S(t * TAU * 2)) * 0.04, 0).rot('upArmR', -0.5, 0, -0.2).rot('loArmR', g > 0 ? -1.8 : -1.2).rot('upArmL', -0.35 - g * 0.1, 0, 0.35).rot('loArmL', -0.6).rot('head', -0.05, S(t * TAU * 2) * 0.25, g * 0.08); }));
}

/** vendedores de Cerveja: isopor com latas no gelo, guarda-sol e abridor na mao */
function vendedor(f: boolean) {
  const VER = '#8e2020', LATA = ['#d9a21e', '#c2281e', '#c9d2de'];
  return montar({ pele: f ? '#6b4027' : '#8a5a38', altura: f ? 1.68 : 1.76, corpulencia: f ? 1.05 : 1.14, sexo: f ? 'f' : undefined, cabelo: { estilo: f ? 'coque' : 'curto', cor: '#1a110c' }, barba: !f, roupa: { tronco: f ? '#b8791c' : '#23493c', calca: '#4a4438', botas: '#3a2a1c', manga: false } }, (b) => {
    const hy = b.at('hips').y;
    b.part('hips', (k) => {
      k.cyl(0.2, 0.2, 0.05, '#2a1c12', [0, 0.07, 0], { seg: 14 }); k.box(0.2, 0.15, 0.07, '#5a3a20', [0.12, -0.03, 0.17]);
      k.at({ p: [0, -hy, 0.92] }, () => { // isopor
        k.box(1.02, 0.52, 0.56, '#d4d8da', [0, 0.36, 0], { rough: 0.95 }); k.box(1.06, 0.07, 0.6, '#eef1f2', [0, 0.6, 0], { rough: 0.95 }); k.box(0.94, 0.03, 0.48, '#9fd4e8', [0, 0.635, 0], { rough: 0.2 }); k.box(1.03, 0.16, 0.02, VER, [0, 0.36, 0.282]);
        for (const x of [-0.4, 0.4]) for (const z of [-0.2, 0.2]) k.cyl(0.04, 0.04, 0.1, '#1a1a1e', [x, 0.05, z], { seg: 8 });
        for (let i = 0; i < 13; i++) { const x = -0.38 + (i % 7) * 0.128, z = i > 6 ? 0.1 : -0.11; k.cyl(0.036, 0.036, 0.15, LATA[i % 3], [x, 0.69, z], { seg: 10, metal: 0.8, rough: 0.3 }, [0.15 * ((i % 3) - 1), 0, 0.2 * ((i % 4) - 1.5)]); }
        for (let i = 0; i < 9; i++) k.box(0.07, 0.06, 0.06, '#d8f3ff', [-0.4 + i * 0.1, 0.66, 0.02 - (i % 2) * 0.05], { rough: 0.1 }, [i, i * 2, 0]);
        k.cyl(0.022, 0.022, 1.98, '#6a6f78', [-0.68, 0, -0.1], { seg: 7, metal: 0.7, rough: 0.4 }); k.cyl(0.62, 0.03, 0.26, VER, [-0.68, 1.95, -0.1], { seg: 8, rough: 0.9 }); k.cyl(0.63, 0.63, 0.05, '#d9a836', [-0.68, 1.91, -0.1], { seg: 8, rough: 0.9 }); k.cyl(0.05, 0.07, 0.13, '#ffcf7a', [-0.45, 1.72, 0.12], { seg: 8, glow: 0.8 });
      });
    });
    b.part('head', (k) => { if (f) { k.sphere(0.13, VER, [0, 0.17, -0.015], { seg: 14, s: [1.03, 0.7, 1.06], rough: 0.9 }); return; } k.sphere(0.134, VER, [0, 0.165, -0.012], { seg: 14, s: [1.02, 0.7, 1.05], rough: 0.9 }); k.sphere(0.085, VER, [0, 0.165, 0.115], { seg: 10, s: [1.1, 0.15, 0.95] }); });
    b.part('handR', (k) => { k.cyl(0.036, 0.036, 0.15, LATA[0], [0, -0.08, 0.05], { seg: 12, metal: 0.8, rough: 0.3 }, [Math.PI / 2 - 0.2, 0, 0]); });
  }, ocio(3.4, (t, p) => { const g = S(t * TAU); p.rot('upArmR', -1.0 - Math.max(0, g) * 0.9, 0, -0.25).rot('loArmR', -0.9 - Math.max(0, g) * 0.3).rot('upArmL', -0.2, 0, 0.35).rot('loArmL', -0.7).rot('head', 0, g * 0.35).rot('chest', 0, g * 0.1); }));
}
const tonho = () => vendedor(false), dalva = () => vendedor(true);

export const NPC_MODELS: Record<string, () => ActorModel> = { zefa, tiao, damiao, quiteria, bira, lia, tonho, dalva };
export const NPC_NAMES: Record<string, string> = { zefa: 'Dona Zefa', tiao: 'Mestre Tião', damiao: 'Ferreiro Damião', quiteria: 'Quitéria', bira: 'Seu Bira', lia: 'Lia', tonho: 'Tonho da Cerveja', dalva: 'Dalva da Cerveja' };
