/** Boitatá: cabeça + 18 segmentos que seguem de verdade o caminho da cabeça. */
import * as THREE from 'three';
import { Kit, type MatOpt } from '../../world/kit';
import { RigBuilder, type BoneDef, type Clip, type Pose, type RigModel } from '../rig';
import { damp } from '../../core/math';

const ESC = '#1a2a66', ESC2 = '#27408f', VENTRE = '#e8912c', OURO = '#ffc92e', AZUL = '#3f8dff', AMBAR = '#ff8a1e', PRETO = '#0a0712', OSSO = '#f3e2c0';
export const N = 18;
export const raio = (i: number) => (i < 4 ? 0.78 + i * 0.05 : 0.98 * Math.pow(1 - (i - 4) / 15.5, 0.75) + 0.08);
const CAB: [number, number, number] = [0, 2.6, 1.2];
/** estado procedural que os padrões controlam */
export interface Corpo {
  /** 'trilha' segue a cabeça; 'cauda' estica a cauda na direção `ang` (mundo) */
  modo: 'trilha' | 'cauda'; ang: number; mergulho: number; morto: number; brilho: number;
  seg: THREE.Vector3[]; /** centro dos segmentos no mundo */ trilha: { x: number; z: number }[];
}

const olho = (k: Kit, p: [number, number, number], r: number, n: [number, number, number]) => {
  const l = Math.hypot(...n) || 1, d: [number, number, number] = [n[0] / l, n[1] / l, n[2] / l];
  k.sphere(r * 1.35, PRETO, p, { seg: 6 }); k.sphere(r, OURO, [p[0] + d[0] * r * 0.6, p[1] + d[1] * r * 0.6, p[2] + d[2] * r * 0.6], { seg: 6, glow: 0.22 });
  k.sphere(r * 0.42, PRETO, [p[0] + d[0] * r * 1.45, p[1] + d[1] * r * 1.45, p[2] + d[2] * r * 1.45], { seg: 4, s: [0.55, 1.4, 0.55] });
};
/** labareda: cone curvado para trás */
const chama = (k: Kit, p: [number, number, number], h: number, r: number, cor: string, inc: number, lado = 0, o: MatOpt = {}) => k.at({ p, r: [-inc, 0, lado] }, () => {
  k.cyl(r * 0.55, r, h * 0.5, cor, [0, 0, 0], { seg: 5, glow: 0.18, sway: 0.1, ...o });
  k.at({ p: [0, h * 0.48, 0], r: [-0.45, 0, 0] }, () => k.cyl(0, r * 0.55, h * 0.6, cor === AZUL ? '#9fd4ff' : '#ffd04a', [0, 0, 0], { seg: 5, glow: 0.4, sway: 0.2, ...o }));
});

