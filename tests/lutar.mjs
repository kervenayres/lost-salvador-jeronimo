// Modo LUTAR: cada classe em cada zona contra bandos reais. opcoes: seg=100 cls=mago zona=barra pag=6
import { abrirNavegador, abrirJogo, emParalelo, salvar } from './comum.mjs';
import { fileURLToPath } from 'node:url';
export const INJETAR = fileURLToPath(new URL('./pagina.js', import.meta.url));
export async function preparar(b) { const j = await abrirJogo(b, '?auto=guerreiro&bot=1&nomobs=1&lv=10'); await j.p.addScriptTag({ path: INJETAR }); await j.p.evaluate(async () => { window.R = await window.__robo(); }); return j; }
export async function lutar(o = {}) {
  const t0 = Date.now(), b = await abrirNavegador(), seg = +(o.seg ?? 100), n = +(o.pag ?? 6);
  try {
    const paginas = []; const pag = async (w) => (paginas[w] ??= await preparar(b).then(async (j) => { if (o.esquiva === '0') await j.p.evaluate(() => (window.__semEsquiva = true)); return j; }));
    const Z = ['barra', 'vitoria', 'riovermelho', 'centro', 'brotas', 'comercio', 'dique', 'liberdade', 'itapagipe'], C = ['guerreiro', 'mago', 'arqueiro'];
    const jobs = []; for (const z of Z) for (const c of C) if ((!o.cls || o.cls === c) && (!o.zona || o.zona === z)) jobs.push([c, z]);
    const res = await emParalelo(Math.min(n, jobs.length), jobs, async ([c, z], w) => { const j = await pag(w); const antes = new Map(j.erros); try { const r = await j.p.evaluate(([c, z, s]) => window.R.lutar(c, z, s), [c, z, seg]); const novos = [...j.erros].filter(([k, v]) => v !== antes.get(k)); if (novos.length) r.errosConsole = novos.map(([k, v]) => `${v}× ${k}`); console.log(`  ${c} ${z}: ${r.abates} abates, ${((Date.now() - t0) / 1000).toFixed(0)} s`); return r; } catch (e) { return { cls: c, zona: z, erro: String(e.message).slice(0, 300) }; } });
    console.log('\nclasse     zona        nv abates ttk  golpes elite bando dano%/min hpMin mortes');
    for (const r of res) console.log(r.erro ? `${r.cls} ${r.zona} ERRO ${r.erro}` : `${r.cls.padEnd(10)} ${r.zona.padEnd(11)} ${String(r.nivel).padStart(2)} ${String(r.abates).padStart(6)} ${String(r.ttkComum).padStart(4)} ${String(r.golpesComum).padStart(5)} ${String(r.ttkElite ?? '-').padStart(6)} ${String(r.bando ?? '-').padStart(5)} ${String(r.danoPorMin).padStart(6)} ${String(r.hpMin).padStart(7)} ${String(r.mortes).padStart(5)}`);
    const prob = {}; for (const r of res) for (const [k, v] of Object.entries(r.problemas ?? {})) { (prob[k] ??= { n: 0, onde: [] }).n += v.n; prob[k].onde.push(`${r.cls}/${r.zona}${v.ex !== undefined ? ': ' + v.ex : ''}`); }
    console.log('\nproblemas:'); for (const [k, v] of Object.entries(prob)) console.log(`  ${k}: ${v.n}×  ${v.onde.slice(0, 4).join(' | ')}`);
    const erros = [...new Set(res.flatMap((r) => r.errosConsole ?? []))]; console.log('erros de console:', erros.length ? erros.slice(0, 8) : 'nenhum');
    salvar('lutar' + (o.esquiva === '0' ? '_sem_esquiva' : '') + (o.cls || o.zona ? `_${o.cls ?? ''}${o.zona ?? ''}` : ''), { seg, resultados: res, problemas: prob });
    console.log(`tempo total ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  } finally { await b.close(); }
}
