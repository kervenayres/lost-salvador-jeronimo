/** Campo de fluxo em torno do jogador: todos os mobs consultam a mesma grade para contornar predios. */
import type { Collision } from './collision';
const N = 96, C = 1;
export class FlowField {
  private ox = 1e9; private oz = 1e9; private block = new Uint8Array(N * N); private dist = new Uint16Array(N * N); private q = new Int32Array(N * N); private ver = -1; private t = 0; private gx = -1; private gz = -1;
  constructor(private col: Collision) {}
  update(dt: number, px: number, pz: number) {
    this.t -= dt;
    if (Math.abs(px - (this.ox + N / 2)) > 14 || Math.abs(pz - (this.oz + N / 2)) > 14 || this.ver !== this.col.version) {
      const nx = Math.floor(px - N / 2), nz = Math.floor(pz - N / 2), dx = nx - this.ox, dz = nz - this.oz, old = this.block, same = this.ver === this.col.version && Math.abs(dx) < N && Math.abs(dz) < N, b = new Uint8Array(N * N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i + dx, c = j + dz; b[j * N + i] = same && a >= 0 && c >= 0 && a < N && c < N ? old[c * N + a] : this.col.cellBlocked(nx + i + 0.5, nz + j + 0.5) ? 1 : 0; }
      this.block = b; this.ox = nx; this.oz = nz; this.ver = this.col.version; this.t = 0;
    }
    if (this.t > 0) return; this.t = 0.2;
    const gx = Math.floor(px - this.ox), gz = Math.floor(pz - this.oz); if (gx === this.gx && gz === this.gz && this.t0 === this.ox + this.oz * 7) return; this.gx = gx; this.gz = gz; this.t0 = this.ox + this.oz * 7;
    const D = this.dist.fill(65535), q = this.q; let h = 0, e = 0; if (gx < 0 || gz < 0 || gx >= N || gz >= N) return;
    D[gz * N + gx] = 0; q[e++] = gz * N + gx;
    while (h < e) { const c = q[h++], x = c % N, z = (c / N) | 0, d = D[c] + 1; if (x > 0 && !this.block[c - 1] && D[c - 1] > d) { D[c - 1] = d; q[e++] = c - 1; } if (x < N - 1 && !this.block[c + 1] && D[c + 1] > d) { D[c + 1] = d; q[e++] = c + 1; } if (z > 0 && !this.block[c - N] && D[c - N] > d) { D[c - N] = d; q[e++] = c - N; } if (z < N - 1 && !this.block[c + N] && D[c + N] > d) { D[c + N] = d; q[e++] = c + N; } }
  }
  private t0 = 0;
  /** direcao (normalizada) rumo ao jogador; false se inalcancavel */
  dir(x: number, z: number, out: { x: number; z: number }): boolean {
    const gx = Math.floor(x - this.ox), gz = Math.floor(z - this.oz); if (gx < 1 || gz < 1 || gx >= N - 1 || gz >= N - 1) return false;
    let best = this.dist[gz * N + gx], bx = 0, bz = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; if (i && j && (this.block[gz * N + gx + i] || this.block[(gz + j) * N + gx])) continue; const d = this.dist[(gz + j) * N + gx + i]; if (d < best || (d === best && d < 65535 && i * bx + j * bz < 0)) { best = d; bx = i; bz = j; } }
    // encostado numa parede/objeto a celula e os vizinhos podem estar todos fechados: procura um anel adiante
    if (!bx && !bz) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x2 = gx + i, z2 = gz + j; if (x2 < 0 || z2 < 0 || x2 >= N || z2 >= N) continue; const d = this.dist[z2 * N + x2]; if (d < best) { best = d; bx = i; bz = j; } }
    if (!bx && !bz) return false; const tx = this.ox + gx + bx + 0.5 - x, tz = this.oz + gz + bz + 0.5 - z, l = Math.hypot(tx, tz) || 1; out.x = tx / l; out.z = tz / l; return true;
  }
  /** passos ate o jogador (65535 = sem caminho) */
  steps(x: number, z: number) { const gx = Math.floor(x - this.ox), gz = Math.floor(z - this.oz); return gx < 0 || gz < 0 || gx >= N || gz >= N ? 65535 : this.dist[gz * N + gx]; }
}
