/** Malha do chao + "splat": atlas 2x2 de camadas RGBA com distancias ASSINADAS em metros (1 texel/m, 128 = borda, 24 niveis por metro, positivo = dentro).
 *  Como sao distancias, a interpolacao bilinear da bordas retas e nitidas; nada aqui e codigo de categoria (era isso que serrilhava).
 *  (0,0) R pista · G calcada+caminhos · B verde · A areia
 *  (1,0) R paralelepipedo menos asfalto (>0 = pedra) · G distancia lateral ao eixo da avenida · B fase ao longo do eixo (seno, periodo 7 m) · A onde existe faixa
 *  (0,1) R praca/calcadao largo · G rocha · B estacionamento · A pier
 *  (1,1) R distancia ate a parede mais proxima · G mata · B escadaria · A lago */
import { City, CHUNK, AREA } from '../../map/city';
import type { GeoData } from './shared';
import { alturaCrua, caisNoBloco, caisPeso, ladoCais, linhaCais } from './cais';
export const SPLAT_N = CHUNK + 2;
export const SPLAT_K = 24;
/** m2: abaixo disso o espelho d'agua e pintado no chao */
export const BIG_LAKE = 2500;
const M = 6, S = SPLAT_N, SS = S * S; // alcance util das distancias
const enc = (d: number) => { const v = 128.5 + d * SPLAT_K; return v < 0 ? 0 : v > 255 ? 255 : v | 0; };
const layer = () => new Float32Array(SS);
// memoria reaproveitada entre blocos
const cob = layer(), asf = layer(), side = layer(), trail = layer(), green = layer(), square = layer(), sand = layer(), rock = layer(), park = layer(), pier = layer(), wood = layer(), stairs = layer(), lake = layer(), wall = layer(), cen = layer(), pha = layer(), via = layer(), R1 = layer(), N1x = layer(), N1z = layer(), R2 = layer(), N2x = layer(), N2z = layer(), mask = layer(), dirx = layer(), dirz = layer(), D = layer();
const mask2 = new Uint8Array(SS), fila = new Int32Array(64);
const owner = new Int32Array(SS), all = [cob, asf, side, trail, green, square, sand, rock, park, pier, wood, stairs, lake], surfaces = [green, square, sand, rock, park, pier];
const SIDE = [2.8, 2.4, 1.5, 1.2];

