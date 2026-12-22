// dentro do jogo: contexto so apos gesto, sem erros; troca de tema; efeitos; bot mudo
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--enable-gpu'] });
for (const url of ['?auto=guerreiro', '?auto=mago&bot=1']) {
  const page = await browser.newPage(), errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { const A = window.AudioContext; window.__ctxs = []; window.AudioContext = class extends A { constructor(o) { super(o); window.__ctxs.push(this); } }; });
  await page.goto('http://127.0.0.1:5199/' + url); await page.waitForFunction('window.__ready', null, { timeout: 90000 });
  const antes = await page.evaluate('__ctxs.length');
  await page.mouse.click(500, 400); await page.keyboard.down('KeyW'); await page.waitForTimeout(2500); await page.keyboard.up('KeyW'); await page.keyboard.press('KeyQ'); await page.waitForTimeout(500);
  await page.evaluate(() => { const g = __g, a = g.player.a; for (const id of ['corte', 'rugido', 'gaivota', 'nao_existe']) g.bus.emit('sfx', { id, x: a.x + 3, z: a.z }); g.bus.emit('levelup', { level: 2 }); g.bus.emit('playerDeath', {}); g.bus.emit('respawn', {}); g.bus.emit('zone', { id: 'dique', name: 'Dique', sub: 'x', lv: [18, 24] }); g.bus.emit('loot', { item: { rarity: 4, name: 'Teste' } }); });
  await page.waitForTimeout(1500);
  console.log(url, 'audio', await page.evaluate('__ctxs.length'), 'contextos antes do gesto', antes, 'depois', await page.evaluate('__ctxs.map(c=>c.state+" t="+c.currentTime.toFixed(1))'), 'erros', errors.filter((e) => /src.audio/i.test(e)).slice(0, 5), 'outros erros', errors.length);
  await page.close();
}
await browser.close();
