// Captura de tela com GPU real.
// uso: node tools/shot.mjs "<url relativa>" saida.png [--w 1280] [--h 720] [--eval "js antes da foto"] [--wait ms] [--port 5199]
// ex.: node tools/shot.mjs "?auto=guerreiro&x=341&z=-3&nomobs=1" shots/pelo.png --wait 1500
//      node tools/shot.mjs "lab.html?mob=siri&anim=attack" shots/siri.png
import { chromium } from 'playwright-core'; import { mkdirSync } from 'node:fs'; import { dirname } from 'node:path';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; }; const W = +opt('w', 1280), H = +opt('h', 720), ev = opt('eval', ''), wait = +opt('wait', 300), port = opt('port', process.env.PORT ?? '5199'), [url, out] = a;
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
try {
  const p = await b.newPage({ viewport: { width: W, height: H } }); const seen = new Map(); p.on('console', (m) => { const t = `[${m.type()}] ${m.text()}`.slice(0, 400); if (/vite|GPU stall|Download the/.test(t)) return; const n = seen.get(t) ?? 0; seen.set(t, n + 1); if (n < 1) console.log(t); }); p.on('pageerror', (e) => console.log('[pageerror]', String(e.stack ?? e).slice(0, 600)));
  await p.goto(`http://127.0.0.1:${port}/${url}`); await p.waitForFunction('window.__ready||window.__error', null, { timeout: 45000 }); const err = await p.evaluate('window.__error'); if (err) console.log('[ERRO]', err); if (ev) { const r = await p.evaluate(ev); if (r !== undefined) console.log('eval:', JSON.stringify(r)); } await p.waitForTimeout(wait); if (out) { mkdirSync(dirname(out), { recursive: true }); await p.screenshot({ path: out }); console.log('ok', out); }
} finally { await b.close(); }
