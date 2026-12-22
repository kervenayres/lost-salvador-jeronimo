/** Reservas de efeitos: cada familia e UMA malha instanciada (um draw call), com vaga fixa e sem alocar por disparo. */
import * as THREE from 'three';
const S = 0.75, N = 128, HALF = N / 2;
export const FXU = { uT: { value: 0 }, uHt: { value: null as THREE.DataTexture | null }, uWin: { value: new THREE.Vector2(1e9, 1e9) } };
export const fxMat = (vertexShader: string, fragmentShader: string, u: Record<string, { value: unknown }> = {}) => { const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: { ...FXU, ...u } as any, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, toneMapped: false }); m.userData.shared = true; return m; };

/** janela de relevo 96 x 96 m em textura circular, seguindo o jogador: todo efeito de chao le a altura na GPU */
export class HeightWindow {
  private d = new Float32Array(N * N); private tex = new THREE.DataTexture(this.d, N, N, THREE.RedFormat, THREE.FloatType); private ci = 1e9; private cj = 1e9;
  constructor(private height: (x: number, z: number) => number) { this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.generateMipmaps = false; FXU.uHt.value = this.tex; }
  private put(i: number, j: number) { const h = this.height(i * S, j * S); this.d[(j & 127) * N + (i & 127)] = h > 0.03 ? h : 0.03; }
  follow(x: number, z: number) {
    const i = Math.round(x / S), j = Math.round(z / S), di = i - this.ci, dj = j - this.cj; if (Math.abs(di) < 5 && Math.abs(dj) < 5) return;
    const a0 = i - HALF, b0 = j - HALF, all = Math.abs(di) >= N || Math.abs(dj) >= N, oa = this.ci - HALF, ob = this.cj - HALF;
    for (let b = b0; b < b0 + N; b++) { const row = all || b < ob || b >= ob + N; if (row) for (let a = a0; a < a0 + N; a++) this.put(a, b); else if (di > 0) for (let a = oa + N; a < a0 + N; a++) this.put(a, b); else for (let a = a0; a < oa; a++) this.put(a, b); }
    this.ci = i; this.cj = j; FXU.uWin.value.set(i, j); this.tex.needsUpdate = true;
  }
}

/** vaga devolvida a quem precisa mexer ou cancelar um efeito vivo */
export interface Slot { i: number }
/** instancias com nascimento/duracao; as mortas saem por troca com a ultima */
export class Pool {
  data: Float32Array; n = 0; mesh: THREE.Mesh; private buf: THREE.InstancedInterleavedBuffer; private end: Float64Array; private ref: (Slot | null)[]; private dirty = false; geo: THREE.InstancedBufferGeometry; stride: number;
  constructor(base: THREE.BufferGeometry, names: string[], public max: number, mat: THREE.Material, order: number) {
    const st = (this.stride = names.length * 4); this.data = new Float32Array(max * st); this.end = new Float64Array(max); this.ref = new Array(max).fill(null); const g = (this.geo = new THREE.InstancedBufferGeometry()); g.index = base.index; g.setAttribute('position', base.attributes.position);
    this.buf = new THREE.InstancedInterleavedBuffer(this.data, st, 1); this.buf.setUsage(THREE.DynamicDrawUsage); names.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4))); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = order; this.mesh.visible = false; this.mesh.raycast = () => {};
  }
  /** reserva uma vaga ate `end`; devolve o deslocamento em `data` */
  add(end: number, slot: Slot | null = null): number { let i = this.n; if (i >= this.max) { i = 0; for (let k = 1; k < this.max; k++) if (this.end[k] < this.end[i]) i = k; const r = this.ref[i]; if (r) r.i = -1; } else this.n++; this.end[i] = end; this.ref[i] = slot; if (slot) slot.i = i; this.dirty = true; return i * this.stride; }
  kill(s: Slot) { if (s.i >= 0) this.drop(s.i); }
  private drop(i: number) { const r = this.ref[i], l = --this.n, st = this.stride; if (r) r.i = -1; if (l !== i) { this.data.copyWithin(i * st, l * st, l * st + st); this.end[i] = this.end[l]; const q = (this.ref[i] = this.ref[l]); if (q) q.i = i; } this.ref[l] = null; this.dirty = true; }
  touch() { this.dirty = true; }
  clear() { while (this.n) this.drop(this.n - 1); }
  flush(now: number) { for (let i = this.n - 1; i >= 0; i--) if (this.end[i] <= now) this.drop(i); this.mesh.visible = this.n > 0; this.geo.instanceCount = this.n; if (this.dirty && this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * this.stride); this.buf.needsUpdate = true; } this.dirty = false; }
}

