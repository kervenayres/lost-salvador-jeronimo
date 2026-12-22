// Renderiza cada tema, efeito, frase e ambiente com OfflineAudioContext e grava shots/audio_*.wav
// uso: node tests/audio_render.mjs [filtro]
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage(), errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://127.0.0.1:5199/@vite/client');
const jobs = await page.evaluate(async () => {
  const [{ THEMES }, { SFX }] = await Promise.all([import('/src/audio/music.ts'), import('/src/audio/sfx.ts')]);
  return [...Object.keys(THEMES).map((id) => ['tema', id]), ['combate', 'barra'], ['chefe2', 'chefe'], ['frase', 'triunfo'], ['frase', 'morte'], ...['mar', 'vento', 'cigarra'].map((k) => ['amb', k]), ...Object.keys(SFX).map((id) => ['sfx', id])];
});
const filtro = process.argv[2];
for (const [kind, id] of jobs) {
  if (filtro && !`${kind}_${id}`.includes(filtro)) continue;
  const r = await page.evaluate(async ([kind, id]) => {
    const { makeMixer } = await import('/src/audio/mixer.ts'), { Music } = await import('/src/audio/music.ts'), S = await import('/src/audio/sfx.ts');
    const long = ['tema', 'combate', 'chefe2'].includes(kind), secs = long ? (id === 'chefe' ? 30 : 64) : kind === 'sfx' ? S.SFX[id][0] + 1.2 : 9;
    const ctx = new OfflineAudioContext(2, Math.ceil(secs * 44100), 44100), mx = makeMixer(ctx, 0.8, 0.8), t0 = performance.now();
    if (long) {
      const m = new Music(mx); m.heat = kind === 'chefe2' ? 2 : 0; m.play(id);
      if (kind === 'combate') { m.tick(secs, true); } else m.tick(secs, false);
    } else if (kind === 'sfx') new S.Sfx(ctx, mx.sfx, mx.sfxRev).play(id, 1, 0, 1, 0.02);
    else if (kind === 'frase') new Music(mx).sting(id);
    else { const s = ctx.createBufferSource(); s.buffer = S.ambient(22050, id).toBuffer(ctx); s.loop = true; s.connect(mx.sfx); s.start(); }
    const prep = performance.now() - t0, buf = await ctx.startRendering(), cost = performance.now() - t0;
    const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, pcm = new Int16Array(n * 2);
    for (let i = 0; i < n; i++) { pcm[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
    let bin = ''; const u = new Uint8Array(pcm.buffer); for (let i = 0; i < u.length; i += 32768) bin += String.fromCharCode(...u.subarray(i, i + 32768));
    return { b64: btoa(bin), prep, cost, secs };
  }, [kind, id]);
  const data = Buffer.from(r.b64, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  writeFileSync(new URL(`shots/audio_${kind}_${id}.wav`, root), Buffer.concat([h, data]));
  if (kind !== 'sfx') console.log(kind, id, `preparo ${r.prep.toFixed(0)}ms total ${r.cost.toFixed(0)}ms para ${r.secs}s`);
}
console.log('jobs', jobs.length, 'erros', errors.slice(0, 5));
await browser.close();
