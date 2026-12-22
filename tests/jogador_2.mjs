// Poção, diálogo com inimigo perto, NPC (G), aceitar/entregar missão extra, inventário, forja, habilidades, mapa, menu.
import { abrir, ir, ok } from './jogador_base.mjs';
const j = await abrir(); const { p } = j;
await j.clicar('button', 'JOGAR'); await j.clicar('button', 'Criar herói'); await j.clicar('.namebar input'); await p.keyboard.type('Zé'); await p.keyboard.press('Enter');
await p.waitForSelector('.dlg'); await j.fecharDialogos(); await j.ev(() => { window.__g.spawner.enabled = false; window.__g.spawner.clear(); });
await j.ev(() => { window.__g.player.a.hp = 10; }); await j.wait(600); await j.tecla('1', 200); let e = await j.est(); ok(e.pot === 4, `poção com tecla 1 (parado): ${e.pot}`);
// ir ate Tiao andando de verdade nao precisa: teleporta perto e usa G
const irPara = (x, z) => j.ev(([x, z]) => window.__g.teleport(x, z), [x, z]);
const npc = async (id) => { const n = await j.ev((id) => { const a = window.__g.actors.find((a) => a.data.npc === id); return a && { x: a.x, z: a.z }; }, id); await irPara(n.x, n.z + 1.4); await j.wait(500); };
await npc('tiao'); await j.shot('10_perto_tiao'); ok(/Falar com/.test(await p.locator('.prompt').textContent()), 'aviso [G] Falar');
await j.tecla('g'); await j.wait(700); e = await j.est(); ok(e.q === 'q2', `q1 entregue ao falar com Tião: ${e.q}`); await j.wait(1500); await j.shot('11_fim_q1'); await j.fecharDialogos(); await j.wait(2500); await j.fecharDialogos();
await npc('tiao'); await j.wait(500); await j.tecla('g'); await j.wait(600); ok(!!(await j.dlg()), 'diálogo da missão extra'); await j.fecharDialogos(); ok(await j.ev('__save.chars[0].side?.id === "s_roda"'), 'extra aceita');
await j.ev(() => { window.__g.save.side.n = 20; }); await npc('tiao'); await j.tecla('g'); await j.wait(600); await j.fecharDialogos(); ok(await j.ev('!__save.chars[0].side && __save.chars[0].done.includes("s_roda")'), 'extra entregue');
// inventário
await j.ev(() => { const g = window.__g; g.save.gold = 5000; g.save.shards = 100; for (const [slot, r] of [['arma', 3], ['elmo', 1], ['botas', 2], ['botas', 0], ['luvas', 2]]) g.loot.give(g.loot.make(5, { slot, rarity: r })); });
await j.tecla('i'); await j.wait(400); await j.shot('12_inv'); ok(await p.locator('.win').count() === 1, 'I abre o inventário');
const n0 = (await j.est()).bag; await p.locator('.bag .cell:not(:empty)').first().click(); await p.locator('.bag .cell:not(:empty)').first().hover(); await j.wait(200); await j.shot('13_inv_compara');
await j.clicar('.detail button', 'Equipar'); e = await j.est(); ok(e.bag === n0, `equipar troca com o equipado (${n0}->${e.bag})`);
await p.locator('.bag .cell:not(:empty)').first().click(); const g0 = (await j.est()).gold; await j.clicar('.detail button', 'Vender'); e = await j.est(); ok(e.gold > g0 && e.bag === n0 - 1, `vender: +${e.gold - g0} ouro`);
await p.locator('.bag .cell:not(:empty)').first().click(); const s0 = e.shards; await j.clicar('.detail button', 'Desmontar'); e = await j.est(); ok(e.shards > s0 && e.bag === n0 - 2, `desmontar: +${e.shards - s0} estilhaços`);
await p.locator('.doll .cell:not(.empty)').first().click(); await j.clicar('.detail button', 'Desequipar'); ok((await j.est()).bag === n0 - 1, 'desequipar');
await p.locator('.bag .cell:not(:empty)').first().dblclick(); await j.wait(150); ok((await j.est()).bag <= n0 - 1, 'clique duplo equipa');
await p.keyboard.press('i'); ok(await p.locator('.win').count() === 0, 'I fecha');
// forja pelo ferreiro
const f = await j.ev(() => { const i = window.__g.interacts.find((i) => i.id.startsWith('forja')); return i && { x: i.x, z: i.z }; }); await irPara(f.x, f.z); await j.wait(500); await j.tecla('g'); await j.wait(500); ok(await p.locator('.win').count() === 1, 'G no ferreiro abre a janela'); await j.shot('14_forja0');
ok(await p.locator('.tabs button.on', { hasText: 'Aprimorar' }).count() === 1, 'forja abre já na aba Aprimorar');

