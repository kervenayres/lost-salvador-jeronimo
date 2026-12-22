/** utilidades do lote 1 (não registra mobs) */
import * as THREE from 'three';
import type { Actor, MobDef, Script } from '../../core/types';
import type { Game } from '../../game/game';
import type { Clip, Pose, V3 } from '../rig';
import type { Kit, MatOpt } from '../../world/kit';
export const mobs: MobDef[] = [];

export const CAOS = '#8a4bff', RUNA = '#46d5ff';
const UP = new THREE.Vector3(0, 1, 0);
/** cilindro afilado entre dois pontos */
export function osso(k: Kit, a: V3, b: V3, r0: number, r1: number, cor: string, o: MatOpt = {}, seg = 7) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); k.geo(g, cor, {}, o);
}
/** quadros-chave que sempre partem do repouso e voltam a ele (hold = fica no fim) */
export function clip(dur: number, keys: Record<number, Pose>, hold = false): Clip {
  const zero: Pose = {}; for (const p of Object.values(keys)) for (const n in p) zero[n] = { r: [0, 0, 0], p: [0, 0, 0] };
  keys[0] = { ...zero, ...keys[0] }; if (!hold) keys[1] = { ...zero, ...keys[1] }; return { dur, keys };
}
export const parado = (g: Game, m: Actor) => g.has(m, 'stun') || g.has(m, 'freeze');
export const rumo = (m: Actor, t: { x: number; z: number }) => Math.atan2(t.x - m.x, t.z - m.z);
/** desloca `dist` metros em `dur` s; `passo` recebe o progresso 0..1 */
export function* avanco(g: Game, m: Actor, yaw: number, dist: number, dur: number, passo?: (k: number) => void): Script {
  let t = 0, last = g.time; while (t < dur) { yield 1 / 60; const dt = Math.min(g.time - last, dur - t); last = g.time; t += dt; g.col.move(m, Math.sin(yaw) * (dist / dur) * dt, Math.cos(yaw) * (dist / dur) * dt, m.r); passo?.(Math.min(1, t / dur)); if (dt <= 0) break; }
}
/** some / reaparece (invulnerável enquanto sumido) */
export function sumir(g: Game, m: Actor, v: boolean, dur = 1) { if (m.model) m.model.root.visible = !v; if (v) g.status(m, 'invuln', dur); else m.statuses = m.statuses.filter((s) => s.id !== 'invuln'); }

const geos = new Map<string, THREE.BufferGeometry>(), mats = new Map<number, THREE.Material>();
/** esfera luminosa compartilhada para projéteis (núcleo opaco + halo) */
export function bola(cor: number, r: number, halo = 1.7): THREE.Object3D {
  const gk = (q: number) => { const k = q.toFixed(2); let g = geos.get(k); if (!g) geos.set(k, (g = new THREE.SphereGeometry(q, 10, 8))); return g; };
  const mk = (c: number, op: number) => { const k = c + op * 1e8; let m = mats.get(k); if (!m) mats.set(k, (m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }))); return m; };
  const o = new THREE.Mesh(gk(r), mk(cor, 0.85)), h = new THREE.Mesh(gk(r * halo), mk(cor, 0.25)); o.add(h); o.userData.shared = h.userData.shared = true; o.userData.pooled = true; return o;
}
