// Utilidades do robo testador: navegador unico, paginas paralelas e saida em shots/bot_*.json
import { chromium } from 'playwright-core'; import { writeFileSync, mkdirSync } from 'node:fs';
export const BASE = `http://127.0.0.1:${process.env.PORT ?? 5199}/`;
export const abrirNavegador = () => chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
export async function abrirJogo(b, query) {
  const ctx = await b.newContext({ viewport: { width: 480, height: 270 } }), p = await ctx.newPage(), erros = new Map();
  const nota = (t) => { t = t.slice(0, 300); erros.set(t, (erros.get(t) ?? 0) + 1); };
  p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || (m.type() === 'warning' && /\[|THREE/.test(t) && !/GPU stall|vite/.test(t))) nota(t); });
  p.on('pageerror', (e) => nota('[pageerror] ' + String(e.stack ?? e)));
  for (let t = 0; ; t++) { try { await p.goto(BASE + query, { timeout: 90000, waitUntil: 'domcontentloaded' }); await p.waitForFunction('window.__ready||window.__error', null, { timeout: 90000 }); break; } catch (e) { if (t >= 1) throw e; console.log('  (recarregando a pagina)'); } }
  const err = await p.evaluate('window.__error'); if (err) throw new Error(err);
  return { p, erros, fechar: () => ctx.close() };
}
export async function emParalelo(n, itens, f) { const fila = itens.map((x, i) => [x, i]), out = new Array(itens.length); await Promise.all(Array.from({ length: n }, async (_, w) => { while (fila.length) { const [x, i] = fila.shift(); out[i] = await f(x, w); } })); return out; }
export function salvar(nome, dados) { mkdirSync('shots', { recursive: true }); writeFileSync(`shots/bot_${nome}.json`, JSON.stringify(dados, null, 1)); console.log(`-> shots/bot_${nome}.json`); }
