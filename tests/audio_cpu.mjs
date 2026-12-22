// custo em "tempo real": agenda em fatias de 0,25 s como o jogo faz, e mede quanto a renderizacao leva
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage(); await page.goto('http://127.0.0.1:5199/@vite/client');
console.log(await page.evaluate(async () => {
  const { makeMixer } = await import('/src/audio/mixer.ts'), { Music } = await import('/src/audio/music.ts');
  const out = [];
  for (const [id, fight] of [['silencio', false], ['barra', false], ['barra', true], ['chefe', false]]) {
    const ctx = new OfflineAudioContext(2, 44100 * 32, 44100), m = new Music(makeMixer(ctx)); let js = 0, worst = 0;
    const tick = () => { if (id === 'silencio') return; const a = performance.now(); m.tick(0.3, fight); const d = performance.now() - a; js += d; worst = Math.max(worst, d); };
    if (id !== 'silencio') m.play(id); tick();
    for (let t = 0.25; t < 32; t += 0.25) ctx.suspend(t).then(() => { tick(); ctx.resume(); });
    const a = performance.now(); await ctx.startRendering(); const all = performance.now() - a;
    out.push(`${id}${fight ? '+combate' : ''}: render ${(all / 320).toFixed(1)}% de um nucleo, JS do agendador ${(js / 320).toFixed(2)}% (pior fatia ${worst.toFixed(0)}ms)`);
  }
  return out.join('\n');
}));
await browser.close();
