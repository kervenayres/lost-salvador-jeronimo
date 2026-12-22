/** Minimapa (redondo, com cache) e mapa da cidade inteira, desenhados com os dados reais de Salvador. */
import type { Game } from '../game/game';
import { CHUNK, type City, type Road } from '../map/city';
import { BOSSES, PORTS, ZONES, zoneAt } from '../game/zones';

export type Target = { x: number; z: number } | null;
const AREA_C = ['#2f4a33', '#2c4f34', '#24422c', '#a8905c', '#4a4658', '#14405c', '#3a5c3a', '#4a4540', '#6a5238', '#3a3d4a', '#1d6a8a', '#35473a'];
const poly = (c: CanvasRenderingContext2D, p: ArrayLike<number>) => { c.moveTo(p[0], p[1]); for (let j = 2; j < p.length; j += 2) c.lineTo(p[j], p[j + 1]); };
/** desenha ruas, áreas e prédios dos blocos dados, em coordenadas do mundo (contexto já transformado) */
function drawChunks(c: CanvasRenderingContext2D, city: City, x0: number, z0: number, x1: number, z1: number, buildings: boolean, minW: number) {
  const [ax, az] = city.chunkOf(x0, z0), [bx, bz] = city.chunkOf(x1, z1), roads = new Map<number, Road>(), areas = new Set<number>();
  for (let i = ax - 1; i <= bx + 1; i++) for (let j = az - 1; j <= bz + 1; j++) {
    for (const a of city.areasIn(i, j)) if (!areas.has(a.i)) { areas.add(a.i); c.fillStyle = AREA_C[a.type] ?? '#333'; c.beginPath(); poly(c, a.pts); c.fill(); }
    for (const r of city.roadsIn(i, j)) roads.set(r.i, r);
  }
  strokeRoads(c, roads.values(), minW);
  if (!buildings) return;
  const marks = new Set(city.landmarks.map((l) => l.name));
  c.lineWidth = 0.6; c.strokeStyle = '#1a1420';
  for (let i = ax - 1; i <= bx + 1; i++) for (let j = az - 1; j <= bz + 1; j++) for (const b of city.buildingsIn(i, j)) { c.fillStyle = b.style === 4 || b.style === 7 || (b.name && marks.has(b.name)) ? '#d9a836' : b.style === 0 ? '#b57a58' : b.style === 1 ? '#8e6f66' : '#77718a'; c.beginPath(); poly(c, b.pts); c.closePath(); c.fill(); c.stroke(); }
}
function strokeRoads(c: CanvasRenderingContext2D, roads: Iterable<Road>, minW: number) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const r of roads) { if (r.cls > 3 && minW > 2) continue; c.strokeStyle = r.cls === 0 ? '#e8d29a' : r.cls >= 3 ? '#8d846c' : '#c7bda2'; c.lineWidth = Math.max(minW * (r.cls === 0 ? 1.8 : 1), r.w * 0.85); c.beginPath(); poly(c, r.pts); c.stroke(); }
}

