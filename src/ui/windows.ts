/** Janelas: inventário/aprimorar, habilidades, missões, mapa e menu. */
import type { UiCtx } from './ui';
import type { Item, Slot, SkillDef, Stats } from '../core/types';
import { RARITY, plusMul, xpNeed, computeStats } from '../game/balance';
import { BOSSES } from '../game/zones';
import { writeSave } from '../game/save';
import { golpe, icon, peca } from './icons';
import { btn, esc, h, type Tooltip } from './dom';
import { worldMap, type Target } from './map';

export const CREDITOS = 'Mapa © colaboradores do OpenStreetMap (ODbL) · Relevo: Terrarium/Mapzen (AWS Terrain Tiles) · Corpo humano dos heróis: Z-Anatomy / BodyParts3D (DBCLS), CC BY-SA 4.0';
export type WinId = 'inv' | 'skills' | 'quests' | 'map' | 'menu';
interface ItemsApi { equip(i: Item): void; unequip(s: Slot): void; sell(i: Item): void; salvage(i: Item): void; honeCost(i: Item): { gold: number; shards: number; chance: number }; hone(i: Item): boolean }
const SLOTS: [Slot, string][] = [['elmo', 'Elmo'], ['amuleto', 'Amuleto'], ['arma', 'Arma'], ['peito', 'Peitoral'], ['luvas', 'Luvas'], ['botas', 'Botas']];
const STAT: Record<keyof Stats, string> = { atk: 'Ataque', hp: 'Vida', mp: 'Recurso', def: 'Defesa', crit: 'Crítico', critDmg: 'Dano crítico', haste: 'Aceleração', speed: 'Velocidade' };
const PCT = new Set(['crit', 'critDmg', 'haste']);
const val = (it: Item | undefined, k: keyof Stats) => { const v = it?.stats[k] ?? 0; return k === 'atk' || k === 'hp' || k === 'def' || k === 'mp' ? v * plusMul(it?.plus ?? 0) : v; };
const fmt = (k: string, v: number) => (PCT.has(k) ? (v * 100).toFixed(1) + '%' : k === 'speed' ? v.toFixed(2) : String(Math.round(v)));
export const RELIC_COLOR: Record<string, string> = { mar: '#2fb8ff', fogo: '#ff6a2a', memoria: '#c48bff', luz: '#ffe27a', agua: '#3fe0b0', ceu: '#e8f4ff' };
export const skillTip = (s: SkillDef, resource: string, level: number, unlocked: boolean, cd: number) => `<b>${esc(s.name)}</b> <span class="dim">[${s.key === 'RMB' ? 'botão direito' : s.key}]</span><br><span style="color:#8fd0ff">${s.cost ? `${s.cost} de ${esc(resource)}` : 'Sem custo'}</span> · recarga ${cd.toFixed(1)} s · nv. ${level}<br>${esc(s.desc)}${(s.tags ?? []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}${unlocked ? '' : `<br><span class="down">Libera no nível ${s.unlock}</span>`}`;

export interface WinEnv { ctx: UiCtx; tip: Tooltip; target(): Target; close(): void; toast(t: string, k?: 'warn' | 'good'): void; changed(): void }

