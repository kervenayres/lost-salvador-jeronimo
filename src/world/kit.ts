/** Caixa de ferramentas de modelagem em codigo. Tudo vira UMA geometria com cor por vertice + atributo `mat`. */
import * as THREE from 'three';
import { matWorld } from '../render/materials';
export interface MatOpt { rough?: number; metal?: number; glow?: number; sway?: number; /** variacao aleatoria de cor 0..1 */ jitter?: number; /** escurece a base (oclusao falsa) 0..1 */ ao?: number; flat?: boolean }
export type Xf = { p?: [number, number, number]; r?: [number, number, number]; s?: [number, number, number] | number };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export const xf = (t: Xf = {}) => { const s = t.s ?? 1; return new THREE.Matrix4().compose(_p.set(...(t.p ?? [0, 0, 0])), _q.setFromEuler(_e.set(...(t.r ?? [0, 0, 0]))), typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s)); };

export class Kit {
  private P: number[] = []; private N: number[] = []; private C: number[] = []; private M: number[] = []; private I: number[] = [];
  /** inicio (vertice, indice) de cada forma: usado por tools/criaturas para separar as pecas */
  marcas: [number, number][] = [];
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  get verts() { return this.P.length / 3; }
  get tris() { return this.I.length / 3; }
  /** aplica uma transformacao a tudo que for criado dentro de f */
  at(t: Xf, f: () => void) { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(xf(t))); f(); this.stack.pop(); return this; }
  /** soma qualquer BufferGeometry */
  geo(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, t: Xf = {}, o: MatOpt = {}) {
    if (o.flat) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); }
    const pos = g.attributes.position, nor = g.attributes.normal ?? (g.computeVertexNormals(), g.attributes.normal), base = this.verts; this.marcas.push([base, this.I.length]);
    const m = _m.copy(this.stack[this.stack.length - 1]).multiply(xf(t)).clone(), nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), n = new THREE.Vector3();
    _c.set(color); const j = o.jitter ? 1 + (Math.random() - 0.5) * o.jitter : 1, cr = _c.r * j, cg = _c.g * j, cb = _c.b * j;
    let y0 = 1e9, y1 = -1e9; if (o.ao) for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m); n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); this.P.push(v.x, v.y, v.z); this.N.push(n.x, n.y, n.z);
      const k = o.ao ? 1 - o.ao * (1 - (pos.getY(i) - y0) / (y1 - y0 || 1)) : 1; this.C.push(cr * k, cg * k, cb * k); this.M.push(o.rough ?? 0.85, o.metal ?? 0, o.glow ?? 0, o.sway ?? 0);
    }
    const flip = m.determinant() < 0, ix = g.index; const cnt = ix ? ix.count : pos.count;
    for (let i = 0; i < cnt; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; flip ? this.I.push(base + a, base + c, base + b) : this.I.push(base + a, base + b, base + c); }
    return this;
  }
  /** caixa com a BASE em y (p = centro da base) */
  box(w: number, h: number, d: number, color: THREE.ColorRepresentation, p: [number, number, number] = [0, 0, 0], o: MatOpt = {}, r?: [number, number, number]) { return this.at({ p, r }, () => this.geo(new THREE.BoxGeometry(w, h, d), color, { p: [0, h / 2, 0] }, o)); }
  /** cilindro/cone com base em y */
  cyl(r0: number, r1: number, h: number, color: THREE.ColorRepresentation, p: [number, number, number] = [0, 0, 0], o: MatOpt & { seg?: number; open?: boolean } = {}, r?: [number, number, number]) { return this.at({ p, r }, () => this.geo(new THREE.CylinderGeometry(r1, r0, h, o.seg ?? 12, 1, o.open), color, { p: [0, h / 2, 0] }, o)); }
  sphere(r: number, color: THREE.ColorRepresentation, p: [number, number, number] = [0, 0, 0], o: MatOpt & { seg?: number; s?: [number, number, number] } = {}) { const s = o.seg ?? 12; return this.geo(new THREE.SphereGeometry(r, s, Math.max(4, Math.round(s * 0.7))), color, { p, s: o.s ?? 1 }, o); }
  /** perfil de revolucao: pontos [raio, y] de baixo para cima */
  lathe(pts: [number, number][], color: THREE.ColorRepresentation, p: [number, number, number] = [0, 0, 0], o: MatOpt & { seg?: number } = {}) { return this.geo(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(q[0], q[1])), o.seg ?? 16), color, { p }, o); }
  /** extrusao de contorno 2D [x,y] com espessura `d` em z, centrada */
  extrude(out: [number, number][], d: number, color: THREE.ColorRepresentation, t: Xf = {}, o: MatOpt & { holes?: [number, number][][]; bevel?: number } = {}) {
    const sh = new THREE.Shape(out.map((q) => new THREE.Vector2(...q))); for (const h of o.holes ?? []) sh.holes.push(new THREE.Path(h.map((q) => new THREE.Vector2(...q))));
    const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: !!o.bevel, bevelSize: o.bevel, bevelThickness: o.bevel, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -d / 2); return this.at(t, () => this.geo(g, color, {}, o));
  }
  /** prisma vertical a partir da planta [x,z] */
  prism(plan: [number, number][], h: number, color: THREE.ColorRepresentation, y = 0, o: MatOpt = {}) { return this.extrude(plan.map(([x, z]) => [x, -z] as [number, number]), h, color, { p: [0, y + h / 2, 0], r: [-Math.PI / 2, 0, 0] }, o); }
  /** telhado de duas aguas (cumeeira ao longo de x), base em y */
  gable(w: number, d: number, h: number, color: THREE.ColorRepresentation, p: [number, number, number] = [0, 0, 0], o: MatOpt = {}, r?: [number, number, number]) { return this.at({ p, r }, () => this.extrude([[-d / 2, 0], [d / 2, 0], [0, h]], w, color, { r: [0, Math.PI / 2, 0] }, o)); }
  /** telhado de quatro aguas, base em y */
  hip(w: number, d: number, h: number, color: THREE.ColorRepresentation, p: [number, number, number] = [0, 0, 0], o: MatOpt = {}, r?: [number, number, number]) {
    const a = w / 2, b = d / 2, k = Math.max(0, a - b), kz = Math.max(0, b - a); const v = [-a, 0, -b, a, 0, -b, a, 0, b, -a, 0, b, -k, h, -kz, k, h, w >= d ? 0 : kz]; if (w >= d) { v[14] = 0; v[17] = 0; } else { v[12] = 0; v[14] = -kz; v[15] = 0; v[17] = kz; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(w >= d ? [3, 2, 5, 3, 5, 4, 1, 0, 4, 1, 4, 5, 2, 1, 5, 0, 3, 4] : [3, 2, 5, 2, 1, 4, 2, 4, 5, 1, 0, 4, 0, 3, 5, 0, 5, 4]); return this.at({ p, r }, () => this.geo(g, color, {}, { ...o, flat: true }));
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('mat', new THREE.Float32BufferAttribute(this.M, 4)); g.setIndex(this.I); return g; }
  mesh(material: THREE.Material = matWorld, shadow = true) { const m = new THREE.Mesh(this.geometry(), material); m.castShadow = m.receiveShadow = shadow; return m; }
}
/** contorno de janela/porta em arco, base em y=0, centrada em x */
export const arch = (w: number, h: number, n = 8): [number, number][] => { const r = w / 2, a: [number, number][] = [[-r, 0], [r, 0]]; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI; a.push([Math.cos(t) * r, h - r + Math.sin(t) * r]); } return a; };
/** paleta colonial de Salvador */
export const PAL = { ocre: '#e0a24a', rosa: '#d98a86', azul: '#6fa3c4', verde: '#8fb58a', amarelo: '#ecc964', creme: '#efe3c8', branco: '#f3efe4', terracota: '#c4693f', telha: '#b5562f', pedra: '#a59a86', lioz: '#d9d0bb', madeira: '#5b3a24', ferro: '#2a2d33', ouro: '#d9a836', caos: '#8a4bff', runa: '#46d5ff', vinho: '#7d2f3a' };