export class Minimap {
  private cache = document.createElement('canvas'); private cx = 1e9; private cz = 1e9; private ctx: CanvasRenderingContext2D;
  private readonly span = 360; private readonly res = 2.6;
  constructor(public el: HTMLCanvasElement, private g: Game) { el.width = el.height = 420; this.ctx = el.getContext('2d')!; this.cache.width = this.cache.height = Math.round(this.span * this.res); }
  private rebuild(x: number, z: number) {
    const city = this.g.city, c = this.cache.getContext('2d')!, H = this.span / 2, x0 = x - H, z0 = z - H; this.cx = x; this.cz = z;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#242a3a'; c.fillRect(0, 0, this.cache.width, this.cache.height); c.setTransform(this.res, 0, 0, this.res, -x0 * this.res, -z0 * this.res);
    c.fillStyle = '#15506e'; for (let a = x0; a < x0 + this.span; a += 4) for (let b = z0; b < z0 + this.span; b += 4) if (city.isWater(a + 2, b + 2)) c.fillRect(a, b, 4.4, 4.4);
    drawChunks(c, city, x0, z0, x0 + this.span, z0 + this.span, true, 2.5);
  }
  draw(target: Target) {
    const g = this.g, P = g.player.a, c = this.ctx, S = 420, k = S / 150; // 150 m de diâmetro
    if (Math.hypot(P.x - this.cx, P.z - this.cz) > 80) this.rebuild(P.x, P.z);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2, 0, 7); c.clip();
    c.translate(S / 2, S / 2); c.rotate(g.stage.yaw); c.scale(k, k); c.translate(-P.x, -P.z);
    c.drawImage(this.cache, this.cx - this.span / 2, this.cz - this.span / 2, this.span, this.span);
    const dot = (x: number, z: number, r: number, f: string, sq = false) => { c.fillStyle = f; c.strokeStyle = '#000'; c.lineWidth = 2 / k; c.beginPath(); if (sq) { c.moveTo(x, z - r * 1.4); c.lineTo(x + r, z); c.lineTo(x, z + r * 1.4); c.lineTo(x - r, z); c.closePath(); } else c.arc(x, z, r, 0, 7); c.stroke(); c.fill(); };
    for (const p of PORTS) dot(p.x, p.z, 3.4, g.save.ports.includes(p.id) ? '#46d5ff' : '#687088', true);
    for (const i of g.interacts) if (!i.hidden) dot(i.x, i.z, i.kind === 'port' ? 2 : 2.6, i.kind === 'npc' ? '#ffd45a' : i.kind === 'rift' ? '#a86bff' : i.kind === 'chest' ? '#ffb03a' : i.kind === 'boss' ? '#ff6a3a' : '#7fe8ff', i.kind !== 'npc');
    for (const a of g.actors) if (!a.dead && a.team !== P.team && a.kind !== 'npc') dot(a.x, a.z, a.kind === 'boss' ? 6 : (a.def_ as any)?.tier === 'elite' ? 3.6 : 2, a.kind === 'boss' ? '#ff2a5a' : (a.def_ as any)?.tier === 'elite' ? '#ff9a2e' : '#ff4438');
    if (target) { const dx = target.x - P.x, dz = target.z - P.z, d = Math.hypot(dx, dz), m = 66, f = d > m ? m / d : 1; dot(P.x + dx * f, P.z + dz * f, 4.6, '#ffe27a', true); }
    c.restore(); c.save(); c.translate(S / 2, S / 2); c.rotate(g.stage.yaw + Math.PI - P.yaw); // seta do herói
    c.fillStyle = '#fff'; c.strokeStyle = '#1a1005'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -15); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
}

let base: HTMLCanvasElement | null = null; const BS = 0.3; // px por metro na imagem da cidade inteira
function buildBase(city: City) {
  if (base) return base;
  const fw = city.buf.meta.fw as number, fh = city.buf.meta.fh as number, fine = city.buf.meta.fine as number, im = new ImageData(fw, fh), d = im.data;
  for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
    const x = city.x0 + (i + 0.5) * fine, z = city.z0 + (j + 0.5) * fine, o = (j * fw + i) * 4;
    if (city.isWater(x, z)) { d[o] = 14; d[o + 1] = 48; d[o + 2] = 72; } else { const h0 = city.height(x, z), sh = Math.max(-18, Math.min(24, (h0 - city.height(x + 14, z + 14)) * 3.2)), t = Math.min(1, h0 / 80); d[o] = 42 + t * 26 + sh; d[o + 1] = 48 + t * 20 + sh; d[o + 2] = 62 + t * 4 + sh; }
    d[o + 3] = 255;
  }
  const t = document.createElement('canvas'); t.width = fw; t.height = fh; t.getContext('2d')!.putImageData(im, 0, 0);
  base = document.createElement('canvas'); base.width = Math.round((city.x1 - city.x0) * BS); base.height = Math.round((city.z1 - city.z0) * BS);
  const c = base.getContext('2d')!; c.drawImage(t, 0, 0, fw * fine * BS, fh * fine * BS); c.setTransform(BS, 0, 0, BS, -city.x0 * BS, -city.z0 * BS);
  const n = city.buf.meta.areas.length, areas = new Set<number>(), roads: Road[] = [];
  for (let i = 0; i < city.ncx; i++) for (let j = 0; j < city.ncz; j++) for (const a of city.areasIn(i, j)) if (!areas.has(a.i) && a.i < n) { areas.add(a.i); c.globalAlpha = 0.85; c.fillStyle = AREA_C[a.type] ?? '#333'; c.beginPath(); poly(c, a.pts); c.fill(); }
  for (let i = 0; i < city.roadCount; i++) roads.push(city.road(i));
  c.globalAlpha = 0.62; strokeRoads(c, roads, 3.4); c.globalAlpha = 1;
  // divisas das zonas
  c.fillStyle = '#d9a83688'; const s = 22;
  for (let x = city.x0; x < city.x1; x += s) for (let z = city.z0; z < city.z1; z += s) { if (city.isWater(x, z)) continue; const q = zoneAt(x, z); if (q !== zoneAt(x + s, z) || q !== zoneAt(x, z + s)) c.fillRect(x, z, 9, 9); }
  return base;
}

