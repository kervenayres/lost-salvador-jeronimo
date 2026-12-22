// Modo ANDAR: monta a colisao da cidade inteira no Node (mesmo codigo do jogo, via Vite SSR), anda por todas as ruas
// com o raio do heroi, percorre rotas longas entre Marcos/selos e confere conectividade a pe de todos os destinos.
import { createServer } from 'vite'; import { readFileSync } from 'node:fs';
import { abrirNavegador, abrirJogo, salvar } from './comum.mjs';
const R = 0.42, PASSO = 0.19; // ~5,7 m/s a 30 Hz
const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(3)}s]`, ...a);

/** destinos tirados do jogo de verdade: fendas, NPCs, alvos das missoes */
async function destinosDoJogo() {
  const b = await abrirNavegador(); try {
    const { p, erros, fechar } = await abrirJogo(b, '?auto=guerreiro&bot=1&nomobs=1&lv=30');
    const d = await p.evaluate(async () => {
      const g = __g; __step(1 / 30, 3); const { CAMPANHA } = await import('/src/game/content/missoes.ts'), { pontoNpc } = await import('/src/game/content/npcs.ts'), { BOSSES, PORTS, zoneAt } = await import('/src/game/zones.ts');
      const pts = [], problemas = [];
      for (const q of PORTS) pts.push({ tipo: 'marco', nome: q.id, x: q.x, z: q.z });
      for (const q of BOSSES) pts.push({ tipo: 'chefe', nome: q.id, x: q.x, z: q.z });
      for (const f of g.rifts.list()) pts.push({ tipo: 'fenda', nome: f.nome, x: f.x, z: f.z });
      for (const q of CAMPANHA) {
        g.save.quest = { id: q.id, step: 1, n: 0 }; g.teleport(-2230, 4205); const i = g.questInfo(); if (!i?.target) { problemas.push(q.id + ': sem alvo'); continue; }
        pts.push({ tipo: 'missao', nome: q.id, x: i.target.x, z: i.target.z });
        if (q.meta.t === 'kill' && q.meta.zone && zoneAt(q.meta.x, q.meta.z).id !== q.meta.zone) problemas.push(`${q.id}: alvo fica na zona ${zoneAt(q.meta.x, q.meta.z).id}, esperado ${q.meta.zone}`);
        if (q.meta.t === 'talk') { const a = pontoNpc(q.meta.npc, q.meta.port); pts.push({ tipo: 'npc', nome: q.meta.npc + '@' + q.meta.port, x: a.x, z: a.z }); }
      }
      return { pts, problemas, fendas: g.rifts.list().length };
    });
    d.erros = [...erros]; await fechar(); return d;
  } finally { await b.close(); }
}

export async function andar() {
  const jogo = destinosDoJogo();
  const vite = await createServer({ configFile: false, root: process.cwd(), server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
  const L = (m) => vite.ssrLoadModule(m);
  try {
    const { City, CHUNK, STYLE } = await L('/src/map/city.ts'), { Collision } = await L('/src/map/collision.ts'), { genProps } = await L('/src/world/gen/props.ts'), { loadLandmarks, LANDMARKS } = await L('/src/world/landmarks/index.ts'), Z = await L('/src/game/zones.ts');
    const ler = (f) => { const b = readFileSync('public/data/' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
    const city = new City({ meta: JSON.parse(readFileSync('public/data/city.json', 'utf8')), bin: ler('city.bin'), ter: ler('terrain.bin') }), col = new Collision(city);
    // marcos (mesma logica do World.buildLandmark)
    await loadLandmarks(); const proprios = [], marcoSegs = [], marcoCirc = [], falhas = [];
    for (const info of city.landmarks) {
      const f = LANDMARKS[info.id]; if (!f) continue; const ca = Math.cos(info.ang), sa = Math.sin(info.ang), wx = (x, z) => info.x + x * ca - z * sa, wz = (x, z) => info.z + x * sa + z * ca;
      let r; try { r = f(info, (x, z) => city.height(wx(x, z), wz(x, z)) - info.y); } catch (e) { falhas.push(info.id + ': ' + e.message); continue; }
      if (r.segs && r.segs !== 'poly') { proprios.push(info); for (let i = 0; i < r.segs.length; i += 4) marcoSegs.push([wx(r.segs[i], r.segs[i + 1]), wz(r.segs[i], r.segs[i + 1]), wx(r.segs[i + 2], r.segs[i + 3]), wz(r.segs[i + 2], r.segs[i + 3]), info.id]); }
      if (r.circles) for (let i = 0; i < r.circles.length; i += 3) marcoCirc.push([wx(r.circles[i], r.circles[i + 1]), wz(r.circles[i], r.circles[i + 1]), r.circles[i + 2], info.id]);
    }
    for (const s of marcoSegs) col.addSeg(s[0], s[1], s[2], s[3]); for (const c of marcoCirc) col.addCircle(c[0], c[1], c[2]);
    const proprio = (x, z) => proprios.some((i) => Math.hypot(x - i.x, z - i.z) < Math.max(i.w, i.d));
    // predios e objetos de todos os blocos
    for (let i = 1; i < city.ncx + 1; i += 3) for (let j = 1; j < city.ncz + 1; j += 3) col.ensure(city.x0 + (i + 0.5) * CHUNK, city.z0 + (j + 0.5) * CHUNK, proprio);
    log('paredes prontas', city.buildingCount, 'predios');
    const roads = Array.from({ length: city.roadCount }, (_, i) => city.road(i));
    const blocos = new Set(); for (const r of roads) for (let k = 0; k < r.pts.length; k += 2) { const [a, b] = city.chunkOf(r.pts[k], r.pts[k + 1]); blocos.add(a + ',' + b); }
    let nc = 0; for (const k of blocos) { const [a, b] = k.split(',').map(Number); if (a < 0 || b < 0 || a >= city.ncx || b >= city.ncz) continue; const c = genProps(city, a, b).colliders; for (let i = 0; i < c.length; i += 3) col.addCircle(c[i], c[i + 1], c[i + 2]); nc += c.length / 3; }
    log('objetos prontos', nc, 'colisores em', blocos.size, 'blocos');

    // ---------------- causa de um bloqueio
    const causa = (x, z, ax, az) => {
      for (let d = 0.3; d <= 2.5; d += 0.3) { const px = x + ax * d, pz = z + az * d;
        if (city.tooDeep(px, pz)) return 'água';
        for (const c of marcoCirc) if (Math.hypot(c[0] - px, c[1] - pz) < c[2] + R) return 'marco ' + c[3];
        for (const s of marcoSegs) { const dx = s[2] - s[0], dz = s[3] - s[1], l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - s[0]) * dx + (pz - s[1]) * dz) / l)); if (Math.hypot(px - s[0] - t * dx, pz - s[1] - t * dz) < R) return 'marco ' + s[4]; }
        if (col.inBuilding(px, pz)) return 'prédio';
      }
      return col.cellBlocked(x + ax * 0.6, z + az * 0.6, R + 0.1) ? 'objeto/parede rente' : 'quina';
    };
    /** existe desvio local? BFS de 0,5 m numa janela em volta */
    const desvio = (ax, az, bx, bz) => {
      const S = 0.5, N = 120, ox = (ax + bx) / 2 - (N * S) / 2, oz = (az + bz) / 2 - (N * S) / 2, seen = new Uint8Array(N * N), q = [];
      const ci = (x) => Math.floor((x - ox) / S), cj = (z) => Math.floor((z - oz) / S), push = (i, j) => { if (i < 0 || j < 0 || i >= N || j >= N || seen[j * N + i]) return; seen[j * N + i] = 1; if (!col.cellBlocked(ox + (i + 0.5) * S, oz + (j + 0.5) * S, R)) q.push(j * N + i); };
      push(ci(ax), cj(az)); if (!q.length) q.push(cj(az) * N + ci(ax));
      for (let h = 0; h < q.length; h++) { const i = q[h] % N, j = (q[h] / N) | 0; if (Math.hypot(ox + (i + 0.5) * S - bx, oz + (j + 0.5) * S - bz) < 1.2) return true; push(i + 1, j); push(i - 1, j); push(i, j + 1); push(i, j - 1); }
      return false;
    };
    /** anda por uma polilinha como o jogador (WASD rumo a um ponto 1,2 m a frente) */
    let metros = 0;
    const percorrer = (pts, nome, travas) => {
      const n = pts.length / 2, ac = [0]; for (let i = 1; i < n; i++) ac[i] = ac[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
      const total = ac[n - 1]; let seg = 0; const em = (s) => { let i = s < ac[seg] ? 0 : seg; while (i < n - 2 && ac[i + 1] < s) i++; const l = ac[i + 1] - ac[i] || 1, t = Math.max(0, Math.min(1, (s - ac[i]) / l)); return { x: pts[i * 2] + (pts[i * 2 + 2] - pts[i * 2]) * t, z: pts[i * 2 + 1] + (pts[i * 2 + 3] - pts[i * 2 + 1]) * t, i }; };
      const fora = (x, z) => x < city.x0 + 5 || z < city.z0 + 5 || x > city.x1 - 5 || z > city.z1 - 5;
      let s = 0, marca = 0, tic = 0, p = null;
      while (s < total - 0.6) {
        if (!p) { const q = em(s); if (fora(q.x, q.z)) { s += 2; marca = s; continue; } p = col.nearestFree(q.x, q.z, R, 6); if (!p) { s += 4; marca = s; continue; } tic = 0; marca = s; }
        const a = em(Math.min(total, s + 1.2)); seg = em(s).i; let dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        col.move(p, dx * PASSO, dz * PASSO, R); metros += PASSO;
        // progresso: ponto da polilinha (ate 2 m a frente) mais perto do heroi
        { let bs = s, bd = 1e9; for (let k = 0; k <= 10; k++) { const q = em(Math.min(total, s + k * 0.2)), e = Math.hypot(p.x - q.x, p.z - q.z); if (e < bd - 1e-3) { bd = e; bs = s + k * 0.2; } } if (bd < 3.2) s = Math.min(total, bs); }
        if (++tic >= 60) { if (s - marca < 1) {
            const c = em(s), f = em(Math.min(total, s + 5)), ux = f.x - p.x, uz = f.z - p.z, l = Math.hypot(ux, uz) || 1, ca = causa(p.x, p.z, ux / l, uz / l), alvo = col.nearestFree(f.x, f.z, R, 4);
            if (!fora(p.x, p.z) && ca !== 'água' || (ca === 'água' && !city.tooDeep(f.x, f.z) && !city.tooDeep(c.x, c.z))) travas.push({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), rua: nome, causa: ca, semDesvio: alvo ? !desvio(p.x, p.z, alvo.x, alvo.z) : true });
            s += 5; p = null;
          } marca = s; tic = 0; }
      }
    };
    // ---------------- todas as ruas
    const travas = [], CLS = ['avenida', 'rua', 'serviço', 'calçadão', 'trilha', 'escadaria'];
    for (const r of roads) { const antes = travas.length; percorrer(r.pts, r.name || `(${CLS[r.cls]} ${r.i})`, travas); for (let i = antes; i < travas.length; i++) travas[i].cls = CLS[r.cls]; }
    log(`ruas: ${roads.length} vias, ${(metros / 1000).toFixed(0)} km andados, ${travas.length} travamentos (${travas.filter((t) => t.semDesvio).length} sem desvio)`);

    // ---------------- rotas longas pelo grafo (Dijkstra)
    const idx = new Map(), N = [], E = [];
    const no = (x, z) => { const k = Math.round(x * 2) + ',' + Math.round(z * 2); let i = idx.get(k); if (i === undefined) { i = N.length; idx.set(k, i); N.push([x, z]); E.push([]); } return i; };
    for (const r of roads) { let a = no(r.pts[0], r.pts[1]); for (let k = 2; k < r.pts.length; k += 2) { const b = no(r.pts[k], r.pts[k + 1]); if (a !== b) { const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); E[a].push([b, d]); E[b].push([a, d]); } a = b; } }
    const comp = new Int32Array(N.length).fill(-1); let best = 0, bestN = 0, c = 0;
    for (let i = 0; i < N.length; i++) if (comp[i] < 0) { const q = [i]; comp[i] = c; for (let h = 0; h < q.length; h++) for (const [v] of E[q[h]]) if (comp[v] < 0) { comp[v] = c; q.push(v); } if (q.length > bestN) { bestN = q.length; best = c; } c++; }
    const perto = (x, z) => { let b = -1, d = 1e18; for (let i = 0; i < N.length; i++) if (comp[i] === best) { const e = (N[i][0] - x) ** 2 + (N[i][1] - z) ** 2; if (e < d) { d = e; b = i; } } return b; };
    const rota = (a, b) => {
      const D = new Float64Array(N.length).fill(1e18), P = new Int32Array(N.length).fill(-1), H = [[0, a]]; D[a] = 0;
      const push = (it) => { H.push(it); let i = H.length - 1; while (i && H[(i - 1) >> 1][0] > H[i][0]) { [H[i], H[(i - 1) >> 1]] = [H[(i - 1) >> 1], H[i]]; i = (i - 1) >> 1; } };
      const pop = () => { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let i = 0; for (;;) { let m = i * 2 + 1; if (m >= H.length) break; if (m + 1 < H.length && H[m + 1][0] < H[m][0]) m++; if (H[i][0] <= H[m][0]) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } } return top; };
      while (H.length) { const [d, u] = pop(); if (u === b) break; if (d > D[u]) continue; for (const [v, w] of E[u]) if (d + w < D[v]) { D[v] = d + w; P[v] = u; push([D[v], v]); } }
      const out = []; for (let u = b; u >= 0; u = P[u]) out.push(u); return out.reverse().flatMap((u) => N[u]);
    };
    const voltas = ['farol', 'riovermelho', 'porto', 'campogrande', 'dique', 'piedade', 'castroalves', 'mercado', 'pelourinho', 'santoantonio', 'montesserrat', 'bonfim', 'farol'].map((id) => Z.PORTS.find((p) => p.id === id));
    const rotas = [...voltas.slice(1).map((b, i) => [voltas[i], b]), ...Z.BOSSES.map((b) => [Z.PORTS.reduce((a, q) => (Math.hypot(q.x - b.x, q.z - b.z) < Math.hypot(a.x - b.x, a.z - b.z) ? q : a)), { ...b, name: b.place }]), ...Z.ZONES.map((z) => [voltas[0], { x: z.seeds[0][0], z: z.seeds[0][1], name: z.name }])];
    const resRotas = [];
    for (const [a, b] of rotas) { const pts = rota(perto(a.x, a.z), perto(b.x, b.z)); if (pts.length < 4) { resRotas.push({ de: a.name, para: b.name, erro: 'sem rota' }); continue; } const t = []; const m0 = metros; percorrer(Float32Array.from(pts), `${a.name} → ${b.name}`, t); resRotas.push({ de: a.name, para: b.name, metros: Math.round(metros - m0), travas: t.length, semDesvio: t.filter((q) => q.semDesvio).length }); }
    log(`rotas longas: ${resRotas.length}, travamentos ${resRotas.reduce((s, r) => s + (r.travas ?? 0), 0)}`);

    // ---------------- conectividade a pe (grade de 1 m, cidade inteira)
    const W = Math.floor(city.x1 - city.x0), Hh = Math.floor(city.z1 - city.z0), g = new Uint8Array(W * Hh); // 1 = bloqueado, 2 = visitado
    const disco = (x, z, r) => { for (let j = Math.floor(z - r - city.z0); j <= z + r - city.z0; j++) for (let i = Math.floor(x - r - city.x0); i <= x + r - city.x0; i++) if (i >= 0 && j >= 0 && i < W && j < Hh && (city.x0 + i + 0.5 - x) ** 2 + (city.z0 + j + 0.5 - z) ** 2 < r * r) g[j * W + i] = 1; };
    const vistos = new Set();
    for (const l of col.segs.values()) for (const s of l) if (!vistos.has(s)) { vistos.add(s); const dx = s.c - s.a, dz = s.d - s.b, ll = dx * dx + dz * dz || 1; for (let j = Math.max(0, Math.floor(Math.min(s.b, s.d) - R - city.z0)); j <= Math.min(Hh - 1, Math.max(s.b, s.d) + R - city.z0); j++) for (let i = Math.max(0, Math.floor(Math.min(s.a, s.c) - R - city.x0)); i <= Math.min(W - 1, Math.max(s.a, s.c) + R - city.x0); i++) { const x = city.x0 + i + 0.5, z = city.z0 + j + 0.5, t = Math.max(0, Math.min(1, ((x - s.a) * dx + (z - s.b) * dz) / ll)); if ((x - s.a - t * dx) ** 2 + (z - s.b - t * dz) ** 2 < R * R) g[j * W + i] = 1; } }
    for (const l of col.circ.values()) for (let q = 0; q < l.length; q += 3) disco(l[q], l[q + 1], l[q + 2] + R);
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) if (!g[j * W + i] && city.tooDeep(city.x0 + i + 0.5, city.z0 + j + 0.5)) g[j * W + i] = 1;
    const Q = new Int32Array(W * Hh); let qh = 0, qe = 0; const vai = (k) => { if (!g[k]) { g[k] = 2; Q[qe++] = k; } };
    const P0 = col.nearestFree(-2230, 4205, R); vai(Math.floor(P0.z - city.z0) * W + Math.floor(P0.x - city.x0));
    while (qh < qe) { const k = Q[qh++], i = k % W; if (i > 0) vai(k - 1); if (i < W - 1) vai(k + 1); if (k >= W) vai(k - W); if (k < W * (Hh - 1)) vai(k + W); }
    log(`área a pé a partir do Farol: ${(qe / 1e6).toFixed(1)} km²`);
    const J = await jogo, inal = [];
    for (const d of J.pts) { const p = col.nearestFree(d.x, d.z, 0.5, 40); let ok = false; if (p) for (let j = -1; j <= 1 && !ok; j++) for (let i = -1; i <= 1; i++) if (g[Math.floor(p.z - city.z0 + j) * W + Math.floor(p.x - city.x0 + i)] === 2) { ok = true; break; } const desloc = p ? Math.hypot(p.x - d.x, p.z - d.z) : 99; if (desloc > 8 && p) d.livre = [Math.round(p.x), Math.round(p.z)]; if (!ok || desloc > 8) inal.push({ ...d, ok, deslocado: +desloc.toFixed(1) }); }
    log(`destinos: ${J.pts.length} (marcos, chefes, ${J.fendas} fendas, NPCs, missões); inalcançáveis/deslocados: ${inal.length}`);
    // ---------------- resumo
    const conta = (L, f) => { const m = {}; for (const t of L) m[f(t)] = (m[f(t)] ?? 0) + 1; return m; };
    const resumo = { porCausa: conta(travas, (t) => t.causa), semDesvioPorCausa: conta(travas.filter((t) => t.semDesvio), (t) => t.causa), porTipoVia: conta(travas, (t) => t.cls), porZona: conta(travas, (t) => Z.zoneAt(t.x, t.z).id), inalcancaveis: inal, problemasMissao: J.problemas, falhasMarco: falhas, errosConsole: J.erros };
    console.log(JSON.stringify(resumo, null, 0).slice(0, 3000)); for (const r of resRotas) if (r.travas || r.erro) console.log('  rota', JSON.stringify(r));
    console.log('exemplos sem desvio:'); for (const t of travas.filter((t) => t.semDesvio && t.cls !== 'trilha').slice(0, 15)) console.log('  ', JSON.stringify(t));
    salvar('andar', { resumo, rotas: resRotas, travas, km: +(metros / 1000).toFixed(1) });
  } finally { await vite.close(); }
}
