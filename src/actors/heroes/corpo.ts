/** CORPO HUMANO ESTILIZADO (proporção heroica) reutilizável — Guerreiro, Mago, Arqueiro, NPCs.
 *
 *  import { ossosCorpo, corpo } from './corpo';
 *  const o = { pele: '#6b4026', altura: 1.85, corpulencia: 1, sexo: 'f', cabelo: { estilo: 'black', cor: '#1b120d' },
 *              roupa: { tronco: '#345', calca: '#222', botas: '#321', manga: false, luvas: undefined } } as const;
 *  const b = new RigBuilder(ossosCorpo(o));   // esqueleto HUMAN já com ombros/quadril certos
 *  const m = corpo(b, o);                     // modela tudo; devolve medidas para encaixar armadura/roupa
 *  b.part(...) / b.soft(...)                  // acrescente o figurino por cima
 *
 *  corpulencia: 0.8 (esguio) .. 1.3 (brutamontes). estilo de cabelo: 'dreads' (tranças presas), 'curto',
 *  'longo', 'coque', 'black', 'careca'. barba: true para barba cheia. Sem `roupa`, a cor é a da pele.
 *  Medidas: u = altura/1.8; ombro = |x| da junta do braço; torax/cintura/quadril = meia-largura (x) do tronco;
 *  fundo = achatamento em z do tronco (multiplique o raio por ele). Cabeça: centro em (0, 0.11u, 0) do osso 'head',
 *  raio ~0.118u. Custo: ~4–5 mil triângulos. */
import * as THREE from 'three';
import { HUMAN, type BoneDef, type RigBuilder } from '../rig';
import type { Kit } from '../../world/kit';
import { TAU } from '../../core/math';

export type EstiloCabelo = 'dreads' | 'curto' | 'longo' | 'coque' | 'black' | 'careca';
export interface CorpoOpts {
  pele: string; altura?: number; corpulencia?: number; sexo?: 'm' | 'f';
  cabelo?: { estilo: EstiloCabelo; cor: string; enfeite?: string }; barba?: boolean; olhos?: string;
  roupa?: { tronco?: string; calca?: string; botas?: string; manga?: boolean; luvas?: string };
}
export interface Medidas { u: number; ombro: number; torax: number; cintura: number; quadril: number; fundo: number }
type P2 = [number, number];

export function medidas(o: CorpoOpts): Medidas {
  const u = (o.altura ?? 1.8) / 1.8, c = o.corpulencia ?? 1, f = o.sexo === 'f';
  return { u, ombro: (f ? 0.18 : 0.215) * u * (0.55 + 0.45 * c), torax: (f ? 0.15 : 0.185) * u * c, cintura: (f ? 0.11 : 0.135) * u * c, quadril: (f ? 0.165 : 0.145) * u * c, fundo: 0.7 };
}
export const ossosCorpo = (o: CorpoOpts): BoneDef[] => { const m = medidas(o); return HUMAN(o.altura ?? 1.8, { shoulder: m.ombro / m.u, hip: (o.sexo === 'f' ? 0.095 : 0.11) }); };

/** tubo vertical arredondado: perfil [raio, y] (de baixo para cima) centrado em (x,z) */
export const tubo = (k: Kit, x: number, z: number, perfil: P2[], cor: string, fundo = 1, rough = 0.75, seg = 12, metal = 0) =>
  k.at({ p: [x, 0, z], s: [1, 1, fundo] }, () => k.lathe(perfil, cor, [0, 0, 0], { seg, rough, metal }));
/** trança/corda: tubo ao longo de pontos, afinando na ponta */
export function mecha(k: Kit, pts: [number, number, number][], r: number, cor: string, seg = 8, rough = 0.9) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  k.geo(new THREE.TubeGeometry(c, seg, r, 5), cor, {}, { rough, jitter: 0.25 });
  const e = pts[pts.length - 1]; k.sphere(r * 1.05, cor, e, { seg: 5, rough });
}