export function genTerrain(city: City, cx: number, cz: number): { geo: GeoData; splat: Uint8Array; splatN: number } {
  const X = city.x0 + cx * CHUNK, Z = city.z0 + cz * CHUNK, step = 4, n = CHUNK / step + 1, cais = caisNoBloco(X, Z, CHUNK) ? alturaCrua(city) : null, sv = cais ? new Float32Array(n * n) : null, P: number[] = new Array(n * n * 3), Nn: number[] = new Array(n * n * 3), I: number[] = [], Q: number[] = [], nn = { x: 0, y: 1, z: 0 };
  // altura/normal de um lado so do muro (as diferencas nao podem atravessar o degrau)
  const lado = (x: number, z: number, t: boolean) => ladoCais(cais!(x, z), caisPeso(x, z), t), nlado = (x: number, z: number, t: boolean) => { const a = lado(x - 2, z, t) - lado(x + 2, z, t), b = lado(x, z - 2, t) - lado(x, z + 2, t), l = Math.hypot(a, 4, b); nn.x = a / l; nn.y = 4 / l; nn.z = b / l; };
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 3) {
    const x = X + i * step, z = Z + j * step; let y = 0, feito = false;
    if (cais && sv) { const h = cais(x, z); if (h > -4 && h < 4 && caisPeso(x, z) > 0) { const v = linhaCais(cais, x, z), t = v > 0; sv![o / 3] = v || 1e-4; y = lado(x, z, t); nlado(x, z, t); feito = true; } }
    if (!feito) { y = city.height(x, z); city.normal(x, z, nn); } P[o] = x; P[o + 1] = y; P[o + 2] = z; Nn[o] = nn.x; Nn[o + 1] = nn.y; Nn[o + 2] = nn.z;
  }
  const muro: number[] = [];
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    if (sv && (sv[a] || sv[d])) { const q = [a, c, d, b], v = q.map((k) => sv[k]), m = v.filter((e) => e > 0).length; if (m && m < 4 && v.every((e) => e)) { if (m === 2 && v[0] > 0 === v[2] > 0) { cortar([a, c, b], [v[0], v[1], v[3]]); cortar([b, c, d], [v[3], v[1], v[2]]); } else cortar(q, v); continue; } }
    I.push(a, c, b, b, c, d);
  }
  /** a linha do cais corta esta celula: separa terra e fundo e guarda o trecho de muro */
  function cortar(q: number[], v: number[]) {
    if (v.every((e) => e > 0) || v.every((e) => e < 0)) { for (let e = 1; e < q.length - 1; e++) I.push(q[0], q[e], q[e + 1]); return; }
    const T: number[] = [], F: number[] = [], cut: number[] = [], add = (x: number, z: number, t: boolean) => { nlado(x, z, t); P.push(x, lado(x, z, t), z); Nn.push(nn.x, nn.y, nn.z); return P.length / 3 - 1; };
    for (let e = 0; e < q.length; e++) { const f = (e + 1) % q.length, u = q[e], w = q[f], a = v[e], b = v[f]; (a > 0 ? T : F).push(u); if (a > 0 !== b > 0) { const t = a / (a - b), x = P[u * 3] + (P[w * 3] - P[u * 3]) * t, z = P[u * 3 + 2] + (P[w * 3 + 2] - P[u * 3 + 2]) * t; T.push(add(x, z, true)); F.push(add(x, z, false)); cut.push(x, z, a > 0 ? 1 : 0); } }
    for (const L of [T, F]) for (let e = 1; e < L.length - 1; e++) I.push(L[0], L[e], L[e + 1]);
    for (let e = 0; e + 5 < cut.length; e += 6) { const s1 = cut[e + 2] ? 0 : 3, s2 = 3 - s1; muro.push(cut[e + s1], cut[e + s1 + 1], cut[e + s2], cut[e + s2 + 1]); } // terra a esquerda de A -> B
  }
  if (muro.length) {
    // perfil da borda: [para o mar, altura, relativa ao topo?]
    const G = (x: number, z: number) => { const a = linhaCais(cais!, x + 1, z) - linhaCais(cais!, x - 1, z), b = linhaCais(cais!, x, z + 1) - linhaCais(cais!, x, z - 1), l = Math.hypot(a, b) || 1; return [-a / l, -b / l]; };
    const PF: [number, number, number, number, number][] = [[-0.85, -0.05, 1, 0.3, 0.95], [-0.82, 0.07, 1, 0, 1], [0.1, 0.07, 1, 0, 1], [0.14, 0.03, 1, 1, 0.2], [0.14, -0.3, 1, 1, 0], [0, -0.34, 2, 1, -0.2], [0.28, -4.6, 2, 1, 0.08]];
    for (let e = 0; e < Nn.length / 3; e++) Q.push(0, 0);
    for (let e = 0; e < muro.length; e += 4) {
      const A = [muro[e], muro[e + 1]], B = [muro[e + 2], muro[e + 3]], L = Math.hypot(A[0] - B[0], A[1] - B[1]); if (L < 0.02) continue; const nb = Math.max(1, Math.round(L / 1.35)), g = [G(A[0], A[1]), G(B[0], B[1])], y = [lado(A[0], A[1], true), lado(B[0], B[1], true)]; if (Math.max(y[0], y[1]) < 0.4) continue;
      for (let s = 0; s < PF.length - 1; s++) { const k0 = P.length / 3; for (const t of [s, s + 1]) for (const w of [0, 1]) { const C = w ? B : A, [o, h, , nh, nv] = PF[t], [gx, gz] = g[w], nx = gx * nh, nz = gz * nh, l = Math.hypot(nx, nv, nz) || 1; P.push(C[0] + gx * o, y[w] + h, C[1] + gz * o); Nn.push(nx / l, nv / l, nz / l); Q.push(PF[s + 1][2], w * nb); }
        I.push(k0, k0 + 2, k0 + 1, k0 + 1, k0 + 2, k0 + 3); }
    }
  }

  for (const a of all) a.fill(-9); via.fill(-9); R1.fill(-9); R2.fill(-9); wall.fill(9); cen.fill(9); pha.fill(0); mask.fill(-9); owner.fill(-1);
  const ox = X - 0.5, oz = Z - 0.5; // centro do texel 0
  /** visita os texels a menos de r do segmento: linha a linha, so a faixa necessaria */
  const scan = (ax: number, az: number, bx: number, bz: number, r: number, f: (k: number, d: number, x: number, z: number, ex: number, ez: number) => void) => {
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1e-9, j0 = Math.max(0, Math.ceil(Math.min(az, bz) - r - oz)), j1 = Math.min(S - 1, Math.floor(Math.max(az, bz) + r - oz));
    if (Math.max(ax, bx) + r < ox || Math.min(ax, bx) - r > ox + S) return;
    for (let j = j0; j <= j1; j++) {
      const z = oz + j; let t0 = 0, t1 = 1; if (Math.abs(dz) > 1e-6) { const u = (z - r - az) / dz, v = (z + r - az) / dz; t0 = Math.max(0, Math.min(u, v)); t1 = Math.min(1, Math.max(u, v)); if (t0 > t1) continue; }
      const xa = ax + dx * t0, xb = ax + dx * t1, i0 = Math.max(0, Math.ceil(Math.min(xa, xb) - r - ox)), i1 = Math.min(S - 1, Math.floor(Math.max(xa, xb) + r - ox));
      for (let i = i0, k = j * S + i0; i <= i1; i++, k++) { const x = ox + i; let t = ((x - ax) * dx + (z - az) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - ax - t * dx, ez = z - az - t * dz, d = Math.sqrt(ex * ex + ez * ez); if (d < r) f(k, d, x, z, ex, ez); }
    }
  };
  /** distancia assinada ate um poligono, na janela dele + M */
  const cross: number[] = [];
  const poly = (pts: Float32Array, bb: ArrayLike<number>, f: (k: number, d: number) => void) => {
    const i0 = Math.max(0, Math.floor(bb[0] - M - ox)), i1 = Math.min(S - 1, Math.ceil(bb[2] + M - ox)), j0 = Math.max(0, Math.floor(bb[1] - M - oz)), j1 = Math.min(S - 1, Math.ceil(bb[3] + M - oz)); if (i0 > i1 || j0 > j1) return;
    for (let j = j0; j <= j1; j++) D.fill(M, j * S + i0, j * S + i1 + 1);
    const n = pts.length; for (let q = 0, r = n - 2; q < n; r = q, q += 2) scan(pts[r], pts[r + 1], pts[q], pts[q + 1], M, (k, d) => { if (d < D[k]) D[k] = d; });
    for (let j = j0; j <= j1; j++) {
      const z = oz + j; cross.length = 0; for (let q = 0, r = n - 2; q < n; r = q, q += 2) { const za = pts[r + 1], zb = pts[q + 1]; if (za > z !== zb > z) cross.push(pts[r] + ((z - za) / (zb - za)) * (pts[q] - pts[r])); } cross.sort((a, b) => a - b);
      let c = 0; for (let i = i0, k = j * S + i0; i <= i1; i++, k++) { while (c < cross.length && cross[c] < ox + i) c++; f(k, c & 1 ? D[k] : -D[k]); }
    }
  };
  // areas: da maior para a menor; a menor recorta as maiores (canteiro dentro da praca, quadra dentro do parque...)
  const size = (p: Float32Array) => { let s = 0; for (let q = 0, r = p.length - 2; q < p.length; r = q, q += 2) s += p[r] * p[q + 1] - p[q] * p[r + 1]; return Math.abs(s / 2); };
  for (const { a } of city.areasIn(cx, cz).map((a) => ({ a, s: size(a.pts) })).sort((u, v) => v.s - u.s || u.a.i - v.a.i)) {
    const t = a.type; if (t === AREA.pool) continue;
    if (t === AREA.water) { const top = size(a.pts) > BIG_LAKE ? -1 : 9; /* lago grande: so a margem de lama, a agua e malha de extras/agua.ts */ poly(a.pts, a.bb, (k, d) => { if (d > top) d = top; if (d > lake[k]) lake[k] = d; }); continue; }
    // os largos do Centro Historico sao de paralelepipedo, como na vida real
    if (t === AREA.square && a.name.startsWith('Largo') && city.isHistoric((a.bb[0] + a.bb[2]) / 2, (a.bb[1] + a.bb[3]) / 2)) { poly(a.pts, a.bb, (k, d) => { if (d > cob[k]) cob[k] = d; if (d + 1.6 > side[k]) side[k] = d + 1.6; }); continue; }
    const F = t === AREA.beach ? sand : t === AREA.square ? square : t === AREA.pier ? pier : t === AREA.parking ? park : t === AREA.rock ? rock : green;
    poly(a.pts, a.bb, (k, d) => { for (const o of surfaces) if (o === F) { if (d > o[k]) o[k] = d; } else if (-d < o[k]) o[k] = -d; if (t === AREA.wood && d > wood[k]) wood[k] = d; });
  }
  // duas beiras de rua mais proximas, de direcoes diferentes: medem a largura da calcada entre elas e arredondam as pontas
  const beira = (k: number, d: number, nx: number, nz: number) => {
    const a = R1[k]; if (d <= a && d <= R2[k]) return; if (d > a) { if (a > -9) { if (nx * N1x[k] + nz * N1z[k] < 0.4) { R2[k] = a; N2x[k] = N1x[k]; N2z[k] = N1z[k]; } else if (R2[k] > -9 && nx * N2x[k] + nz * N2z[k] >= 0.4) R2[k] = -9; } R1[k] = d; N1x[k] = nx; N1z[k] = nz; }
    else if (d > R2[k] && nx * N1x[k] + nz * N1z[k] < 0.4) { R2[k] = d; N2x[k] = nx; N2z[k] = nz; }
  };
  const roads = city.roadsIn(cx, cz);
  for (const r of roads) {
    const h = r.w / 2, p = r.pts, ped = r.cls >= 3, F = r.cls === 4 ? trail : r.cls === 5 ? stairs : r.surf === 1 && r.cls <= 3 ? cob : ped ? (r.w >= 4.5 ? square : side) : asf, sw = F === cob || F === asf ? SIDE[r.cls] : 0, line = F === asf && r.cls === 0 && r.w >= 7;
    let acc = 0;
    for (let s = 0; s < p.length - 2; s += 2) {
      const ax = p[s], az = p[s + 1], bx = p[s + 2], bz = p[s + 3], L = Math.hypot(bx - ax, bz - az) || 1e-6, flip = bx - ax + (bz - az) * 0.01 < 0 ? -1 : 1, ux = (bx - ax) / L, uz = (bz - az) / L, base = acc; acc += L;
      scan(ax, az, bx, bz, h + M, (k, dd, x, z, ex, ez) => {
        const d = h - dd; if (d > F[k]) F[k] = d; if (sw && d > -4.1) beira(k, d, ex / (dd + 1e-6), ez / (dd + 1e-6)); if (sw && d + sw > side[k]) side[k] = d + sw; if (F === stairs && d > side[k]) side[k] = d;
        if (line && dd < Math.abs(cen[k])) { cen[k] = dd * ((x - ax) * uz - (z - az) * ux < 0 ? -flip : flip); pha[k] = Math.sin(((base + (x - ax) * ux + (z - az) * uz) * Math.PI * 2) / 7); mask[k] = 1.3 - dd; owner[k] = r.i; dirx[k] = ux; dirz[k] = uz; }
      });
    }
  }
  // pontas e lascas: a calcada so existe onde cabe um disco de raio r (1,15 m entre ruas paralelas; ~2 m nas esquinas); o resto vira pista
  for (let k = 0; k < SS; k++) {
    if (R2[k] < -4.1) continue; if (R1[k] + R2[k] < -4) continue; const f1 = -R1[k], f2 = -R2[k], c = Math.max(-1, Math.min(0.4, N1x[k] * N2x[k] + N1z[k] * N2z[k])), sa = Math.max(0.03, Math.sqrt((1 + c) / 2)), ca = Math.sqrt((1 - c) / 2), r = 1.15 + 0.85 * Math.min(1, c + 1), t = ((f1 + f2) / 2 - r) / sa, l = Math.abs(f1 - f2) / (2 * ca);
    if (-t * ca > l * sa) via[k] = Math.min(6, Math.sqrt(t * t + l * l) - r);
  }
  // ilhotas minusculas (menos de ~22 m2) no meio do cruzamento somem
  { const seen = mask2; seen.fill(0); const seco = (k: number) => cob[k] < 0 && asf[k] < 0 && via[k] < 0; for (let k = 0; k < SS; k++) { if (seen[k] || R2[k] < -3 || !seco(k)) continue; fila[0] = k; seen[k] = 1; let n = 1, grande = false; for (let q = 0; q < n && !grande; q++) { const c = fila[q], x = c % S; if (x === 0 || x === S - 1 || c < S || c >= SS - S) { grande = true; break; } for (const v of [c - 1, c + 1, c - S, c + S]) { if (seen[v] === 2) { grande = true; break; } if (!seen[v] && seco(v)) { seen[v] = 1; fila[n++] = v; if (n > 22) { grande = true; break; } } } } for (let q = 0; q < n; q++) if (grande) seen[fila[q]] = 2; else via[fila[q]] = 1.5; } }
  // tabuleiro de lajes ao longo do muro de cais
  if (sv) for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, v = [sv[a], sv[a + 1], sv[a + n], sv[a + n + 1]]; if (v.some((e) => !e) || Math.min(...v) > 1.4) continue; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const u = (x - 0.5) / 4, w = (y - 0.5) / 4, s = (v[0] * (1 - u) + v[1] * u) * (1 - w) + (v[2] * (1 - u) + v[3] * u) * w, k = (j * step + y) * S + i * step + x, d = 3.3 - s * 2.6; if (d > pier[k]) pier[k] = d; } }
  // a faixa amarela some nos cruzamentos
  for (const r of roads) { if (r.cls > 2) continue; const h = r.w / 2 + 0.6, p = r.pts; for (let s = 0; s < p.length - 2; s += 2) { const ax = p[s], az = p[s + 1], bx = p[s + 2], bz = p[s + 3], L = Math.hypot(bx - ax, bz - az) || 1e-6, ux = (bx - ax) / L, uz = (bz - az) / L; scan(ax, az, bx, bz, h + 1.5, (k, dd) => { if (owner[k] >= 0 && owner[k] !== r.i && Math.abs(dirx[k] * ux + dirz[k] * uz) < 0.93 && dd - h < mask[k]) mask[k] = dd - h; }); } }
  // paredes (inclui predios registrados nos blocos vizinhos): sujeira e sombra de contato
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const B of city.buildingsIn(cx + a, cz + b)) { const p = B.pts; if (p[0] < X - 90 || p[0] > X + CHUNK + 90 || p[1] < Z - 90 || p[1] > Z + CHUNK + 90) continue; for (let q = 0, r = p.length - 2; q < p.length; r = q, q += 2) scan(p[r], p[r + 1], p[q], p[q + 1], 2.6, (k, d) => { if (d < wall[k]) wall[k] = d; }); }

  const A = S * 2, sp = new Uint8Array(A * A * 4);
  for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k++) {
    const o = (j * A + i) * 4, u = o + S * 4, v = ((j + S) * A + i) * 4, w = v + S * 4;
    // frestas de terra finas entre calcada e praca/estacionamento/parede: a calcada encosta
    let sd = side[k]; const sq = Math.max(square[k], pier[k]), pv = Math.max(sd, sq); if (sd < 0.25 && pv > -3) { const e = Math.min(Math.max(sd + Math.min(sq, 0) + 1.6, pv + Math.min(park[k], 0) + 1.5, pv - wall[k] + 1.5), 0.12 - park[k]); if (e > sd) sd = Math.min(0.25, e); }
    sp[o] = enc(Math.max(cob[k], asf[k], via[k])); sp[o + 1] = enc(sd); sp[o + 2] = enc(Math.min(green[k], -trail[k])); sp[o + 3] = enc(sand[k]);
    sp[u] = enc(cob[k] - asf[k]); sp[u + 1] = enc(cen[k]); sp[u + 2] = 128 + pha[k] * 120; sp[u + 3] = enc(mask[k]);
    sp[v] = enc(square[k]); sp[v + 1] = enc(rock[k]); sp[v + 2] = enc(park[k]); sp[v + 3] = enc(pier[k]);
    sp[w] = enc(wall[k]); sp[w + 1] = enc(wood[k]); sp[w + 2] = enc(stairs[k]); sp[w + 3] = enc(lake[k]);
  }
  const geo: GeoData = { position: new Float32Array(P), normal: new Float32Array(Nn), index: new Uint32Array(I) }; if (Q.length) geo.qk = new Float32Array(Q);
  return { geo, splat: sp, splatN: A };
}