let fabrica: (() => RigModel) | null = null;
export function boitataModelo(): RigModel {
  if (fabrica) return fabrica();
  const P = (o: Record<string, { r?: [number, number, number]; p?: [number, number, number] }>): Pose => o as Pose;
  const z = P({ cabeca: { r: [0, 0, 0], p: [0, 0, 0] }, maxilar: { r: [0.1, 0, 0] } });
  const k = (keys: Record<number, Pose>, dur = 1): Clip => ({ keys, dur });
  const anims: Record<string, Clip> = {
    idle: { dur: 3, loop: true, fn: (t, p) => { const a = Math.sin(t * 6.283), b = Math.cos(t * 6.283); p.pos('cabeca', a * 0.45, b * 0.2, 0).rot('cabeca', b * 0.05, a * 0.12, -a * 0.1).rot('maxilar', 0.12 + Math.max(0, Math.sin(t * 12.566)) * 0.08); } },
    bote_prep: k({ 0: z, 0.6: P({ cabeca: { r: [-0.35, 0, 0], p: [0, 0.6, -1.8] }, maxilar: { r: [0.75, 0, 0] } }), 1: P({ cabeca: { r: [-0.4, 0, 0], p: [0, 0.7, -2.0] }, maxilar: { r: [0.85, 0, 0] } }) }),
    bote: k({ 0: P({ cabeca: { r: [-0.4, 0, 0], p: [0, 0.7, -2.0] }, maxilar: { r: [0.85, 0, 0] } }), 0.2: P({ cabeca: { r: [0.25, 0, 0], p: [0, -1.4, 1.8] }, maxilar: { r: [1.0, 0, 0] } }), 0.6: P({ cabeca: { r: [0.15, 0, 0], p: [0, -1.4, 1.6] }, maxilar: { r: [0.05, 0, 0] } }), 1: z }),
    sopro: k({ 0: z, 0.2: P({ cabeca: { r: [-0.4, 0, 0], p: [0, 0.8, -1.0] }, maxilar: { r: [0.3, 0, 0] } }), 0.3: P({ cabeca: { r: [0.38, 0, 0], p: [0, -1.0, 0.7] }, maxilar: { r: [0.95, 0, 0] } }), 0.88: P({ cabeca: { r: [0.38, 0, 0], p: [0, -1.0, 0.7] }, maxilar: { r: [0.95, 0, 0] } }), 1: z }),
    rugido: k({ 0: z, 0.3: P({ cabeca: { r: [-0.6, 0, 0], p: [0, 0.8, -0.8] }, maxilar: { r: [1.05, 0, 0] } }), 0.55: P({ cabeca: { r: [-0.55, 0.2, 0.12], p: [0, 0.9, -0.8] }, maxilar: { r: [1.0, 0, 0] } }), 0.8: P({ cabeca: { r: [-0.6, -0.2, -0.12], p: [0, 0.8, -0.8] }, maxilar: { r: [1.05, 0, 0] } }), 1: z }),
    encarar: k({ 0: z, 0.3: P({ cabeca: { r: [0.25, 0, 0], p: [0, 0.9, 0] }, maxilar: { r: [0.4, 0, 0] } }), 0.92: P({ cabeca: { r: [0.3, 0, 0], p: [0, 1.1, 0.2] }, maxilar: { r: [0.6, 0, 0] } }), 1: z }),
    varrer: k({ 0: z, 0.3: P({ cabeca: { r: [0.1, -0.8, 0.3], p: [-1.2, -0.6, 0] }, maxilar: { r: [0.5, 0, 0] } }), 0.75: P({ cabeca: { r: [0.1, 0.8, -0.3], p: [1.2, -0.9, 0] }, maxilar: { r: [0.7, 0, 0] } }), 1: z }),
    stun: { dur: 1.8, loop: true, fn: (t, p) => { const a = Math.sin(t * 6.283); p.pos('cabeca', a * 0.3, -1.7, 0.6).rot('cabeca', 0.15, a * 0.2, 0.55).rot('maxilar', 0.6); } },
    die: k({ 0: z, 0.25: P({ cabeca: { r: [-0.8, 0.3, 0.2], p: [0, 1.4, -1] }, maxilar: { r: [1.1, 0, 0] } }), 0.45: P({ cabeca: { r: [-0.7, -0.4, -0.3], p: [0, 1.6, -1] }, maxilar: { r: [1.1, 0, 0] } }), 0.75: P({ cabeca: { r: [0.3, 0, 0.9], p: [0, -1.9, 0.8] }, maxilar: { r: [0.7, 0, 0] } }), 1: P({ cabeca: { r: [0.15, 0, 1.0], p: [0, -2.05, 0.8] }, maxilar: { r: [0.5, 0, 0] } }) }, 3.6),
  };
  const make = () => {
    const bones: BoneDef[] = [{ name: 'raiz', parent: null, pos: [0, 0, 0] }, { name: 'cabeca', parent: 'raiz', pos: CAB }, { name: 'maxilar', parent: 'cabeca', pos: [0, -0.28, -0.25] }];
    for (let i = 0; i < N; i++) bones.push({ name: 's' + i, parent: 'raiz', pos: [0, raio(i), -1 - i * 0.82] });
    const b = new RigBuilder(bones, 'boss_boitata');
    b.part('cabeca', (k) => {
      k.sphere(0.95, ESC, [0, 0.05, 0], { seg: 16, s: [1.08, 0.72, 1.15], metal: 0.3, rough: 0.45 });
      k.sphere(0.66, ESC2, [0, -0.03, 0.95], { seg: 14, s: [0.95, 0.55, 1.35], metal: 0.3, rough: 0.45 });
      k.sphere(0.62, '#8a2a18', [0, -0.2, 0.6], { seg: 10, s: [1, 0.28, 1.6] }); // céu da boca
      for (const q of [-1, 1]) {
        // olhos grandes e sobrancelha
        k.sphere(0.27, PRETO, [q * 0.66, 0.3, 0.55], { seg: 10 }); k.sphere(0.21, OURO, [q * 0.72, 0.34, 0.64], { seg: 10, glow: 0.45 }); k.sphere(0.09, PRETO, [q * 0.79, 0.37, 0.82], { seg: 6, s: [0.45, 1.6, 0.7] });
        k.sphere(0.24, ESC, [q * 0.6, 0.55, 0.48], { seg: 8, s: [1.4, 0.45, 1.6] });
        k.sphere(0.07, AMBAR, [q * 0.22, 0.2, 1.75], { seg: 6, glow: 1.1 });
        // chifres de fogo
        let x = q * 0.5, y = 0.5, zz = -0.1; for (let i = 0; i < 6; i++) { const r = 0.2 * (1 - i / 7.5); k.sphere(r, i < 2 ? OSSO : i < 4 ? AMBAR : '#ffd04a', [x, y, zz], { seg: 7, s: [1, 1, 1.9], glow: i < 2 ? 0 : 0.1 + i * 0.07 }); x += q * (0.19 - i * 0.012); y += 0.2 - i * 0.012; zz -= 0.27; }
        chama(k, [q * 0.82, 0.05, -0.4], 0.95, 0.2, AMBAR, 1.25, -q * 0.9); chama(k, [q * 0.75, -0.2, -0.55], 0.75, 0.16, AZUL, 1.4, -q * 1.2);
        for (let i = 0; i < 4; i++) k.cyl(0, 0.075, i ? 0.24 : 0.55, OSSO, [q * (0.45 - i * 0.04), -0.22 - (i ? 0.02 : 0.1), 1.45 - i * 0.34], { seg: 5 }, [3.14, 0, 0]);
      }
      // coroa de fogo aberta para os lados e sinal dourado na testa: é o que separa a cabeça do corpo visto de cima
      for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { const a = 0.55 + i * 0.42; chama(k, [q * Math.sin(a) * 0.9, 0.12, Math.cos(a) * 0.85 - 0.1], 1.25 + (i % 2) * 0.5, 0.26, i % 2 ? '#d92a0a' : '#f06010', 1.45 * -Math.cos(a) + 0.1, -q * 1.45 * Math.sin(a), { glow: 0.05 }); }
      k.sphere(0.3, OURO, [0, 0.74, 0.55], { seg: 8, s: [0.7, 0.4, 1.8], glow: 0.35 }); for (const q of [-1, 1]) k.sphere(0.2, '#ffd04a', [q * 0.42, 0.68, 0.4], { seg: 8, s: [0.7, 0.45, 1.3], glow: 0.25 });
      // crista
      for (let i = 0; i < 6; i++) chama(k, [0, 0.66 - i * 0.02, 0.45 - i * 0.27], 0.75 + i * 0.17, 0.17 + i * 0.012, i % 2 ? AMBAR : AZUL, 0.55 + i * 0.1);
      // muitos olhos pela cabeça
      for (const [x, y, zz] of [[0.3, 0.7, 0.2], [0.62, 0.55, -0.15], [0.2, 0.68, -0.4], [0.85, 0.2, 0.05], [0.95, 0.0, -0.35], [0.36, 0.33, 1.3], [0.55, -0.02, 1.05], [0.18, 0.36, 1.5], [0.8, 0.3, -0.45]]) for (const q of [-1, 1]) olho(k, [q * x, y, zz], 0.075, [q * x, y * 1.4, zz * 0.3 + 0.1]);
    });
    b.part('maxilar', (k) => {
      k.sphere(0.72, ESC2, [0, -0.1, 0.75], { seg: 12, s: [1, 0.3, 1.5], metal: 0.3, rough: 0.5 }); k.sphere(0.55, VENTRE, [0, -0.2, 0.55], { seg: 10, s: [1, 0.32, 1.5], glow: 0.25 }); k.sphere(0.4, '#ff5a1a', [0, 0.04, 0.55], { seg: 8, s: [1, 0.2, 1.7], glow: 0.9 });
      for (const q of [-1, 1]) { for (let i = 0; i < 4; i++) k.cyl(0, 0.065, i ? 0.2 : 0.42, OSSO, [q * (0.42 - i * 0.02), 0.03, 1.55 - i * 0.36], { seg: 5 }); k.box(0.07, 0.035, 0.6, '#ff3b6a', [q * 0.1, 0.06, 1.85], { glow: 0.4 }, [0, q * 0.22, 0]); }
      k.box(0.14, 0.04, 0.9, '#ff3b6a', [0, 0.05, 0.75], { glow: 0.3 });
    });
    for (let i = 0; i < N; i++) b.part('s' + i, (k) => {
      const r = raio(i);
      k.sphere(r, i % 2 ? ESC : ESC2, [0, 0, 0], { seg: 12, s: [1, 0.88, 1.12], metal: 0.3, rough: 0.45 });
      k.sphere(r * 0.86, i % 2 ? VENTRE : '#d66f1e', [0, -r * 0.26, 0], { seg: 10, s: [0.95, 0.72, 1.12], glow: 0.05 });
      // escamas
      for (let j = 0; j < 7; j++) { const a = -1.5 + j * 0.5; k.sphere(r * 0.24, j % 2 ? '#3452a8' : ESC2, [Math.sin(a) * r * 0.94, Math.cos(a) * r * 0.82, -r * 0.55], { seg: 5, s: [1.1, 0.5, 1.5], metal: 0.45, rough: 0.35 }); }
      // olhos dourados espalhados (alternam por segmento)
      const s = i % 2 ? 1 : -1;
      for (const [a, zz, t] of [[0.5 * s, 0.25, 1], [-0.95 * s, -0.05, 0.85], [1.35, 0.2, 0.9], [-1.4, 0.3, 0.75], [-0.3 * s, -0.4, 0.6]]) { const n: [number, number, number] = [Math.sin(a), Math.cos(a) * 0.9, zz * 0.3]; olho(k, [n[0] * r * 0.99, n[1] * r * 0.92, zz * r], r * 0.14 * t, n); }
      // crista de chamas
      if (i < 16) chama(k, [0, r * 0.75, 0], r * (i % 2 ? 1.2 : 0.95), r * 0.24, i % 2 ? AZUL : AMBAR, 0.85);
      for (const q of [-1, 1]) if (i % 3 === 1) chama(k, [q * r * 0.85, 0, -r * 0.2], r * 0.9, r * 0.16, AMBAR, 1.45, -q * 1.0);
      if (i === N - 1) for (const [x, cor] of [[-0.3, AMBAR], [0, AZUL], [0.3, AMBAR]] as [number, string][]) chama(k, [x * 0.4, 0, -r], 1.6 - Math.abs(x), 0.2, cor, 1.57, -x);
    });
    const est: Corpo = { modo: 'trilha', ang: 0, mergulho: 0, morto: 0, brilho: 0, seg: [], trilha: [] };
    let m!: RigModel;
    const alvo = new THREE.Vector3(), a0 = new THREE.Vector3(), c1 = new THREE.Vector3(), a2 = new THREE.Vector3(), loc: THREE.Vector3[] = Array.from({ length: N }, () => new THREE.Vector3());
    const post = (bn: Record<string, THREE.Bone>, t: number, dt: number) => {
      if (!m) return; const root = m.root, px = root.position.x, pz = root.position.z, yaw = root.rotation.y, s = Math.sin(yaw), c = Math.cos(yaw);
      const mundo = (lx: number, lz: number) => ({ x: px + lx * c + lz * s, z: pz - lx * s + lz * c });
      const T = est.trilha;
      if (!T.length) for (let i = 0; i < 70; i++) { const d = i * 0.35; T.push(mundo(Math.sin(d * 0.5) * 2.4, -d)); }
      const dx = px - T[0].x, dz = pz - T[0].z; if (dx * dx + dz * dz > 0.09) { const L = Math.hypot(dx, dz), n = Math.min(20, Math.ceil(L / 0.4)), q = T[0]; for (let i = 1; i <= n; i++) T.unshift({ x: q.x + dx * i / n, z: q.z + dz * i / n }); if (T.length > 90) T.length = 90; }
      // ponto a `d` metros atrás na trilha
      let k = 0, andado = 0, ux = px, uz = pz;
      const atras = (d: number) => { while (k < T.length) { const l = Math.hypot(T[k].x - ux, T[k].z - uz); if (andado + l >= d && l > 1e-4) { const f = (d - andado) / l; return { x: ux + (T[k].x - ux) * f, z: uz + (T[k].z - uz) * f }; } andado += l; ux = T[k].x; uz = T[k].z; k++; } return { x: ux, z: uz }; };
      const hb = bn.cabeca.position;
      a0.set(hb.x, hb.y - 0.15, hb.z - 0.85); c1.set(hb.x * 0.4, hb.y * 0.6, hb.z - 3.0); a2.set(0, raio(4), -1.9);
      for (let i = 0; i < N; i++) {
        const r = raio(i), onda = Math.sin(t * 3.4 - i * 0.62) * (est.morto ? 0 : 1);
        if (i < 4) { const u = i / 4, v = 1 - u; alvo.set(v * v * a0.x + 2 * v * u * c1.x + u * u * a2.x + onda * 0.08 * i, v * v * a0.y + 2 * v * u * c1.y + u * u * a2.y, v * v * a0.z + 2 * v * u * c1.z + u * u * a2.z); const w = mundo(alvo.x, alvo.z); alvo.x = w.x; alvo.z = w.z; }
        else if (est.modo === 'cauda') { const d = 1.6 + (i - 4) * 0.68, a = est.ang - Math.sin((i - 4) / 13 * 3.14) * 0.12; alvo.set(px + Math.sin(a) * d, r * 0.85, pz + Math.cos(a) * d); }
        else { const d = 1.9 + (i - 4) * 0.8, p = atras(d), q = atras(d + 0.3), ex = q.x - p.x, ez = q.z - p.z, l = Math.hypot(ex, ez) || 1, lat = onda * 0.3; alvo.set(p.x - (ez / l) * lat, r * 0.85 + Math.max(0, Math.sin(t * 2 - i * 0.7)) * 0.12, p.z + (ex / l) * lat); }
        const q = (est.seg[i] ??= alvo.clone()), v = i < 4 ? 30 : est.modo === 'cauda' ? 22 : 14;
        q.x = damp(q.x, alvo.x, v, dt); q.y = damp(q.y, alvo.y, v, dt); q.z = damp(q.z, alvo.z, v, dt);
        const wx = q.x - px, wz = q.z - pz; loc[i].set(wx * c - wz * s, q.y - est.mergulho * 7, wx * s + wz * c);
      }
      for (let i = 0; i < N; i++) {
        const o = bn['s' + i], prev = i ? loc[i - 1] : a0.set(hb.x, hb.y - est.mergulho * 7, hb.z), ex = prev.x - loc[i].x, ey = prev.y - loc[i].y, ez = prev.z - loc[i].z;
        o.position.copy(loc[i]); o.rotation.order = 'YXZ'; o.rotation.set(-Math.atan2(ey, Math.hypot(ex, ez)), Math.atan2(ex, ez), i < 4 ? 0 : Math.sin(t * 3.4 - i * 0.62) * 0.1);
        o.scale.setScalar(1 + Math.sin(t * 5 - i * 0.8) * 0.025 + est.brilho * 0.04);
      }
      hb.y -= est.mergulho * 7; bn.cabeca.scale.setScalar(1.35);
    };
    m = b.build({ height: 4.6, anims, anchors: { head: ['cabeca', [0, 0.4, 0.4]], handR: ['maxilar', [0, 0, 1.4]], weapon: ['maxilar', [0, 0.1, 1.5]], chest: ['cabeca', [0, 0, 0]] }, post });
    m.uniforms.uRim.value.set('#ff9a3c'); m.mesh.frustumCulled = false; (m as any).corpo = est; return m;
  };
  fabrica = make; return make();
}
export const corpo = (m: unknown) => (m as { corpo: Corpo }).corpo;
