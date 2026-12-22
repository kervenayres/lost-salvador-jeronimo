// abre o jogo pronto (dist, porta 5180) como um jogador: cria heroi com cliques, le o dialogo, anda e luta; mede quadros
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }), erros = []; p.on('pageerror', (e) => erros.push(String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && erros.push(m.text().slice(0, 300))); p.on('requestfailed', (r) => erros.push('falhou ' + r.url())); p.on('response', (r) => r.status() >= 400 && erros.push(r.status() + ' ' + r.url()));
  const t0 = Date.now(); await p.goto('http://localhost:5180/'); await p.getByText('JOGAR', { exact: true }).waitFor(); console.log('botão JOGAR em', Date.now() - t0, 'ms'); await p.waitForTimeout(3500); await p.screenshot({ path: 'shots/f1.png' });
  await p.getByText('JOGAR', { exact: true }).click(); await p.getByText('Criar herói').first().click(); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/f2.png' });
  await p.locator('input').first().fill('Dandara'); await p.getByRole('button', { name: /entrar|começar|criar|despertar/i }).last().click(); await p.waitForTimeout(6000); await p.screenshot({ path: 'shots/f3.png' });
  for (let i = 0; i < 10; i++) { await p.keyboard.press('g'); await p.waitForTimeout(300); }
  await p.waitForTimeout(500); await p.screenshot({ path: 'shots/f4.png' });
  await p.evaluate(() => { const q = (window.__q = []); let l = performance.now(); const f = (t) => { q.push(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.mouse.move(1200, 420); for (const k of ['w', 'd', 'w', 'a', 's']) { await p.keyboard.down(k); await p.waitForTimeout(1800); await p.keyboard.up(k); await p.mouse.down({ button: 'right' }); await p.waitForTimeout(700); await p.mouse.up({ button: 'right' }); await p.keyboard.press('q'); await p.waitForTimeout(500); }
  await p.screenshot({ path: 'shots/f5.png' }); const q = (await p.evaluate(() => window.__q)).slice(2).sort((x, y) => x - y); console.log('quadros', q.length, 'mediana', q[q.length >> 1].toFixed(1), 'p99', q[(q.length * 0.99) | 0].toFixed(1), 'pior', q.at(-1).toFixed(1)); console.log('erros', erros);
} finally { await b.close(); }
