/** Objetos do mundo: Triporto, selo de guardião, fenda do Caos, baú, queda de itens. */
import * as THREE from 'three';
import { Kit } from '../../world/kit';
import { matActor } from '../../render/materials';
import { TAU } from '../../core/math';

const S = Math.sin, OURO = '#d9a836', CIANO = '#46d5ff', PEDRA = '#8d8578';
const geos = new Map<string, THREE.BufferGeometry>();
const cache = (id: string, f: (k: Kit) => void) => { let g = geos.get(id); if (!g) { const k = new Kit(); f(k); geos.set(id, (g = k.geometry())); } return g; };
const malha = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, matActor); m.castShadow = m.receiveShadow = true; return m; };
export const brilho = (cor: THREE.ColorRepresentation, op = 1, force = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(force), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
/** anel/disco no chão que acompanha o relevo; vértices em coordenadas locais ao centro (x,h,z) */
export function disco(height: (x: number, z: number) => number, x: number, z: number, r0: number, r1: number, mat: THREE.Material, seg = 48, lift = 0.1) {
  const g = new THREE.RingGeometry(Math.max(0.001, r0), r1, seg, 3); g.rotateX(-Math.PI / 2); const p = g.attributes.position, y = height(x, z);
  for (let i = 0; i < p.count; i++) p.setY(i, height(x + p.getX(i), z + p.getZ(i)) - y + lift);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); return m;
}

export function triporto(): { group: THREE.Group; cristal: THREE.Mesh } {
  const group = new THREE.Group();
  group.add(malha(cache('tri', (k) => {
    k.cyl(1.66, 1.78, 0.14, '#5d5a58', [0, 0.07, 0], { seg: 48 }); k.cyl(1.6, 1.6, 0.03, OURO, [0, 0.155, 0], { seg: 48, metal: 0.9, rough: 0.32 }); k.cyl(1.55, 1.6, 0.08, '#77726c', [0, 0.2, 0], { seg: 48 }); k.cyl(1.12, 1.26, 0.2, '#69655f', [0, 0.33, 0], { seg: 48 }); k.cyl(1.17, 1.17, 0.03, OURO, [0, 0.4, 0], { seg: 48, metal: 0.9, rough: 0.32 }); k.cyl(1.02, 1.1, 0.06, '#807a72', [0, 0.45, 0], { seg: 48 });
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; k.box(0.24, 0.06, 0.24, i % 2 ? '#2b5fa8' : '#efe9da', [S(a) * 1.42, 0.245, Math.cos(a) * 1.42], { rough: 0.35 }, [0, a, 0]); }
    k.box(1.05, 0.06, 0.8, OURO, [0, 0.95, 0], { metal: 0.9, rough: 0.32 }); k.box(0.95, 0.5, 0.7, '#a59f92', [0, 0.68, 0]); for (let f = 0; f < 4; f++) for (let i = -1; i <= 1; i++) k.at({ r: [0, (f * Math.PI) / 2, 0] }, () => { const d = f % 2 ? 0.48 : 0.355; k.box(0.22, 0.22, 0.02, '#2b5fa8', [i * 0.26, 0.68, d], { rough: 0.3 }); k.box(0.11, 0.11, 0.025, i ? '#efe9da' : OURO, [i * 0.26, 0.68, d + 0.005], { rough: 0.3 }, [0, 0, Math.PI / 4]); });
    k.cyl(0.24, 0.42, 2.2, '#4d5668', [0, 2.03, 0], { seg: 4, jitter: 0.12 }, [0, Math.PI / 4, 0]);
    for (let f = 0; f < 4; f++) k.at({ r: [0, (f * Math.PI) / 2, 0] }, () => { for (let i = 0; i < 4; i++) { const y = 1.25 + i * 0.45, d = 0.29 - i * 0.026; k.box(0.05, 0.22, 0.03, CIANO, [0, y, d], { glow: 0.42 }); k.box(0.15 - i * 0.012, 0.04, 0.03, CIANO, [0, y + (i % 2 ? 0.07 : -0.06), d], { glow: 0.42 }); } });
    k.cyl(0.34, 0.3, 0.14, OURO, [0, 3.18, 0], { seg: 4, metal: 0.85, rough: 0.3 }, [0, Math.PI / 4, 0]);
    for (const q of [-1, 1]) { k.cyl(0.05, 0.08, 0.9, OURO, [q * 0.42, 3.45, 0], { seg: 6, metal: 0.85, rough: 0.3 }, [0, 0, -q * 0.35]); k.sphere(0.08, CIANO, [q * 0.58, 3.9, 0], { seg: 6, glow: 0.45 }); }
  })));
  const cristal = malha(cache('tri_c', (k) => { k.geo(new THREE.OctahedronGeometry(0.34), '#9af0ff', { s: [1, 1.7, 1] }, { glow: 0.3, rough: 0.15 }); k.geo(new THREE.TorusGeometry(0.55, 0.035, 6, 28), OURO, { r: [Math.PI / 2, 0, 0] }, { metal: 0.9, rough: 0.3 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; k.sphere(0.07, CIANO, [S(a) * 0.55, 0, Math.cos(a) * 0.55], { seg: 6, glow: 0.5 }); } }));
  cristal.position.y = 4.05; group.add(cristal);
  return { group, cristal };
}

