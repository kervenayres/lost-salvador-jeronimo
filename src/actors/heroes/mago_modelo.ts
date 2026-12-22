/** Modelo do Mago. O jogo usa a malha do Blender (tools/herois/mago.py): túnica azul com lua e estrelas, mangas largas, chapéu pontudo e barba;
 *  as peças daqui são só a reserva se ela faltar. Ossos extras em 'extra' do mago.py, na mesma ordem dos .bone(). */
import * as THREE from 'three';
import { RigBuilder, type RigModel } from '../rig';
import type { Kit } from '../../world/kit';
import { corpo, ossosCorpo, mecha, tubo, type CorpoOpts } from './corpo';
import { pronto } from './pronto';
import { anims } from './mago_anims';
import { TAU, clamp } from '../../core/math';

const INDIGO = '#2c2f8f', INDIGO2 = '#1c1d5c', BRANCO = '#f2ecdc', AZUL = '#2a6fc4', OURO = '#e8b23c', RUNA = '#46d5ff', CABELO = '#1d110b', MADEIRA = '#3b2216';
const ouro = { rough: 0.28, metal: 0.7 }, pano = { rough: 0.88 };
const OPTS: CorpoOpts = { pele: '#5e3420', altura: 1.85, corpulencia: 0.98, sexo: 'm', olhos: '#1d0f07', cabelo: { estilo: 'curto', cor: CABELO }, roupa: { tronco: INDIGO, calca: INDIGO2, botas: '#2a2350', manga: true } };

const torus = (k: Kit, r: number, t: number, cor: string, p: [number, number, number], rot: [number, number, number] = [0, 0, 0], arc = TAU, s: [number, number, number] = [1, 1, 1], o: any = ouro) => k.geo(new THREE.TorusGeometry(r, t, 4, Math.max(5, Math.round(14 * arc / TAU)), arc), cor, { p, r: rot, s }, o);
const losango = (k: Kit, p: [number, number, number], r: number, cor: string, ry = 0, o: any = ouro) => k.geo(new THREE.OctahedronGeometry(r), cor, { p, r: [0, ry, 0], s: [1, 1.35, 0.35] }, o);

/** faixa curva de tecido (dos dois lados): ângulos a0..a1 (0 = frente), alturas y0 (baixo)..y1, raio em função de y */
function pano_(k: Kit, a0: number, a1: number, y0: number, y1: number, raio: (y: number) => number, cor: string, na = 6, ny = 6, fundo = 0.82, o: any = pano, ondas = 0) {
  const P: number[] = [], I: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= na; i++) { const y = y0 + ((y1 - y0) * j) / ny, a = a0 + ((a1 - a0) * i) / na, r = raio(y) * (1 + ondas * Math.sin(a * 11) * (1 - j / ny)); P.push(Math.sin(a) * r, y, Math.cos(a) * r * fundo); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { const q = j * (na + 1) + i; I.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); }
  for (const lado of [1, -1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const ix = lado > 0 ? I : I.map((_, i) => I[i - (i % 3) + [0, 2, 1][i % 3]]); g.setIndex(ix); g.computeVertexNormals(); k.geo(g, cor, {}, o); }
}

