/** Aquecimento de shaders: pede todos os programas de uma vez, o driver compila em paralelo e ninguem espera no meio da luta.
 *  Cada grupo de `Warm.keep` segura uma referencia aos programas: sem isso o three apaga o shader quando o ultimo golpe que o usa some. */
import * as THREE from 'three';
import type { Stage } from './stage';
import { matActor, matPlant, matWorld } from './materials';
import { groundMaterial } from '../world/groundMaterial';
import { buildingMaterial } from '../world/buildingMaterial';
import { PROPS } from '../world/props';
import { HUMAN, RigBuilder } from '../actors/rig';
import { pronto } from '../actors/heroes/pronto';

const tri = () => { const g = new THREE.BufferGeometry(), a = (n: string, z: number) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * z), z)); a('position', 3); a('normal', 3); a('color', 3); a('mat', 4); a('uv', 2); return g; };
type AnyMat = THREE.Material;
export class Warm {
  private keep = new THREE.Group(); private rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); private geo = tri(); private nua = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)).setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2)); private late: THREE.Object3D[] = []; private n = 0; private todo: { getUniforms(): unknown }[] | null = null;
  constructor(private st: Stage) {}
  private semNormal = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(9), 3)); // cor inutil quando vertexColors = false
  private mesh = (m: AnyMat, inst = false) => { if (!inst) return new THREE.Mesh(this.geo, m); const o = new THREE.InstancedMesh(this.geo, m, 1); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); return o; };
  /** pede os programas dos objetos de `o` como se estivessem na cena `scene` (as luzes entram na conta) */
  private ask(o: THREE.Object3D, scene: THREE.Scene, rt: THREE.WebGLRenderTarget | null = this.rt) { const r = this.st.renderer, old = r.getRenderTarget(); r.setRenderTarget(rt); try { r.compile(o, this.st.camera, scene); } finally { r.setRenderTarget(old); } }
  private group(L: THREE.Object3D[]) { const g = new THREE.Group(); g.add(...L); this.keep.add(g); return g; }
  private depth = (side: THREE.Side, o: THREE.Object3D) => { const m = new THREE.MeshDepthMaterial(); m.side = side; (o as THREE.Mesh).material = m; return o; };
  private dark(L: THREE.Object3D[]) { const sc = this.st.scene, fog = sc.fog; sc.fog = null; try { this.ask(this.group(L), sc); } finally { sc.fog = fog; } }
  /** folhagens e outros materiais proprios de objetos instanciados (depois de loadProps) */
  plants() {
    const S = new Set<AnyMat>(); for (const k in PROPS) { const m = PROPS[k].material; if (m) S.add(m); } this.ask(this.group([...S].map((m) => this.mesh(m, true))), this.st.scene);
    // folhas recortadas por textura tem sombra recortada tambem
    this.dark([...S].filter((m: any) => m.map && m.alphaTest > 0).map((m: any) => { const o = this.depth(m.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.BackSide, this.mesh(m, true)), d = (o as THREE.Mesh).material as THREE.MeshDepthMaterial; d.map = m.map; d.alphaTest = m.alphaTest; return o; })); this.count();
  }
  /** o que aparece em qualquer cena: chamar depois que todas as luzes ja estao na cena */
  core() {
    const st = this.st, sc = st.scene, tex = new THREE.DataTexture(new Uint8Array(16), 2, 2), boneco = () => new RigBuilder(HUMAN(1)).part('chest', (k) => k.box(0.1, 0.1, 0.1, '#fff')).build({ anims: {} }), rig = boneco(), vulto = boneco(); vulto.material.transparent = true;
    const L: THREE.Object3D[] = [this.mesh(groundMaterial(tex, 0, 0, 1)), this.mesh(buildingMaterial), this.mesh(matWorld), this.mesh(matWorld, true), this.mesh(matPlant), this.mesh(matPlant, true), this.mesh(matActor), rig.root]; this.ask(this.group(L), sc); this.ask(sc, sc);
    { const pele = pronto('guerreiro') ?? pronto('mago') ?? pronto('arqueiro'); if (pele) { const h = new RigBuilder(HUMAN(1)).build({ anims: {}, pele }), v = pele.m.clone(); v.onBeforeCompile = pele.m.onBeforeCompile; v.customProgramCacheKey = pele.m.customProgramCacheKey; v.transparent = true; const f = new RigBuilder(HUMAN(1)).build({ anims: {}, pele: { ...pele, m: v } }); this.ask(this.group([h.root, f.root]), sc); } }
    // sombras: o three desenha com um material de profundidade proprio, sem nevoa
    const D = this.depth, sk = new RigBuilder(HUMAN(1)).part('chest', (k) => k.box(0.1, 0.1, 0.1, '#fff')).build({ anims: {} }); D(THREE.BackSide, sk.mesh);
    this.dark([D(THREE.BackSide, this.mesh(matWorld)), D(THREE.DoubleSide, this.mesh(matWorld)), D(THREE.BackSide, this.mesh(matWorld, true)), D(THREE.DoubleSide, this.mesh(matWorld, true)), sk.root]);
    // pos-processamento: desenhado sem luz nem nevoa
    const b = st.bloom, none = new THREE.Scene(), Q = [b.materialHighPassFilter, ...b.separableBlurMaterials, b.compositeMaterial, b.blendMaterial].map((m) => new THREE.Mesh(this.nua, m as AnyMat)); this.ask(this.group(Q), none);
    // passe final (vai direto para a tela): os mesmos interruptores que o OutputPass ligaria no primeiro quadro
    const o = st.output as any, r = st.renderer; o._outputColorSpace = r.outputColorSpace; o._toneMapping = r.toneMapping; o.material.defines = { SRGB_TRANSFER: '', ACES_FILMIC_TONE_MAPPING: '' }; o.material.needsUpdate = true; this.ask(this.group([new THREE.Mesh(this.nua, o.material)]), none, null);
    { // golpes, chefes e adereços: so variam estes interruptores
      const o = this.late, B = (p: THREE.MeshBasicMaterialParameters) => o.push(this.mesh(new THREE.MeshBasicMaterial(p))), S = (p: THREE.MeshStandardMaterialParameters) => o.push(this.mesh(new THREE.MeshStandardMaterial(p)));
      for (const fog of [true, false]) for (const transparent of [true, false]) for (const vertexColors of [true, false]) for (const side of [THREE.FrontSide, THREE.DoubleSide] as THREE.Side[]) if (transparent || side === THREE.FrontSide) B({ fog, transparent, vertexColors, side });
      S({ vertexColors: true }); S({ vertexColors: true, transparent: true }); S({}); S({ transparent: true }); S({ vertexColors: true, flatShading: true }); S({ flatShading: true }); S({ flatShading: true, transparent: true }); S({ vertexColors: true, side: THREE.DoubleSide }); o.push(vulto.root); // fantasmas
      for (const vertexColors of [true, false]) o.push(new THREE.Mesh(this.semNormal, new THREE.MeshBasicMaterial({ vertexColors, transparent: true, fog: false, side: THREE.DoubleSide }))); // rastros e raios sem normal
    }
    this.count();
  }
  private count() { this.n = this.st.renderer.info.programs?.length ?? 0; }
  /** 0..1 dos programas prontos */
  get progress() { const P = this.st.renderer.info.programs ?? []; let k = 0; for (const p of P) if ((p as any).isReady()) k++; return P.length ? k / P.length : 1; }
  async wait(max = 20000) { const t = performance.now(); while (this.progress < 1 && performance.now() - t < max) await new Promise((r) => setTimeout(r, 6)); }
  /** uma pequena tarefa por quadro depois que o jogo ja abriu; false quando nao ha mais nada. Dois programas por vez: a fila cheia ocuparia todos os nucleos no meio do jogo */
  idle(): boolean {
    if (this.todo?.length) { this.todo.pop()!.getUniforms(); return true; } if (this.progress < 1) return true; this.todo = null;
    const L = this.late.splice(0, 2); if (!L.length) return false; const before = this.n; this.ask(this.group(L), this.st.scene); this.count(); this.todo = (this.st.renderer.info.programs ?? []).slice(before) as any; return true;
  }
}