export const quad = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
/** malha regular (nu x nv) com x em [x0,x1] e y em [y0,y1] */
export const grid = (nu: number, nv: number, x0: number, x1: number, y0: number, y1: number) => { const P: number[] = [], I: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(x0 + ((x1 - x0) * i) / nu, y0 + ((y1 - y0) * j) / nv, 0); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = j * (nu + 1) + i; I.push(o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };

/** particulas em anel: escreve uma vez, a GPU move */
export class Particles {
  data: Float32Array; mesh: THREE.Mesh; private buf: THREE.InstancedInterleavedBuffer; private head = 0; private a = 1e9; private b = -1; private last = -1;
  constructor(public max: number, mat: THREE.Material, order: number) {
    this.data = new Float32Array(max * 20); for (let i = 0; i < max; i++) { this.data[i * 20 + 3] = -1e6; this.data[i * 20 + 7] = 1; } const g = new THREE.InstancedBufferGeometry(), q = quad(); g.index = q.index; g.setAttribute('position', q.attributes.position); this.buf = new THREE.InstancedInterleavedBuffer(this.data, 20, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    ['aA', 'aB', 'aC', 'aD', 'aE'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4))); g.instanceCount = max; this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = order; this.mesh.visible = false; this.mesh.raycast = () => {};
  }
  next(end: number): number { const i = this.head; this.head = (i + 1) % this.max; if (i < this.a) this.a = i; if (i > this.b) this.b = i; if (end > this.last) this.last = end; return i * 20; }
  flush(now: number) { this.mesh.visible = this.last > now; if (this.b < 0) return; const R = this.buf.updateRanges; if (R.length > 24) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.data.length); } else this.buf.addUpdateRange(this.a * 20, (this.b - this.a + 1) * 20); this.buf.needsUpdate = true; this.a = 1e9; this.b = -1; }
}

const TN = 20;
interface Tr { on: boolean; feed: ((o: THREE.Vector3) => boolean) | null; col: Float32Array; w: number; n: number; life: number; p: Float32Array /* xyz,nasc */; acc: number }
/** fitas que seguem pontos (espadas, projeteis): uma malha so para todas */
export class Trails {
  private T: Tr[]; private P: Float32Array; private A: Float32Array; private B: Float32Array; private C: Float32Array; private g = new THREE.BufferGeometry(); mesh: THREE.Mesh; live = 0; private v = new THREE.Vector3();
  constructor(public max: number, mat: THREE.Material, order: number) {
    this.T = Array.from({ length: max }, () => ({ on: false, feed: null, col: new Float32Array(3), w: 0, n: 0, life: 0.25, p: new Float32Array(TN * 4), acc: 0 })); const V = max * TN * 2; this.P = new Float32Array(V * 3); this.A = new Float32Array(V * 3); this.B = new Float32Array(V * 3); this.C = new Float32Array(V * 3); const I: number[] = []; for (let t = 0; t < max; t++) for (let i = 0; i < TN - 1; i++) { const o = (t * TN + i) * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const at = (n: string, a: Float32Array) => { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, b); }; at('position', this.P); at('aTan', this.A); at('aS', this.B); at('aCol', this.C); this.g.setIndex(I); this.g.setDrawRange(0, 0); this.mesh = new THREE.Mesh(this.g, mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = order; this.mesh.visible = false; this.mesh.raycast = () => {};
  }
  /** `feed` escreve o ponto atual e devolve false quando o rastro acaba (a cauda some sozinha) */
  start(feed: (o: THREE.Vector3) => boolean, col: Float32Array, w: number, life = 0.25) { const t = this.T.find((q) => !q.on); if (!t) return; t.on = true; t.feed = feed; t.col.set(col); t.w = w; t.n = 0; t.life = life; t.acc = 1; }
  update(now: number, dt: number) {
    let k = 0; for (const t of this.T) {
      if (!t.on) continue; const p = t.p;
      if (t.feed) { if (t.feed(this.v)) { t.acc += dt; const v = this.v; if (t.n && Math.hypot(v.x - p[0], v.y - p[1], v.z - p[2]) > 9) t.n = 0; if (t.n < 2 || t.acc >= t.life / (TN - 3)) { t.acc = 0; p.copyWithin(4, 0, (TN - 1) * 4); if (t.n < TN) t.n++; if (t.n === 1) { p.copyWithin(4, 0, 4); } } p[0] = v.x; p[1] = v.y; p[2] = v.z; p[3] = now; } else t.feed = null; }
      while (t.n && now - p[(t.n - 1) * 4 + 3] > t.life) t.n--; if (!t.n) { if (!t.feed) t.on = false; continue; } if (t.n < 2) continue;
      for (let i = 0; i < TN; i++) { const j = Math.min(i, t.n - 1), a = Math.max(0, j - 1) * 4, b = Math.min(t.n - 1, j + 1) * 4, o = j * 4; let x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const age = Math.min(1, Math.max((now - p[o + 3]) / t.life, j / (TN - 1)));
        for (let s = -1; s < 2; s += 2) { const q = k * 3; this.P[q] = p[o]; this.P[q + 1] = p[o + 1]; this.P[q + 2] = p[o + 2]; this.A[q] = x; this.A[q + 1] = y; this.A[q + 2] = z; this.B[q] = s; this.B[q + 1] = age; this.B[q + 2] = t.w; this.C[q] = t.col[0]; this.C[q + 1] = t.col[1]; this.C[q + 2] = t.col[2]; k++; } }
    }
    this.live = k / (TN * 2); this.mesh.visible = k > 0; this.g.setDrawRange(0, this.live * (TN - 1) * 6); if (k) for (const n in this.g.attributes) { const a = this.g.attributes[n] as THREE.BufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, k * 3); a.needsUpdate = true; }
  }
}
