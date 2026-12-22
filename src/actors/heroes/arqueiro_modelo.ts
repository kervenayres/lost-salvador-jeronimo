/** Modelo do Arqueiro. O jogo usa a malha do Blender (tools/herois/arqueiro.py): cocar, peito nu, colares, saia de couro e pele; as peças daqui são só a reserva se ela faltar.
 *  Ossos extras: 'bw' (alvo do punho do arco; rotação = orientação do arco, YXZ, +y ponta de cima, +z tiro),
 *  'dr' (alvo da mão direita solta), 'nk' (position.x = puxada 0..1, .y = mão direita na corda 0..1,
 *  .z = 0 alvos no espaço do modelo / 1 presos ao peito), 'bow' (na mão esquerda), 'sc1..sc3' (cabelo comprido nas costas).
 *  Os braços seguem os alvos por IK em `post`. */
import * as THREE from 'three';
import { RigBuilder, type RigModel } from '../rig';
import { Kit } from '../../world/kit';
import { corpo, ossosCorpo, mecha, tubo, type CorpoOpts } from './corpo';
import { pronto } from './pronto';
import { anims } from './arqueiro_anims';
import { flechaGeo, matFlecha } from './arqueiro_fx';
import { TAU, clamp } from '../../core/math';

const COURO = '#9c5b2a', COURO2 = '#6b3a1c', COURO3 = '#43241a', CLARO = '#c98a48', OURO = '#ecb73c', VERDE = '#10a86a', VERDE2 = '#0b7a52', MADEIRA = '#4a2414', RUNA = '#4dffa0';
const ouro = { rough: 0.3, metal: 0.7 }, couro = { rough: 0.72 };
const OPTS: CorpoOpts = { pele: '#8a5433', altura: 1.85, corpulencia: 1.02, sexo: 'm', olhos: '#24130a', cabelo: { estilo: 'curto', cor: '#1d110a' }, roupa: { tronco: '#d8c8a2', calca: '#4a3a30', botas: '#4a2a18', manga: true } };

const torus = (k: Kit, r: number, t: number, cor: string, p: [number, number, number], rot: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1], o: any = ouro) => k.geo(new THREE.TorusGeometry(r, t, 5, 18), cor, { p, r: rot, s }, o);
/** medalha estrelada */
function estrela(k: Kit, p: [number, number, number], r: number, rot: [number, number, number] = [0, 0, 0]) {
  const pts: [number, number][] = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, q = i % 2 ? r * 0.48 : r; pts.push([Math.sin(a) * q, Math.cos(a) * q]); }
  k.extrude(pts, 0.012, OURO, { p, r: rot }, { ...ouro, glow: 0.12 }); k.at({ p, r: rot }, () => k.sphere(r * 0.28, '#fff0b0', [0, 0, 0.008], { seg: 6, ...ouro }));
}

function chapeu(k: Kit) { // osso da cabeça; centro da cabeça em y=.11
  // aba: anel com as bordas viradas para cima na frente e atrás
  const N = 36, R = [0.11, 0.2, 0.29, 0.325], P: number[] = [], I: number[] = [];
  const lift = (a: number, f: number) => { const c = Math.cos(a); return f * f * (c > 0 ? c ** 4 * 0.17 : c ** 4 * 0.1) - f * 0.012; };
  for (let lado = 0; lado < 2; lado++) { const o = P.length / 3; for (let j = 0; j < 4; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, f = j / 3, c = Math.cos(a), r = R[j] * (1 - (c > 0 ? c ** 4 * 0.2 : c ** 4 * 0.1) * f * f); P.push(Math.sin(a) * r, lift(a, f) - lado * 0.018, c * r); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) { const q = o + j * (N + 1) + i, a = q, b = q + 1, c = q + N + 1, d = q + N + 2; lado ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  k.at({ p: [0, 0.19, -0.012], r: [-0.14, 0, 0] }, () => {
    k.geo(g, COURO, {}, couro);
    const borda: [number, number, number][] = []; for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, c = Math.cos(a), r = R[3] * (1 - (c > 0 ? c ** 4 * 0.2 : c ** 4 * 0.1)); borda.push([Math.sin(a) * r, lift(a, 1) - 0.008, c * r]); }
    k.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(borda.map((p) => new THREE.Vector3(...p))), 54, 0.014, 5), CLARO, {}, couro);
    k.lathe([[0.135, -0.01], [0.132, 0.055], [0.115, 0.105], [0.07, 0.132], [0.001, 0.14]], COURO2, [0, 0, 0], { seg: 18, ...couro });
    torus(k, 0.136, 0.018, VERDE, [0, 0.032, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.sphere(0.017, OURO, [Math.sin(a) * 0.153, 0.032, Math.cos(a) * 0.153], { seg: 6, ...ouro }); }
    // costuras em cruz na copa
    for (const r of [0, Math.PI / 2]) k.geo(new THREE.TorusGeometry(0.128, 0.009, 4, 14, Math.PI), CLARO, { p: [0, 0.012, 0], r: [0, r, 0], s: [1, 1.02, 1] }, couro);
    estrela(k, [0, 0.146, 0], 0.052, [-Math.PI / 2, 0, 0]);
    // medalhas na aba virada da frente e de trás, e na aba lateral
    estrela(k, [0, 0.1, 0.268], 0.062, [-0.35, 0, 0]); for (const q of [-1, 1]) estrela(k, [q * 0.115, 0.055, 0.262], 0.038, [-0.5, q * 0.4, 0]);
    estrela(k, [0, 0.07, -0.302], 0.045, [0.4, Math.PI, 0]);
    for (const q of [-1, 1]) { estrela(k, [q * 0.232, 0.005, 0], 0.042, [-Math.PI / 2, 0, 0]); for (const z of [-0.14, 0.14]) k.sphere(0.018, OURO, [q * 0.2, 0.0, z], { seg: 6, ...ouro }); }
  });
  for (const q of [-1, 1]) mecha(k, [[q * 0.12, 0.17, 0.0], [q * 0.11, 0.05, 0.05], [q * 0.04, -0.035, 0.08]], 0.008, COURO3); // barbicacho
}

