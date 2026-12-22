// Campanha q1..q15, extras, fenda, barco e tela final, com avanço rápido (__step). Parte: node tests/jogador_4.mjs
import { abrir, ir, ok } from './jogador_base.mjs';
const j = await abrir(1024, 640, '?auto=guerreiro&bot=1'); const { p } = j;
const passo0 = () => j.ev(() => window.__step(0.05)); const passo = (s) => j.ev((s) => { const g = window.__g; for (let i = 0; i < s * 20; i++) { g.player.a.hp = g.player.a.hpMax; window.__step(0.05, 1, false); } }, s);
const dialogos = async (txt) => { for (let v = 0; v < 6; v++) { await passo(4); const d = await j.dlg(); if (!d) continue; txt?.push(d); await j.fecharDialogos(); } };
await j.ev(() => { window.__g.player.bot = { mx: 0, mz: 0, keys: new Set() }; });
// matar o que conta até a missão andar
const cacar = (cond) => j.ev((cond) => { const g = window.__g, f = new Function('g', 'return ' + cond), q = g.save.quest.id; let mortos = 0, voltas = 0; const c = { x: g.player.a.x, z: g.player.a.z };
  while (!f(g) && voltas < 60) { const a = voltas * 2.4, r = 20 + voltas * 6; g.teleport(c.x + Math.sin(a) * r, c.z + Math.cos(a) * r); for (let i = 0; i < 30; i++) { g.player.a.hp = g.player.a.hpMax; window.__step(0.05); } for (const m of [...g.actors]) if (m.kind === 'mob' && !m.dead && !f(g)) { const antes = g.save.quest.n + (g.save.side?.n ?? 0); g.kill(g.player.a, m); if (g.save.quest.n + (g.save.side?.n ?? 0) !== antes || g.save.quest.id !== q) mortos++; } voltas++; }
  return { mortos, voltas, ok: !!f(g) }; }, cond);
