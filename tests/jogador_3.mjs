// Telas em um tamanho de janela: node tests/jogador_3.mjs 1024 640. Acusa o que sai da janela.
import { abrir, ir, ok } from './jogador_base.mjs';
const [w, h] = process.argv.slice(2).map(Number), j = await abrir(w, h), { p } = j;
const cortados = () => j.ev(() => [...document.querySelectorAll('#ui button, #ui input, #ui .pnl, #ui .logo, #ui .credito, #ui .orb, #ui .mini')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || e.closest('.hidden') || e.closest('.bag') || e.closest('.marcos') || e.closest('.info') !== null && !e.classList.contains('info')) return false; return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).map((e) => (e.className || e.tagName) + ' ' + e.textContent.slice(0, 20)));
const ver = async (n) => { await j.wait(350); await j.shot(`${w}_${n}`); const c = await cortados(); ok(!c.length, `${w}x${h} ${n} ${c.length ? JSON.stringify(c.slice(0, 5)) : ''}`); };
await ver('titulo'); await j.clicar('button', 'JOGAR'); await ver('slots'); await j.clicar('button', 'Criar herói'); await ver('criar');
await j.clicar('.namebar input'); await p.keyboard.type('WWWWWWWWWWWWWWWW'); await p.keyboard.press('Enter');
await p.waitForSelector('.dlg', { timeout: 30000 }); await j.wait(1500); await ver('dialogo'); await j.fecharDialogos(); await j.wait(4500); await ver('jogo');
await j.ev(() => { const g = window.__g; g.spawner.enabled = false; g.spawner.clear(); g.save.gold = 999999; for (let i = 0; i < 12; i++) g.loot.give(g.loot.make(30, { minRarity: 3 })); });
await j.tecla('i'); await p.locator('.bag .cell:not(:empty)').first().click(); await ver('inv'); await j.clicar('.tabs button', 'Aprimorar'); await ver('forja'); await p.keyboard.press('Escape');
await j.tecla('k'); await ver('skills'); await p.keyboard.press('Escape'); await j.tecla('j'); await ver('missoes'); await p.keyboard.press('Escape'); await j.tecla('m'); await ver('mapa'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await ver('menu'); await p.keyboard.press('Escape');
// luta de chefe com aviso
await j.ev(() => { const g = window.__g; g.save.level = 30; g.save.quest = { id: 'q4', step: 1, n: 0 }; g.refreshStats(true); g.teleport(-2259, 4259); }); await j.wait(1500);
await j.tecla('g'); await j.wait(5000); await j.ev(() => { const g = window.__g; g.player.a.hp = g.player.a.hpMax; g.boss.announce('Fique perto do Rei Siri!', 8); g.bus.emit('zone', { id: 'x', name: 'Barra', sub: 's', lv: [1, 6] }); g.bus.emit('toast', { text: 'Aviso de teste', kind: 'warn' }); });
ok(await p.locator('.zone').count() === 0, 'nome da zona suprimido no chefe'); ok(await p.locator('.boss:not(.hidden)').count() === 1, 'barra do chefe'); await ver('chefe');
console.log('erros:', j.erros.slice(0, 6)); await j.b.close();