await p.locator('.hone .cell').first().click(); await j.wait(150); await j.shot('15_forja'); await j.clicar('.hone button', 'Aprimorar'); ok(await j.ev('Object.values(__save.chars[0].equip).some(i=>i.plus===1)'), 'aprimorar +1'); await j.clicar('.win > .x');
// habilidades
await j.ev(() => { const g = window.__g; g.save.skillPts = 3; }); await j.tecla('k'); await j.wait(300); await j.shot('16_skills'); await p.locator('.skr button:not(:disabled)').first().click(); ok(await j.ev('__save.chars[0].skillPts === 2'), 'ponto de habilidade gasto'); await p.keyboard.press('Escape'); ok(await p.locator('.win').count() === 0, 'Esc fecha a janela');
await j.tecla('j'); await j.wait(300); await j.shot('17_missoes'); await p.keyboard.press('j');
// mapa
await irPara(-2241, 3614); await j.wait(1200); await irPara(-2230, 4205); await j.wait(800);
await j.tecla('m'); await j.wait(800); await j.shot('18_mapa');
const clicarPorto = async (id) => { const pt = await j.ev((id) => { const cv = document.querySelector('.map-win canvas'), r = cv.getBoundingClientRect(), P = window.__g.player.a; const port = { farol: [-2230, 4205], porto: [-2241, 3614] }[id], W = parseFloat(cv.style.width), H = parseFloat(cv.style.height); const k = 0.3; return { x: r.left + ((W / 2 + (port[0] - P.x) * k) / W) * r.width, y: r.top + ((H / 2 + (port[1] - P.z) * k) / H) * r.height }; }, id); await p.mouse.move(pt.x, pt.y); await j.wait(100); await p.mouse.down(); await p.mouse.up(); };
await clicarPorto('porto'); await j.wait(1500); e = await j.est(); ok(Math.hypot(e.x + 2241, e.z - 3614) < 12, `viajou pelo mapa ao Porto (${e.x},${e.z})`);
// menu
await p.keyboard.press('Escape'); await j.wait(300); await j.shot('19_menu'); ok((await j.est()).paused, 'Esc pausa');
for (const q of ['Baixa', 'Média', 'Alta']) { await j.clicar('.opts button', q); } ok(await j.ev('__g.stage.quality') === 'alta', 'qualidade muda');
await p.locator('.opts input[type=range]').nth(0).click({ position: { x: 10, y: 8 } }); await p.locator('.opts input[type=range]').nth(1).click({ position: { x: 170, y: 8 } });
ok(await j.ev('__save.opts.music < 0.2 && __save.opts.sfx > 0.8'), 'volumes mudam');
await p.keyboard.press('Escape'); ok(!(await j.est()).paused, 'Esc continua');
// morte e renascimento
await j.ev(() => { const g = window.__g, a = g.player.a; g.kill(a, a); }); await j.wait(1800); await j.shot('20_morte'); ok(await p.locator('.death').count() === 1, 'tela de morte'); await p.keyboard.press('m'); ok(await p.locator('.win').count() === 0, 'M não abre morto'); await j.clicar('.death button'); await j.wait(400); e = await j.est(); ok(e.hp > 100 && !(await p.locator('.death').count()), 'renasceu');
// recarregar no meio e sair para o título
await j.wait(300); const antes = await j.est(); await ir(p); await j.clicar('button', 'JOGAR'); await j.clicar('.slot button', 'Entrar'); await p.waitForFunction('window.__g.player && !document.querySelector(".load")'); await j.wait(1500); e = await j.est();
ok(e.q === antes.q && e.gold === antes.gold && e.bag === antes.bag && Math.hypot(e.x - antes.x, e.z - antes.z) < 3, `recarregar mantém posição/itens/missão (${antes.x},${antes.z} -> ${e.x},${e.z})`);
await j.fecharDialogos(); await p.keyboard.press('Escape'); await j.clicar('.opts button', 'Trocar personagem'); await p.waitForFunction('window.__ready && document.querySelector(".title")', null, { timeout: 40000 }); ok(true, 'sair para o título');
await j.clicar('button', 'JOGAR'); await j.clicar('.slot button', 'Apagar'); await j.shot('21_apagar'); await j.clicar('.ask button', 'Cancelar'); ok(await p.locator('.slot button', { hasText: 'Entrar' }).count() === 1, 'cancelar não apaga'); await j.clicar('.slot button', 'Apagar'); await j.clicar('.ask button', 'Apagar'); ok(await p.locator('.slot button', { hasText: 'Entrar' }).count() === 0, 'apagar'); await ir(p); ok(await j.ev('__save.chars.length === 0'), 'apagado continua apagado após recarregar');
console.log('erros:', j.erros.slice(0, 8)); await j.b.close();
