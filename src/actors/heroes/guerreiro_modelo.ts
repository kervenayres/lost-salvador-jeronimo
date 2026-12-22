/** Modelo do Guerreiro. O jogo usa a malha do Blender (tools/herois/guerreiro.py): pele de lobo, espada e escudo; as peças daqui são só a reserva se ela faltar.
 *  Ossos extras: 'wp' (alvo do punho da espada, no espaço do peito; rotação = direção da lâmina, ordem YXZ), 'sp' (o mesmo para o escudo; rotação = para onde a face aponta),
 *  'sword' e 'shield' nas mãos. Os braços seguem os alvos por IK em `post`. */
import * as THREE from 'three';
import { RigBuilder, type RigModel } from '../rig';
import type { Kit } from '../../world/kit';
import { corpo, ossosCorpo, mecha, tubo, type CorpoOpts } from './corpo';
import { pronto } from './pronto';
import { anims } from './guerreiro_anims';
import { TAU, clamp } from '../../core/math';

const ACO = '#465066', ACO2 = '#2b3140', OURO = '#e2ab34', COURO = '#5a3420', COURO2 = '#3f2416', VERM = '#c22a24', VERM2 = '#7e1a1d', BRANCO = '#f0ead9', RUNA = '#46d5ff';
const aco = { rough: 0.36, metal: 0.62 }, ouro = { rough: 0.28, metal: 0.72 };
const OPTS: CorpoOpts = { pele: '#6a3d24', altura: 1.9, corpulencia: 1.22, sexo: 'm', barba: true, olhos: '#1d0f07', cabelo: { estilo: 'dreads', cor: '#1a100b', enfeite: '#e2ab34' }, roupa: { tronco: '#33222a', calca: '#2c2a33', botas: '#33261f' } };

const torus = (k: Kit, r: number, t: number, cor: string, p: [number, number, number], rot: [number, number, number] = [0, 0, 0], arc = TAU, s: [number, number, number] = [1, 1, 1], o: any = ouro) => k.geo(new THREE.TorusGeometry(r, t, 5, Math.max(6, Math.round(18 * arc / TAU)), arc), cor, { p, r: rot, s }, o);
/** ponta de lança de gradil */
const ponta = (k: Kit, p: [number, number, number], h: number, rot: [number, number, number] = [0, 0, 0]) => k.at({ p, r: rot }, () => { k.cyl(0.012, 0.012, h * 0.6, OURO, [0, 0, 0], { seg: 5, ...ouro }); k.sphere(0.02, OURO, [0, h * 0.6, 0], { seg: 6, ...ouro }); k.cyl(0.026, 0.001, h * 0.45, OURO, [0, h * 0.62, 0], { seg: 4, ...ouro }); });

function ombreira(k: Kit, q: number, s: number) { // no osso do ombro; q = lado
  k.at({ p: [q * 0.205, 0.005, 0], r: [0, 0, -q * 0.38], s }, () => {
    for (let i = 0; i < 3; i++) { const r = 0.175 - i * 0.012, x = q * i * 0.052, y = -i * 0.05; k.geo(new THREE.SphereGeometry(r, 14, 6, 0, TAU, 0, Math.PI * 0.5), i === 1 ? ACO2 : ACO, { p: [x, y, 0], s: [0.92, 0.78, 1.08] }, aco); torus(k, r, 0.014, OURO, [x, y, 0], [Math.PI / 2, 0, 0], TAU, [0.92, 1.08, 1]); }
    for (const z of [-0.09, 0, 0.09]) torus(k, 0.034, 0.008, OURO, [q * -0.02, 0.135 - Math.abs(z) * 0.3, z], [-Math.PI / 2, 0, 0]);
  });
}