function figurino(b: RigBuilder) {
  const sy = b.at('upArmL').y, hy = b.at('hips').y;
  b.soft(['hips', 'spine', 'chest'], (k) => {
    tubo(k, 0, 0, [[0.152, hy + 0.08], [0.146, hy + 0.17], [0.188, sy - 0.14], [0.194, sy - 0.06], [0.17, sy + 0.02], [0.095, sy + 0.08]], COURO, 0.76, 0.72, 16);
    // abertura na camisa e debruns trabalhados
    k.extrude([[-0.06, 0.02], [0.06, 0.02], [0, -0.2]], 0.014, '#e6d8b4', { p: [0, sy + 0.04, 0.138], r: [-0.12, 0, 0] });
    for (const q of [-1, 1]) { mecha(k, [[q * 0.075, sy + 0.06, 0.1], [q * 0.038, sy - 0.08, 0.15], [q * 0.012, sy - 0.19, 0.145], [q * 0.012, hy + 0.1, 0.122]], 0.012, CLARO);
      for (let i = 0; i < 3; i++) torus(k, 0.026 - i * 0.003, 0.006, CLARO, [q * (0.095 - i * 0.012), sy - 0.1 - i * 0.075, 0.141 - i * 0.012], [0, q * 0.45, 0], [1, 1, 1], couro);
      estrela(k, [q * 0.092, sy - 0.035, 0.142], 0.028, [-0.1, q * 0.5, 0]); }
    // boldrié da aljava
    for (const z of [1, -1]) k.box(0.05, 0.5, 0.022, COURO3, [-0.005, hy + 0.14, z * 0.147], couro, [z * -0.04, 0, z * 0.6]);
    estrela(k, [0.04, sy - 0.14, 0.172], 0.038);
    torus(k, 0.148, 0.032, COURO3, [0, hy + 0.1, 0], [Math.PI / 2, 0, 0], [1, 0.78, 1], couro); estrela(k, [0, hy + 0.1, 0.15], 0.048);
    for (const x of [-0.1, 0.1]) k.box(0.07, 0.09, 0.05, COURO2, [x, hy + 0.02, 0.11 - Math.abs(x) * 0.1], couro, [0, x * 4, 0]);
  }, 0.09);
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    // abas do gibão
    b.soft(['hips', 'upLeg' + s], (k) => { for (const ang of [0.5, 1.2, 1.9, 2.6]) { const a = ang * q; k.at({ p: [Math.sin(a) * 0.14, hy + 0.08, Math.cos(a) * 0.115], r: [0, a, 0] }, () => k.extrude([[-0.062, 0], [0.062, 0], [0.072, -0.27], [0, -0.33], [-0.072, -0.27]], 0.018, ang > 1 && ang < 2.2 ? COURO2 : COURO, { r: [-0.2, 0, 0] }, couro)); } }, 0.13);
    b.part('loArm' + s, (k) => { tubo(k, 0, 0, [[0.043, -0.262], [0.052, -0.24], [0.064, -0.09], [0.07, -0.04], [0.055, -0.035]], COURO2, 1, 0.7, 10); for (const y of [-0.22, -0.14, -0.065]) torus(k, y < -0.2 ? 0.053 : y < -0.1 ? 0.061 : 0.069, 0.008, OURO, [0, y, 0], [Math.PI / 2, 0, 0]); });
    b.part('loLeg' + s, (k) => { tubo(k, 0, 0.004, [[0.062, -0.4], [0.07, -0.3], [0.087, -0.13], [0.078, -0.02], [0.092, 0.05], [0.066, 0.055]], COURO2, 1.05, 0.72, 10); torus(k, 0.089, 0.016, CLARO, [0, 0.045, 0.004], [Math.PI / 2, 0, 0], [1, 1.05, 1], couro); for (const y of [-0.12, -0.27]) { torus(k, y > -0.2 ? 0.088 : 0.075, 0.01, COURO3, [0, y, 0.004], [Math.PI / 2, 0, 0], [1, 1.05, 1], couro); k.sphere(0.018, OURO, [0, y, 0.093 + (y > -0.2 ? 0.006 : -0.008)], { seg: 6, ...ouro }); } });
  }
  // ombreira de couro só no braço do arco
  b.part('shoL', (k) => k.at({ p: [0.17, 0.012, 0], r: [0, 0, -0.42] }, () => {
    for (let i = 0; i < 3; i++) { const r = 0.14 - i * 0.008, x = i * 0.044, y = -i * 0.042; k.geo(new THREE.SphereGeometry(r, 14, 6, 0, TAU, 0, Math.PI * 0.5), i === 1 ? COURO2 : COURO, { p: [x, y, 0], s: [0.95, 0.78, 1.1] }, couro); torus(k, r, 0.012, i ? CLARO : OURO, [x, y, 0], [Math.PI / 2, 0, 0], [0.95, 1.1, 1]); }
    estrela(k, [0, 0.112, 0], 0.06, [-Math.PI / 2, 0, 0]);
  }));
  // aljava nas costas, boca acima do ombro direito
  b.part('chest', (k) => k.at({ p: [-0.02, 0.02, -0.215], r: [-0.12, 0, 0.55] }, () => {
    k.cyl(0.07, 0.092, 0.56, COURO2, [0, -0.3, 0], { seg: 12, ...couro });
    for (const [y, r] of [[-0.3, 0.074], [-0.02, 0.084], [0.24, 0.096]]) torus(k, r, 0.015, OURO, [0, y, 0], [Math.PI / 2, 0, 0]);
    estrela(k, [0, 0.1, -0.095], 0.055, [0, Math.PI, 0]);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.05 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.42 + (i % 3) * 0.035; k.cyl(0.008, 0.008, h, '#d8b880', [x, 0.16, z], { seg: 4 });
      for (const ry of [0, TAU / 3, -TAU / 3]) k.at({ p: [x, 0.16 + h - 0.13, z], r: [0, ry + i, 0] }, () => k.extrude([[0, 0], [0.042, 0.02], [0.042, 0.12], [0, 0.15]], 0.006, i % 3 === 1 ? '#f2e6c4' : '#22d088', {}, { glow: 0.12 })); }
  }));
  // lenço: volta no pescoço + duas caudas longas
  b.part('neck', (k) => { torus(k, 0.082, 0.038, VERDE, [0, 0.0, 0.004], [Math.PI / 2 + 0.12, 0, 0], [1, 1, 1], { rough: 0.9 }); torus(k, 0.07, 0.028, VERDE2, [0, 0.04, -0.006], [Math.PI / 2 - 0.1, 0, 0], [1, 1, 1], { rough: 0.9 }); });
  b.part('chest', (k) => k.sphere(0.05, VERDE, [0.05, 0.22, -0.13], { seg: 8, rough: 0.9 }));
  const o = b.at('sc1');
  b.soft(['sc1', 'sc2', 'sc3'], (k) => {
    for (const [dx, x1, w, len, cor, z] of [[0.04, 0.2, 0.17, 1.08, VERDE, -0.012], [-0.035, -0.12, 0.12, 0.82, VERDE2, 0.014]] as const) {
      const n = 14, P: number[] = [], I: number[] = [];
      for (let i = 0; i <= n; i++) { const t = i / n, x = dx + (x1 - dx) * t * t, hw = (w / 2) * (0.55 + 0.45 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2)) * (1 - t * 0.35), y = -len * t, zz = z - t * 0.1 * len + Math.sin(t * 9) * 0.02; P.push(x - hw, y, zz, x + hw, y - (i === n ? 0.08 : 0), zz); if (i < n) { const q = i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3, q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); k.geo(g, cor, { p: [o.x, o.y, o.z] }, { rough: 0.85, glow: 0.04 });
      k.box(w * 0.66, 0.035, 0.012, OURO, [o.x + x1, o.y - len * 0.93, o.z + z - len * 0.093 + 0.012], ouro);
    }
  }, 0.2);
}

