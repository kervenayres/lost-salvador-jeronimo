// Modo CHEFES: cada chefe registrado em BOSS contra um robo que esquiva e ataca. opcoes: cls=guerreiro chefe=cuca max=240
import { abrirNavegador, emParalelo, salvar } from './comum.mjs';
import { preparar } from './lutar.mjs';
export async function chefes(o = {}) {
  const t0 = Date.now(), b = await abrirNavegador(), max = +(o.max ?? 300);
  try {
    const paginas = []; const pag = async (w) => (paginas[w] ??= await preparar(b).then(async (j) => { if (o.esquiva === '0') await j.p.evaluate(() => (window.__semEsquiva = true)); return j; }));
    const todos = ['rei_siri', 'mula', 'almirante', 'boitata', 'cuca', 'anhanga'], jobs = [];
    for (const [i, id] of todos.entries()) if (!o.chefe || o.chefe === id) for (const c of o.cls === 'todas' ? ['guerreiro', 'mago', 'arqueiro'] : [o.cls ?? ['guerreiro', 'mago', 'arqueiro'][i % 3]]) jobs.push([c, id]);
    const res = await emParalelo(Math.min(+(o.pag ?? 6), jobs.length), jobs, async ([c, id], w) => { const j = await pag(w), antes = new Map(j.erros); try { const r = await j.p.evaluate(([c, id, m]) => window.R.chefe(c, id, m), [c, id, max]); const novos = [...j.erros].filter(([k, v]) => v !== antes.get(k)); if (novos.length) r.errosConsole = novos.map(([k, v]) => `${v}× ${k}`); return r; } catch (e) { return { cls: c, chefe: id, erro: String(e.message).slice(0, 300) }; } });
    for (const r of res) console.log(JSON.stringify(r));
    salvar('chefes' + (o.esquiva === '0' ? '_sem_esquiva' : '') + (o.chefe ? '_' + o.chefe : ''), res); console.log(`tempo total ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  } finally { await b.close(); }
}
