// Título -> criar personagem de cada classe (vazio, comprido, acento) -> entrar -> diálogo -> andar, atacar, habilidades, esquiva, poção.
import { abrir, ir, ok } from './jogador_base.mjs';
const j = await abrir(); const { p } = j;
await j.wait(800); await j.shot('01_titulo');
await j.clicar('button', 'JOGAR'); await j.shot('02_slots');
const casos = [['Guerreiro', 'João Açaí da Conceição Bahia'], ['Mago', 'Iaiá'], ['Arqueiro', '<b>&"x\'']];
for (const [i, [cls, nome]] of casos.entries()) {
  if (i) { await ir(p); await j.wait(400); await j.clicar('button', 'JOGAR'); }
  await j.clicar('button', 'Criar herói'); await j.clicar('.classes button', cls); await j.wait(400);
  await j.clicar('button', 'Começar jornada'); // vazio
  ok(await p.locator('.namebar input').count() === 1, 'nome vazio não entra');
  await j.clicar('.namebar input'); await p.keyboard.type('   '); await p.keyboard.press('Enter'); ok(await p.locator('.namebar input').count() === 1, 'só espaços não entra');
  await p.keyboard.press('Control+a'); await p.keyboard.type(nome); await j.shot(`03_criar_${cls}`);
  await p.keyboard.press('Enter');
  await p.waitForFunction('window.__g.player && !document.querySelector(".load") && !document.querySelector(".title")', null, { timeout: 30000 });
  let e = await j.est(); ok(!!e, `entrou ${cls}: "${e?.nome}"`);
  await p.waitForSelector('.dlg', { timeout: 8000 }).catch(() => ok(false, 'diálogo inicial não abriu')); await j.wait(1500); await j.shot(`04_dialogo_${cls}`);
  const antes = await j.est(); await p.keyboard.down('w'); await j.wait(400); await p.keyboard.up('w'); ok((await j.est()).z === antes.z, 'não anda durante o diálogo');
  await j.tecla('g'); await j.tecla('Space'); await j.shot(`04b_dialogo_${cls}`); await j.fecharDialogos(); ok(!(await j.dlg()), 'diálogo fecha com teclas');
  await j.wait(400); await j.shot(`05_jogo_${cls}`);
  for (const [k, ax, sinal] of [['w', 'z', -1], ['s', 'z', 1], ['a', 'x', -1], ['d', 'x', 1]]) { const a = await j.est(); await p.keyboard.down(k); await j.wait(600); await p.keyboard.up(k); const b = await j.est(); ok((b[ax] - a[ax]) * sinal > 0.8, `anda com ${k}: ${(b[ax] - a[ax]).toFixed(1)} m em ${ax}`); }
  // foco perdido com tecla apertada
  await p.keyboard.down('d'); await j.wait(200); await j.ev(() => window.dispatchEvent(new Event('blur'))); await j.wait(100); const f1 = await j.est(); await j.wait(600); const f2 = await j.est(); ok(Math.abs(f2.x - f1.x) < 0.05, 'blur para o herói'); await p.keyboard.up('d');
  // mouse: atacar segurando o botão direito
  await j.ev(() => { window.__casts = []; window.__g.bus.on('cast', (c) => window.__casts.push(c.skill.key)); window.__ctx = []; addEventListener('contextmenu', (e) => window.__ctx.push(e.defaultPrevented)); });
  await p.mouse.move(800, 300); await p.mouse.down({ button: 'right' }); await j.wait(1600); await p.mouse.up({ button: 'right' }); await j.wait(200);
  let c = await j.ev(() => window.__casts); ok(c.filter((x) => x === 'RMB').length >= 2, `segurar botão direito ataca repetido: ${c.length}`);
  await p.mouse.click(20, 20, { button: 'right' }); await p.mouse.click(1100, 690, { button: 'right' }); await j.wait(100);
  const cm = await j.ev(() => window.__ctx); ok(cm.length >= 2 && cm.every(Boolean), `menu do navegador bloqueado (${cm.length} eventos)`);
  const n0 = (await j.ev(() => window.__casts)).length; await j.wait(700); ok((await j.ev(() => window.__casts)).length === n0, 'soltou o botão e parou de atacar');
  // habilidades
  await j.ev(() => { const g = window.__g; g.save.level = 30; g.spawner.enabled = false; g.spawner.clear(); g.refreshStats(true); window.__casts = []; });
  await p.mouse.move(820, 280);
  for (const k of 'qerfzxcv') { await j.ev(() => { const P = window.__g.player; P.mp = P.mpMax; P.cds = {}; }); await j.tecla(k, 120); if (k === 'r') await j.shot(`06_skill_${cls}`); await j.wait(1100); }
  c = await j.ev(() => window.__casts); const faltam = [...'QERFZXCV'].filter((k) => !c.includes(k)); ok(!faltam.length, `8 habilidades por tecla (faltam: ${faltam.join('') || 'nenhuma'})`);
  await j.wait(1500);
  // esquiva
  const d0 = await j.est(); await p.keyboard.down('w'); await j.tecla('Shift'); await p.keyboard.up('w'); await j.wait(150); const d1 = await j.est(); ok(d1.dashes === d0.dashes - 1 && Math.hypot(d1.x - d0.x, d1.z - d0.z) > 2, `esquiva (${Math.hypot(d1.x - d0.x, d1.z - d0.z).toFixed(1)} m)`);
  // poção
  await j.wait(600); await j.ev(() => { window.__g.player.a.hp = 10; }); const p0 = await j.est(); await j.tecla('1'); const p1 = await j.est(); ok(p1.pot === p0.pot - 1 && p1.hp > 10, `poção ${p0.pot}->${p1.pot}, vida ${p1.hp}`);
  // montaria e rolagem
  await j.wait(5500); await j.tecla('t'); ok((await j.est()).mounted, 'montaria com T'); await j.wait(300); await j.shot(`07_montaria_${cls}`); await j.tecla('t'); ok(!(await j.est()).mounted, 'desmonta com T');
  const z0 = await j.ev('__stage.distT'); await p.mouse.move(640, 300); await p.mouse.wheel(0, 300); await j.wait(150); ok((await j.ev('__stage.distT')) > z0, 'roda do mouse dá zoom');
  await j.ev(() => window.dispatchEvent(new Event('beforeunload')));
}
await ir(p); await j.clicar('button', 'JOGAR'); await j.wait(300); await j.shot('08_tres');
ok(await p.locator('.slot button', { hasText: 'Entrar' }).count() === 3, '3 personagens salvos'); ok(await p.locator('button', { hasText: 'Criar herói' }).count() === 0, 'não há 4º espaço');
console.log('erros:', j.erros.slice(0, 8)); await j.b.close();
