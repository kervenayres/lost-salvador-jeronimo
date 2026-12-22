/** Muro de cais: nos trechos de porto a cidade termina numa parede de pedra, nao numa rampa.
 *  O relevo tem grade de 8 m e desce em rampa ate o mar; aqui a altura vira um degrau na linha da costa. Importar este modulo
 *  troca `City.prototype.height` (thread principal via extras/cais.ts, workers via gen/terrain.ts), entao heroi, camera, colisao (tooDeep) e malha concordam entre si. */
import { City } from '../../map/city';
import { inPoly } from '../../core/math';
/** trechos [x0,z0,x1,z1...]: cruzam a costa so nas pontas e deixam as praias de fora */
const TRECHOS = [
  [-470, 330, -470, -40, -300, -300, 40, -640, 270, -1130, 440, -1215, 270, -1350, 480, -2170, 650, -2170, 610, -1780, 600, -1560, 470, -1300, 530, -1130, 330, -640, 80, -250, -190, 60, -190, 330],
].map((p) => { const f = new Float32Array(p); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < f.length; i += 2) { a = Math.min(a, f[i]); c = Math.max(c, f[i]); b = Math.min(b, f[i + 1]); d = Math.max(d, f[i + 1]); } return { p: f, bb: [a, b, c, d] }; });
/** altura do tabuleiro e do fundo encostado no muro */
export const CAIS_Y = 2.6; const FUNDO = -1.7, FADE = 14;
type H = (x: number, z: number) => number;
const cl = (v: number) => (v < -2 ? -2 : v > 2 ? 2 : v);
/** 0 fora · 1 dentro, com transicao perto do contorno do trecho */
export function caisPeso(x: number, z: number) {
  for (const { p, bb } of TRECHOS) { if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3] || !inPoly(p, x, z)) continue; let m = FADE * FADE; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1]; let t = ((x - p[j]) * dx + (z - p[j + 1]) * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - p[j] - t * dx, ez = z - p[j + 1] - t * dz; m = Math.min(m, ex * ex + ez * ez); } return Math.sqrt(m) / FADE; }
  return 0;
}
export const caisNoBloco = (x: number, z: number, s: number) => TRECHOS.some(({ bb }) => x < bb[2] && x + s > bb[0] && z < bb[3] && z + s > bb[1]);
type P = { height: (this: City, x: number, z: number) => number; __cais?: H };
const proto = City.prototype as unknown as P, crua = ((proto.__cais as unknown) ?? proto.height) as (this: City, x: number, z: number) => number;
export const alturaCrua = (c: City): H => (x, z) => crua.call(c, x, z);
/** campo com sinal: > 0 terra. Media de 5 pontos: alisa os dentes da grade de 8 m e deixa a linha do cais reta; o -0,4 apaga pontilhoes soltos de uma celula */
export const linhaCais = (h: H, x: number, z: number) => (cl(h(x, z)) + cl(h(x + 5, z)) + cl(h(x - 5, z)) + cl(h(x, z + 5)) + cl(h(x, z - 5))) / 5 - 0.4;
export const ladoCais = (h: number, w: number, terra: boolean) => { const q = terra ? Math.max(h, CAIS_Y) : Math.min(h, FUNDO); return h + (q - h) * w; };
if (!proto.__cais) {
  proto.__cais = crua as unknown as H;
  proto.height = function (x, z) { const h = crua.call(this, x, z); if (h > CAIS_Y || h < -3.2) return h; const w = caisPeso(x, z); return w > 0 ? ladoCais(h, w, linhaCais(alturaCrua(this), x, z) > 0) : h; };
}
/** pontos a cada `passo` m sobre a linha do cais dentro do bloco: [x, z, nx, nz] com a normal apontando para o mar */
export function pontosCais(city: City, x0: number, z0: number, s: number, passo: number): number[] {
  const out: number[] = []; if (!caisNoBloco(x0, z0, s)) return out; const f = alturaCrua(city);
  for (let x = x0 + 2; x < x0 + s; x += 4) for (let z = z0 + 2; z < z0 + s; z += 4) {
    const h = f(x, z); if (h > 3.2 || h < -3 || caisPeso(x, z) < 1) continue; const v = linhaCais(f, x, z), gx = (linhaCais(f, x + 1, z) - linhaCais(f, x - 1, z)) / 2, gz = (linhaCais(f, x, z + 1) - linhaCais(f, x, z - 1)) / 2, g = Math.hypot(gx, gz); if (g < 0.1 || Math.abs(v / g) > 3) continue;
    const px = x - (gx / g) * (v / g), pz = z - (gz / g) * (v / g); let ok = true; for (let i = 0; i < out.length; i += 4) if (Math.hypot(out[i] - px, out[i + 1] - pz) < passo) { ok = false; break; } if (ok) out.push(px, pz, -gx / g, -gz / g);
  }
  return out;
}
/** importar ja basta; existe para quem prefere deixar a dependencia explicita */
export function installCais(_c: City) {}