const info = () => j.ev(() => { const g = window.__g, s = g.save, q = g.questInfo?.(), t = q?.target; const livre = t && g.col.nearestFree(t.x, t.z, 0.5); if (t) g.col.ensure(t.x, t.z); return { id: s.quest.id, t: t && { x: Math.round(t.x), z: Math.round(t.z) }, agua: !!t && g.city.tooDeep(t.x, t.z), livre: livre ? Math.round(Math.hypot(livre.x - t.x, livre.z - t.z)) : null, title: q?.title, lv: s.level, gold: s.gold, shards: s.shards, itens: s.bag.length + Object.keys(s.equip).length, relics: s.relics.length }; });
const ALVO = { q2: 8, q6: 12, q9: 14, q12: 14, q14: 24 };
await dialogos();
for (let n = 1; n <= 15; n++) {
  const id = 'q' + n, a = await info(); if (a.id !== id) { ok(false, `esperava ${id}, está em ${a.id}`); break; }
  if (a.agua) ok(false, `${id}: alvo na água`);
  const t = a.t; let extra = '';
  if ([1, 5].includes(n)) { await j.ev(([x, z]) => window.__g.teleport(x, z + 1.5), [t.x, t.z]); await passo(2); extra = await j.ev(() => { const i = window.__g.near; i?.use(); return i?.label; }); }
  else if (ALVO[id]) { await j.ev(([x, z]) => window.__g.teleport(x, z), [t?.x ?? 0, t?.z ?? 0]); await passo(3); const r = await cacar(`g.save.quest.id !== '${id}'`); extra = `${r.mortos} abates em ${r.voltas} pontos`; }
  else if (n === 3) { await j.ev(([x, z]) => window.__g.teleport(x + 2, z), [t.x, t.z]); await passo(2); extra = await j.ev(() => { const g = window.__g, i = g.near; i?.use(); for (let k = 0; k < 2000 && g.save.quest.id === 'q3'; k++) { g.player.a.hp = g.player.a.hpMax; window.__step(0.05); for (const m of [...g.actors]) if (m.data.rift && !m.dead) g.kill(g.player.a, m); } return i?.label; }); await passo(2); ok(await j.ev(() => !!window.__g.interacts.find((i) => i.id.startsWith('bau_'))), 'fenda deixa baú'); await j.ev(() => window.__g.interacts.find((i) => i.id.startsWith('bau_'))?.use()); }
  else if (n === 8) { await j.ev(([x, z]) => window.__g.teleport(x, z), [t.x, t.z]); await passo(2); }
  else { await j.ev(([x, z]) => window.__g.teleport(x, z), [t.x, t.z]); await passo(2); extra = await j.ev(() => { const g = window.__g, i = g.near; if (i?.kind !== 'boss') return 'SEM SELO: ' + i?.label; i.use(); for (let k = 0; k < 40; k++) { g.player.a.hp = g.player.a.hpMax; window.__step(0.05); } const b = g.boss.active; if (!b) return 'chefe não nasceu'; g.kill(g.player.a, b); return i.label; }); await passo(3); }
  const txt = []; await dialogos(txt); if (n === 15) break;
  const d = await info(); ok(d.id === 'q' + (n + 1) && d.gold > a.gold && d.shards > a.shards && d.t && !d.agua && d.livre < 8, `${id} -> ${d.id} · nv ${a.lv}->${d.lv} · +${d.gold - a.gold} ouro +${d.shards - a.shards} estil. · itens ${a.itens}->${d.itens} · ${d.relics} relíq · alvo "${d.title}" ${d.t?.x},${d.t?.z} (folga ${d.livre}) · ${txt.length} diálogos · ${extra}`);
  if (n === 7) { await j.ev(() => dispatchEvent(new Event('beforeunload'))); ok(await j.ev(() => JSON.parse(localStorage.getItem('arca-de-salvador-v1')).chars.some((c) => c.quest.id === 'q8' && c.relics.length === 2)), 'salvo no meio (q8, 2 relíquias)'); }
}
await passo(3); await dialogos(); await j.wait(1800); await j.shot('30_final');
ok((await info()).id === 'fim' && (await info()).relics === 6, 'campanha termina com 6 relíquias'); ok(await p.locator('.fim').count() === 1, 'tela final');
if (await p.locator('.fim button').count()) await j.clicar('.fim button'); ok(await p.locator('.fim').count() === 0, 'continua explorando');
ok(!!(await info()).title, 'depois do fim há objetivo: ' + (await info()).title);
// extras
for (const [npc, id] of [['zefa', 's_caruru'], ['tiao', 's_roda'], ['damiao', 's_ferro'], ['quiteria', 's_almas'], ['lia', 's_lendas'], ['bira', 's_mare']]) {
  const falar = async () => { await j.ev((npc) => { const g = window.__g, pt = { zefa: [-2237, 4204], tiao: [-2223, 4203], damiao: [-2223, 4211], quiteria: [-1169, 1926], lia: [-2236, 3617], bira: [-341, 78] }[npc]; g.teleport(pt[0], pt[1] + 2); }, npc); await passo(2); await j.ev((npc) => window.__g.quests.talk(npc), npc); await passo(1); await j.fecharDialogos(); };
  await falar(); const a = await j.ev(() => window.__g.save.side?.id); if (a !== id) { ok(false, `extra ${id} não aceita (${a})`); continue; }
  const alvo = { s_caruru: [-2140, 4130], s_roda: [-2140, 4130], s_ferro: [420, -120], s_almas: [-2100, 4000], s_lendas: [420, -120], s_mare: null }[id];
  let prog; if (alvo) { await j.ev(([x, z]) => window.__g.teleport(x, z), alvo); await passo(2); prog = await cacar('g.save.side.n >= ({s_caruru:10,s_roda:20,s_ferro:10,s_almas:12,s_lendas:2})[g.save.side.id]'); } else { await j.ev(() => window.__g.quests.rift()); prog = { ok: true }; }
  const g0 = (await info()).gold; await falar(); ok(await j.ev((id) => !window.__g.save.side && window.__g.save.done.includes(id), id) && (await info()).gold > g0, `extra ${id} ${JSON.stringify(prog)}`);
}
// barco
await j.ev(() => window.__g.teleport(-341, 78)); await passo(2);
const barco = await j.ev(() => { const i = window.__g.interacts.find((i) => i.id.startsWith('barco')); if (!i) return null; const g = window.__g; g.teleport(i.x, i.z); i.use(); return true; }); await passo(3); await j.shot('31_forte');
let pos = await j.est(); ok(barco && await j.ev(() => !!window.__g.interacts.find((i) => i.id === 'bira_volta')), `barco leva ao forte (${pos.x},${pos.z})`);
await j.ev(() => dispatchEvent(new Event('beforeunload'))); await ir(p, '?bot=1'); await passo0(); await j.clicar('button', 'JOGAR'); await passo0(); await j.clicar('.slot button', 'Entrar'); await p.waitForFunction('window.__g.player && !document.querySelector(".load")', null, { polling: 200 }); await j.ev(() => { window.__g.player.bot = { mx: 0, mz: 0, keys: new Set() }; }); await passo(3);
const volta = await j.ev(() => { const g = window.__g, i = g.interacts.find((i) => i.id === 'bira_volta'); if (!i) return false; i.use(); return true; }); await passo(1); pos = await j.est(); ok(volta && Math.hypot(pos.x + 335, pos.z - 82) < 120, `recarregado no forte ainda há saveiro de volta (${pos.x},${pos.z})`);
console.log('erros:', j.erros.slice(0, 8)); await j.b.close();