function manto(b: RigBuilder) {
  const at = (n: string) => b.at(n), sy = at('upArmL').y, hy = at('hips').y;
  const barra = 0.13, topo = hy + 0.1, R = (y: number) => 0.15 + Math.pow(clamp((topo - y) / (topo - barra)), 0.85) * 0.3;
  const fora = (y: number) => R(y) + 0.008;
  /** saia: metade externa índigo com barrado de azulejo, renda e ouro */
  const saia = (k: Kit, a0: number, a1: number, na: number) => {
    pano_(k, a0, a1, barra + 0.19, topo, R, INDIGO, na, 7, 0.82, pano, 0.04);
    pano_(k, a0, a1, barra + 0.03, barra + 0.19, R, BRANCO, na, 2, 0.82, pano, 0.05);
    pano_(k, a0, a1, barra + 0.19, barra + 0.215, fora, OURO, na, 1, 0.82, ouro, 0.04);
    pano_(k, a0, a1, barra, barra + 0.035, fora, OURO, na, 1, 0.82, ouro, 0.05);
    const n = Math.max(1, Math.round(Math.abs(a1 - a0) / 0.3));
    for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / n, y = barra + 0.11, r = R(y) * 1.035; k.at({ p: [Math.sin(a) * r, y, Math.cos(a) * r * 0.82], r: [0, a, 0] }, () => k.at({ r: [-0.3, 0, 0] }, () => { k.box(0.085, 0.085, 0.008, AZUL, [0, -0.042, 0], pano); losango(k, [0, 0, 0.012], 0.03, BRANCO, 0, pano); losango(k, [0, 0, 0.018], 0.014, OURO); })); }
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, y = barra + 0.29, r = R(y) * 1.04; losango(k, [Math.sin(a) * r, y, Math.cos(a) * r * 0.82], 0.028, OURO, a); }
  };
  // anágua branca com azulejo na frente
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    b.soft(['hips', 'upLeg' + s, 'loLeg' + s], (k) => {
      const Ri = (y: number) => R(y) * 0.9;
      pano_(k, 0, q * 0.55, barra + 0.02, topo - 0.02, Ri, BRANCO, 4, 8, 0.82);
      for (let j = 0; j < 4; j++) { const y = barra + 0.12 + j * 0.17, a = q * 0.16, r = Ri(y) + 0.012; k.at({ p: [Math.sin(a) * r, y, Math.cos(a) * r * 0.82], r: [0, a, 0] }, () => k.at({ r: [-0.3, 0, 0] }, () => { losango(k, [0, 0, 0], 0.062, AZUL, 0, pano); losango(k, [0, 0, 0.012], 0.026, BRANCO, 0, pano); })); }
      saia(k, q * 0.52, q * 2.35, 9);
      // debrum dourado da abertura
      pano_(k, q * 0.5, q * 0.6, barra, topo, fora, OURO, 1, 8, 0.82, ouro);
    }, 0.16);
  }
  b.soft(['hips', 'tail', 'tail2'], (k) => saia(k, 2.2, TAU - 2.2, 10), 0.2);
  // corpete, cinto e sol no peito
  b.soft(['hips', 'spine', 'chest'], (k) => {
    tubo(k, 0, 0, [[0.158, hy + 0.06], [0.122, hy + 0.17], [0.13, hy + 0.23]], INDIGO2, 0.78, 0.8, 16);
    for (const [dy, c] of [[0.09, OURO], [0.2, OURO]] as const) torus(k, dy > 0.1 ? 0.128 : 0.15, 0.014, c, [0, hy + dy, 0], [Math.PI / 2, 0, 0], TAU, [1, 0.78, 1]);
    torus(k, 0.139, 0.026, BRANCO, [0, hy + 0.145, 0], [Math.PI / 2, 0, 0], TAU, [1, 0.78, 1], pano);
    const z = 0.155, y = sy - 0.12;
    torus(k, 0.045, 0.01, OURO, [0, y, z]); k.sphere(0.028, RUNA, [0, y, z], { seg: 8, glow: 0.3, s: [1, 1, 0.6] });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; losango(k, [Math.sin(a) * 0.068, y + Math.cos(a) * 0.068, z - 0.012], 0.014, OURO); }
    for (const q of [-1, 1]) mecha(k, [[q * 0.12, sy + 0.04, 0.07], [q * 0.085, sy - 0.05, 0.145], [q * 0.02, hy + 0.22, 0.125]], 0.011, OURO, 8, 0.3);
  }, 0.09);
  // pelerine branca de renda + gola alta aberta
  b.part('chest', (k) => {
    const s0 = sy - b.at('chest').y;
    pano_(k, 0.55, TAU - 0.55, s0 - 0.07, s0 + 0.085, (y) => 0.085 + (s0 + 0.085 - y) * 1.05, BRANCO, 22, 3, 0.8, pano, 0.05);
    for (let i = 0; i < 17; i++) { const a = 0.6 + (i / 16) * (TAU - 1.2), r = 0.25; losango(k, [Math.sin(a) * r, s0 - 0.082, Math.cos(a) * r * 0.8], 0.02, OURO, a); }
    pano_(k, 1.25, TAU - 1.25, s0 + 0.06, s0 + 0.2, (y) => 0.09 + (y - s0 - 0.06) * 0.95, INDIGO, 16, 2, 0.95);
    pano_(k, 1.25, TAU - 1.25, s0 + 0.2, s0 + 0.228, (y) => 0.095 + (y - s0 - 0.06) * 0.95, OURO, 16, 1, 0.95, ouro);
  });
  // mangas largas
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    b.part('upArm' + s, (k) => { torus(k, 0.064, 0.012, OURO, [0, -0.17, 0], [Math.PI / 2, 0, 0]); k.sphere(0.078, INDIGO, [q * 0.004, -0.005, 0], { seg: 10, s: [1, 0.85, 1], ...pano }); torus(k, 0.078, 0.009, OURO, [q * 0.004, -0.03, 0], [Math.PI / 2, 0, 0]); });
    b.part('loArm' + s, (k) => {
      const Rm = (y: number) => 0.058 + Math.pow(clamp(-y / 0.25), 1.6) * 0.085;
      pano_(k, 0, TAU, -0.21, 0.015, Rm, INDIGO, 14, 4, 1); pano_(k, 0, TAU, -0.245, -0.21, Rm, BRANCO, 14, 1, 1);
      torus(k, Rm(-0.245), 0.011, OURO, [0, -0.245, 0], [Math.PI / 2, 0, 0]); torus(k, Rm(-0.205), 0.007, OURO, [0, -0.205, 0], [Math.PI / 2, 0, 0]);
      // caimento da manga atrás
      k.extrude([[-0.01, -0.1], [0.09, -0.2], [0.17, -0.42], [0.06, -0.33], [0.0, -0.25]], 0.012, INDIGO, { r: [0, Math.PI / 2, 0] }, pano);
    });
    b.part('hand' + s, (k) => torus(k, 0.035, 0.01, OURO, [0, 0.015, 0], [Math.PI / 2, 0, 0]));
  }
}