/** mapa em tela cheia com zoom, arraste e Marcos clicáveis */
export function worldMap(host: HTMLElement, g: Game, target: Target, travel: (x: number, z: number, name: string) => void) {
  const city = g.city, W = Math.round(Math.min(1060, (innerWidth * 0.9) / scaleOf())), H = Math.round(Math.min(640, (innerHeight * 0.82) / scaleOf()));
  const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio * scaleOf()); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; host.append(cv);
  const tip = document.createElement('div'); tip.className = 'map-tip pnl hidden'; host.append(tip);
  const c = cv.getContext('2d')!, img = buildBase(city), P = g.player.a; let k = 0.3, cx = P.x, cz = P.z;
  const clampView = () => { k = Math.max(H / (city.z1 - city.z0) * 0.98, Math.min(2.4, k)); cx = Math.max(city.x0, Math.min(city.x1, cx)); cz = Math.max(city.z0, Math.min(city.z1, cz)); };
  const S = (x: number, z: number): [number, number] => [W / 2 + (x - cx) * k, H / 2 + (z - cz) * k];
  const text = (t: string, x: number, y: number, size: number, col: string) => { c.font = `${size}px 'Palatino Linotype',Georgia,serif`; c.textAlign = 'center'; c.lineWidth = 3.5; c.strokeStyle = '#05060cdd'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
  const diamond = (x: number, y: number, r: number, f: string) => { c.beginPath(); c.moveTo(x, y - r * 1.4); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.4); c.lineTo(x - r, y); c.closePath(); c.fillStyle = f; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#000'; c.stroke(); };
  const draw = () => {
    clampView(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#0b2234'; c.fillRect(0, 0, W, H);
    const [ox, oy] = S(city.x0, city.z0); c.drawImage(img, ox, oy, (img.width / BS) * k, (img.height / BS) * k);
    if (k > 0.55) { const vx = W / 2 / k, vz = H / 2 / k; c.save(); c.translate(W / 2, H / 2); c.scale(k, k); c.translate(-cx, -cz); drawChunks(c, city, cx - vx, cz - vz, cx + vx, cz + vz, true, 1.2 / k); c.restore(); }
    for (const q of ZONES) { const [x, y] = S(q.seeds[0][0], q.seeds[0][1]); text(q.name.toUpperCase(), x, y - 26, 15, '#fbe6b0'); text(`nv. ${q.lv[0]}–${q.lv[1]}`, x, y - 11, 12, P.level >= q.lv[0] ? '#bfe8a0' : '#ff9a86'); }
    for (const b of BOSSES) { const [x, y] = S(b.x, b.z), got = g.save.relics.includes(b.relic); c.beginPath(); c.arc(x, y, 11, 0, 7); c.fillStyle = got ? '#2a5a30' : '#5a1020'; c.fill(); c.lineWidth = 2; c.strokeStyle = got ? '#9fe070' : '#ff6a4a'; c.stroke(); text(got ? '✓' : '☠', x, y + 5, 14, '#fff'); }
    for (const p of PORTS) { const [x, y] = S(p.x, p.z); diamond(x, y, 7, g.save.ports.includes(p.id) ? '#46d5ff' : '#5b6178'); if (k > 0.35) text(p.name, x, y + 22, 11, g.save.ports.includes(p.id) ? '#c8f4ff' : '#9aa0b8'); }
    if (target) { const [x, y] = S(target.x, target.z); diamond(x, y, 8, '#ffe27a'); text('Objetivo', x, y - 16, 12, '#ffe27a'); }
    const [px, py] = S(P.x, P.z); c.save(); c.translate(px, py); c.rotate(Math.PI - P.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#c0261a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -12); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fill(); c.stroke(); c.restore();
    text('N ▲', W - 34, 28, 16, '#f5d98a'); text('Roda: zoom · Arraste: mover · Clique num Marco azul ou num nome da lista para se teletransportar', W / 2, H - 12, 12, '#d8d2c0');
    const m = 500 * k; c.fillStyle = '#f5d98a'; c.fillRect(16, H - 16, m, 2); text('500 m', 16 + m / 2, H - 22, 11, '#f5d98a');
  };
  const pos = (e: MouseEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  const pick = (x: number, y: number) => { for (const p of PORTS) { const [a, b] = S(p.x, p.z); if (Math.hypot(x - a, y - b) < 13) return { port: p, html: `${p.name}<br><span class="dim">${g.save.ports.includes(p.id) ? 'Clique para viajar' : 'Marco ainda não descoberto'}</span>` }; } for (const q of BOSSES) { const [a, b] = S(q.x, q.z); if (Math.hypot(x - a, y - b) < 13) return { port: null, html: `${q.place}<br><span class="dim">${q.relicName} · nv. ${q.lv}${g.save.relics.includes(q.relic) ? ' · recuperada' : ''}</span>` }; } return null; };
  let drag: { x: number; y: number; moved: number } | null = null;
  cv.addEventListener('mousedown', (e) => { if (e.button) return; const [x, y] = pos(e); drag = { x, y, moved: 0 }; });
  cv.addEventListener('mousemove', (e) => { const [x, y] = pos(e); if (drag && e.buttons & 1) { drag.moved += Math.abs(x - drag.x) + Math.abs(y - drag.y); cx -= (x - drag.x) / k; cz -= (y - drag.y) / k; drag.x = x; drag.y = y; draw(); return; } const p = pick(x, y); tip.classList.toggle('hidden', !p); cv.style.cursor = p?.port && g.save.ports.includes(p.port.id) ? 'pointer' : 'grab'; if (p) { tip.innerHTML = p.html; tip.style.left = x + 26 + 'px'; tip.style.top = y + 4 + 'px'; } });
  cv.addEventListener('mouseup', (e) => { const [x, y] = pos(e), moved = drag?.moved ?? 9; drag = null; if (moved > 6 || e.button) return; const p = pick(x, y); if (p?.port && g.save.ports.includes(p.port.id)) travel(p.port.x, p.port.z, p.port.name); });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = pos(e), wx = cx + (x - W / 2) / k, wz = cz + (y - H / 2) / k; k *= e.deltaY < 0 ? 1.25 : 0.8; clampView(); cx = wx - (x - W / 2) / k; cz = wz - (y - H / 2) / k; draw(); }, { passive: false });
  // lista de destinos por região: viaja com um clique, sem procurar no mapa
  const L = document.createElement('div'); L.className = 'marcos'; host.append(L);
  for (const q of ZONES) { const ps = PORTS.filter((p) => zoneAt(p.x, p.z) === q); if (!ps.length) continue; const b = document.createElement('b'); b.textContent = `${q.name} · nv. ${q.lv[0]}–${q.lv[1]}`; L.append(b);
    for (const p of ps) { const e = document.createElement('button'), d = Math.hypot(p.x - P.x, p.z - P.z); e.innerHTML = `${p.name}<span>${d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km'}</span>`; e.onclick = () => travel(p.x, p.z, p.name); L.append(e); } }
  draw(); void CHUNK;
}
const scaleOf = () => parseFloat(document.getElementById('ui')!.style.getPropertyValue('--s')) || 1;
