/** Renderizador, camera isometrica, luz do sol com sombra que segue o jogador, pos-processamento. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { U } from './materials';
import { damp, clamp } from '../core/math';

/** acabamento da imagem, dentro do passe final: nitidez leve, contraste, sombra fria com luz quente e bordas escuras */
function acabamento(o: OutputPass) {
  const m = (o as any).material as THREE.RawShaderMaterial; m.uniforms.uPx = { value: new THREE.Vector2(1 / 1280, 1 / 720) }; m.fragmentShader = m.fragmentShader.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform vec2 uPx;').replace('gl_FragColor = texture2D( tDiffuse, vUv );', `gl_FragColor = texture2D( tDiffuse, vUv );
    { vec2 px=uPx; vec3 c=gl_FragColor.rgb,m=(texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb+texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb+texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb)*.25,l=.22*c+.01; gl_FragColor.rgb=max(c+clamp((c-m)*.45,-l,l),0.); }`)
    .replace('gl_FragColor = sRGBTransferOETF( gl_FragColor );', `gl_FragColor = sRGBTransferOETF( gl_FragColor );
    { vec3 c=clamp(gl_FragColor.rgb,0.,1.); float y=dot(c,vec3(.3,.59,.11)); c=mix(c,c*c*(3.-2.*c),.42); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.06); c+=mix(vec3(-.006,.002,.022),vec3(.016,.006,-.014),smoothstep(.1,.75,y)); vec2 v=(vUv-.5)*vec2(1.05,1.); c*=1.-.42*smoothstep(.12,.62,dot(v,v)*1.35); gl_FragColor.rgb=c; }`);
}
import { ATMOS, type Atmosphere } from './atmos';
import { Luzes } from './luzes';
/** o que cada nivel das opcoes liga de verdade. pr = teto de pixels por ponto; ms = amostras de serrilhado; sh/span = sombra (texels, meia largura em m); bloom = fracao da resolucao; lod = alcance do miudo */
export const QUALITY = {
  alta: { pr: 1.5, ms: 4, sh: 2048, span: 38, bloom: 1, lod: 1 },
  media: { pr: 1, ms: 2, sh: 1536, span: 38, bloom: 0.75, lod: 0.75 },
  baixa: { pr: 0.75, ms: 0, sh: 1024, span: 36, bloom: 0.5, lod: 0.42 },
} as const;
export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(40, 1, 0.5, 900); composer!: EffectComposer; bloom!: UnrealBloomPass; output = new OutputPass();
  sun = new THREE.DirectionalLight('#fff', 3); hemi = new THREE.HemisphereLight('#fff', '#777', 1);
  // camera
  yaw = 0; pitch = 0.86; dist = 14; distT = 14; focus = new THREE.Vector3(); private trauma = 0; private kick = 0; quality: 'baixa' | 'media' | 'alta' = 'alta'; /** alvo extra a enquadrar (chefe): a camera afasta e puxa o foco para o meio */
  rival: { x: number; z: number } | null = null; private rx = 0; private rz = 0; private rd = 0;
  cine: { pos: THREE.Vector3; look: THREE.Vector3; w: number } | null = null;
  luzes: Luzes; atmos: Atmosphere = { ...ATMOS.tarde }; private atT: Atmosphere = ATMOS.tarde;
  constructor(public canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); const r = this.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.info.autoReset = false; r.debug.checkShaderErrors = !!import.meta.env.DEV;
    this.scene.fog = new THREE.Fog('#b9c4d4', 60, 230); this.scene.background = new THREE.Color('#b9c4d4');
    const s = this.sun; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.05; this.scene.add(s, s.target, this.hemi); this.luzes = new Luzes(this.scene); this.shadowSpan(38);
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); this.composer.addPass(new RenderPass(this.scene, this.camera)); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.55, 1.0); this.composer.addPass(this.bloom); this.composer.addPass(this.output);
    acabamento(this.output); addEventListener('resize', () => this.resize()); this.resize(); this.applyAtmos();
  }
  shadowSpan(s: number) { const c = this.sun.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.near = 1; c.far = 220; c.updateProjectionMatrix(); }
  private qNow: string = ''; private auto = 1; private slow = 0; private fast = 0;
  /** alcance de desenho dos objetos miudos (1 = ate a nevoa) */
  get lod() { return QUALITY[this.quality].lod; }
  private applyQuality() {
    if (this.qNow === this.quality) return; this.qNow = this.quality; this.auto = 1; this.slow = this.fast = 0; const q = QUALITY[this.quality], s = this.sun.shadow;
    for (const t of [this.composer.renderTarget1, this.composer.renderTarget2]) if (t.samples !== q.ms) { t.samples = q.ms; t.dispose(); }
    if (s.mapSize.x !== q.sh) { s.mapSize.set(q.sh, q.sh); s.map?.depthTexture?.dispose(); s.map?.dispose(); s.map = null; } this.shadowSpan(q.span);
  }
  /** so na qualidade baixa: se o quadro nao cabe em ~22 ms por 2 s, desce a resolucao interna um degrau; sobe de volta quando sobra tempo */
  pace(dt: number) {
    if (this.quality !== 'baixa' || dt > 0.25) return; if (dt > 0.022) { this.slow += dt; this.fast = 0; } else { this.slow = Math.max(0, this.slow - dt * 2); if (dt < 0.0175) this.fast += dt; }
    if (this.slow > 2 && this.auto > 0.6) { this.auto = Math.max(0.6, this.auto - 0.14); this.slow = this.fast = 0; this.resize(); } else if (this.fast > 25 && this.auto < 1) { this.auto = Math.min(1, this.auto + 0.14); this.slow = this.fast = 0; this.resize(); }
  }
  resize() { this.applyQuality(); const Q = QUALITY[this.quality], w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, Q.pr) * this.auto; this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(pr); this.composer.setSize(w, h); (this.output as any).material.uniforms.uPx.value.set(1 / (w * pr), 1 / (h * pr)); if (Q.bloom < 1) this.bloom.setSize(w * pr * Q.bloom, h * pr * Q.bloom); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  setAtmos(id: string) { this.atT = ATMOS[id] ?? ATMOS.tarde; }
  private applyAtmos() { const a = this.atmos; this.sun.color.set(a.sun); this.sun.intensity = a.sunI; this.hemi.color.set(a.sky); this.hemi.groundColor.set(a.ground); this.hemi.intensity = a.hemiI; const f = this.scene.fog as THREE.Fog; f.color.set(a.fog); f.near = a.fogNear; f.far = a.fogFar; (this.scene.background as THREE.Color).set(a.fog); this.renderer.toneMappingExposure = a.exposure; U.uCorrupt.value = a.corrupt; }
  /** altura do terreno, para a camera nunca entrar no chao */
  ground: ((x: number, z: number) => number) | null = null;
  shake(v: number) { this.trauma = Math.min(1, this.trauma + v); }
  /** zoom rapido de impacto */
  punch(v = 0.6) { this.kick = Math.max(this.kick, v); }
  /** direcao "frente" da camera no chao */
  forward(out: { x: number; z: number }) { out.x = -Math.sin(this.yaw); out.z = -Math.cos(this.yaw); return out; }
  update(dt: number, t: number, hero: { x: number; y: number; z: number }) {
    U.uTime.value = t; U.uHero.value.set(hero.x, hero.y, hero.z); this.luzes.update(dt, t, hero); this.distT = clamp(this.distT, 8, 30); this.dist = damp(this.dist, this.distT, 8, dt); this.trauma = Math.max(0, this.trauma - dt * 1.9); this.kick = damp(this.kick, 0, 9, dt);
    { const q = this.rival, dx = q ? q.x - hero.x : 0, dz = q ? q.z - hero.z : 0, l = Math.hypot(dx, dz) || 1, sp = Math.sin(this.pitch), cp = Math.cos(this.pitch), K = 0.48 * Math.tan((this.camera.fov * Math.PI) / 360), pra = -(dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / l,
      lim = Math.max(0, (K * (this.dist + this.rd + 1.1 * sp) - 1.1 * cp) / (sp + K * cp)), m = Math.min(l * (pra > 0 ? 0.5 : 0.3), 8, pra > 0.05 ? lim / pra : 99); /* lim: os pes do heroi nunca descem alem de 74% da altura da tela, onde comeca o HUD */ this.rx = damp(this.rx, (dx / l) * m, 2.5, dt); this.rz = damp(this.rz, (dz / l) * m, 2.5, dt); this.rd = damp(this.rd, q ? 6.5 + Math.min(l, 20) * 0.36 : 0, 2, dt); }
    const f = this.focus; if (Math.hypot(f.x - hero.x, f.z - hero.z) > 25) f.set(hero.x, hero.y, hero.z); f.x = damp(f.x, hero.x + this.rx, 11, dt); f.y = damp(f.y, hero.y + 1.1, 6, dt); f.z = damp(f.z, hero.z + this.rz, 11, dt);
    const D = this.dist + this.rd - this.kick * 1.6, cp = Math.cos(this.pitch), c = this.camera; c.position.set(f.x + Math.sin(this.yaw) * cp * D, f.y + Math.sin(this.pitch) * D, f.z + Math.cos(this.yaw) * cp * D); const look = f.clone(); { const g = this.ground?.(c.position.x, c.position.z) ?? -1e9; if (c.position.y < g + 1.2) c.position.y = g + 1.2; }
    if (this.cine) { const w = this.cine.w; c.position.lerp(this.cine.pos, w); look.lerp(this.cine.look, w); }
    const s = this.trauma * this.trauma; c.position.x += Math.sin(t * 71) * s * 0.5; c.position.y += Math.sin(t * 83 + 1) * s * 0.45; c.lookAt(look); c.rotation.z += Math.sin(t * 59 + 2) * s * 0.02; c.updateMatrixWorld(); U.uCam.value.copy(c.position);
    const A = this.atmos, B = this.atT, k = 1 - Math.exp(-1.2 * dt); if (A !== B) { const mix = (a: THREE.ColorRepresentation, b: THREE.ColorRepresentation) => new THREE.Color(a).lerp(new THREE.Color(b), k); A.sun = mix(A.sun, B.sun); A.sky = mix(A.sky, B.sky); A.ground = mix(A.ground, B.ground); A.fog = mix(A.fog, B.fog); for (const q of ['sunI', 'hemiI', 'fogNear', 'fogFar', 'exposure', 'corrupt'] as const) A[q] += (B[q] - A[q]) * k; A.dir = A.dir.map((v, i) => v + (B.dir[i] - v) * k) as any; this.applyAtmos(); }
    const px = (this.sun.shadow.camera.right * 2) / this.sun.shadow.mapSize.x, tx = Math.round(hero.x / px) * px, tz = Math.round(hero.z / px) * px; this.sun.target.position.set(tx, hero.y, tz - 4); this.sun.position.set(tx + A.dir[0] * 100, hero.y + A.dir[1] * 100, tz - 4 + A.dir[2] * 100); this.sun.target.updateMatrixWorld();
  }
  /** chamados logo antes de desenhar, com o que a camera e a sombra enxergam: quem tem muita coisa espalhada descarta aqui */
  pre: ((cam: THREE.Frustum, sun: THREE.Frustum, eye: THREE.Vector3, dir: THREE.Vector3, fogFar: number) => void)[] = [];
  private fc = new THREE.Frustum(); private fs = new THREE.Frustum(); private pm = new THREE.Matrix4(); private dirV = new THREE.Vector3(); private lc = new THREE.OrthographicCamera();
  private cull() {
    if (!this.pre.length) return; const c = this.camera, s = this.sun, l = this.lc, k = s.shadow.camera; c.updateMatrixWorld(); this.fc.setFromProjectionMatrix(this.pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    l.left = k.left; l.right = k.right; l.top = k.top; l.bottom = k.bottom; l.near = k.near; l.far = k.far; l.updateProjectionMatrix(); l.position.copy(s.position); l.lookAt(s.target.position); l.updateMatrixWorld(); this.fs.setFromProjectionMatrix(this.pm.multiplyMatrices(l.projectionMatrix, l.matrixWorldInverse));
    c.getWorldDirection(this.dirV); for (const f of this.pre) f(this.fc, this.fs, c.position, this.dirV, (this.scene.fog as THREE.Fog).far + 2);
  }
  render() { this.renderer.info.reset(); this.cull(); this.composer.render(); }
  private ray = new THREE.Raycaster();
  /** ponto do chao sob o mouse (intersecta o relevo por marcha) */
  pick(mx: number, my: number, height: (x: number, z: number) => number, out: { x: number; z: number }) {
    this.ray.setFromCamera(new THREE.Vector2(mx, my), this.camera); const o = this.ray.ray.origin, d = this.ray.ray.direction; let t0 = 0, t1 = 0; const N = 48, far = 120; for (let i = 1; i <= N; i++) { t1 = (i / N) * far; if (o.y + d.y * t1 < height(o.x + d.x * t1, o.z + d.z * t1)) break; t0 = t1; } for (let i = 0; i < 8; i++) { const m = (t0 + t1) / 2; o.y + d.y * m < height(o.x + d.x * m, o.z + d.z * m) ? (t1 = m) : (t0 = m); } out.x = o.x + d.x * t1; out.z = o.z + d.z * t1; return out;
  }
}