function cabelo(b: RigBuilder) {
  b.part('head', (k) => k.at({ s: 1.03 }, () => {
    const cy = 0.11, c = { seg: 7, rough: 0.97, jitter: 0.3 };
    // volume do black power: cachos em casca, sem cobrir o rosto
    for (let i = 0; i < 46; i++) { const t = (i + 0.5) / 46, incl = Math.acos(1 - t * 1.55), a = i * 2.39996, x = Math.sin(incl) * Math.sin(a), y = Math.cos(incl), z = Math.sin(incl) * Math.cos(a); if (z > 0.35 && y < 0.55) continue; k.sphere(0.068 + (i % 3) * 0.008, CABELO, [x * 0.19, cy + 0.08 + y * 0.15, -0.035 + z * 0.17], c); }
    // diadema de ouro com runa
    k.at({ p: [0, cy + 0.098, 0], r: [-0.42, 0, 0] }, () => {
      torus(k, 0.19, 0.015, OURO, [0, 0, -0.022], [Math.PI / 2, 0, -0.45], Math.PI + 0.9, [1.06, 1.06, 1]);
      k.geo(new THREE.OctahedronGeometry(0.034), RUNA, { p: [0, 0.022, 0.182], s: [1, 1.4, 0.6] }, { glow: 0.5, rough: 0.2 });
      torus(k, 0.045, 0.008, OURO, [0, 0.022, 0.178]);
      for (let i = -2; i <= 2; i++) if (i) { const a = i * 0.33, h = 0.075 - Math.abs(i) * 0.014; k.cyl(0.013, 0.001, h, OURO, [Math.sin(a) * 0.2, 0, Math.cos(a) * 0.182 - 0.022], { seg: 5, ...ouro }, [0.2, 0, -a * 0.4]); }
      k.cyl(0.016, 0.001, 0.09, OURO, [0, 0.052, 0.18], { seg: 5, ...ouro }, [0.2, 0, 0]);
    });
    for (const q of [-1, 1]) { torus(k, 0.036, 0.007, OURO, [q * 0.12, cy - 0.06, 0.015], [0, Math.PI / 2, 0]); }
    torus(k, 0.062, 0.01, OURO, [0, -0.02, 0.005], [Math.PI / 2 + 0.15, 0, 0]);
  }));
}