export function corpo(b: RigBuilder, o: CorpoOpts): Medidas {
  const m = medidas(o), u = m.u, c = o.corpulencia ?? 1, f = o.sexo === 'f', pele = o.pele, R = o.roupa ?? {}, tr = R.tronco ?? pele, cal = R.calca ?? '#3a3540', bot = R.botas ?? '#3a2a1e';
  const y = (n: string) => b.at(n).y, hy = y('hips'), sy = y('upArmL'), ny = y('neck');
  // tronco: quadril -> cintura -> peito em V -> trapézio
  b.soft(['hips', 'spine', 'chest'], (k) => {
    tubo(k, 0, 0, [[0.02, hy - 0.12 * u], [m.quadril * 0.85, hy - 0.08 * u], [m.quadril, hy], [m.cintura, hy + 0.14 * u]], cal, m.fundo, 0.85, 14);
    tubo(k, 0, 0, [[m.cintura, hy + 0.13 * u], [m.cintura * 1.1, hy + 0.23 * u], [m.torax * 0.98, sy - 0.14 * u], [m.torax, sy - 0.06 * u], [m.torax * 0.86, sy + 0.02 * u], [0.085 * u * c, sy + 0.075 * u], [0.03, sy + 0.1 * u]], tr, m.fundo, 0.75, 14);
    if (f) for (const q of [-1, 1]) k.sphere(0.068 * u, tr, [q * 0.066 * u, sy - 0.11 * u, m.torax * m.fundo * 0.55], { seg: 10, s: [1, 0.95, 0.9] });
  }, 0.09);
  b.part('neck', (k) => tubo(k, 0, 0, [[0.075 * u * (f ? 0.75 : 1) * c, -0.08 * u], [0.058 * u * (f ? 0.8 : c), 0.03 * u], [0.055 * u, 0.14 * u]], pele, 0.95));
  for (const [s, q] of [['L', 1], ['R', -1]] as const) {
    const sh = b.at('upArm' + s), el = b.at('loArm' + s), wr = b.at('hand' + s), a = c * (f ? 0.8 : 1) * u, manga = R.manga ? tr : pele;
    b.soft(['upArm' + s, 'loArm' + s, 'hand' + s], (k) => {
      tubo(k, sh.x, 0, [[0.052 * a, el.y], [0.062 * a, el.y + 0.07 * u], [0.075 * a, el.y + 0.17 * u], [0.066 * a, sh.y - 0.06 * u], [0.078 * a, sh.y], [0.062 * a, sh.y + 0.045 * u], [0.01, sh.y + 0.07 * u]], manga);
      tubo(k, wr.x, 0, [[0.036 * a, wr.y - 0.015 * u], [0.043 * a, wr.y + 0.07 * u], [0.062 * a, el.y - 0.08 * u], [0.052 * a, el.y], [0.01, el.y + 0.03 * u]], manga);
    }, 0.05);
    b.part('hand' + s, (k) => { const h = R.luvas ?? pele, g = u * (f ? 0.85 : 1.05) * (0.6 + 0.4 * c); // punho fechado; cabo da arma passa ao longo de z em y=-0.06
      k.sphere(0.05 * g, h, [0, -0.055 * u, 0], { seg: 8, s: [0.95, 1.1, 1.05] }); for (let i = 0; i < 4; i++) k.sphere(0.017 * g, h, [-q * 0.02 * g, -0.093 * u, (i - 1.5) * 0.026 * g], { seg: 5 }); k.sphere(0.022 * g, h, [-q * 0.038 * g, -0.045 * u, 0.035 * g], { seg: 6, s: [0.9, 1.4, 0.9] }); });
    const hp = b.at('upLeg' + s), kn = b.at('loLeg' + s), an = b.at('foot' + s), l = c * u * (f ? 0.92 : 1);
    b.soft(['upLeg' + s, 'loLeg' + s, 'foot' + s], (k) => {
      tubo(k, hp.x, 0, [[0.064 * l, kn.y], [0.072 * l, kn.y + 0.09 * u], [0.098 * l, hp.y - 0.16 * u], [0.096 * l, hp.y - 0.02 * u], [0.06 * l, hp.y + 0.05 * u]], cal, 1, 0.85);
      tubo(k, an.x, 0, [[0.05 * l, an.y], [0.055 * l, an.y + 0.1 * u], [0.075 * l, kn.y - 0.11 * u], [0.064 * l, kn.y], [0.01, kn.y + 0.04 * u]], cal, 1, 0.85);
      tubo(k, an.x, 0, [[0.062 * l, an.y - 0.01], [0.068 * l, an.y + 0.11 * u], [0.088 * l, an.y + 0.28 * u], [0.092 * l, an.y + 0.31 * u], [0.07 * l, an.y + 0.3 * u]], bot, 1.05, 0.7);
    }, 0.06);
    b.part('foot' + s, (k) => { const g = u * (0.5 + 0.5 * c); k.sphere(0.075 * g, bot, [0, -0.012 * u, 0.06 * u], { seg: 10, s: [0.95, 0.66, 1.75], rough: 0.7 }); k.sphere(0.068 * g, bot, [0, -0.002, -0.005], { seg: 8, s: [1, 0.9, 1.05] }); k.box(0.14 * g, 0.022, 0.27 * g, '#1a1310', [0, -0.063, 0.05 * u]); });
  }
  cabeca(b, o, m);
  return m;
}

