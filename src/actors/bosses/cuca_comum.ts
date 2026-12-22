/** Ferramentas compartilhadas pelos chefes Cuca e Anhangá (este arquivo não define chefe). */
import * as THREE from 'three';
import type { Actor, ActorModel, HitOpts, Script, Shape } from '../../core/types';
import type { Game } from '../../game/game';
import type { Kit, MatOpt } from '../../world/kit';

export type V3 = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), E = new THREE.Euler(), D = new THREE.Vector3();
/** cilindro afilado ligando dois pontos */
export function tubo(k: Kit, a: V3, b: V3, r0: number, r1: number, cor: string, o: MatOpt & { seg?: number } = {}) {
  D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = D.length(); E.setFromQuaternion(Q.setFromUnitVectors(UP, D.normalize()));
  k.geo(new THREE.CylinderGeometry(r1, r0, L, o.seg ?? 7), cor, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: [E.x, E.y, E.z] }, o);
}
/** sequência de tubos com juntas arredondadas, afilando de r0 a r1 */
export function cadeia(k: Kit, pts: V3[], r0: number, r1: number, cor: string, o: MatOpt & { seg?: number } = {}) {
  const n = pts.length - 1; for (let i = 0; i < n; i++) { const a = r0 + (r1 - r0) * (i / n), b = r0 + (r1 - r0) * ((i + 1) / n); tubo(k, pts[i], pts[i + 1], a, b, cor, o); if (i) k.sphere(a, cor, pts[i], { seg: 6, ...o }); }
}

/** multiplicador que tira `frac` da vida de um herói típico (equip. incomum/raro) no nível do chefe */
export const dano = (a: Actor, frac: number) => (frac * (4150 + (a.level - 24) * 190)) / a.atk;
export const ativo = (g: Game, a: Actor) => g.boss.active === a && !a.dead;
export const bate = (g: Game, a: Actor, s: Shape, frac: number, o: Partial<HitOpts> = {}) => g.hit(a, s, { mult: dano(a, frac), ...o });
export const circ = (x: number, z: number, r: number): Shape => ({ kind: 'circle', x, z, r });
export const som = (g: Game, id: string, p: { x: number; z: number }) => g.bus.emit('sfx', { id, x: p.x, z: p.z });
export const olhar = (a: Actor, p: { x: number; z: number }) => Math.atan2(p.x - a.x, p.z - a.z);
/** ponto preso dentro da arena */
export function dentro(g: Game, x: number, z: number, folga = 1.5) { const c = g.boss.center, d = Math.hypot(x - c.x, z - c.z), m = c.r - folga; return d > m ? { x: c.x + ((x - c.x) / d) * m, z: c.z + ((z - c.z) / d) * m } : { x, z }; }

/** explosão: anel, coluna de luz, estilhaços, marca no chão */
export function boom(g: Game, x: number, z: number, r: number, cor: number, tremor = 0.25) {
  const y = g.height(x, z); g.fx.ring(x, z, r, cor, 0.45, 0.25); g.fx.pillar(x, z, r * 0.45, 3 + r, cor, 0.45);
  g.fx.burst({ x, y: y + 0.3, z, color: cor, n: 16 + Math.round(r * 5), speed: r * 2.4, up: 6, size: 0.45, life: 0.7 });
  g.fx.burst({ x, y: y + 0.2, z, color: 0x4a3c55, n: 10, speed: r * 1.3, up: 5, size: 0.3, life: 0.8, kind: 'rock' });
  g.fx.light(x, y + 2, z, cor, 40, 0.3, r * 4); if (tremor) g.fx.shake(tremor);
}
/** objeto luminoso em arco parabólico */
export function arremesso(g: Game, de: THREE.Vector3, ate: { x: number; z: number }, dur: number, cor: number, r = 0.35, h = 6) {
  const o = g.fx.orb(cor, r), y1 = g.height(ate.x, ate.z) + 0.3, p0 = de.clone(); o.position.copy(p0);
  g.fx.object(o, dur, (k) => { o.position.set(p0.x + (ate.x - p0.x) * k, p0.y + (y1 - p0.y) * k + Math.sin(k * Math.PI) * h, p0.z + (ate.z - p0.z) * k); });
}
/** modelo estático simples (objetos de mecânica) */
export function estatico(mesh: THREE.Object3D, height: number, anim?: (t: number, root: THREE.Group, flash: number) => void): ActorModel {
  const root = new THREE.Group(); root.add(mesh); let t = 0, f = 0;
  return { root, height, setMove() {}, play(n) { if (n === 'die') mesh.visible = false; }, stop() {}, update(dt) { t += dt; f = Math.max(0, f - dt); anim?.(t, root, f); mesh.scale.setScalar(1 + f * 1.2); }, flash() { f = 0.12; },
    anchor(_n, out) { return out.copy(root.position).setY(root.position.y + height * 0.7); }, dispose() { root.removeFromParent(); mesh.traverse((q: any) => q.geometry?.dispose()); } };
}
/** apresentação: a câmera aproxima, o chefe ruge e a câmera volta */
export function* cinematica(g: Game, a: Actor, h: number, dur: number, rugido: number, cor: number): Script {
  const y = g.height(a.x, a.z), look = new THREE.Vector3(a.x, y + h * 0.6, a.z), pos = new THREE.Vector3(a.x + Math.sin(a.yaw) * h * 2.6, y + h * 1.5, a.z + Math.cos(a.yaw) * h * 2.6 + h * 0.6);
  g.stage.cine = { pos, look, w: 0 }; let rugiu = false;
  for (let t = 0; t < dur; t += 1 / 30) {
    const w = Math.min(1, t / 0.8, (dur - t) / 0.6); if (g.stage.cine) g.stage.cine.w = Math.max(0, w * w * (3 - 2 * w));
    if (!rugiu && t >= rugido) { rugiu = true; a.model?.play('roar'); som(g, 'rugido', a); g.fx.shake(0.9); g.fx.ring(a.x, a.z, 14, cor, 0.9, 0.08); g.fx.pillar(a.x - Math.sin(a.yaw) * 4, a.z - Math.cos(a.yaw) * 4, 0.3, h * 1.8, cor, 0.7); g.fx.burst({ x: a.x, y: y + h * 0.4, z: a.z, color: cor, n: 18, speed: 14, up: 4, size: 0.2, life: 0.7 }); }
    yield 1 / 30;
  }
  g.stage.cine = null;
}
/** roteiro independente do chefe: chama `fim(venceu)` quando a luta acaba (garante a limpeza) */
export function vigiar(g: Game, a: Actor, fim: (venceu: boolean) => void) {
  g.run((function* () { while (ativo(g, a)) yield 0.1; g.stage.cine = null; fim(a.hp <= 0); })(), null);
}
/** sorteia um padrão sem repetir o anterior; `a.data.force` força um (testes) e `a.data.log` registra */
export function escolher(g: Game, a: Actor, ops: [string, number][]): string {
  let id = a.data.force as string | undefined; a.data.force = undefined;
  if (!id) id = g.boss.pick(...ops.filter(([n]) => n !== a.data.ult).map(([n, w]) => [n, w] as [string, number]));
  a.data.ult = id; (a.data.log ??= []).push(id); return id;
}