function armadura(b: RigBuilder) {
  const at = (n: string) => b.at(n), sy = at('upArmL').y, hy = at('hips').y;
  // couraça
  b.soft(['hips', 'spine', 'chest'], (k) => {
    tubo(k, 0, 0, [[0.175, hy + 0.17], [0.205, hy + 0.27], [0.252, sy - 0.14], [0.256, sy - 0.05], [0.215, sy + 0.03], [0.11, sy + 0.085]], ACO, 0.74, 0.36, 16, 0.62);
    for (let i = 0; i < 2; i++) tubo(k, 0, 0, [[0.182 + i * 0.006, hy + 0.06 + i * 0.065], [0.19 + i * 0.006, hy + 0.125 + i * 0.065], [0.17, hy + 0.135 + i * 0.065]], i ? ACO : ACO2, 0.75, 0.4, 14, 0.6);
    // gradil no peito: hastes, volutas e sol
    const z = 0.2, y = sy - 0.11;
    for (const x of [-0.11, -0.055, 0.055, 0.11]) { k.box(0.014, 0.19, 0.016, OURO, [x, y - 0.11, z - Math.abs(x) * 0.22], ouro, [-0.08, x * 2.6, 0]); k.sphere(0.017, OURO, [x, y + 0.09, z - Math.abs(x) * 0.25 - 0.012], { seg: 6, ...ouro }); }
    for (const q of [-1, 1]) { torus(k, 0.04, 0.009, OURO, [q * 0.082, y - 0.005, z - 0.012], [0, q * 0.4, q > 0 ? 0.6 : 1], TAU * 0.8); torus(k, 0.028, 0.008, OURO, [q * 0.038, y - 0.09, z - 0.012], [0, q * 0.2, 0]); }
    torus(k, 0.047, 0.011, OURO, [0, y + 0.005, z + 0.008]); k.sphere(0.03, RUNA, [0, y + 0.005, z + 0.008], { seg: 8, glow: 0.9, s: [1, 1, 0.6] });
    torus(k, 0.25, 0.014, OURO, [0, sy - 0.175, 0], [Math.PI / 2, 0, 0], TAU, [1, 0.74, 1]);
    torus(k, 0.11, 0.022, OURO, [0, sy + 0.085, 0], [Math.PI / 2, 0, 0], TAU, [1, 0.8, 1]);
    for (let i = -1; i <= 1; i++) ponta(k, [i * 0.075, sy + 0.06, -0.12 + Math.abs(i) * 0.02], 0.13 - Math.abs(i) * 0.035, [-0.45, 0, -i * 0.3]);
    // faixa vermelha e branca na cintura
    for (const [dy, r, cor] of [[0.0, 0.2, VERM], [0.043, 0.197, BRANCO], [0.07, 0.195, VERM]] as const) torus(k, r, dy === 0.043 ? 0.018 : 0.032, cor, [0, hy + 0.03 + dy, 0], [Math.PI / 2 + 0.03, 0, 0], TAU, [1, 0.76, 1], { rough: 0.9 });
  }, 0.09);
  b.part('hips', (k) => {
    torus(k, 0.055, 0.016, OURO, [0, 0.055, 0.17]); k.sphere(0.035, VERM, [0, 0.055, 0.17], { seg: 8, s: [1, 1, 0.7], rough: 0.3 });
    // tabardo frontal
    k.extrude([[-0.095, 0], [0.095, 0], [0.11, -0.42], [0.05, -0.37], [0, -0.5], [-0.05, -0.37], [-0.11, -0.42]], 0.016, VERM, { p: [0, 0.03, 0.178], r: [-0.1, 0, 0] }, { rough: 0.9 });
    for (const x of [-0.055, 0.055]) k.box(0.022, 0.36, 0.02, BRANCO, [x, -0.34, 0.203], { rough: 0.9 }, [-0.1, 0, x * 0.4]);
    torus(k, 0.04, 0.009, OURO, [0, -0.19, 0.215]);
    // laço lateral
    k.sphere(0.055, VERM, [0.19, 0.04, 0.06], { seg: 8, rough: 0.9 }); mecha(k, [[0.2, 0.03, 0.07], [0.25, -0.15, 0.09], [0.24, -0.38, 0.07]], 0.03, VERM); mecha(k, [[0.2, 0.03, 0.05], [0.23, -0.14, 0.02], [0.27, -0.3, 0.0]], 0.024, BRANCO);
  });
  // saiote de tiras de couro, acompanhando as pernas
  for (const [s, q] of [['L', 1], ['R', -1]] as const) b.soft(['hips', 'upLeg' + s], (k) => {
    for (const ang of [0.62, 1.12, 1.62, 2.12, 2.62, 3.0]) { const a = ang * q, px = Math.sin(a) * 0.195, pz = Math.cos(a) * 0.16; k.at({ p: [px, hy + 0.03, pz], r: [0, a, 0] }, () => k.at({ r: [-0.2, 0, 0] }, () => { k.box(0.092, 0.37, 0.022, ang > 1 && ang < 2.3 ? COURO2 : COURO, [0, -0.37, 0], { rough: 0.8 }); k.box(0.096, 0.035, 0.028, OURO, [0, -0.37, 0], ouro); k.sphere(0.017, OURO, [0, -0.07, 0.016], { seg: 5, ...ouro }); })); }
  }, 0.14);
  // braços e pernas
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    b.part('loArm' + s, (k) => { tubo(k, 0, 0, [[0.052, -0.265], [0.063, -0.24], [0.082, -0.1], [0.085, -0.05], [0.066, -0.04]], ACO, 1, 0.36, 10, 0.62); for (const y of [-0.245, -0.06]) torus(k, y < -0.1 ? 0.061 : 0.083, 0.012, OURO, [0, y, 0], [Math.PI / 2, 0, 0]); k.box(0.022, 0.15, 0.02, OURO, [q * 0.078, -0.22, 0], ouro, [0, 0, q * 0.14]); });
    b.part('upArm' + s, (k) => torus(k, 0.085, 0.014, OURO, [0, -0.19, 0], [Math.PI / 2, 0, 0]));
    b.part('loLeg' + s, (k) => { tubo(k, 0, 0.012, [[0.068, -0.37], [0.082, -0.3], [0.1, -0.12], [0.09, -0.02], [0.075, 0.02]], ACO2, 1.05, 0.4, 10, 0.6); k.sphere(0.075, ACO, [0, 0.005, 0.055], { seg: 10, s: [1, 1.15, 0.8], ...aco }); torus(k, 0.055, 0.01, OURO, [0, 0.005, 0.1]); ponta(k, [0, 0.04, 0.09], 0.1, [0.3, 0, 0]); k.box(0.018, 0.26, 0.018, OURO, [0, -0.33, 0.1], ouro, [0.07, 0, 0]); torus(k, 0.09, 0.012, OURO, [0, -0.33, 0.012], [Math.PI / 2, 0, 0]); });
  }
  b.part('shoL', (k) => { ombreira(k, 1, 1.28); for (const [x, z, h, rz] of [[0.2, -0.08, 0.2, -0.25], [0.27, 0, 0.25, -0.55], [0.2, 0.09, 0.17, -0.3]] as const) ponta(k, [x, 0.1, z], h, [z * 2, 0, rz]); });
  b.part('shoR', (k) => ombreira(k, -1, 0.82));
  // capa curta esfarrapada
  b.soft(['chest', 'cape', 'cape2'], (k) => {
    const y = sy + 0.02;
    k.extrude([[-0.21, 0], [0.21, 0], [0.27, -0.35], [0.34, -0.86], [0.24, -0.72], [0.2, -0.95], [0.11, -0.76], [0.04, -0.9], [-0.04, -0.7], [-0.13, -0.99], [-0.2, -0.74], [-0.33, -0.83], [-0.27, -0.35]], 0.018, VERM2, { p: [0, y, -0.215] }, { rough: 0.95 });
    k.box(0.42, 0.03, 0.035, OURO, [0, y - 0.025, -0.215], ouro);
    for (const q of [-1, 1]) { k.sphere(0.036, OURO, [q * 0.19, y, -0.19], { seg: 8, ...ouro }); }
  }, 0.14);
}