/** pilar do selo; a cor da relíquia vem na chama do topo */
export function pilarSelo(cor: string) {
  return malha(cache('pil' + cor, (k) => {
    k.cyl(0.52, 0.65, 0.3, '#554c60', [0, 0.15, 0], { seg: 8 }); k.cyl(0.26, 0.38, 2.1, '#3a3346', [0, 1.3, 0], { seg: 6, jitter: 0.2 });
    for (const y of [0.55, 2.0]) k.cyl(0.4, 0.4, 0.1, OURO, [0, y, 0], { seg: 8, metal: 0.85, rough: 0.3 });
    for (let f = 0; f < 6; f++) k.at({ r: [0, (f / 6) * TAU, 0] }, () => k.box(0.07, 0.75, 0.03, cor, [0, 1.3, 0.29], { glow: 1.1 }));
    k.cyl(0.42, 0.24, 0.26, '#554c60', [0, 2.48, 0], { seg: 8 }); k.geo(new THREE.OctahedronGeometry(0.26), cor, { p: [0, 2.95, 0], s: [1, 1.5, 1] }, { glow: 1.3 });
  }));
}

export function rasgo(): { group: THREE.Group; animar(t: number): void } {
  const group = new THREE.Group(), forma = (w: number, h: number, seed: number) => { const s = new THREE.Shape(), N = 9, lado = (q: number) => Array.from({ length: N + 1 }, (_, i) => { const y = (i / N) * h, x = q * w * S((i / N) * Math.PI) * (0.45 + 0.55 * Math.abs(S(i * 2.7 + seed + q))); return [x + S(i * 1.7 + seed) * 0.18, y] as const; }); const a = lado(1), b = lado(-1).reverse(); s.moveTo(a[0][0], a[0][1]); for (const [x, y] of [...a, ...b]) s.lineTo(x, y); return new THREE.ShapeGeometry(s); };
  const fora = new THREE.Mesh(forma(1.5, 4.6, 1), brilho('#8a4bff', 0.75, 1.6)), meio = new THREE.Mesh(forma(0.8, 4.0, 4), brilho('#c58aff', 0.85, 2)), nucleo = new THREE.Mesh(forma(0.3, 3.2, 7), new THREE.MeshBasicMaterial({ color: '#12001f', side: THREE.DoubleSide, fog: false }));
  fora.position.y = 0.3; meio.position.set(0, 0.55, 0.02); nucleo.position.set(0, 0.9, 0.05); group.add(fora, meio, nucleo);
  const cacos = new THREE.Group(); const cg = cache('caco', (k) => k.geo(new THREE.TetrahedronGeometry(0.3), '#3a2458', {}, { glow: 0.15 }));
  for (let i = 0; i < 9; i++) { const c = malha(cg), a = (i / 9) * TAU; c.position.set(S(a) * (1.8 + (i % 3) * 0.4), 0.6 + (i % 4) * 0.8, Math.cos(a) * (1.8 + (i % 3) * 0.4)); c.scale.setScalar(0.5 + (i % 3) * 0.4); cacos.add(c); }
  group.add(cacos);
  return { group, animar(t) { fora.scale.x = 1 + S(t * 5) * 0.12; meio.scale.x = 1 + S(t * 8 + 2) * 0.2; meio.rotation.y = S(t * 1.3) * 0.5; fora.rotation.y = S(t * 0.7) * 0.3; cacos.rotation.y = t * 0.6; cacos.children.forEach((c, i) => { c.rotation.set(t + i, t * 1.3, 0); c.position.y = 0.6 + (i % 4) * 0.8 + S(t * 2 + i) * 0.2; }); } };
}

export function bau() {
  return malha(cache('bau', (k) => {
    k.box(1.3, 0.65, 0.85, '#6a3a1c', [0, 0.33, 0], { jitter: 0.15 }); k.cyl(0.425, 0.425, 1.3, '#7d4622', [0, 0.66, 0], { seg: 14 }, [0, 0, Math.PI / 2]);
    for (const x of [-0.55, 0, 0.55]) { k.box(0.12, 0.68, 0.89, OURO, [x, 0.33, 0], { metal: 0.85, rough: 0.3 }); k.cyl(0.445, 0.445, 0.12, OURO, [x, 0.66, 0], { seg: 14, metal: 0.85, rough: 0.3 }, [0, 0, Math.PI / 2]); }
    k.box(0.24, 0.28, 0.08, OURO, [0, 0.62, 0.45], { metal: 0.9, rough: 0.25 }); k.sphere(0.055, CIANO, [0, 0.62, 0.5], { seg: 6, glow: 1.5 });
  }));
}

// ---------------------------------------------------------------- quedas no chão
const gemG = new THREE.OctahedronGeometry(0.22), raioG = new THREE.CylinderGeometry(0.05, 0.14, 1, 8, 1, true).translate(0, 0.5, 0), haloG = new THREE.RingGeometry(0.22, 0.42, 20).rotateX(-Math.PI / 2), moedaG = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10).rotateX(Math.PI / 2);
const mats = new Map<string, THREE.Material>(), mat = (k: string, f: () => THREE.Material) => mats.get(k) ?? (mats.set(k, f()), mats.get(k)!);
export function queda(tipo: 'item' | 'ouro' | 'estilhaco' | 'pocao', cor: string, alto = 0) {
  const g = new THREE.Group(), solido = mat('s' + cor, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(1.5), fog: false }));
  const gema = new THREE.Mesh(tipo === 'ouro' ? moedaG : gemG, solido); gema.position.y = 0.45; if (tipo === 'estilhaco') gema.scale.set(0.5, 1.1, 0.5); if (tipo === 'pocao') gema.scale.setScalar(0.85); g.add(gema);
  if (alto > 0) { const r = new THREE.Mesh(raioG, mat('r' + cor, () => brilho(cor, 0.55, 1.6))); r.scale.set(1, alto, 1); g.add(r, new THREE.Mesh(haloG, mat('h' + cor, () => brilho(cor, 0.7, 1.4)))); g.children[2].position.y = 0.08; }
  return g;
}
