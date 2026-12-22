/** Luzes de perto: um clarao fraco que anda com o heroi e os postes mais proximos, acesos com transicao. Numero fixo de luzes (mudar a conta recompila os materiais). */
import * as THREE from 'three';
export type Poste = { x: number; y: number; z: number };
const N = 4, COR = '#ffb35c', FORCA = 34;
export class Luzes {
  private heroi = new THREE.PointLight('#ffd3a6', 5, 9, 1.5); private ls = Array.from({ length: N }, () => { const l = new THREE.PointLight(COR, 0, 17, 1.7); l.userData.p = null; return l; }); private t = 0;
  /** postes em volta de um ponto (preenchido pelo mundo) */
  postes: ((x: number, z: number, r: number) => Poste[]) | null = null;
  constructor(scene: THREE.Scene) { scene.add(this.heroi, ...this.ls); }
  update(dt: number, time: number, hero: { x: number; y: number; z: number }) {
    this.heroi.position.set(hero.x + 0.6, hero.y + 2.7, hero.z + 0.9); this.t -= dt;
    if (this.t <= 0 && this.postes) {
      this.t = 0.35; const P = this.postes(hero.x, hero.z, 30).sort((a, b) => Math.hypot(a.x - hero.x, a.z - hero.z) - Math.hypot(b.x - hero.x, b.z - hero.z)).slice(0, N), k = (p: Poste | null) => (p ? p.x.toFixed(1) + ',' + p.z.toFixed(1) : ''), ids = new Set(P.map(k));
      for (const l of this.ls) if (!ids.has(k(l.userData.p))) l.userData.p = null; const tem = new Set(this.ls.map((l) => k(l.userData.p)));
      for (const p of P) if (!tem.has(k(p))) { const l = this.ls.find((q) => !q.userData.p && q.intensity < 0.5); if (l) { l.userData.p = p; l.position.set(p.x, p.y, p.z); } }
    }
    this.ls.forEach((l, i) => { const pisca = 1 + Math.sin(time * 9 + i * 2.1) * 0.03 + (Math.sin(time * 1.3 + i * 5) > 0.985 ? -0.5 : 0), q = l.userData.p ? FORCA * pisca : 0; l.intensity += (q - l.intensity) * (1 - Math.exp(-6 * dt)); });
  }
}