/** arco recurvo: punho na origem, pontas em y=±0.76, barriga para +z */
function arco(k: Kit) {
  k.cyl(0.03, 0.03, 0.2, COURO3, [0, -0.1, 0], { seg: 8, ...couro }); for (const y of [-0.08, -0.03, 0.02, 0.07]) torus(k, 0.033, 0.006, OURO, [0, y, 0], [Math.PI / 2, 0, 0]);
  for (const q of [-1, 1]) {
    const pts = ([[0, 0.09, 0], [0, 0.24, 0.085], [0, 0.45, 0.06], [0, 0.63, -0.07], [0, 0.76, -0.15], [0, 0.85, -0.09]] as [number, number, number][]).map(([x, y, z]) => new THREE.Vector3(x, y * q, z)), c = new THREE.CatmullRomCurve3(pts);
    k.geo(new THREE.TubeGeometry(c, 20, 0.027, 6), MADEIRA, {}, { rough: 0.45 });
    // lâmina composta (dá largura quando visto de cima)
    for (let i = 1; i < 14; i++) { const t = i / 15, p = c.getPoint(t), tg = c.getTangent(t), rx = Math.atan2(tg.z, tg.y); k.at({ p: [p.x, p.y, p.z], r: [rx, 0, 0] }, () => { const w = 0.085 - t * 0.04; k.box(w, 0.062, 0.022, i % 4 === 0 ? OURO : MADEIRA, [0, -0.031, 0], i % 4 === 0 ? ouro : { rough: 0.45 }); k.box(0.012, 0.045, 0.012, RUNA, [0, -0.022, 0.014], { glow: 0.95 }); for (const s of [-1, 1]) k.box(0.01, 0.062, 0.026, OURO, [s * w / 2, -0.031, 0], ouro); }); }
    const e = c.getPoint(1); k.sphere(0.035, OURO, [e.x, e.y, e.z], { seg: 8, ...ouro }); k.cyl(0.02, 0.001, 0.11, OURO, [e.x, e.y, e.z], { seg: 5, ...ouro }, [q > 0 ? 0.9 : Math.PI - 0.9, 0, 0]);
    k.sphere(0.03, RUNA, [0, q * 0.13, 0.04], { seg: 8, glow: 0.8 });
    for (const s of [-1, 1]) k.cyl(0.018, 0.001, 0.14, OURO, [s * 0.025, q * 0.22, 0.09], { seg: 4, ...ouro }, [q > 0 ? 0.5 : Math.PI - 0.5, 0, -s * q * 0.7]);
  }
}

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
export const CORDA_Z = -0.15, PUXADA = 0.38;
/** IK de dois ossos para os dois braços, corda do arco, flecha armada e lenço ao vento */
function rigar(B: Record<string, THREE.Bone>, speed: () => number) {
  const M = new THREE.Matrix4(), inv = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), qC = Q(), qB = Q(), qM = Q(), qU = Q(), qL = Q(), tmp = Q(), shoQ = Q(), fix = Q().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const pos = V(), sc = V(), cp = V(), a = V(), bp = V(), dp = V(), nk = V(), d = V(), t = V(), pole = V(), elb = V();
  const chain = (n: string[]) => { M.identity(); for (const x of n) { B[x].updateMatrix(); M.multiply(B[x].matrix); } return M; };
  const braco = (s: 'L' | 'R', alvo: THREE.Vector3, pl: [number, number, number], wHand: number) => {
    const up = B['upArm' + s], lo = B['loArm' + s], hd = B['hand' + s]; chain(['hips', 'spine', 'chest', 'sho' + s]); M.decompose(pos, shoQ, sc); inv.copy(M).invert();
    d.copy(alvo).applyMatrix4(inv).sub(up.position); const L1 = -lo.position.y, L2 = -hd.position.y, D = clamp(d.length(), Math.abs(L1 - L2) + 0.04, L1 + L2 - 0.004); d.normalize();
    pole.set(...pl).applyQuaternion(tmp.copy(shoQ).invert()); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1); elb.copy(d).multiplyScalar(ca).addScaledVector(pole, Math.sqrt(1 - ca * ca)); qU.setFromUnitVectors(DOWN, elb);
    t.copy(d).multiplyScalar(D).addScaledVector(elb, -L1).normalize().applyQuaternion(tmp.copy(qU).invert()); qL.setFromUnitVectors(DOWN, t);
    up.quaternion.copy(qU); lo.quaternion.copy(qL);
    if (wHand > 0.01) { tmp.copy(shoQ).multiply(qU).multiply(qL).invert().multiply(qM); hd.quaternion.slerp(tmp, wHand); }
  };
  // corda e flecha armada
  const corda = new THREE.MeshBasicMaterial({ color: new THREE.Color('#f3e2c0').multiplyScalar(1.15), toneMapped: false }), cg = new THREE.CylinderGeometry(0.0065, 0.0065, 1, 4).translate(0, 0.5, 0);
  const s1 = new THREE.Mesh(cg, corda), s2 = new THREE.Mesh(cg, corda), flecha = new THREE.Mesh(flechaGeo(), matFlecha); flecha.visible = false; B.bow.add(s1, s2, flecha);
  const fio = (m: THREE.Mesh, y: number, z: number) => { m.position.set(0, y, CORDA_Z); d.set(0, -y, z - CORDA_Z); const L = d.length(); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); };
  let vel = 0, fase = 0;
  return (dt: number) => {
    const bw = B.bw, dr = B.dr, draw = clamp(B.nk.position.x), hold = clamp(B.nk.position.y), preso = clamp(B.nk.position.z);
    chain(['hips', 'spine', 'chest']); M.decompose(cp, qC, sc);
    // alvo do arco
    e.set(bw.rotation.x, bw.rotation.y, bw.rotation.z, 'YXZ'); qB.setFromEuler(e); qM.copy(qC).multiply(qB); qB.slerp(qM, preso);
    bp.copy(cp).add(bw.position); a.copy(bw.position).applyMatrix4(M); bp.lerp(a, preso);
    dp.copy(cp).add(dr.position); a.copy(dr.position).applyMatrix4(M); dp.lerp(a, preso);
    qM.copy(qB).multiply(fix);
    braco('L', nk.set(0, 0, -0.06).applyQuaternion(qB).add(bp), [0.8, -0.6, -0.15], 1);
    nk.set(0, 0.01, CORDA_Z - draw * PUXADA - 0.06).applyQuaternion(qB).add(bp); dp.lerp(nk, hold);
    braco('R', dp, [-1, 0.15 * hold - 0.45 * (1 - hold), -0.45], hold);
    B.bow.rotation.x = Math.PI / 2;
    const z = CORDA_Z - draw * PUXADA * hold; fio(s1, 0.76, z); fio(s2, -0.76, z);
    flecha.visible = hold > 0.6 && draw > 0.05; flecha.position.set(0, 0.015, z);
    // lenço
    vel += (speed() - vel) * Math.min(1, dt * 5); fase += dt * (2.4 + vel * 1.5);
    const v = Math.min(1, vel / 6.5);
    B.sc1.rotation.set(0.05 + v * 0.42 + Math.sin(fase) * (0.03 + v * 0.06), 0, Math.sin(fase * 0.6) * 0.08);
    B.sc2.rotation.set(0.02 + v * 0.18 + Math.sin(fase - 1.3) * (0.05 + v * 0.12), 0, Math.sin(fase * 0.7 - 1) * 0.14);
    B.sc3.rotation.set(Math.sin(fase - 2.6) * (0.18 + v * 0.22), 0, Math.sin(fase * 0.8 - 2) * 0.2);
  };
}

export function modeloArqueiro(): RigModel {
  const bones = ossosCorpo(OPTS), b = new RigBuilder(bones);
  b.bone('bw', 'chest', [0, 0, 0]).bone('dr', 'chest', [0, 0, 0]).bone('nk', 'chest', [0, 0, 0]).bone('bow', 'handL', [0, -0.06, 0]).bone('sc1', 'chest', [0, 0.23, -0.16]).bone('sc2', 'sc1', [0, -0.36, -0.035]).bone('sc3', 'sc2', [0, -0.36, -0.035]);
  const pele = pronto('arqueiro'); if (!pele) { corpo(b, OPTS); figurino(b); b.part('head', chapeu); b.part('bow', arco); }
  let f: ((dt: number) => void) | null = null, m: any = null;
  m = b.build({ pele, height: 1.9, runSpeed: 6.8, anims: anims(), weapon: ['bow', [0, 0, 0.1]], anchors: { weapon: ['bow', [0, 0, 0.1]] }, post: (B, _t, dt) => (f ??= rigar(B, () => m?.sp ?? 0))(dt) });
  return m as RigModel;
}