export function buildWindow(id: WinId, host: HTMLElement, env: WinEnv) {
  const { ctx, tip } = env, g = ctx.game, items = () => (g as any).items as ItemsApi | undefined;
  const shade = h('shade', '', host), win = h('win pnl', '', shade), body = document.createElement('div');
  const title = (t: string) => { h('head', `<h2>${t}</h2><div class="hr"></div>`, win); win.append(body); };
  btn('✕', env.close, win, 'x');
  const commit = () => { writeSave(ctx.save); env.changed(); };

  if (id === 'inv') {
    let tab: 'eq' | 'hone' = (g as any).abaInv ?? 'eq', sel: Item | null = null, result: '' | 'ok' | 'no' = '';
    (g as any).abaInv = undefined; title('Inventário');
    const render = () => {
      tip.hide(); body.innerHTML = ''; const s = g.save, tabs = h('tabs', '', body);
      for (const [k, n] of [['eq', 'Equipamento'], ['hone', 'Aprimorar']] as const) btn(n, () => { tab = k; result = ''; render(); }, tabs, tab === k ? 'on' : '');
      const equipped = Object.values(s.equip).filter(Boolean) as Item[]; if (sel && !equipped.includes(sel) && !s.bag.includes(sel)) sel = null;
      const cols = h('cols', '', body);
      const cell = (it: Item | undefined, slot: Slot, parent: HTMLElement) => {
        const d = h('cell' + (it ? '' : ' empty') + (it && it === sel ? ' sel' : ''), peca(slot, it?.cls ?? s.cls) + (it?.plus ? `<b>+${it.plus}</b>` : ''), parent);
        if (it) { const col = RARITY[it.rarity].color; d.style.setProperty('--cr', col); d.onclick = () => { sel = it; result = ''; g.bus.emit('sfx', { id: 'ui_clique' }); render(); }; d.ondblclick = () => { const a = items(); if (a && s.bag.includes(it) && (!it.cls || it.cls === s.cls)) { a.equip(it); commit(); render(); } }; tip.bind(d, () => `<b style="color:${col}">${esc(it.name)}${it.plus ? ' +' + it.plus : ''}</b><br><span class="dim">${RARITY[it.rarity].name} · poder ${it.ilvl}</span>`); } else tip.bind(d, () => SLOTS.find((q) => q[0] === slot)![1]);
      };
      const left = h('', '', cols), doll = h('doll', '', left);
      for (const [slot, col, row] of [['elmo', 1, 1], ['peito', 1, 2], ['botas', 1, 3], ['amuleto', 3, 1], ['luvas', 3, 2], ['arma', 3, 3]] as [Slot, number, number][]) { const w = h('', '', doll); w.style.cssText = `grid-column:${col};grid-row:${row}`; cell(s.equip[slot], slot, w); }
      const fig = h('fig', '', doll, 'img') as HTMLImageElement; fig.src = `ui/${s.cls}.webp`; fig.alt = '';
      const st = computeStats(g.hero, s); h('', `<div class="hr"></div><table style="width:100%;font-size:13px">${(Object.keys(STAT) as (keyof Stats)[]).map((k) => `<tr><td class="dim">${STAT[k]}</td><td style="text-align:right">${k === 'critDmg' || k === 'crit' || k === 'haste' ? Math.round(st[k] * 100) + '%' : fmt(k, st[k])}</td></tr>`).join('')}</table>`, left);
      const center = h('', '', cols); center.style.width = '416px';
      h('gold', `<span>${icon('moeda')}${s.gold.toLocaleString('pt-BR')}</span><span>${icon('estilhaco')}${s.shards} estilhaços</span><span class="dim">Bolsa ${s.bag.length}</span>`, center).style.marginBottom = '8px';
      if (tab === 'eq') { const bag = h('bag', '', center), n = Math.max(42, Math.ceil(s.bag.length / 7) * 7); for (let i = 0; i < n; i++) { const it = s.bag[i]; if (it) cell(it, it.slot, bag); else h('cell', '', bag).style.cursor = 'default'; } }
      else {
        const box = h('hone', '', center);
        if (!sel) h('dim', 'Escolha uma peça equipada (à esquerda) ou da bolsa:', box); 
        const pick = h('', '', box); pick.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap;justify-content:center;margin:8px 0;max-height:118px;overflow:auto'; for (const it of [...equipped, ...s.bag]) cell(it, it.slot, pick);
        if (!equipped.length && !s.bag.length) h('dim', 'Você ainda não tem equipamentos.', box);
        if (sel) {
          const it = sel, a = items(), big = h('big' + (result ? ' flash-' + result : ''), peca(it.slot, it.cls ?? s.cls), box); big.style.color = RARITY[it.rarity].color;
          h('res ' + (result === 'ok' ? 'up' : 'down'), result === 'ok' ? 'SUCESSO!' : result === 'no' ? 'FALHOU' : '', box);
          h('', `<span style="color:${RARITY[it.rarity].color}">${esc(it.name)}</span> &nbsp; <b>+${it.plus}</b>${it.plus < 15 ? ` → <b class="up">+${it.plus + 1}</b>` : ' (máximo)'}`, box);
          if (it.plus < 15 && a) { const c = a.honeCost(it), ok = s.gold >= c.gold && s.shards >= c.shards; h('gold', `<span class="${s.gold < c.gold ? 'down' : ''}">${icon('moeda')}${c.gold}</span><span class="${s.shards < c.shards ? 'down' : ''}">${icon('estilhaco')}${c.shards}</span><span>Chance: ${Math.round(c.chance * 100)}%</span>`, box).style.justifyContent = 'center'; const b = btn('Aprimorar', () => { result = a.hone(it) ? 'ok' : 'no'; commit(); render(); }, box, 'pri'); b.disabled = !ok; b.style.marginTop = '10px'; }
          else if (!a) h('dim', 'A bigorna ainda está fechada.', box);
        }
      }
      const det = h('detail', '', cols);
      if (!sel) { h('dim', 'Selecione uma peça para ver detalhes e comparar.<br><br>Clique duplo equipa.', det); return; }
      const it = sel, on = s.equip[it.slot], isOn = on === it, keys = (Object.keys(STAT) as (keyof Stats)[]).filter((k) => val(it, k) || val(on, k));
      det.innerHTML = `<h3 style="color:${RARITY[it.rarity].color}">${esc(it.name)}${it.plus ? ' +' + it.plus : ''}</h3><div class="dim">${RARITY[it.rarity].name} · ${SLOTS.find((q) => q[0] === it.slot)![1]} · poder ${it.ilvl}${isOn ? ' · <span class="up">equipado</span>' : ''}</div><div class="hr"></div><table>${keys.map((k) => { const d = val(it, k) - val(on, k); return `<tr><td>${STAT[k]}</td><td>${fmt(k, val(it, k))}</td><td style="width:74px" class="${d > 1e-6 ? 'up' : 'down'}">${isOn || Math.abs(d) < 1e-6 ? '' : (d > 0 ? '▲ ' : '▼ ') + fmt(k, Math.abs(d))}</td></tr>`; }).join('')}</table>${!isOn && on ? `<div class="dim">Comparado com: ${esc(on.name)}${on.plus ? ' +' + on.plus : ''}</div>` : ''}${it.cls && it.cls !== s.cls ? '<div class="down">Outra classe</div>' : ''}`;
      const a = items(), bs = h('btns', '', det), act = (f: (a: ItemsApi) => void) => () => { if (!a) return; f(a); commit(); render(); };
      if (isOn) btn('Desequipar', act((a) => a.unequip(it.slot)), bs).disabled = !a;
      else { btn('Equipar', act((a) => a.equip(it)), bs, 'pri').disabled = !a || (!!it.cls && it.cls !== s.cls); // peça épica ou lendária pede um segundo clique
        const cuida = (nome: string, f: (a: ItemsApi) => void, cls?: 'bad') => { let certo = it.rarity < 3; const b: HTMLButtonElement = btn(nome, () => { if (!certo) { certo = true; b.textContent = 'Confirmar?'; return; } act(f)(); }, bs, cls); b.disabled = !a; }; cuida('Vender', (a) => a.sell(it)); cuida('Desmontar', (a) => a.salvage(it), 'bad'); }
    };
    render();
  }

  if (id === 'skills') {
    title('Habilidades');
    const render = () => {
      tip.hide(); body.innerHTML = ''; const s = g.save; h('head', `Pontos disponíveis: <b style="color:#46d5ff;font-size:20px">${s.skillPts}</b> <span class="dim">· 1 por nível · cada grau reduz a recarga e fortalece o golpe</span>`, body).style.marginBottom = '10px';
      const grid = h('skl', '', body);
      for (const k of g.hero.skills) {
        const lv = s.skillLv[k.id] ?? 1, un = s.level >= k.unlock, row = h('skr', '', grid), ic = h('sk' + (un ? '' : ' lock') + (k.key === 'RMB' ? ' rmb' : ''), golpe(s.cls, k.key) + `<kbd>${k.key === 'RMB' ? 'BD' : k.key}</kbd>`, row); ic.style.margin = '0';
        h('tx', `<b>${esc(k.name)}</b>${(k.tags ?? []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}<br>${esc(k.desc)}<br><span class="dim">${un ? `recarga ${g.player.cdOf(k).toFixed(1)} s · ${k.cost} ${esc(g.hero.resource)}` : `libera no nível ${k.unlock}`}</span><div class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>`, row);
        const b = btn('+', () => { if (s.skillPts <= 0 || lv >= 10) return; s.skillLv[k.id] = lv + 1; s.skillPts--; commit(); render(); }, row, 'pri'); b.disabled = !un || s.skillPts <= 0 || lv >= 10; b.style.padding = '6px 12px';
      }
    };
    render();
  }

  if (id === 'quests') {
    title('Missões e Relíquias'); const s = g.save, q = (g as any).questInfo?.() as { title: string; text: string; progress?: string | number } | null | undefined;
    const box = h('quest', `<h4>${icon('missao')}${esc(q?.title ?? 'Nenhuma missão ativa')}</h4><p>${esc(q?.text ?? 'Explore a cidade e converse com quem precisar de ajuda.')}</p>${q?.progress != null ? `<div class="pg">${esc(String(q.progress))}</div>` : ''}`, body); box.style.cssText = 'max-width:620px;margin:0 auto';
    h('head', `<div class="hr"></div><h2>Relíquias ${s.relics.length}/6</h2><div class="dim" style="font-size:12px;margin-bottom:10px">Cada Relíquia recuperada concede +4% de Vida e Ataque.</div>`, body);
    const grid = h('relics', '', body);
    for (const b of BOSSES) { const got = s.relics.includes(b.relic), d = h('relic' + (got ? ' got' : ''), `<div class="gem"></div><b style="color:#f5d98a">${b.relicName}</b><br>${b.place}<br><span class="${got ? 'up' : 'dim'}">${got ? 'Recuperada' : `Guardião de nível ${b.lv}`}</span>`, grid); (d.firstElementChild as HTMLElement).style.color = RELIC_COLOR[b.relic]; }
    h('head dim', `Nível ${s.level} · XP ${s.xp}/${xpNeed(s.level)} · ${s.kills} inimigos derrotados · ${s.done.length} missões concluídas`, body).style.marginTop = '10px';
  }

  if (id === 'map') {
    win.classList.add('map-win'); title('Salvador'); body.style.position = 'relative';
    worldMap(body, g, env.target(), (x, z, name) => { if (g.boss.active) { env.toast('Não é possível viajar durante a luta', 'warn'); return; } if (g.player.a.dead) return; env.close(); g.teleport(x, z); g.bus.emit('sfx', { id: 'portal' }); env.toast('Você viajou para ' + name, 'good'); });
  }

  if (id === 'menu') {
    title('Menu'); body.className = 'opts'; const o = ctx.save.opts;
    const render = () => {
      body.innerHTML = '';
      const q = h('opt', '<span>Qualidade gráfica</span>', body), qb = h('btns', '', q); qb.style.margin = '0';
      for (const [k, n] of [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']] as const) btn(n, () => { o.quality = g.stage.quality = k; g.stage.resize(); commit(); render(); }, qb, o.quality === k ? 'on' : '');
      const range = (label: string, v: number, max: number, set: (v: number) => void) => { const r = h('opt', `<span>${label}</span>`, body), i = h('', '', r, 'input') as HTMLInputElement; i.type = 'range'; i.min = '0'; i.max = String(max); i.step = '0.05'; i.value = String(v); i.oninput = () => { set(+i.value); writeSave(ctx.save); }; i.onchange = () => i.blur(); };
      range('Volume da música', o.music, 1, (v) => { o.music = v; ctx.audio?.setVolume?.(o.music, o.sfx); });
      range('Volume dos efeitos', o.sfx, 1, (v) => { o.sfx = v; ctx.audio?.setVolume?.(o.music, o.sfx); });
      range('Tremor da câmera', o.shake, 1.5, (v) => { o.shake = v; g.fx.shakeMul = v; });
      h('hr', '', body);
      h('keys', [['WASD', 'Andar'], ['Botão direito', 'Atacar (segure)'], ['Q E R F Z X C V', 'Habilidades'], ['Shift', 'Dash (3 cargas)'], ['1', 'Poção'], ['2', 'Cerveja (agressividade)'], ['Tab', 'Câmera livre: o mouse olha para todos os lados'], ['G', 'Interagir'], ['T', 'Montaria'], ['M', 'Mapa'], ['I', 'Inventário'], ['K', 'Habilidades'], ['J', 'Missões'], ['Roda do mouse', 'Aproximar / afastar'], ['Botão do meio (arraste)', 'Girar e inclinar a câmera'], ['← → ↑ ↓', 'Girar e inclinar a câmera'], ['Home', 'Câmera padrão'], ['Esc', 'Menu / fechar janela']].map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join(''), body);
      h('hr', '', body); const b = h('btns', '', body); b.style.justifyContent = 'center';
      h('credito dim', CREDITOS, body);
      btn('Continuar', env.close, b, 'pri'); btn('Trocar personagem', () => { ctx.persist(); location.href = location.pathname; }, b);
    };
    render();
  }
  return shade;
}