function faixas(b: RigBuilder) {
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    const o = b.at('fx' + s);
    b.soft(['chest', 'fx' + s, 'fx' + s + '2'], (k) => {
      // faixa de seda ondulada: branca com barra índigo e ponta dourada, sem brilho próprio
      const N = 14, ponto = (i: number, lado: number, dy: number): number[] => { const t = i / N, w = (0.035 + Math.sin(t * Math.PI) * 0.045) * (i === N ? 0.3 : 1), x = q * (0.09 + t * 0.34 + Math.sin(t * 7) * 0.035), y = o.y + 0.07 - t * 0.98 + Math.sin(t * 9 + 1) * 0.04, z = -0.13 - t * 0.5 - Math.sin(t * 8) * 0.06; return [x + lado * w, y + dy + lado * Math.sin(t * 6) * 0.025, z - dy]; };
      const tira = (i0: number, i1: number, l0: number, l1: number, dy: number, cor: string, mo: any) => { const P: number[] = [], I: number[] = []; for (let i = i0; i <= i1; i++) P.push(...ponto(i, l0, dy), ...ponto(i, l1, dy)); for (let i = 0; i < i1 - i0; i++) { const v = i * 2; I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v, v + 2, v + 1, v + 1, v + 2, v + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); k.geo(g, cor, {}, mo); };
      tira(0, N, -1, 1, 0, BRANCO, pano); for (const l of [-1, 0.55]) tira(0, N, l, l + 0.45, 0.008, AZUL, pano); tira(N - 2, N - 1, -1.05, 1.05, 0.014, OURO, ouro);
    }, 0.14);
  }
}