function cabeca(b: RigBuilder, o: CorpoOpts, m: Medidas) {
  const u = m.u, f = o.sexo === 'f', pele = o.pele, sombra = '#' + new THREE.Color(pele).multiplyScalar(0.72).getHexString(), cab = o.cabelo ?? { estilo: 'curto', cor: '#1c120c' };
  b.part('head', (k) => k.at({ s: u }, () => {
    const cy = 0.11;
    k.sphere(0.115, pele, [0, cy + 0.005, -0.005], { seg: 16, s: [0.94, 1.08, 1], rough: 0.65 });
    k.sphere(0.085, pele, [0, cy - 0.048, 0.022], { seg: 12, s: [f ? 0.86 : 1.02, 0.8, 0.95], rough: 0.65 }); // mandíbula
    for (const q of [-1, 1]) {
      k.sphere(0.018, '#e8e2d8', [q * 0.04, cy + 0.008, 0.099], { seg: 6, s: [1.15, 0.65, 0.5] }); k.sphere(0.0095, o.olhos ?? '#2a160a', [q * 0.039, cy + 0.008, 0.108], { seg: 6 });
      k.box(0.048, 0.013, 0.02, cab.estilo === 'careca' ? sombra : cab.cor, [q * 0.042, cy + 0.028, 0.099], {}, [0, q * 0.25, q * (f ? 0.08 : 0.18)]);
      k.sphere(0.028, pele, [q * 0.108, cy - 0.005, -0.005], { seg: 6, s: [0.45, 1, 0.75] });
    }
    k.cyl(0.02, 0.008, 0.055, pele, [0, cy - 0.038, 0.11], { seg: 6 }, [-0.18, 0, 0]); k.sphere(0.02, pele, [0, cy - 0.032, 0.108], { seg: 6, s: [1.25, 0.8, 0.9] });
    k.sphere(0.025, f ? '#8a3a38' : sombra, [0, cy - 0.066, 0.092], { seg: 6, s: [1.2, 0.36, 0.6] });
    if (o.barba) { k.sphere(0.08, cab.cor, [0, cy - 0.082, 0.032], { seg: 12, s: [1.08, 0.66, 1], jitter: 0.2 }); k.sphere(0.03, cab.cor, [0, cy - 0.05, 0.1], { seg: 6, s: [1.5, 0.35, 0.6] }); for (const q of [-1, 1]) k.sphere(0.03, cab.cor, [q * 0.082, cy - 0.04, 0.035], { seg: 6, s: [0.6, 1.5, 1] }); k.cyl(0.012, 0.03, 0.06, cab.cor, [0, cy - 0.175, 0.055], { seg: 7 }, [0.12, 0, 0]); }
    const casco = (r: number, ate: number, incl: number, s: [number, number, number] = [0.97, 1.08, 1.03]) => k.geo(new THREE.SphereGeometry(r, 16, 8, 0, TAU, 0, Math.PI * ate), cab.cor, { p: [0, cy + 0.008, -0.008], r: [incl, 0, 0], s }, { rough: 0.9, jitter: 0.12 });
    const E = cab.estilo;
    if (E === 'curto') casco(0.122, 0.52, -0.45);
    if (E === 'black') { casco(0.14, 0.55, -0.5); k.sphere(0.16, cab.cor, [0, cy + 0.085, -0.04], { seg: 14, s: [1.1, 0.95, 1], rough: 0.95, jitter: 0.15 }); }
    if (E === 'longo' || E === 'coque') { casco(0.126, 0.56, -0.5); if (E === 'coque') k.sphere(0.065, cab.cor, [0, cy + 0.11, -0.075], { seg: 10 }); else for (let i = -3; i <= 3; i++) mecha(k, [[i * 0.033, cy + 0.04, -0.1], [i * 0.042, cy - 0.09, -0.13 + Math.abs(i) * 0.012], [i * 0.048, cy - 0.25, -0.125]], 0.028, cab.cor); }
    if (E === 'dreads') {
      casco(0.117, 0.52, -0.5);
      for (let i = -4; i <= 4; i++) { const a = i * 0.27, x = Math.sin(a), h = Math.cos(a); mecha(k, [[x * 0.09, cy + 0.02 + h * 0.078, 0.082 - Math.abs(i) * 0.008], [x * 0.115, cy + 0.025 + h * 0.108, 0.008], [x * 0.09, cy + 0.03 + h * 0.082, -0.08], [x * 0.03, cy + 0.075, -0.125]], 0.0145, cab.cor, 10); }
      k.geo(new THREE.TorusGeometry(0.042, 0.016, 6, 12), cab.enfeite ?? '#d9a836', { p: [0, cy + 0.075, -0.135], r: [0.6, 0, 0] }, { metal: 0.8, rough: 0.3 });
      for (let i = -3; i <= 3; i++) { const x = i * 0.026, comp = 0.3 - Math.abs(i) * 0.025; mecha(k, [[x * 0.4, cy + 0.085, -0.14], [x, cy + 0.085, -0.19], [x * 1.7, cy - 0.04, -0.19], [x * 2, cy - comp + 0.05, -0.16 - (i & 1) * 0.025]], 0.017, cab.cor, 10); if (i & 1) k.cyl(0.021, 0.021, 0.022, cab.enfeite ?? '#d9a836', [x * 1.9, cy - comp + 0.09, -0.165 - 0.025], { seg: 6, metal: 0.8, rough: 0.3 }); }
    }
  }));
}
