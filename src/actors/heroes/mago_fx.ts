/** Peças visuais das magias da Mago: cristais de gelo, lança, meteoro, azulejos, fendas, singularidade, eclipse. */
import * as THREE from 'three';
import type { Game } from '../../game/game';
import { Kit } from '../../world/kit';
import { TAU } from '../../core/math';

type P3 = { x: number; y: number; z: number };
export const brilho = (cor: number, op = 1, forca = 1.4) => new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(forca), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const solido = (emissivo: string, i = 0.5, rough = 0.5) => new THREE.MeshStandardMaterial({ vertexColors: true, emissive: emissivo, emissiveIntensity: i, roughness: rough, metalness: 0.1, transparent: true });
const malha = (k: Kit, m: THREE.Material) => k.mesh(m, false);
const chao = (g: Game, x: number, z: number) => g.height(x, z);

/** orbe: núcleo claro, halo e cauda */
export function orbe(cor: number, r: number): THREE.Group {
  const o = new THREE.Group(), n = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 10, 8), brilho(0xbff4ff, 1, 1.5)), h = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), brilho(cor, 0.6, 1.6));
  const c = new THREE.ConeGeometry(r * 0.75, r * 6, 8, 1, true); c.rotateX(-Math.PI / 2); c.translate(0, 0, -r * 3.2);
  o.add(n, h, new THREE.Mesh(c, brilho(cor, 0.35, 1.3))); return o;
}
export function lancaDeFogo(): THREE.Group {
  const o = new THREE.Group(), cone = (r: number, h: number, z: number, cor: number, op: number, tras = false) => { const g = new THREE.ConeGeometry(r, h, 8, 1, true); g.rotateX(tras ? -Math.PI / 2 : Math.PI / 2); g.translate(0, 0, z); o.add(new THREE.Mesh(g, brilho(cor, op, 1.5))); };
  cone(0.14, 1.0, 0.5, 0xffd070, 1); cone(0.28, 0.7, 0.2, 0xff6a18, 0.75); cone(0.32, 2.2, -1.2, 0xd83808, 0.55, true); cone(0.16, 2.9, -1.5, 0xffa030, 0.6, true);
  return o;
}

/** coroa de cristais de gelo que brota e derrete */
export function cristais(g: Game, x: number, z: number, r: number, n: number, dur = 1.4) {
  const k = new Kit(), y0 = chao(g, x, z);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (i % 2) * 0.2, d = r * (i % 2 ? 0.95 : 0.68), px = Math.sin(a) * d, pz = Math.cos(a) * d, h = 0.6 + (i % 3) * 0.35 + (i % 2) * 0.3, y = chao(g, x + px, z + pz) - y0;
    k.at({ p: [px, y, pz], r: [0, a, 0] }, () => k.at({ r: [0.5, 0, (i % 3 - 1) * 0.2] }, () => { k.cyl(0.19, 0.001, h, i % 3 ? '#9fe0ff' : '#e4f8ff', [0, -0.05, 0], { seg: 5, flat: true }); k.cyl(0.1, 0.001, h * 0.55, '#5fb8f0', [0.16, -0.05, 0.05], { seg: 4, flat: true }, [0, 0, -0.45]); })); }
  const m = malha(k, solido('#2a7ab8', 0.7, 0.2));
  g.fx.object(m, dur, (t) => { m.position.set(x, y0, z); const s = t < 0.1 ? t / 0.1 : 1; m.scale.set(0.5 + 0.5 * s, t > 0.7 ? Math.max(0.02, 1 - (t - 0.7) / 0.3) : s, 0.5 + 0.5 * s); (m.material as THREE.MeshStandardMaterial).opacity = 0.92; });
}

/** meteoro caindo de `alt` m até (x,z) em `dur` s */
export function meteoro(g: Game, x: number, z: number, raio: number, alt: number, dur: number, runa = false) {
  const k = new Kit();
  k.geo(new THREE.IcosahedronGeometry(raio, 1), '#3a2420', {}, { flat: true, rough: 0.9, jitter: 0.3 });
  for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14, p = Math.acos(1 - 2 * t), a = i * 2.4, v: [number, number, number] = [Math.sin(p) * Math.cos(a) * raio * 0.86, Math.cos(p) * raio * 0.86, Math.sin(p) * Math.sin(a) * raio * 0.86]; k.geo(new THREE.IcosahedronGeometry(raio * 0.24, 0), i % 2 ? '#ff8a20' : runa ? '#46d5ff' : '#ffc040', { p: v }, { flat: true, glow: 1 }); }
  const o = new THREE.Group(), pedra = malha(k, solido(runa ? '#8a2a10' : '#a03408', 0.8, 0.8));
  const cauda = (r: number, h: number, cor: number, op: number) => { const c = new THREE.ConeGeometry(r, h, 9, 1, true); c.translate(0, h / 2, 0); o.add(new THREE.Mesh(c, brilho(cor, op, 1.3))); };
  cauda(raio * 1.15, raio * 6, 0xd04008, 0.5); cauda(raio * 0.75, raio * 4, 0xffa028, 0.6); o.add(pedra);
  const y = chao(g, x, z), dir = new THREE.Vector3(-0.35, 1, -0.3).normalize(); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  g.fx.object(o, dur, (t) => { const q = (1 - t * t) * alt; o.position.set(x + dir.x * q, y + dir.y * q + raio * 0.5, z + dir.z * q); pedra.rotation.set(t * 5, t * 3, 0); });
}

