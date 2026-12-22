// Ajudantes do "primeiro jogador": mouse e teclado de verdade (page.mouse / page.keyboard).
import { chromium } from 'playwright-core'; import { mkdirSync } from 'node:fs';
export const BASE = `http://127.0.0.1:${process.env.PORT ?? 5199}/`;
mkdirSync('shots', { recursive: true });
export async function abrir(w = 1280, h = 720, query = '') {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const p = await b.newPage({ viewport: { width: w, height: h } }), erros = [];
  p.on('console', (m) => { const t = m.text(); if (m.type() === 'error') erros.push(t.slice(0, 300)); });
  p.on('pageerror', (e) => erros.push('[pageerror] ' + String(e.stack ?? e).slice(0, 400)));
  await ir(p, query);
  const api = {
    b, p, erros,
    ev: (s, a) => p.evaluate(s, a),
    wait: (ms) => p.waitForTimeout(ms),
    shot: (n) => p.screenshot({ path: `shots/jog_${n}.png` }),
    async clicar(sel, texto) { const l = texto ? p.locator(sel, { hasText: texto }).first() : p.locator(sel).first(); await l.waitFor({ timeout: 8000 }); const r = await l.boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(120); },
    async tecla(k, ms = 70) { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); await p.waitForTimeout(60); },
    est: () => p.evaluate(() => { const g = window.__g, s = g.save, a = g.player?.a; return s && { nome: s.name, x: +a.x.toFixed(1), z: +a.z.toFixed(1), hp: Math.round(a.hp), mp: Math.round(g.player.mp), lv: s.level, pot: s.potions, q: s.quest.id, n: s.quest.n, dashes: g.player.dashes, mounted: g.player.mounted, gold: s.gold, shards: s.shards, bag: s.bag.length, paused: g.paused }; }),
    dlg: () => p.evaluate(() => { const d = document.querySelector('.dlg'); return d ? d.querySelector('.nm').textContent + ': ' + d.querySelector('.ln').textContent : null; }),
    async fecharDialogos() { let n = 0; while (await p.locator('.dlg').count() && n++ < 30) { await p.keyboard.press('g'); await p.waitForTimeout(90); } return n; },
  };
  return api;
}
export async function ir(p, query = '') { await p.goto(BASE + query, { timeout: 60000 }); await p.waitForFunction('window.__ready||window.__error', null, { timeout: 60000 }); const e = await p.evaluate('window.__error'); if (e) throw new Error(e); }
export const ok = (cond, msg) => console.log(cond ? 'OK   ' : 'FALHA', msg);
