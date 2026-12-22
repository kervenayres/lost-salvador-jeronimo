/** Carrega a cidade em blocos de 192 m ao redor do jogador. Geracao pesada (blocos e marcos) roda em workers; aqui so se penduram as malhas prontas. */
import * as THREE from 'three';
import { City, CHUNK } from '../map/city';
import type { Stage } from '../render/stage';
import type { Collision } from '../map/collision';
import type { LandmarkInfo, LandmarkResult } from '../core/types';
import type { GeoData } from './gen/shared';
import type { ChunkMsg, LmMsg, LmPart, Piece, TickMsg } from './pack';
import { PropField, type Cell } from './field';
import { groundMaterial } from './groundMaterial';
import { buildingMaterial } from './buildingMaterial';
import { loadProps } from './props';
import { LANDMARKS, loadLandmarks } from './landmarks';
import { matActor, matPlant, matWorld } from '../render/materials';

/** modulos soltos do mundo (agua, ceu, passaros, barcos...): cada arquivo em world/extras/ exporta `install(world, stage)` e devolve { update(x,z,t,dt) } */
export interface Extra { update?(x: number, z: number, t: number, dt: number): void }
const extraMods = import.meta.glob('./extras/*.ts') as Record<string, () => Promise<{ install?(w: World, s: Stage): Extra | void }>>;
/** malha de um ladrilho: some atras da nevoa e e enviada a GPU aos poucos (`bytes`) antes de aparecer */
interface Tile { m: THREE.Mesh; c: THREE.Vector3; r: number; bytes: number; sent: boolean }
interface Chunk { cx: number; cz: number; state: 0 | 1 | 2; group: THREE.Group; free: (() => void)[]; tiles: Tile[]; cells: Cell[] }
/** marco: st 0 longe, 1 pedido ao worker, 2 montado. `custom` = tem colisor proprio (fica valendo mesmo depois de descarregar a malha) */
interface Lm { info: LandmarkInfo; st: 0 | 1 | 2; wait: number; custom: boolean; col: boolean; root: THREE.Object3D | null; tiles: Tile[]; dyn: { o: THREE.Object3D; soft: THREE.BufferAttribute | null }[]; tick: boolean; res: LandmarkResult | null; free: (() => void)[] }
/** a copia na RAM nao serve para nada depois que a GPU recebeu a sua */
const NADA: Record<string, unknown> = {}; const solta = <T extends THREE.BufferAttribute>(a: T): T => { a.onUpload(function (this: any) { const C = this.array.constructor; this.array = NADA[C.name] ??= new C(0); }); return a; };
const toGeo = (d: GeoData) => { const g = new THREE.BufferGeometry(); for (const k in d) if (k !== 'index') { const a = d[k], n = d.position.length / 3; g.setAttribute(k, new THREE.BufferAttribute(a as any, a.length / n, a instanceof Uint8Array)); } g.setIndex(new THREE.BufferAttribute(d.index, 1)); g.computeBoundingSphere(); for (const k in g.attributes) solta(g.attributes[k] as THREE.BufferAttribute); solta(g.index!); return g; };
const pieceGeo = (p: Piece, keep = false) => { const g = new THREE.BufferGeometry(); for (const k in p.a) { const [a, z, norm] = p.a[k], b = new THREE.BufferAttribute(a, z, norm); g.setAttribute(k, keep ? b : solta(b)); } g.setIndex(solta(new THREE.BufferAttribute(p.i, 1))); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(p.s[0], p.s[1], p.s[2]), p.s[3]); return g; };
const matOf = (m: LmPart['mat']) => (m === 'W' ? matWorld : m === 'P' ? matPlant : m === 'A' ? matActor : new THREE.MaterialLoader().parse(m as any));

/** ponto dentro da planta ou a menos de 2,5 m de um vertice/lado dela */
function nearPoly(p: [number, number][], x: number, z: number) { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - t * dx, z - az - t * dz) < 2.5) return true; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside; } return inside; }