/** azulejos de luz girando ao redor de um ator enquanto `vivo()` */
export function azulejos(g: Game, centro: () => P3, dur: number, vivo: () => boolean) {
  const o = new THREE.Group(), mats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 8; i++) {
    const k = new Kit(), met = { metal: 0.4, rough: 0.3 };
    k.box(0.52, 0.52, 0.04, '#f4efe0', [0, -0.26, 0]); for (const [w, h, x, y] of [[0.56, 0.045, 0, 0.26], [0.56, 0.045, 0, -0.26], [0.045, 0.56, 0.26, 0], [0.045, 0.56, -0.26, 0]] as const) k.box(w, h, 0.065, '#e8b23c', [x, y - h / 2, 0], met);
    for (const z of [0.028, -0.028]) { k.geo(new THREE.OctahedronGeometry(0.19), '#1f62b8', { p: [0, 0, z], s: [1, 1, 0.1] }); k.geo(new THREE.OctahedronGeometry(0.075), '#46d5ff', { p: [0, 0, z * 1.4], s: [1, 1, 0.2] }, { glow: 1 }); for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.geo(new THREE.CircleGeometry(0.09, 8), '#2a6fc4', { p: [x * 0.19, y * 0.19, z * 0.95], r: [0, z > 0 ? 0 : Math.PI, 0] }); }
    const m = solido('#2a68a8', 0.45, 0.35), q = malha(k, m), a = (i / 8) * TAU; mats.push(m); q.position.set(Math.sin(a) * 1.25, 0, Math.cos(a) * 1.25); q.rotation.y = a; o.add(q);
  }
  let fim = 0, tempo = 0;
  g.fx.object(o, dur, (t, dt) => { tempo += dt; if (!vivo()) fim += dt * 3; const c = centro(), some = Math.max(0, Math.min(1, (1 - t) * 8) - fim); o.position.set(c.x, c.y + 0.95, c.z); o.rotation.y = tempo * 2.2; o.scale.setScalar(Math.min(1, 0.3 + tempo * 4) * (1 + fim * 0.6)); o.visible = some > 0.01; o.children.forEach((q, i) => (q.position.y = Math.sin(tempo * 3 + i * 1.6) * 0.16)); mats.forEach((m) => (m.opacity = 0.88 * some)); });
}

/** rachaduras incandescentes que se abrem a partir do centro */
export function fendas(g: Game, x: number, z: number, r: number, dur: number) {
  const P: number[] = [], P2: number[] = []; let s = 7; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const tira = (ax: number, az: number, bx: number, bz: number, w0: number, w1: number, out: number[]) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; const v = (px: number, pz: number) => [px, chao(g, px, pz) + 0.09, pz]; const a = v(ax + nx * w0, az + nz * w0), b = v(ax - nx * w0, az - nz * w0), c = v(bx + nx * w1, bz + nz * w1), d = v(bx - nx * w1, bz - nz * w1); out.push(...a, ...b, ...c, ...b, ...d, ...c); };
  const ramo = (ang: number, x0: number, z0: number, len: number, w: number, nivel: number) => { let px = x0, pz = z0, a = ang; const n = 5; for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 0.8; const qx = px + Math.sin(a) * len / n, qz = pz + Math.cos(a) * len / n, w0 = w * (1 - i / n), w1 = w * (1 - (i + 1) / n); tira(px, pz, qx, qz, w0, w1, P); tira(px, pz, qx, qz, w0 * 0.4, w1 * 0.4, P2); px = qx; pz = qz; if (nivel && i === 2) ramo(a + (rnd() > 0.5 ? 0.9 : -0.9), px, pz, len * 0.4, w * 0.5, 0); } };
  for (let i = 0; i < 11; i++) ramo((i / 11) * TAU + rnd() * 0.3, x, z, r * (0.75 + rnd() * 0.35), 0.34, 1);
  const o = new THREE.Group(), geo = (a: number[]) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return q; };
  const m1 = brilho(0xc03808, 0.9, 1.5), m2 = brilho(0xffd890, 1, 1.4), a = new THREE.Mesh(geo(P), m1), b = new THREE.Mesh(geo(P2), m2); a.frustumCulled = b.frustumCulled = false; o.add(a, b);
  g.fx.object(o, dur, (t) => { const f = Math.min(1, (1 - t) * 2); m1.opacity = 0.9 * f; m2.opacity = f; });
}

