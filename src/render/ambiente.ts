/** Reflexo do ambiente (ceu, sol baixo e chao) para metal e couro terem brilho de verdade. Textura feita em codigo; cada renderizador converte a sua. */
import * as THREE from 'three';
let tex: THREE.DataTexture | null = null;
export function ambiente(): THREE.DataTexture {
  if (tex) return tex; const W = 256, H = 128, d = new Float32Array(W * H * 4), s = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const luz: [number, number, number, number, number, number, number][] = [ // azimute, elevacao, tamanho, dureza, cor
    [-0.95, 0.75, 0.3, 0.12, 9, 7.2, 5.0], [0.9, 0.5, 0.42, 0.3, 1.5, 2.0, 3.0], [2.7, 0.35, 0.55, 0.3, 1.3, 1.5, 2.8], [-2.3, 0.9, 0.35, 0.3, 1.6, 1.4, 1.9]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const el = ((y + 0.5) / H - 0.5) * Math.PI, az = ((x + 0.5) / W - 0.5) * Math.PI * 2, u = s(-0.08, 0.1, el), z = s(0, 1.4, el), i = (y * W + x) * 4; let r = (0.2 - 0.1 * s(0, -1.2, el)) * (1 - u) + (0.85 - 0.6 * z) * u, g = (0.155 - 0.08 * s(0, -1.2, el)) * (1 - u) + (0.8 - 0.45 * z) * u, b = (0.13 - 0.05 * s(0, -1.2, el)) * (1 - u) + (0.85 - 0.2 * z) * u;
    const casa = u * s(0.34 + 0.1 * Math.sin(az * 5) + 0.06 * Math.sin(az * 13 + 1), 0.28 + 0.1 * Math.sin(az * 5) + 0.06 * Math.sin(az * 13 + 1), el) * 0.75; r += (0.16 - r) * casa; g += (0.13 - g) * casa; b += (0.12 - b) * casa; // casario escuro no horizonte: da contraste ao metal
    for (const [a, e, t, q, lr, lg, lb] of luz) { const c = Math.acos(Math.min(1, Math.sin(el) * Math.sin(e) + Math.cos(el) * Math.cos(e) * Math.cos(az - a))), k = s(t, t - q, c); r += lr * k; g += lg * k; b += lb * k; }
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 1;
  }
  tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); tex.mapping = THREE.EquirectangularReflectionMapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; return tex;
}
