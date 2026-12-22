/** Efeitos visuais. A API publica desta classe e o contrato usado por habilidades, mobs e chefes.
 *  Por dentro: ~11 malhas instanciadas fixas (glsl.ts, pools.ts); um disparo so escreve numeros num buffer, a GPU anima. */
import * as THREE from 'three';
import type { Actor, Shape } from '../core/types';
import type { Stage } from '../render/stage';
import { matActor, matPlant, matWorld } from '../render/materials';
import { FXU, HeightWindow, Particles, Pool, Trails, fxMat, grid, quad, type Slot } from './pools';
import * as G from './glsl';
/** `spread`: com `yaw` = abertura do leque em rad (padrao 1.1); sem `yaw` = raio em metros onde as particulas nascem. `delay` atrasa o nascimento. Padroes de grav/drag/size dependem de `kind`. */
export interface BurstOpts { x: number; y: number; z: number; color: number; color2?: number; n?: number; speed?: number; up?: number; size?: number; life?: number; grav?: number; drag?: number; spread?: number; yaw?: number; delay?: number; /** 'spark' risco | 'glow' bola | 'smoke' fumaca (nao aditiva) | 'ember' brasa subindo | 'leaf' | 'rock' */ kind?: 'spark' | 'glow' | 'smoke' | 'ember' | 'leaf' | 'rock' }
/** `dir` 1 varre da direita para a esquerda do personagem, -1 o contrario. `width` = fracao do raio ocupada pelo fio. */
export interface SlashOpts { x: number; y: number; z: number; yaw: number; r: number; arc: number; color: number; dur?: number; tilt?: number; dir?: 1 | -1; width?: number; delay?: number }
type P3 = { x: number; y: number; z: number };
interface Live { t: number; dur: number; up(k: number, dt: number): void; end(): void }
interface Orb { o: THREE.Object3D; r: number; col: Float32Array; seed: number; seen: boolean; out: number; dead: boolean }
const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }
const C1 = new Float32Array(3), C2 = new Float32Array(3), V = new THREE.Vector3(), R = Math.random;
/** cor de luz: satura um pouco e normaliza o brilho (cores escuras continuam um tanto mais fracas) */
function lit(hex: number, o: Float32Array, gain = 1.15) { let r = LIN[(hex >> 16) & 255], g = LIN[(hex >> 8) & 255], b = LIN[hex & 255]; const m = Math.max(r, g, b, 1e-3), s = (gain * m ** 0.28) / m, l = (r + g + b) / 3, k = 1.22; r = Math.max(0, l + (r - l) * k); g = Math.max(0, l + (g - l) * k); b = Math.max(0, l + (b - l) * k); o[0] = r * s; o[1] = g * s; o[2] = b * s; return o; }
/** cor de materia (fumaca, pedra, folha) */
function raw(hex: number, o: Float32Array, m = 1.5) { o[0] = LIN[(hex >> 16) & 255] * m; o[1] = LIN[(hex >> 8) & 255] * m; o[2] = LIN[hex & 255] * m; return o; }
const KIND = { spark: 0, glow: 1, smoke: 2, ember: 3, leaf: 4, rock: 5 } as const, STAR = 6, SHOCK = 7, PLUS = 8;
/** padroes por tipo: tamanho, gravidade, arrasto */
const DEF = { spark: [0.22, 9, 3], glow: [0.35, 1, 3], smoke: [0.8, -0.5, 2.4], ember: [0.16, -1.2, 1.1], leaf: [0.24, 2.2, 1.6], rock: [0.2, 15, 0.3] } as const;
const DECAL = { scorch: 0, ice: 1, crack: 2, rune: 3, blood: 4, poison: 5, water: 6 } as const;
const DCOL = { scorch: 0xff7a22, ice: 0x55bff2, crack: 0xff8a2a, rune: 0x46d5ff, blood: 0x6e0a10, poison: 0x62c41c, water: 0x2f86b8 } as const;