/** disco escuro (mistura normal) no chão: sombra do eclipse / olho do vazio */
export function sombra(g: Game, x: number, z: number, r: number, dur: number, op = 0.55, cor = 0x0a0420) {
  const geo = new THREE.CircleGeometry(r, 48, 0, TAU); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, chao(g, x + p.getX(i), z + p.getZ(i)) - chao(g, x, z));
  const m = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, depthWrite: false, fog: false }), q = new THREE.Mesh(geo, m); q.position.set(x, chao(g, x, z) + 0.07, z);
  g.fx.object(q, dur, (t) => (m.opacity = op * Math.min(1, t * 6, (1 - t) * 4)));
}

/** singularidade: esfera negra com anéis de acreção */
export function vazio(g: Game, x: number, z: number, dur: number) {
  const o = new THREE.Group(), nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 14), new THREE.MeshBasicMaterial({ color: 0x05010f, fog: false })), halo = new THREE.Mesh(new THREE.SphereGeometry(0.82, 20, 14), brilho(0x6a2ae0, 0.45, 1.5));
  o.add(nucleo, halo); const aneis: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(1.0 + i * 0.28, 0.07 - i * 0.012, 6, 40, TAU * (0.8 - i * 0.08)), brilho(i % 2 ? 0x46d5ff : 0x9a4aff, 0.85, 1.5)); a.rotation.x = Math.PI / 2 + (i - 1.5) * 0.22; aneis.push(a); o.add(a); }
  const y = chao(g, x, z) + 1.6; let tempo = 0;
  g.fx.object(o, dur, (t, dt) => { tempo += dt; o.position.set(x, y + Math.sin(tempo * 4) * 0.1, z); o.scale.setScalar(Math.min(1, t * 7) * (t > 0.9 ? Math.max(0.1, 1 - (t - 0.9) * 9) : 1 + t * 0.25)); aneis.forEach((a, i) => (a.rotation.z = tempo * (5 - i * 0.7) * (i % 2 ? -1 : 1))); halo.scale.setScalar(1 + Math.sin(tempo * 14) * 0.07); });
}

/** sol negro com coroa, voltado para a câmera */
export function solNegro(g: Game, x: number, y: number, z: number, dur: number) {
  const o = new THREE.Group(), disco = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: 0x06020e, fog: false, transparent: true }));
  const coroa = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.85, 48), brilho(0xffb040, 1, 1.5)), aura = new THREE.Mesh(new THREE.RingGeometry(1.82, 2.6, 48), brilho(0x7a30d0, 0.45, 1.4)), raios = new THREE.Group();
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, q = new THREE.Mesh(new THREE.ConeGeometry(0.13, i % 2 ? 1.0 : 1.7, 4), brilho(0xff8a20, 0.8, 1.4)), d = 1.85 + (i % 2 ? 0.45 : 0.8); q.position.set(Math.cos(a) * d, Math.sin(a) * d, -0.02); q.rotation.z = a - Math.PI / 2; raios.add(q); }
  disco.position.z = 0.03; o.add(aura, coroa, raios, disco); let tempo = 0;
  g.fx.object(o, dur, (t, dt) => { tempo += dt; o.position.set(x, y, z); o.quaternion.copy(g.stage.camera.quaternion); o.scale.setScalar(Math.max(0.01, Math.min(1, t * 4, (1 - t) * 5))); raios.rotation.z = tempo * 0.8; });
}

/** raio em zigue-zague entre dois pontos */
export function relampago(g: Game, a: P3, b: P3, cor = 0x3a86ff, grosso = 1) {
  const n = 6; let ant = a;
  for (let i = 1; i <= n; i++) { const k = i / n, j = i === n ? 0 : 0.7, p = { x: a.x + (b.x - a.x) * k + (Math.random() - 0.5) * j, y: a.y + (b.y - a.y) * k + (Math.random() - 0.5) * j, z: a.z + (b.z - a.z) * k + (Math.random() - 0.5) * j }; g.fx.beam(ant, p, cor, 0.11 * grosso, 0.24); g.fx.beam(ant, p, 0xbfe8ff, 0.035 * grosso, 0.18); ant = p; }
}