/** espadão: punho na origem, lâmina ao longo de +z (1,7 m no total) */
export function espada(k: Kit) {
  const R: [number, number, number] = [Math.PI / 2, 0, 0];
  k.cyl(0.028, 0.028, 0.44, COURO2, [0, 0, -0.35], { seg: 8 }, R); for (let i = 0; i < 5; i++) torus(k, 0.03, 0.006, OURO, [0, 0, -0.3 + i * 0.085]);
  k.sphere(0.055, OURO, [0, 0, -0.38], { seg: 8, ...ouro }); k.sphere(0.028, RUNA, [0, 0.042, -0.38], { seg: 6, glow: 0.45 });
  // guarda em volutas de gradil
  k.box(0.3, 0.075, 0.07, OURO, [0, -0.037, 0.12], ouro);
  for (const q of [-1, 1]) { torus(k, 0.055, 0.018, OURO, [q * 0.17, 0, 0.165], [Math.PI / 2, 0, q > 0 ? -1.2 : 0.1], TAU * 0.72); k.cyl(0.022, 0.001, 0.12, OURO, [q * 0.14, 0, 0.09], { seg: 5, ...ouro }, [-Math.PI / 2 + 0.2, 0, -q * 0.5]); }
  k.sphere(0.05, RUNA, [0, 0.025, 0.12], { seg: 8, glow: 0.45, s: [1, 0.8, 1] }); k.sphere(0.05, RUNA, [0, -0.025, 0.12], { seg: 8, glow: 0.45, s: [1, 0.8, 1] });
  // lâmina larga com fio claro
  k.extrude([[-0.1, 0.15], [0.1, 0.15], [0.085, 0.3], [0.125, 0.42], [0.11, 1.08], [0, 1.34], [-0.11, 1.08], [-0.125, 0.42], [-0.085, 0.3]], 0.026, '#c4d2e6', { r: R }, { rough: 0.24, metal: 0.6, bevel: 0.01 });
  k.extrude([[-0.05, 0.17], [0.05, 0.17], [0.055, 1.02], [0, 1.18], [-0.055, 1.02]], 0.052, ACO2, { r: R }, aco);
  for (const face of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 0.27 + i * 0.14, y = face * 0.029; k.box(0.012, 0.006, 0.09, RUNA, [0, y - 0.003, z], { glow: 0.8 }, [0, i % 2 ? 0.5 : -0.5, 0]); k.box(0.05, 0.006, 0.012, RUNA, [0, y - 0.003, z + (i % 3) * 0.02 - 0.02], { glow: 1.2 }, [0, i % 2 ? -0.35 : 0.35, 0]); }
  for (const q of [-1, 1]) k.box(0.007, 0.012, 0.66, RUNA, [q * 0.117, -0.006, 0.75], { glow: 0.5 }, [0, -q * 0.022, 0]);
}

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
/** IK de dois ossos + orientação da espada */
function bracos(B: Record<string, THREE.Bone>) {
  const e = new THREE.Euler(0, 0, 0, 'YXZ'), qS = Q(), M = new THREE.Matrix4(), inv = new THREE.Matrix4(), g = V(), t = V(), d = V(), pole = V(), elb = V(), qU = Q(), qL = Q(), tmp = Q(), chestQ = Q(), shoQ = Q(), pos = V(), sc = V(), zero = V(), alvoE = V(), qE = Q(), FACE = Q().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2); // a face do escudo e o -y do punho
  const chain = (names: string[]) => { M.identity(); for (const n of names) { B[n].updateMatrix(); M.multiply(B[n].matrix); } return M; };
  const braco = (s: 'L' | 'R', alvo: THREE.Vector3, w: number, mao: THREE.Quaternion) => {
    const up = B['upArm' + s], lo = B['loArm' + s], hd = B['hand' + s], q = s === 'L' ? 1 : -1; chain(['hips', 'spine', 'chest', 'sho' + s]); M.decompose(pos, shoQ, sc); inv.copy(M).invert();
    d.copy(alvo).applyMatrix4(inv).sub(up.position); const L1 = -lo.position.y, L2 = -hd.position.y, D = clamp(d.length(), Math.abs(L1 - L2) + 0.03, L1 + L2 - 0.004); d.normalize();
    pole.set(q * 0.75, -0.55, -0.35).applyQuaternion(tmp.copy(shoQ).invert().multiply(chestQ)); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1); elb.copy(d).multiplyScalar(ca).addScaledVector(pole, Math.sqrt(1 - ca * ca)); qU.setFromUnitVectors(DOWN, elb);
    t.copy(d).multiplyScalar(D).addScaledVector(elb, -L1).normalize().applyQuaternion(tmp.copy(qU).invert()); qL.setFromUnitVectors(DOWN, t);
    up.quaternion.slerp(qU, w); lo.quaternion.slerp(qL, w);
    tmp.copy(shoQ).multiply(up.quaternion).multiply(lo.quaternion).invert().multiply(mao); hd.quaternion.slerp(tmp, w);
  };
  return () => {
    const { wp, sp } = B; chain(['hips', 'spine', 'chest']); M.decompose(pos, chestQ, sc); g.copy(wp.position).applyMatrix4(M); alvoE.copy(sp.position).applyMatrix4(M);
    e.set(wp.rotation.x, wp.rotation.y, wp.rotation.z, 'YXZ'); qS.setFromEuler(e).premultiply(chestQ);
    e.set(sp.rotation.x, sp.rotation.y, sp.rotation.z, 'YXZ'); qE.setFromEuler(e).premultiply(chestQ).multiply(FACE);
    braco('R', zero.set(0, 0.06, 0).applyQuaternion(qS).add(g), 1, qS); braco('L', zero.set(0, 0.06, 0).applyQuaternion(qE).add(alvoE), 1, qE);
  };
}

export function modeloGuerreiro(): RigModel {
  const bones = ossosCorpo(OPTS), b = new RigBuilder(bones);
  b.bone('wp', 'chest', [0, 0, 0]).bone('sp', 'chest', [0, 0, 0]).bone('sword', 'handR', [0, -0.06, 0]).bone('shield', 'handL', [0, -0.06, 0]);
  const pele = pronto('guerreiro'); if (!pele) { corpo(b, OPTS); armadura(b); b.part('sword', espada); }
  let ik: (() => void) | null = null;
  const m = b.build({ pele, height: 1.9, runSpeed: 6.2, anims: anims(), weapon: ['sword', [0, 0, 0.95]], anchors: { weapon: ['sword', [0, 0, 0.95]] }, post: (B) => (ik ??= bracos(B))() });
  return m;
}
