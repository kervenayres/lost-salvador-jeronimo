import { rmSync } from 'node:fs'; import { resolve } from 'node:path';
import { defineConfig } from 'vite';
// hmr desligado: varios agentes editam ao mesmo tempo; recarregue a pagina para ver mudancas
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5199, strictPort: true, hmr: false, watch: { ignored: ['**/tools/{herois,criaturas}/**', '**/data/raw/**', '**/shots/**', '**/docs/**'] } },
  worker: { format: 'es' },
  // o jogo le terrain.z e city.z; os .bin crus (12 MB) so servem a testes e ferramentas
  plugins: [((o = 'dist') => ({ name: 'sem-bin-cru', apply: 'build' as const, configResolved(c: any) { o = resolve(c.root, c.build.outDir); }, closeBundle() { for (const f of ['terrain.bin', 'city.bin']) rmSync(resolve(o, 'data', f), { force: true }); } }))()],
  build: { target: 'es2022', chunkSizeWarningLimit: 3000, rollupOptions: { input: { main: 'index.html', lab: 'lab.html' } } },
});