export class World {
  root = new THREE.Group(); private chunks = new Map<string, Chunk>(); private workers: { w: Worker; busy: number }[] = []; private lmw: Worker | null = null; private queue: Chunk[] = []; private inbox: (ChunkMsg | LmMsg)[] = [];
  private lm = new Map<string, Lm>(); private field = new PropField(); private pend: Tile[] = []; private lit: Tile[] = []; private ticking = false; private stage!: Stage; radius = 1; genMs = 0;
  /** true durante a tela de carregamento: monta e envia tudo de uma vez */
  loading = false;
  /** durante o carregamento so este lugar conta: a tela de titulo tambem pede blocos a cada quadro */
  pin: { x: number; z: number } | null = null;
  constructor(public city: City, private col: Collision) { for (const info of city.landmarks) this.lm.set(info.id, { info, st: 0, wait: 0, custom: false, col: false, root: null, tiles: [], dyn: [], tick: false, res: null, free: [] }); col.skip = (x, z) => this.hasCustomCollider(x, z); this.root.add(this.field.root); }
  extras: Extra[] = [];
  async init(stage: Stage) {
    this.stage = stage; stage.luzes.postes = (x, z, r) => this.field.postes(x, z, r); stage.pre.push((cam, sun, eye, dir, fog) => this.cull(cam, sun, eye, dir, fog)); stage.canvas.addEventListener('webglcontextrestored', () => this.reset());
    const spawn = (f: (m: any) => void, bad: () => void) => { const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }); w.postMessage({ init: this.city.buf }); w.onmessage = (m) => f(m.data); w.onerror = (x) => { console.error('[worker]', x.message); bad(); }; return w; };
    for (let i = 0; i < 2; i++) { const e = { busy: 0 } as { w: Worker; busy: number }; e.w = spawn((m) => { e.busy--; this.inbox.push(m); }, () => { e.busy = Math.max(0, e.busy - 1); }); this.workers.push(e); }
    this.lmw = spawn((m) => { if (m.lm) this.inbox.push(m); else this.onTick(m); }, () => { this.lmw = null; for (const e of this.lm.values()) if (e.st === 1) { e.st = 0; e.wait = 0; } });
    await Promise.all(Object.entries(extraMods).map(async ([k, f]) => { try { const e = (await f()).install?.(this, stage); if (e) this.extras.push(e); } catch (e) { console.error('[extra]', k, e); } }));
  }
  private objs = false; /** modelos dos objetos instanciados; nenhum bloco e montado antes disso */
  async loadObjects() { await loadProps(); this.objs = true; }
  /** cria as geometrias dos objetos instanciados, uma por chamada; false quando acabou */
  prepare() { return this.field.prepare(); }
  /** modelos dos marcos na thread principal: so para o caso de o worker falhar */
  preload() { return loadLandmarks(); }
  /** true quando os blocos em volta de (x,z) e os marcos ate 520 m estao prontos */
  readyAt(x: number, z: number) { const [cx, cz] = this.city.chunkOf(x, z); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (this.valid(cx + i, cz + j) && this.chunks.get(cx + i + ',' + (cz + j))?.state !== 2) return false; for (const e of this.lm.values()) if (e.st !== 2 && Math.hypot(e.info.x - x, e.info.z - z) < 520) return false; return true; }
  private valid(cx: number, cz: number) { return cx >= 0 && cz >= 0 && cx < this.city.ncx && cz < this.city.ncz; }
  hasCustomCollider = (x: number, z: number) => { for (const { info, custom } of this.lm.values()) if (custom && Math.hypot(x - info.x, z - info.z) < Math.max(info.w, info.d) && nearPoly(info.poly, x, z)) return true; return false; };

  update(x: number, z: number, t: number, dt: number) {
    if (this.pin) ({ x, z } = this.pin);
    // marcos primeiro: o colisor proprio precisa existir antes das paredes do bloco. Enquanto o worker monta, vale a planta generica (dropLandmarks troca depois)
    const ids: string[] = [];
    for (const e of this.lm.values()) {
      const d = Math.hypot(e.info.x - x, e.info.z - z);
      if (e.st === 0 && d < 520) { if (this.lmw) { e.st = 1; e.wait = 0; this.lmw.postMessage({ lm: e.info.id }); } else this.buildHere(e); }
      else if (e.st === 1 && !this.loading && d < 150 + Math.max(e.info.w, e.info.d) / 2 && (e.wait += dt) > 1.2) this.buildHere(e); // worker atrasado e o jogador ja perto
      else if (e.st === 2 && d > 760) this.unload(e);
      if (d < 200 && e.st === 2) { if (e.tick) ids.push(e.info.id); else e.res?.update?.(t, dt); }
    }
    if (ids.length && !this.ticking && this.lmw) { this.ticking = true; this.lmw.postMessage({ tick: ids, t, dt }); }
    this.col.ensure(x, z);
    const [cx, cz] = this.city.chunkOf(x, z), R = this.radius; let novo = false;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const a = cx + i, b = cz + j, k = a + ',' + b; if (!this.valid(a, b) || this.chunks.has(k)) continue; const c: Chunk = { cx: a, cz: b, state: 0, group: new THREE.Group(), free: [], tiles: [], cells: [] }; this.chunks.set(k, c); this.queue.push(c); novo = true; }
    for (const [k, c] of this.chunks) if (Math.max(Math.abs(c.cx - cx), Math.abs(c.cz - cz)) > R + 1 && c.state !== 1) { this.dropChunk(c); this.chunks.delete(k); this.queue = this.queue.filter((q) => q !== c); }
    if (novo) this.queue.sort((a, b) => Math.hypot(a.cx - cx, a.cz - cz) - Math.hypot(b.cx - cx, b.cz - cz));
    for (const w of this.workers) while (w.busy < 2 && this.queue.length) { const c = this.queue.shift()!; c.state = 1; w.busy++; w.w.postMessage({ cx: c.cx, cz: c.cz }); }
    for (const e of this.extras) e.update?.(x, z, t, dt);
    if (this.objs) do { const d = this.inbox.shift(); if (!d) break; if ('lm' in d) this.mountLm(d); else this.mount(d); } while (this.loading); // uma coisa por quadro
  }

  // ------------------------------------------------------------ desenho
  private tile(m: THREE.Mesh, bytes: number, at: THREE.Matrix4 | null, into: Tile[]) { const b = m.geometry.boundingSphere!, c = b.center.clone(); if (at) c.applyMatrix4(at); const t: Tile = { m, c, r: b.radius, bytes, sent: false }; into.push(t); this.pend.push(t); }
  private low = new Map<number, number>(); private sea?: THREE.Object3D;
  /** ha terreno ao nivel do mar a menos de `far` m? (menor altura de cada bloco, guardada) */
  private coast(x: number, z: number, far: number) {
    const C = this.city, [a, b] = C.chunkOf(x - far, z - far), [c, d] = C.chunkOf(x + far, z + far);
    for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) { const k = i * 4096 + j; let v = this.low.get(k); if (v === undefined) { v = 1e9; for (let m = 0; m <= 24; m++) for (let n = 0; n <= 24; n++) v = Math.min(v, C.height(C.x0 + i * CHUNK + m * 8, C.z0 + j * CHUNK + n * 8)); this.low.set(k, v); } if (v < 0.8) return true; }
    return false;
  }
  /** chamado pelo Stage logo antes de desenhar */
  private cull(cam: THREE.Frustum, sun: THREE.Frustum, eye: THREE.Vector3, dir: THREE.Vector3, fog: number) {
    this.field.setLod(this.stage.lod); this.field.cull(cam, sun, eye, dir, fog, this.stage.focus);
    const see = (t: Tile) => { t.m.visible = (t.c.x - eye.x) * dir.x + (t.c.y - eye.y) * dir.y + (t.c.z - eye.z) * dir.z - t.r < fog; };
    // o plano do mar cobre a tela toda por baixo da cidade: longe da costa nao se desenha
    this.sea ??= this.stage.scene.getObjectByName('mar'); if (this.sea) this.sea.visible = this.loading || this.coast(this.stage.focus.x, this.stage.focus.z, fog + 20);
    for (const c of this.chunks.values()) c.tiles.forEach(see); for (const e of this.lm.values()) e.tiles.forEach(see);
    // envio a GPU em doses: a malha nova e desenhada uma vez fora da tela, longe do jogador, para nao pesar quando entrar em quadro
    for (const t of this.lit) t.m.frustumCulled = true; this.lit.length = 0; let left = this.loading ? Infinity : 700e3;
    while (this.pend.length && left > 0) { const t = this.pend.shift()!; if (t.sent || !t.m.parent) continue; t.sent = true; left -= t.bytes; t.m.visible = true; t.m.frustumCulled = false; this.lit.push(t); }
  }
  private dropChunk(c: Chunk) { this.root.remove(c.group); c.group.clear(); c.free.forEach((f) => f()); this.field.remove(c.cells); c.tiles = []; c.cells = []; }
  /** placa de video reiniciada: refaz tudo a partir dos workers (as copias em RAM foram soltas) */
  reset() { for (const c of this.chunks.values()) if (c.state === 2) this.dropChunk(c); for (const [k, c] of this.chunks) if (c.state === 2) this.chunks.delete(k); for (const e of this.lm.values()) if (e.st === 2) this.unload(e); this.pend = []; this.lit = []; }

  // ------------------------------------------------------------ marcos
  private onTick(m: TickMsg) { this.ticking = false; for (const q of m.tick) { const e = this.lm.get(q.id); if (!e || e.st !== 2 || !e.tick) continue; e.dyn.forEach((d, i) => { d.o.matrix.fromArray(q.m[i]); d.o.matrixWorldNeedsUpdate = true; const p = q.p[i]; if (p && d.soft) { d.soft.array.set(p); d.soft.needsUpdate = true; } }); } }
  private unload(e: Lm) { if (e.root) this.root.remove(e.root); e.free.forEach((f) => f()); e.res?.group.traverse((o: any) => o.geometry?.dispose?.()); e.root = null; e.res = null; e.tiles = []; e.dyn = []; e.free = []; e.tick = false; e.st = 0; this.lmw?.postMessage({ drop: e.info.id }); }
  /** paredes e circulos do marco: uma vez so por partida */
  private colliders(e: Lm, segs: LandmarkResult['segs'], circles?: number[]) {
    if (e.col) return; e.col = true; const { info } = e, ca = Math.cos(info.ang), sa = Math.sin(info.ang), wx = (lx: number, lz: number) => info.x + lx * ca - lz * sa, wz = (lx: number, lz: number) => info.z + lx * sa + lz * ca; e.custom = segs !== undefined && segs !== 'poly';
    if (segs && segs !== 'poly') { this.col.dropLandmarks(); for (let i = 0; i < segs.length; i += 4) this.col.addSeg(wx(segs[i], segs[i + 1]), wz(segs[i], segs[i + 1]), wx(segs[i + 2], segs[i + 3]), wz(segs[i + 2], segs[i + 3])); }
    if (circles) for (let i = 0; i < circles.length; i += 3) this.col.addCircle(wx(circles[i], circles[i + 1]), wz(circles[i], circles[i + 1]), circles[i + 2]);
    if ((segs && segs !== 'poly') || circles?.length) this.col.version++;
  }
  private place(e: Lm, g: THREE.Object3D) { const { info } = e; g.position.set(info.x, info.y, info.z); g.rotation.y = -info.ang; g.updateMatrix(); this.root.add(g); g.updateMatrixWorld(true); e.root = g; e.st = 2; }
  private mountLm(d: LmMsg) {
    const e = this.lm.get(d.lm)!; if (e.st !== 1) return; if (!d.ok) { this.buildHere(e); return; }
    const g = new THREE.Group(), later: [THREE.Mesh, number][] = []; g.name = d.lm;
    const parts = (L: LmPart[], to: THREE.Object3D, still: boolean) => { for (const p of L) { const m = matOf(p.mat); if (typeof p.mat === 'object') { m.userData.shared = true; e.free.push(() => m.dispose()); } for (const q of p.ps) { const geo = pieceGeo(q, !still), o = new THREE.Mesh(geo, m); o.castShadow = p.cast; o.receiveShadow = p.recv; o.renderOrder = p.order; o.matrixAutoUpdate = false; to.add(o); e.free.push(() => geo.dispose()); if (still) later.push([o, q.bytes]); } } };
    parts(d.parts, g, true);
    for (const y of d.dyn) { const o = new THREE.Group(); o.matrixAutoUpdate = false; o.matrix.fromArray(y.m); parts(y.parts, o, false); g.add(o); let soft: THREE.BufferAttribute | null = null; if (y.soft) { const m = o.children[0] as THREE.Mesh; m.frustumCulled = false; soft = m.geometry.attributes.position as THREE.BufferAttribute; soft.setUsage(THREE.DynamicDrawUsage); } e.dyn.push({ o, soft }); }
    e.tick = d.tick; this.place(e, g); for (const [o, b] of later) this.tile(o, b, g.matrixWorld, e.tiles); this.colliders(e, d.segs, d.circles);
  }
  /** caminho de reserva, na thread principal */
  private buildHere(e: Lm) {
    const { info } = e, ca = Math.cos(info.ang), sa = Math.sin(info.ang), f = LANDMARKS[info.id]; let res: LandmarkResult | null = null; this.lmw?.postMessage({ drop: info.id });
    try { res = f ? f(info, (lx, lz) => this.city.height(info.x + lx * ca - lz * sa, info.z + lx * sa + lz * ca) - info.y) : null; } catch (err) { console.error('[marco ' + info.id + ']', err); }
    if (res) { e.res = res; this.place(e, res.group); this.colliders(e, res.segs, res.circles); return; }
    if (!f && !Object.keys(LANDMARKS).length) { e.wait = 0; void loadLandmarks(); return; } // modelos ainda chegando: tenta de novo; a planta generica ja segura o jogador
    const sh = new THREE.Shape(info.poly.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ExtrudeGeometry(sh, { depth: 10, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.7), 3)); const mt = new Float32Array(n * 4); for (let i = 0; i < n; i++) mt[i * 4] = 0.9; g.setAttribute('mat', new THREE.BufferAttribute(mt, 4));
    const m = new THREE.Mesh(g, matWorld); m.position.y = info.y; m.castShadow = m.receiveShadow = true; this.root.add(m); e.root = m; e.free.push(() => g.dispose()); e.st = 2;
  }

  // ------------------------------------------------------------ blocos
  private mounted = new Set<string>();
  private mount(d: ChunkMsg) {
    const k = d.cx + ',' + d.cz, c = this.chunks.get(k); if (!c || c.state !== 1) return; c.state = 2; this.genMs = d.ms;
    const x0 = this.city.x0 + d.cx * CHUNK, z0 = this.city.z0 + d.cz * CHUNK, g = c.group;
    const tex = new THREE.DataTexture(d.splat as any, d.splatN, d.splatN, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const bytes = d.splat.byteLength + Object.values(d.terrain).reduce((s, a) => s + a.byteLength, 0), gm = groundMaterial(tex, x0, z0, CHUNK), tg = toGeo(d.terrain), ground = new THREE.Mesh(tg, gm); ground.receiveShadow = true; ground.name = 'chao'; g.add(ground); this.tile(ground, bytes, null, c.tiles); c.free.push(() => { tex.dispose(); gm.dispose(); tg.dispose(); });
    for (const p of d.blds) { const bg = pieceGeo(p), b = new THREE.Mesh(bg, buildingMaterial); b.castShadow = b.receiveShadow = true; b.name = 'predios'; g.add(b); this.tile(b, p.bytes, null, c.tiles); c.free.push(() => bg.dispose()); }
    c.cells = this.field.add(d.cells);
    if (!this.mounted.has(k)) { this.mounted.add(k); const C = d.colliders; for (let i = 0; i < C.length; i += 3) this.col.addCircle(C[i], C[i + 1], C[i + 2]); if (C.length) this.col.version++; }
    g.traverse((o) => { o.matrixAutoUpdate = false; }); this.root.add(g);
  }
}
