/** Canvas sobreposto: números de dano, barras de vida dos inimigos e nomes de elites. */
import * as THREE from 'three';
import type { Game } from '../game/game';
import type { Actor } from '../core/types';
interface Num { x: number; y: number; z: number; txt: string; col: string; size: number; t: number; dur: number; vx: number; crit: boolean }
export function overlay(root: HTMLElement, g: Game) {
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; root.append(cv);
  const c = cv.getContext('2d')!, nums: Num[] = [], v = new THREE.Vector3(); let dirty = false, w = 0, hh = 0, dpr = 1;
  const add = (a: Actor, txt: string, col: string, size: number, crit = false) => { if (nums.length > 60) nums.shift(); nums.push({ x: a.x + (Math.random() - 0.5) * 0.7, y: a.y + a.lift + (a.model?.height ?? 1.6) * 0.85, z: a.z, txt, col, size, t: 0, dur: crit ? 1.15 : 0.85, vx: (Math.random() - 0.5) * 46, crit }); };
  g.bus.on('hit', (e) => { const mine = e.dst === g.player?.a; add(e.dst, e.dmg.toLocaleString('pt-BR'), mine ? '#ff5a4a' : e.crit ? '#ffd23a' : '#ffe9b8', mine ? 23 : e.crit ? 36 : 21, e.crit); });
  g.bus.on('heal', (e) => { if (e.v >= 2) add(e.dst, '+' + e.v, '#7dee6a', 19); });
  const project = (x: number, y: number, z: number) => { v.set(x, y, z).project(g.stage.camera); return v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 ? [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * hh] : null; };
  const txt = (t: string, x: number, y: number, size: number, col: string, bold = true) => { c.font = `${bold ? '700 ' : ''}${size}px Georgia,'Palatino Linotype',serif`; c.lineWidth = Math.max(3, size / 6); c.strokeStyle = '#0a0604e0'; c.strokeText(t, x, y); { const q = c.createLinearGradient(0, y - size * 0.75, 0, y + size * 0.1); q.addColorStop(0, '#fffbe8'); q.addColorStop(0.55, col); q.addColorStop(1, col); c.fillStyle = size > 16 ? q : col; } c.fillText(t, x, y); };
  const nome = (t: string, x: number, y: number, size: number, col: string) => { c.font = `700 ${size.toFixed(1)}px Georgia,'Palatino Linotype',serif`; c.lineWidth = 3; c.strokeStyle = '#0a0604e0'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
  return {
    clear() { nums.length = 0; },
    update(dt: number, s: number) {
      dpr = Math.min(1.5, devicePixelRatio); w = innerWidth; hh = innerHeight; const pw = Math.round(w * dpr), ph = Math.round(hh * dpr); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; dirty = false; }
      if (dirty) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); dirty = false; } if (!g.player) return;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textAlign = 'center'; c.lineJoin = 'round';
      for (const a of g.actors) {
        if (a.dead || a.kind !== 'mob') continue; const elite = (a.def_ as any)?.tier === 'elite', hurt = a.hp < a.hpMax, P = g.player.a, perto = (a.x - P.x) ** 2 + (a.z - P.z) ** 2 < 26 * 26, bravo = !a.data.calmo || a.data.state === 'fight'; if (!hurt && !elite && !perto) continue;
        const p = project(a.x, a.y + a.lift + (a.model?.height ?? 1.6) + 0.3, a.z); if (!p) continue; dirty = true;
        const bw = (elite ? 92 : 44) * s, bh = (elite ? 8 : 5) * s, x = p[0] - bw / 2, y = p[1];
        if (!elite && perto) nome(a.name, p[0], y - (hurt ? 5 : -3) * s, 12.5 * s, bravo ? '#ff4a3a' : '#e9e2cf'); if (!hurt && !elite) continue;
        c.fillStyle = '#0a0604d0'; c.fillRect(x - 1.5, y - 1.5, bw + 3, bh + 3); c.fillStyle = elite ? '#ff8a2a' : '#e0382e'; c.fillRect(x, y, bw * Math.max(0, a.hp / a.hpMax), bh); c.fillStyle = '#ffffff55'; c.fillRect(x, y, bw * Math.max(0, a.hp / a.hpMax), bh / 3);
        if (elite) { c.strokeStyle = '#d9a836'; c.lineWidth = 1; c.strokeRect(x - 2.5, y - 2.5, bw + 5, bh + 5); txt(`${a.name} · nv. ${a.level}`, p[0], y - 7 * s, 14 * s, bravo ? '#ff4a3a' : '#e9e2cf'); }
      }
      for (let i = nums.length - 1; i >= 0; i--) {
        const n = nums[i]; n.t += dt; if (n.t >= n.dur) { nums.splice(i, 1); continue; }
        const p = project(n.x, n.y, n.z); if (!p) continue; dirty = true; const k = n.t / n.dur, pop = k < 0.14 ? 1 + (1 - k / 0.14) * (n.crit ? 1 : 0.45) : 1;
        c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; const x = p[0] + n.vx * k * s, y = p[1] - (k * 62 - k * k * 24) * s;
        txt(n.crit ? n.txt + '!' : n.txt, x, y, n.size * pop * s, n.col); if (n.crit && n.col !== '#ff5a4a') txt('CRÍTICO', x, y - n.size * s * 0.95, 10 * s, '#ffb03a'); c.globalAlpha = 1;
      }
    },
  };
}