/** cajado: mão na origem, haste vertical (+y) */
function cajado(k: Kit) {
  k.cyl(0.021, 0.026, 1.95, MADEIRA, [0, -1.1, 0], { seg: 8, rough: 0.7 });
  k.cyl(0.001, 0.032, 0.14, OURO, [0, -1.16, 0], { seg: 8, ...ouro });
  for (const y of [-1.02, -0.6, -0.12, 0.1, 0.55, 0.78]) torus(k, 0.028, 0.01, OURO, [0, y, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) { const a = i * 1.6; k.sphere(0.01, OURO, [Math.cos(a) * 0.025, 0.15 + i * 0.034, Math.sin(a) * 0.025], { seg: 4, ...ouro }); }
  k.cyl(0.03, 0.065, 0.11, OURO, [0, 0.8, 0], { seg: 8, ...ouro });
  torus(k, 0.19, 0.027, OURO, [0, 1.11, 0]); torus(k, 0.145, 0.008, RUNA, [0, 1.11, 0], [0, 0, 0], TAU, [1, 1, 1], { glow: 0.3 });
  for (let i = 0; i < 7; i++) { const a = -1.8 + i * 0.6; k.cyl(0.02, 0.001, i === 3 ? 0.17 : 0.09, OURO, [Math.sin(a) * 0.205, 1.11 + Math.cos(a) * 0.205, 0], { seg: 5, ...ouro }, [0, 0, -a]); }
  for (const q of [-1, 1]) { torus(k, 0.07, 0.014, OURO, [q * 0.11, 0.9, 0], [0, 0, q > 0 ? -2.2 : 0.6], TAU * 0.6); mecha(k, [[q * 0.03, 0.83, 0], [q * 0.09, 0.72, 0.02], [q * 0.1, 0.55, 0.03]], 0.009, BRANCO, 6); losango(k, [q * 0.1, 0.52, 0.03], 0.028, RUNA, 0, { glow: 0.8 }); }
}
function cristal(k: Kit) {
  k.geo(new THREE.OctahedronGeometry(0.085), RUNA, { s: [0.85, 1.4, 0.85] }, { glow: 0.28, rough: 0.15, flat: true });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; k.geo(new THREE.OctahedronGeometry(0.02), '#bff0ff', { p: [Math.cos(a) * 0.12, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.05] }, { glow: 0.45 }); }
}

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
/** IK de dois ossos: mão direita segura o cajado em 'wp'; a esquerda entra conforme 'grip' */
function bracos(B: Record<string, THREE.Bone>) {
  const e = new THREE.Euler(0, 0, 0, 'YXZ'), qS = Q(), M = new THREE.Matrix4(), inv = new THREE.Matrix4(), g = V(), t = V(), d = V(), pole = V(), elb = V(), qU = Q(), qL = Q(), tmp = Q(), chestQ = Q(), shoQ = Q(), pos = V(), sc = V(), alvo = V(), esq = V();
  const chain = (names: string[]) => { M.identity(); for (const n of names) { B[n].updateMatrix(); M.multiply(B[n].matrix); } return M; };
  const braco = (s: 'L' | 'R', p: THREE.Vector3, w: number) => {
    const up = B['upArm' + s], lo = B['loArm' + s], hd = B['hand' + s], q = s === 'L' ? 1 : -1; chain(['hips', 'spine', 'chest', 'sho' + s]); M.decompose(pos, shoQ, sc); inv.copy(M).invert();
    d.copy(p).applyMatrix4(inv).sub(up.position); const L1 = -lo.position.y, L2 = -hd.position.y, D = clamp(d.length(), Math.abs(L1 - L2) + 0.03, L1 + L2 - 0.004); d.normalize();
    pole.set(q * 0.8, -0.5, -0.3).applyQuaternion(tmp.copy(shoQ).invert().multiply(chestQ)); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1); elb.copy(d).multiplyScalar(ca).addScaledVector(pole, Math.sqrt(1 - ca * ca)); qU.setFromUnitVectors(DOWN, elb);
    t.copy(d).multiplyScalar(D).addScaledVector(elb, -L1).normalize().applyQuaternion(tmp.copy(qU).invert()); qL.setFromUnitVectors(DOWN, t);
    up.quaternion.slerp(qU, w); lo.quaternion.slerp(qL, w);
    tmp.copy(shoQ).multiply(up.quaternion).multiply(lo.quaternion).invert().multiply(qS); hd.quaternion.slerp(tmp, w);
  };
  return (time: number) => {
    const wp = B.wp, w = clamp(B.grip.position.x);
    chain(['hips', 'spine', 'chest']); M.decompose(pos, chestQ, sc); g.copy(wp.position).applyMatrix4(M);
    e.set(wp.rotation.x, wp.rotation.y, wp.rotation.z, 'YXZ'); qS.setFromEuler(e).premultiply(chestQ);
    braco('R', alvo.set(0, 0.06, 0).applyQuaternion(qS).add(g), 1);
    if (w > 0.01) braco('L', esq.set(0, -0.2, 0).applyQuaternion(qS).add(g), w);
    B.gem.rotation.y = time * 1.8; B.gem.position.y = 1.11 + Math.sin(time * 2.6) * 0.025;
    for (const [n, f, a] of [['fxL', 0, 0.09], ['fxL2', 1.3, 0.2], ['fxR', 2, 0.09], ['fxR2', 3.3, 0.2], ['tail2', 0.7, 0.05]] as const) { B[n].rotation.x += Math.sin(time * 2.4 - f) * a; B[n].rotation.z += Math.sin(time * 1.7 - f) * a * 0.5; }
  };
}

export function modeloMago(): RigModel {
  const b = new RigBuilder(ossosCorpo(OPTS));
  b.bone('wp', 'chest', [0, 0, 0]).bone('grip', 'chest', [0, 0, 0]).bone('staff', 'handR', [0, -0.06, 0]).bone('gem', 'staff', [0, 1.11, 0]);
  b.bone('tail', 'hips', [0, -0.12, -0.12]).bone('tail2', 'tail', [0, -0.42, -0.12]);
  const cy = b.at('upArmL').y - b.at('chest').y;
  for (const [s, q] of [['L', 1], ['R', -1]] as const) b.bone('fx' + s, 'chest', [q * 0.14, cy, -0.18]).bone('fx' + s + '2', 'fx' + s, [q * 0.18, -0.42, -0.22]);
  const pele = pronto('mago'); if (!pele) { corpo(b, OPTS); manto(b); cabelo(b); faixas(b); b.part('staff', cajado); b.part('gem', cristal); }
  let ik: ((t: number) => void) | null = null;
  return b.build({ pele, height: 1.95, runSpeed: 6, anims: anims(), weapon: ['staff', [0, 1.11, 0]], anchors: { weapon: ['staff', [0, 1.11, 0]] }, post: (B, t) => (ik ??= bracos(B))(t) });
}
