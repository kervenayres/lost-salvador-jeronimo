/** Malhas e efeitos do Arqueiro: flecha com rastro, carcará de luz, mandacaru e redemoinho. */
import * as THREE from 'three';
import { Kit } from '../../world/kit';
import { TAU } from '../../core/math';

export const matFlecha = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35, emissive: '#5a4a20', emissiveIntensity: 0.5 });
let _fg: THREE.BufferGeometry | null = null;
/** flecha de ~0,95 m: culatra na origem, ponta em +z */
export function flechaGeo() {
  if (_fg) return _fg; const k = new Kit(), R: [number, number, number] = [Math.PI / 2, 0, 0];
  k.cyl(0.014, 0.014, 0.82, '#f0d49a', [0, 0, 0], { seg: 5 }, R);
  k.cyl(0.052, 0.001, 0.17, '#ffe6a0', [0, 0, 0.8], { seg: 4, metal: 0.6, rough: 0.3, glow: 0.7 }, R);
  for (const a of [0, TAU / 4, TAU / 2, -TAU / 4]) k.at({ r: [0, 0, a] }, () => k.extrude([[0, 0.0], [0.07, -0.03], [0.07, 0.13], [0, 0.22]], 0.005, '#2be090', { r: R }, { glow: 0.45 }));
  return (_fg = k.geometry());
}
/** fita aditiva que some para trás (cruzada: lê de cima e de lado). Vai de z=0 até z=-len */
export function rastro(color: number, len: number, wid: number, forca = 1.6) {
  const P: number[] = [], C: number[] = [], I: number[] = [], c = new THREE.Color(color).multiplyScalar(forca);
  for (const [ax, ay] of [[1, 0], [0, 0.6]]) { const o = P.length / 3; P.push(0, 0, 0.1, ax * wid, ay * wid, -len * 0.14, -ax * wid, -ay * wid, -len * 0.14, 0, 0, -len); C.push(c.r, c.g, c.b, c.r * 0.55, c.g * 0.55, c.b * 0.55, c.r * 0.55, c.g * 0.55, c.b * 0.55, 0, 0, 0); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
}
/** flecha voadora: malha própria + rastro luminoso */
export function flecha(escala = 1, cor = 0x3fe08a, len = 2.4): THREE.Group {
  const g = new THREE.Group(), m = new THREE.Mesh(flechaGeo(), matFlecha); m.userData.shared = true; m.scale.setScalar(escala * 1.25); m.position.z = -0.6 * escala; m.castShadow = true;
  const r = rastro(cor, len * escala, 0.11 * escala); r.position.z = -0.35 * escala; const r2 = rastro(0xffe9a8, len * 0.45 * escala, 0.05 * escala); r2.position.z = 0.3 * escala; g.add(m, r, r2); return g;
}

/** carcará de luz: corpo + duas asas que batem */
export function carcara(): { obj: THREE.Group; bater(t: number): void; dispose(): void } {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#8a6a18', emissiveIntensity: 0.75 });
  const k = new Kit(), R: [number, number, number] = [Math.PI / 2, 0, 0];
  k.sphere(0.16, '#8a5a24', [0, 0, 0], { seg: 10, s: [0.85, 0.75, 1.7] }); k.sphere(0.1, '#f4ead0', [0, 0.07, 0.25], { seg: 10 }); k.sphere(0.085, '#1c1410', [0, 0.13, 0.24], { seg: 8, s: [1, 0.6, 1.1] });
  k.cyl(0.055, 0.035, 0.08, '#ff8a2a', [0, 0.06, 0.31], { seg: 6, glow: 0.5 }, R); k.cyl(0.035, 0.001, 0.09, '#cfe8ff', [0, 0.05, 0.38], { seg: 5 }, [Math.PI / 2 + 0.35, 0, 0]);
  for (const q of [-1, 1]) k.sphere(0.022, '#7dffc0', [q * 0.07, 0.09, 0.31], { seg: 6, glow: 1.5 });
  for (const x of [-0.08, 0, 0.08]) k.box(0.075, 0.02, 0.3, x ? '#d8c08a' : '#f4ead0', [x, 0, -0.38], {}, [0, -x * 2.6, 0]);
  const obj = new THREE.Group(), corpo = k.mesh(mat, false); obj.add(corpo);
  const asas = [-1, 1].map((q) => { const w = new Kit(); w.extrude([[0, 0.14], [q * 0.34, 0.2], [q * 0.72, 0.06], [q * 0.56, 0.0], [q * 0.66, -0.07], [q * 0.46, -0.08], [q * 0.52, -0.17], [q * 0.3, -0.13], [q * 0.22, -0.21], [0, -0.14]], 0.022, '#6e441c', { r: R }); w.extrude([[0, 0.14], [q * 0.34, 0.2], [q * 0.72, 0.06], [q * 0.34, 0.11], [0, 0.05]], 0.03, '#ffd262', { r: R }, { glow: 0.55 }); w.box(0.3, 0.028, 0.07, '#f4ead0', [q * 0.3, -0.014, -0.03], { glow: 0.25 }); const m = w.mesh(mat, false); m.position.x = q * 0.07; obj.add(m); return m; });
  obj.scale.setScalar(1.15);
  return { obj, bater(t) { const a = Math.sin(t * 11) * 0.6; asas[0].rotation.z = -a; asas[1].rotation.z = a; }, dispose() { obj.removeFromParent(); obj.traverse((o: any) => o.geometry?.dispose()); mat.dispose(); } };
}

/** mandacaru: armadilha armada (baixa) ou fechada (hastes espinhentas altas) */
export function mandacaru(aberta: boolean): THREE.Mesh {
  const k = new Kit();
  const haste = (x: number, z: number, h: number, r: number, rx: number, rz: number) => k.at({ p: [x, 0, z], r: [rx, 0, rz] }, () => {
    k.cyl(r, r * 0.85, h, '#3f8a4a', [0, 0, 0], { seg: 7, flat: true, rough: 0.8 }); k.sphere(r * 0.85, '#58a85a', [0, h, 0], { seg: 7 });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const a = (j / 4) * TAU + i, y = h * (0.15 + i * 0.19); k.cyl(0.014, 0.001, 0.13, '#fff0c0', [Math.cos(a) * r * 0.8, y, Math.sin(a) * r * 0.8], { seg: 3, glow: 0.25 }, [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25]); }
    k.sphere(r * 0.45, '#ff5a7a', [0, h + r * 0.7, 0], { seg: 6, glow: 0.35 });
  });
  if (aberta) { haste(0, 0, 1.5, 0.15, 0, 0); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; haste(Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0.85 + (i % 2) * 0.35, 0.09, -Math.sin(a) * 0.45, Math.cos(a) * 0.45); } }
  else { haste(0, 0, 0.24, 0.1, 0, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; haste(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.3, 0.055, Math.sin(a) * 1.0, -Math.cos(a) * 1.0); } k.geo(new THREE.TorusGeometry(0.8, 0.035, 4, 28), '#4dffa0', { p: [0, 0.05, 0], r: [Math.PI / 2, 0, 0] }, { glow: 0.8 }); }
  return k.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
}

/** redemoinho de vento: anéis partidos empilhados girando */
export function redemoinho(): { obj: THREE.Group; girar(t: number, op: number): void } {
  const obj = new THREE.Group(), aneis: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) { const r = 0.45 + i * 0.27, g = new THREE.RingGeometry(r * 0.74, r, 32, 1, 0, TAU * 0.72); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 3 === 1 ? 0xd8a840 : 0x2fbf8a).multiplyScalar(1.2), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.y = 0.2 + i * 0.34; aneis.push(m); obj.add(m); }
  return { obj, girar(t, op) { aneis.forEach((m, i) => { m.rotation.y = -t * (13 - i) + i * 1.7; m.position.x = Math.sin(t * 7 + i) * 0.06 * i; (m.material as THREE.MeshBasicMaterial).opacity = (0.6 - i * 0.04) * op; }); } };
}