export class Fx {
  group = new THREE.Group(); shakeMul = 1; private live: Live[] = []; private now = 0; private hw: HeightWindow; private ground = (x: number, z: number) => Math.max(0.03, this.height(x, z));
  private decals: Pool; private signals: Pool; private pillars: Pool; private slashes: Pool; private beams: Pool; private orbP: Pool; private norm: Particles; private add_: Particles; private trails: Trails; private orbs: Orb[] = []; private teles = new Set<Slot>();
  private lamps: { l: THREE.PointLight; t: number; dur: number; i: number }[] = []; private wall: THREE.Mesh; private wu = { uAr: { value: new THREE.Vector4() }, uH: { value: 2.5 }, uOn: { value: 0 }, uC: { value: new THREE.Vector3() } }; private wallOn = false; private warmed = false;
  constructor(private stage: Stage, private height: (x: number, z: number) => number) {
    this.group.name = 'fx'; this.hw = new HeightWindow(height); const f = grid(22, 22, -1, 1, -1, 1), gu = (a: number, b: number) => ({ uLift: { value: new THREE.Vector2(a, b) } });
    this.decals = new Pool(f, ['aPos', 'aDim', 'aTime', 'aCol'], 72, fxMat(G.GROUND_V, G.DECAL_F, gu(0.04, 0.22)), 10); this.signals = new Pool(f, ['aPos', 'aDim', 'aTime', 'aCol'], 96, fxMat(G.GROUND_V, G.SIGNAL_F, gu(0.07, 0.3)), 11);
    this.norm = new Particles(2048, fxMat(G.PART_V, G.PART_F), 13); this.pillars = new Pool(grid(28, 5, 0, 1, 0, 1), ['aPos', 'aDim', 'aTime', 'aCol'], 40, fxMat(G.PILLAR_V, G.PILLAR_F), 14); this.slashes = new Pool(grid(44, 4, 0, 1, 0, 1), ['aPos', 'aDim', 'aTime', 'aCol'], 40, fxMat(G.SLASH_V, G.SLASH_F), 15);
    const b = grid(1, 1, -1, 1, 0, 1); this.beams = new Pool(b, ['aA', 'aB', 'aTime', 'aCol'], 900, fxMat(G.BEAM_V, G.BEAM_F), 16); this.trails = new Trails(40, fxMat(G.TRAIL_V, G.TRAIL_F), 17); this.orbP = new Pool(quad(), ['aPos', 'aCol'], 64, fxMat(G.ORB_V, G.ORB_F), 18); this.add_ = new Particles(4096, fxMat(G.PART_V, G.PART_F), 19);
    this.wall = new THREE.Mesh(this.wallGeo(), fxMat(G.ARENA_V, G.ARENA_F, this.wu)); this.wall.frustumCulled = false; this.wall.matrixAutoUpdate = false; this.wall.renderOrder = 12; this.wall.visible = false; this.wall.raycast = () => {};
    this.group.add(...[this.decals, this.signals, this.norm, this.pillars, this.slashes, this.beams, this.trails, this.orbP, this.add_].map((p) => p.mesh), this.wall);
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffffff, 0, 12, 2); this.lamps.push({ l, t: 1, dur: 1, i: 0 }); this.group.add(l); }
    stage.scene.add(this.group); if (stage.renderer && stage.camera) this.show(true); // visivel so ate warm(): o pedido de compilacao em render/warm.ts percorre a cena
  }
  private wallGeo() { const g = grid(168, 5, 0, 1, 0, 1), a = g.attributes.position as THREE.BufferAttribute, ys = [-1, 0, 0.0001, 0.35, 0.7, 1]; for (let i = 0; i < a.count; i++) a.setY(i, ys[Math.floor(i / 169)]); return g; }
  private show(on: boolean) { for (const c of this.group.children) if ((c as THREE.Mesh).isMesh) c.visible = on; }
  /** desenha cada efeito uma vez num alvo minusculo, com os shaders ja compilados em paralelo (render/warm.ts). Chamado no fim do carregamento; repetir nao custa nada. */
  warm(renderer: THREE.WebGLRenderer, camera: THREE.Camera) {
    if (this.warmed) return; this.warmed = true; const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), old = renderer.getRenderTarget(), M = this.group.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh), pools = [this.decals, this.signals, this.pillars, this.slashes, this.beams, this.orbP]; for (const m of M) m.visible = true; for (const p of pools) p.geo.instanceCount = 1; const tg = this.trails.mesh.geometry; tg.setDrawRange(0, 6);
    const sh = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.render(this.group as unknown as THREE.Scene, camera); renderer.setRenderTarget(old); renderer.shadowMap.enabled = sh; rt.dispose(); for (const m of M) m.visible = false; for (const p of pools) p.geo.instanceCount = 0; tg.setDrawRange(0, 0);
  }

  // ------------------------------------------------------------ escrita nas reservas
  private sig(pool: Pool, kind: number, x: number, z: number, yaw: number, hx: number, hy: number, p0: number, p1: number, dur: number, c: Float32Array, o: { delay?: number; tail?: number; slot?: Slot; seed?: number } = {}) {
    const t = this.now + (o.delay ?? 0), i = pool.add(t + dur + (o.tail ?? 0), o.slot ?? null), d = pool.data; d[i] = x; d[i + 1] = this.ground(x, z); d[i + 2] = z; d[i + 3] = yaw; d[i + 4] = hx; d[i + 5] = hy; d[i + 6] = p0; d[i + 7] = p1; d[i + 8] = t; d[i + 9] = dur; d[i + 10] = kind; d[i + 11] = o.seed ?? R(); d[i + 12] = c[0]; d[i + 13] = c[1]; d[i + 14] = c[2]; d[i + 15] = 1;
  }
  private seg(kind: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, dur: number, c: Float32Array, delay = 0, k = 1) { const t = this.now + delay, i = this.beams.add(t + dur), d = this.beams.data; d[i] = ax; d[i + 1] = ay; d[i + 2] = az; d[i + 3] = w; d[i + 4] = bx; d[i + 5] = by; d[i + 6] = bz; d[i + 7] = kind; d[i + 8] = t; d[i + 9] = dur; d[i + 10] = R(); d[i + 11] = k; d[i + 12] = c[0]; d[i + 13] = c[1]; d[i + 14] = c[2]; d[i + 15] = 1; }
  private col(kind: number, x: number, z: number, r: number, h: number, dur: number, c: Float32Array, delay = 0, slot: Slot | null = null) { const t = this.now + delay, i = this.pillars.add(t + dur, slot), d = this.pillars.data; d[i] = x; d[i + 1] = this.ground(x, z); d[i + 2] = z; d[i + 3] = r; d[i + 4] = h; d[i + 5] = kind; d[i + 6] = 0; d[i + 7] = 0; d[i + 8] = t; d[i + 9] = dur; d[i + 10] = R(); d[i + 11] = 0; d[i + 12] = c[0]; d[i + 13] = c[1]; d[i + 14] = c[2]; d[i + 15] = 1; }
  private emit(pool: Particles, kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, grav: number, drag: number, a: Float32Array, b: Float32Array, delay = 0) {
    const t = this.now + delay, i = pool.next(t + life), d = pool.data; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = t; d[i + 4] = vx; d[i + 5] = vy; d[i + 6] = vz; d[i + 7] = life; d[i + 8] = a[0]; d[i + 9] = a[1]; d[i + 10] = a[2]; d[i + 11] = size; d[i + 12] = b[0]; d[i + 13] = b[1]; d[i + 14] = b[2]; d[i + 15] = kind; d[i + 16] = grav; d[i + 17] = drag; d[i + 18] = R(); d[i + 19] = kind === 0 || kind === 5 || kind === 4 ? 1 : 0;
  }
  private star(x: number, y: number, z: number, color: number, size: number, life: number, delay = 0) { lit(color, C1); this.emit(this.add_, STAR, x, y, z, 0, 0, 0, life, size, 0, 0, C1, C1, delay); }
  private shock(x: number, y: number, z: number, color: number, size: number, life: number, delay = 0) { lit(color, C1); this.emit(this.add_, SHOCK, x, y, z, 0, 0, 0, life, size, 0, 0, C1, C1, delay); }

  // ------------------------------------------------------------ API publica
  /** aviso de area no chao, enchendo ate `dur`. Devolve controle para cancelar. */
  telegraph(s: Shape, dur: number, color = 0xff3b22): { cancel(): void } {
    const slot: Slot = { i: -1 }, m = 0.45, o = { tail: 0.2, slot }; lit(color, C1, 1.25);
    if (s.kind === 'rect') this.sig(this.signals, 2, s.x + (Math.sin(s.yaw) * s.len) / 2, s.z + (Math.cos(s.yaw) * s.len) / 2, s.yaw, s.wid / 2 + m, s.len / 2 + m, s.len, s.wid, dur, C1, o);
    else this.sig(this.signals, s.kind === 'circle' ? 0 : s.kind === 'cone' ? 1 : 3, s.x, s.z, s.kind === 'cone' ? s.yaw : 0, s.r + m, s.r + m, s.r, s.kind === 'cone' ? Math.min(s.angle / 2, 3.2) : s.kind === 'ring' ? s.r0 : 0, dur, C1, o);
    this.teles.add(slot); return { cancel: () => { this.signals.kill(slot); this.signals.flush(this.now); this.teles.delete(slot); } };
  }
  clearTelegraphs() { for (const s of this.teles) this.signals.kill(s); this.teles.clear(); this.signals.flush(this.now); }
  burst(o: BurstOpts) {
    const kind = o.kind ?? 'glow', D = DEF[kind], k = KIND[kind], mat = k === 2 || k === 4 || k === 5, pool = mat ? this.norm : this.add_, n = Math.min(o.n ?? 12, 400), sp = o.speed ?? 5, up = o.up ?? 3, size = o.size ?? D[0], life = o.life ?? 0.5, gv = o.grav ?? D[1], dr = o.drag ?? D[2], fan = o.yaw !== undefined, sr = o.spread ?? (fan ? 1.1 : 0);
    if (mat) { raw(o.color, C1); if (o.color2 !== undefined) raw(o.color2, C2); else { const q = k === 2 ? 0.8 : 1; C2[0] = C1[0] * q; C2[1] = C1[1] * q; C2[2] = C1[2] * q; } } else { lit(o.color, C1, 1.3); if (o.color2 !== undefined) lit(o.color2, C2, 1.2); else { const m = Math.max(C1[0], C1[1], C1[2]); for (let i = 0; i < 3; i++) C2[i] = (C1[i] * C1[i]) / m * 0.9; } }
    for (let i = 0; i < n; i++) {
      const a = fan ? o.yaw! + (R() - 0.5) * sr : R() * 6.2832, s = sp * (0.35 + R() * 0.65), sx = Math.sin(a), sz = Math.cos(a), q = fan ? 0.05 : sr ? Math.sqrt(R()) * sr : size * 0.3, b = fan || !sr ? a : R() * 6.2832;
      this.emit(pool, k, o.x + Math.sin(b) * q, o.y + (R() - 0.5) * size * 0.5, o.z + Math.cos(b) * q, sx * s, up * (0.15 + R() * 0.85), sz * s, life * (0.6 + R() * 0.45), size * (0.65 + R() * 0.7), gv, dr, C1, C2, (o.delay ?? 0) + R() * Math.min(0.05, life * 0.08));
    }
  }
  /** anel de choque no chao, expandindo ate r */
  ring(x: number, z: number, r: number, color: number, dur = 0.4, width = 0.18) { this.sig(this.signals, 4, x, z, R() * 6.28, r * 1.14, r * 1.14, r, width, dur, lit(color, C1)); }
  /** arco de lamina */
  slash(o: SlashOpts) { const t = this.now + (o.delay ?? 0), dur = o.dur ?? 0.2, i = this.slashes.add(t + dur * 1.5 + 0.02, null), d = this.slashes.data, dir = o.dir ?? 1; lit(o.color, C1, 1.25); d[i] = o.x; d[i + 1] = o.y; d[i + 2] = o.z; d[i + 3] = o.yaw; d[i + 4] = o.r; d[i + 5] = o.arc; d[i + 6] = o.tilt ?? 0.12 * dir; d[i + 7] = o.width ?? 0.3; d[i + 8] = t; d[i + 9] = dur; d[i + 10] = dir; d[i + 11] = R(); d[i + 12] = C1[0]; d[i + 13] = C1[1]; d[i + 14] = C1[2]; d[i + 15] = o.arc * o.r; }
  beam(a: P3, b: P3, color: number, width = 0.3, dur = 0.25) { this.seg(0, a.x, a.y, a.z, b.x, b.y, b.z, width, dur, lit(color, C1)); }
  /** raio ramificado, redesenhado 3 vezes ao longo de `dur` */
  lightning(a: P3, b: P3, color = 0x9fd0ff, dur = 0.18) {
    lit(color, C1, 1.3); const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1, n = Math.max(5, Math.min(16, Math.round(L * 1.7))), w = 0.055 + Math.min(0.05, L * 0.004), amp = Math.min(0.9, 0.09 * L + 0.1), cut = [0, 0.36, 0.66, 1.15];
    for (let f = 0; f < 3; f++) { const t0 = cut[f] * dur, T = (cut[f + 1] - cut[f]) * dur + 0.03, pw = 1 - f * 0.2; let px = a.x, py = a.y, pz = a.z;
      for (let i = 1; i <= n; i++) { const k = i / n, e = i === n ? 0 : Math.sin(k * 3.1416) * 0.7 + 0.3, x = a.x + dx * k + (R() - 0.5) * 2 * amp * e, y = a.y + dy * k + (R() - 0.5) * 2 * amp * e, z = a.z + dz * k + (R() - 0.5) * 2 * amp * e; this.seg(1, px, py, pz, x, y, z, w, T, C1, t0, pw);
        if (i < n && R() < 0.38) { let qx = x, qy = y, qz = z, ux = dx / L + (R() - 0.5) * 1.9, uy = dy / L + (R() - 0.5) * 1.5, uz = dz / L + (R() - 0.5) * 1.9; const m = 2 + (R() * 3 | 0), l = (L / n) * 0.8; for (let j = 0; j < m; j++) { const ex = qx + ux * l + (R() - 0.5) * l * 0.8, ey = qy + uy * l + (R() - 0.5) * l * 0.8, ez = qz + uz * l + (R() - 0.5) * l * 0.8; this.seg(1, qx, qy, qz, ex, ey, ez, w * (0.6 - j * 0.1), T, C1, t0, pw * 0.75); qx = ex; qy = ey; qz = ez; } } px = x; py = y; pz = z; } }
    this.emit(this.add_, STAR, b.x, b.y, b.z, 0, 0, 0, dur + 0.05, 1.5, 0, 0, C1, C1);
  }
  /** coluna de luz/fogo vertical */
  pillar(x: number, z: number, r: number, h: number, color: number, dur = 0.6) { lit(color, C1, 1.2); this.col(0, x, z, r * 1.5 + 0.1, h, dur, C1); this.sig(this.signals, 6, x, z, 0, r * 3.4 + 0.6, r * 3.4 + 0.6, r * 3.4 + 0.6, 0, dur, C1); const n = Math.min(14, 4 + Math.round(h * 0.6)), y = this.ground(x, z); C2.set(C1); for (let i = 0; i < n; i++) { const a = R() * 6.28, q = r * (0.7 + R() * 0.8); this.emit(this.add_, 3, x + Math.sin(a) * q, y + R() * 0.6, z + Math.cos(a) * q, Math.sin(a) * 0.5, h * (0.35 + R() * 0.7), Math.cos(a) * 0.5, dur * (0.7 + R() * 0.7), 0.12 + R() * 0.12, 0, 1.2, C1, C2, R() * dur * 0.35); } }
  /** marca temporaria no chao: queimado, gelo, rachadura, runa... `color`: brasas (scorch), brilho interno (crack) ou a propria marca */
  decal(kind: 'scorch' | 'ice' | 'crack' | 'rune' | 'blood' | 'poison' | 'water', x: number, z: number, r: number, dur = 3, color?: number) { const k = DECAL[kind], c = color ?? DCOL[kind]; if (kind === 'blood') raw(c, C1, 1.1); else lit(c, C1, kind === 'water' ? 0.6 : kind === 'poison' ? 0.5 : kind === 'ice' ? 0.8 : 1.1); this.sig(this.decals, k, x, z, kind === 'rune' ? 0 : R() * 6.28, r * 1.06, r * 1.06, r, 0, dur, C1); }
  /** luz pontual breve (use pouco: 4 lampadas fixas; a mais fraca e reaproveitada) */
  light(x: number, y: number, z: number, color: number, intensity = 30, dur = 0.25, dist = 12) { let b = this.lamps[0]; for (const l of this.lamps) if (l.l.intensity < b.l.intensity) b = l; if (b.l.intensity > intensity) return; lit(color, C1, 1); b.l.color.setRGB(C1[0], C1[1], C1[2]); b.l.position.set(x, y, z); b.l.distance = dist; b.t = 0; b.dur = dur; b.i = intensity; b.l.intensity = intensity; }
  shake(v: number) { this.stage.shake(v * this.shakeMul); }
  punch(v = 0.5) { this.stage.punch(v * this.shakeMul); }
  /** brilho generico para projeteis: devolve um objeto novo (um ponto vazio; o desenho sai da reserva, sem draw call proprio). Pode ser posto em qualquer pai; respeita escala e `visible`. O jogo o solta com release() */
  orb(color: number, r = 0.25, trail = true): THREE.Object3D {
    const o = new THREE.Object3D(), q: Orb = { o, r, col: lit(color, new Float32Array(3), 1.25), seed: R(), seen: false, out: 0, dead: false }; o.userData.orb = q; this.orbs.push(q);
    if (trail) this.trails.start((p) => { if (q.dead) return false; if (!o.parent) { return !q.seen ? (p.set(0, -50, 0), true) : false; } o.getWorldPosition(p); return true; }, q.col, r * 1.05, 0.26); return o;
  }
  /** qualquer malha usada como projetil/objeto de efeito */
  release(o: THREE.Object3D) { o.removeFromParent(); o.traverse((q) => { const b = q.userData.orb as Orb | undefined; if (b) b.dead = true; }); if (o.userData.pooled) return; o.traverse((q: any) => { if (q.isMesh && !q.userData.shared) q.geometry?.dispose?.(); }); }
  /** anima um objeto qualquer por `dur`; `up(k 0..1, dt)`; remove no fim */
  object(o: THREE.Object3D, dur: number, up: (k: number, dt: number) => void) {
    // material nao e descartado: soltar o ultimo uso apagaria o programa e o proximo golpe travaria compilando de novo
    this.group.add(o); this.live.push({ t: 0, dur, up, end: () => { o.removeFromParent(); o.traverse((q: any) => { const b = q.userData.orb as Orb | undefined; if (b) b.dead = true; if (!q.geometry || q.userData.shared || o.userData.pooled) return; q.geometry.dispose?.(); const m = q.material; if (m && !Array.isArray(m) && m !== matActor && m !== matWorld && m !== matPlant && !m.userData.shared && m.map) m.map.dispose(); }); } }); up(0, 0);
  }
  /** rastro seguindo um ponto por `dur` */
  trail(point: (out: THREE.Vector3) => void, color: number, dur: number, width = 0.3) { const end = this.now + dur; this.trails.start((o) => { if (this.now >= end) return false; point(o); return true; }, lit(color, C1, 1.25), width * 0.5, Math.min(0.3, 0.12 + dur * 0.3)); }

  // ---- atalhos usados pelo nucleo
  impact(x: number, y: number, z: number, color: number, crit: boolean, yaw = 0) {
    const s = Math.sin(yaw) * 0.2, c = Math.cos(yaw) * 0.2; this.star(x + s, y, z + c, color, crit ? 3.4 : 1.9, crit ? 0.24 : 0.16); lit(color, C1, 1.4); lit(crit ? 0xff8a1e : color, C2); const n = crit ? 20 : 9;
    for (let i = 0; i < n; i++) { const a = yaw + (R() - 0.5) * (crit ? 2.2 : 1.5), v = (crit ? 15 : 10) * (0.35 + R() * 0.65); this.emit(this.add_, 0, x, y, z, Math.sin(a) * v, (R() - 0.25) * (crit ? 8 : 5), Math.cos(a) * v, (crit ? 0.42 : 0.28) * (0.6 + R() * 0.6), crit ? 0.3 : 0.2, 14, 3.4, C1, C2); }
    if (crit) { this.shock(x, y, z, color, 3, 0.26); for (let i = 0; i < 6; i++) { const a = yaw + (R() - 0.5) * 3; this.emit(this.add_, 3, x, y, z, Math.sin(a) * 4, 2 + R() * 3, Math.cos(a) * 4, 0.6 + R() * 0.3, 0.14, 4, 2, C1, C2); } }
  }
  dash(a: Actor, dx: number, dz: number) {
    const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, y = a.y + (a.lift || 0), h = (a.model?.height ?? 1.8) * 1.05; lit(0x8fdcff, C1, 0.9); for (let i = 0; i < 3; i++) { const q = i * 1.15; this.seg(4, a.x + ux * q, y, a.z + uz * q, a.x + ux * q, y + h, a.z + uz * q, h * 0.3, 0.26 + i * 0.05, C1, i * 0.045); }
    lit(0xcfeaff, C1, 0.8); for (let i = 0; i < 9; i++) { const s = (R() - 0.5) * 1.7, f = -0.8 + R() * 1.6, l = 2.6 + R() * 2.4, x = a.x - uz * s + ux * f, z = a.z + ux * s + uz * f, yy = y + 0.25 + R() * 1.4; this.seg(2, x, yy, z, x + ux * l, yy + 0.1, z + uz * l, 0.045 + R() * 0.05, 0.24 + R() * 0.14, C1, R() * 0.08); }
    this.burst({ x: a.x, y: y + 0.25, z: a.z, color: 0xb9ab97, n: 9, speed: 3.2, up: 0.8, size: 0.75, life: 0.5, yaw: Math.atan2(-ux, -uz), spread: 1.8, kind: 'smoke' });
  }
  heal(a: Actor) {
    lit(0x4dff7a, C1); this.sig(this.signals, 7, a.x, a.z, 0, 1.9, 1.9, 1.9, 0, 1.1, C1); this.col(2, a.x, a.z, 0.9, 2.6, 1, C1); lit(0x4dff7a, C1, 1.3); lit(0xc8ff7a, C2); const y = a.y + (a.lift || 0);
    for (let i = 0; i < 22; i++) { const q = R() * 6.28, r = 0.35 + R() * 0.9, p = i < 8; this.emit(this.add_, p ? PLUS : 3, a.x + Math.sin(q) * r, y + 0.2 + R() * 0.6, a.z + Math.cos(q) * r, 0, 1.6 + R() * 2.2, 0, 0.8 + R() * 0.5, p ? 0.34 : 0.17, -0.5, 0.8, C1, C2, R() * 0.45); }
  }
  levelup(a: Actor) {
    const g = 0xffb52e, x = a.x, z = a.z, y = this.ground(x, z); lit(g, C1, 1.2); this.col(0, x, z, 1.15, 15, 1.5, C1); this.col(2, x, z, 1.25, 5, 1.9, C1, 0.1); this.col(2, x, z, 1.9, 3.4, 1.7, C1, 0.3); this.sig(this.decals, 3, x, z, 0, 3.6, 3.6, 3.4, 0, 2.6, C1); this.sig(this.signals, 6, x, z, 0, 6, 6, 6, 0, 1.3, C1); for (let i = 0; i < 3; i++) this.sig(this.signals, 4, x, z, i, 8.6 - i, 8.6 - i, 7.5 - i, 0.12, 0.8, C1, { delay: i * 0.22 });
    this.star(x, y + 1.6, z, g, 5, 0.45); this.star(x, y + 1.6, z, 0xffc24a, 4, 0.5, 0.45); this.burst({ x, y: y + 0.3, z, color: 0xffe08a, color2: 0xff8a1e, n: 46, speed: 1.6, up: 9, size: 0.2, life: 1.7, grav: -0.5, drag: 1.4, spread: 1.9, kind: 'ember' }); this.burst({ x, y: y + 1.2, z, color: 0xffd05a, color2: 0xff7a1e, n: 34, speed: 11, up: 7, size: 0.24, life: 0.7, kind: 'spark' }); this.light(x, y + 2.5, z, g, 45, 1.4, 18);
  }
  counterGlow(a: Actor, dur: number) {
    lit(0x12a0ff, C1, 1.2); const r = a.r + 2.1, h = (a.model?.height ?? 2.4) * 0.95, s1: Slot = { i: -1 }, s2: Slot = { i: -1 }; this.sig(this.signals, 5, a.x, a.z, 0, r * 1.06, r * 1.06, r, 0, dur, C1, { slot: s1 }); this.col(1, a.x, a.z, a.r + 0.55, h, dur, C1, 0, s2); this.star(a.x, a.y + h * 0.6, a.z, 0x3f9bff, 5.5, 0.35); let acc = 0;
    this.live.push({ t: 0, dur, end: () => {}, up: (_k, dt) => {
      if (a.dead) { this.signals.kill(s1); this.pillars.kill(s2); return; } const y = this.ground(a.x, a.z); for (const [p, s] of [[this.signals, s1], [this.pillars, s2]] as const) if (s.i >= 0) { const i = s.i * p.stride; p.data[i] = a.x; p.data[i + 1] = y; p.data[i + 2] = a.z; p.touch(); }
      acc += dt * 46; lit(0x4fa8ff, C1, 1.4); while (acc > 1) { acc--; const q = R() * 6.28, d = a.r + 2.4 + R(), t = 0.42; this.emit(this.add_, 0, a.x + Math.sin(q) * d, a.y + 0.2 + R() * h, a.z + Math.cos(q) * d, -Math.sin(q) * (d / t) * 0.85, 0.6, -Math.cos(q) * (d / t) * 0.85, t, 0.2, 0, 0.1, C1, C1); }
    } });
  }
  counter(a: Actor) {
    const x = a.x, z = a.z, y = a.y + (a.model?.height ?? 2.4) * 0.5, B = 0x14a0ff; this.star(x, y, z, 0x3aa0ff, 6.5, 0.4); this.shock(x, y, z, B, 9, 0.42); this.shock(x, y, z, 0x4fb0ff, 5.5, 0.3, 0.06); this.ring(x, z, 8, B, 0.6, 0.2); this.ring(x, z, 5, 0x4fb0ff, 0.4, 0.12);
    this.burst({ x, y, z, color: 0x8fd0ff, color2: 0x1f5cff, n: 54, speed: 19, up: 9, size: 0.34, life: 0.7, grav: 10, kind: 'spark' }); this.burst({ x, y, z, color: 0x9fdcff, color2: 0x2a6cff, n: 24, speed: 5, up: 5, size: 0.18, life: 1.1, grav: 1, kind: 'ember' }); for (let i = 0; i < 5; i++) { const q = i * 1.257 + R(); V.set(x + Math.sin(q) * 4.5, 0, z + Math.cos(q) * 4.5); this.lightning({ x, y, z }, { x: V.x, y: this.ground(V.x, V.z) + 0.1, z: V.z }, 0x6fb8ff, 0.26); }
    this.light(x, y + 1, z, B, 120, 0.5, 20); this.shake(0.7); this.punch(1);
  }
  spawn(x: number, z: number, color = 0x9a5cff) {
    const y = this.ground(x, z); lit(color, C1, 1.25); this.sig(this.decals, 7, x, z, 0, 1.75, 1.75, 1.6, 0, 0.95, C1); this.seg(3, x, y - 0.1, z, x, y + 3.9, z, 1.15, 0.8, C1); this.sig(this.signals, 4, x, z, 0, 2.9, 2.9, 2.5, 0.16, 0.5, C1, { delay: 0.12 });
    this.burst({ x, y: y + 0.3, z, color: 0x3a1c66, color2: 0x120a24, n: 9, speed: 2.4, up: 1.8, size: 1.1, life: 0.85, kind: 'smoke' }); this.burst({ x, y: y + 0.5, z, color: 0xc79bff, color2: color, n: 16, speed: 2.2, up: 6, size: 0.2, life: 0.9, grav: -0.5, spread: 0.9, kind: 'ember' });
  }
  /** parede de energia da arena do chefe */
  arena(x: number, z: number, r: number, on: boolean) { this.wallOn = on; if (on) { this.wu.uAr.value.set(x, this.ground(x, z), z, r); lit(0x8a3cff, C1, 1.2); this.wu.uC.value.set(C1[0], C1[1], C1[2]); this.wu.uOn.value = 0.001; } }

  update(dt: number) {
    this.now += dt; FXU.uT.value = this.now; const f = this.stage.focus; this.hw.follow(f.x, f.z);
    const L = this.live; let w = 0; for (let i = 0; i < L.length; i++) { const l = L[i]; l.t += dt; if (l.t < l.dur) { l.up(l.t / l.dur, dt); } if (l.t < l.dur) L[w++] = l; else l.end(); } // efeitos criados dentro de up() entram no fim e sao mantidos
    L.length = w;
    for (const l of this.lamps) if (l.l.intensity > 0) { l.t += dt; const k = 1 - l.t / l.dur; l.l.intensity = k > 0 ? l.i * k * k * (3 - 2 * k) : 0; }
    if (this.orbs.length) { this.orbP.clear(); let q = 0; for (const b of this.orbs) { const o = b.o; if (b.dead) continue; if (o.parent) { b.seen = true; b.out = 0; } else if ((b.out += dt) > (b.seen ? 1 : 20)) { b.dead = true; continue; } this.orbs[q++] = b; if (!o.parent || !o.visible) continue; o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements, i = this.orbP.add(this.now + 1), d = this.orbP.data; d[i] = e[12]; d[i + 1] = e[13]; d[i + 2] = e[14]; d[i + 3] = b.r * Math.hypot(e[0], e[1], e[2]); d[i + 4] = b.col[0]; d[i + 5] = b.col[1]; d[i + 6] = b.col[2]; d[i + 7] = b.seed; } this.orbs.length = q; }
    if (!this.orbs.length && this.orbP.n) this.orbP.clear();
    this.trails.update(this.now, dt); for (const s of this.teles) if (s.i < 0) this.teles.delete(s); const t = this.now; this.decals.flush(t); this.signals.flush(t); this.pillars.flush(t); this.slashes.flush(t); this.beams.flush(t); this.orbP.flush(t); this.norm.flush(t); this.add_.flush(t);
    const u = this.wu.uOn; if (this.wallOn ? u.value < 1 : u.value > 0) u.value = Math.min(1, Math.max(0, u.value + (this.wallOn ? dt * 1.6 : -dt * 2.2))); this.wall.visible = u.value > 0;
  }
  get count() { return this.live.length + this.decals.n + this.signals.n + this.pillars.n + this.slashes.n + this.beams.n + this.orbs.length + this.trails.live; }
}
