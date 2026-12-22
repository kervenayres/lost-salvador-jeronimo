// Servidor local do jogo pronto (pasta dist). Só atende este computador. uso: node tools/servir.mjs [--sem-navegador]
import { createServer } from 'node:http'; import { createReadStream, existsSync, statSync } from 'node:fs'; import { join, normalize, extname, sep } from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawn } from 'node:child_process';
const raiz = normalize(fileURLToPath(new URL('../dist', import.meta.url))), porta = 5180, url = `http://localhost:${porta}/`;
const tipo = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.bin': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const abre = () => { if (!process.argv.includes('--sem-navegador') && !process.env.ARCA_SEM_NAVEGADOR) spawn('cmd', ['/c', 'start', '""', url], { windowsVerbatimArguments: true, stdio: 'ignore' }); };
if (!existsSync(join(raiz, 'index.html'))) { console.log('A pasta dist não existe. Rode: npm run build'); process.exit(1); }
const s = createServer((q, r) => {
  let p; try { p = decodeURIComponent(new URL(q.url, url).pathname); } catch { r.writeHead(400).end(); return; }
  const f = normalize(join(raiz, p === '/' ? 'index.html' : p)); if (!f.startsWith(raiz + sep) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404, { 'X-Arca': '1' }).end('404'); return; }
  r.writeHead(200, { 'X-Arca': '1', 'Content-Type': tipo[extname(f)] ?? 'application/octet-stream', 'Content-Length': statSync(f).size, 'Cache-Control': /assets/.test(p) ? 'max-age=31536000, immutable' : 'no-cache' }); createReadStream(f).pipe(r);
});
s.on('error', async (e) => { if (e.code !== 'EADDRINUSE') throw e; const ok = await fetch(url).then((x) => x.headers.get('x-arca')).catch(() => null); if (ok) { console.log('O jogo já está aberto em ' + url); abre(); } else console.log(`A porta ${porta} está ocupada por outro programa. Feche-o e tente de novo.`); process.exitCode = ok ? 0 : 1; });
s.listen(porta, '127.0.0.1', () => { console.log(`\n  LOST SALVADOR - JERONIMO em ${url}\n  Deixe esta janela aberta enquanto joga. Para sair, feche-a.\n`); abre(); });
