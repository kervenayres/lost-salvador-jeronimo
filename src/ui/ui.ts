/** UI (DOM). bootScreen: tela de carregamento. install: menus + HUD. */
import type { Game } from '../game/game';
import type { SaveFile } from '../game/save';
import type { CharSave, SkillDef, StatusId } from '../core/types';
import { RARITY, xpNeed, MAX_LEVEL } from '../game/balance';
import { BOSSES, PORTS, zoneAt } from '../game/zones';
import { brasao, COR_CLASSE, golpe, icon, linha, peca } from './icons';
import { injectStyle } from './style';
import { btn, esc, h, memo, tooltip } from './dom';
import { Minimap, type Target } from './map';
import { DASH_CD, MIRA_Y } from '../game/player';
import { overlay } from './overlay';
import { titleScreen } from './title';
import { buildWindow, skillTip, CREDITOS, RELIC_COLOR, type WinId } from './windows';

export interface UiCtx { game: Game; save: SaveFile; enter(c: CharSave): Promise<void>; persist(): void; audio: any }
export function bootScreen(root: HTMLElement) {
  injectStyle(); const d = h('load', `<h1 class="logo">LOST SALVADOR</h1><div class="hr orn"></div><div class="sub">Jeronimo</div><div class="bar" style="margin-top:28px"><i></i></div><div class="dim t"></div>`, root);
  const bar = d.querySelector('i') as HTMLElement, t = d.querySelector('.t') as HTMLElement;
  return { progress(k: number, text: string) { bar.style.width = k * 100 + '%'; t.textContent = text; }, done() { d.remove(); } };
}

const STATUS: Record<StatusId, [string, string]> = { burn: ['Queimando', '#ff8a2a'], chill: ['Gelado', '#8fdcff'], freeze: ['Congelado', '#bff0ff'], stun: ['Atordoado', '#ffe27a'], bleed: ['Sangrando', '#e4483c'], poison: ['Envenenado', '#8ee05a'], slow: ['Lento', '#9aa8c8'], shield: ['Escudo', '#ffd45a'], haste: ['Pressa', '#7fffd0'], power: ['Poder', '#ff7a5a'], armor: ['Armadura', '#c8d4e8'], invuln: ['Invulnerável', '#ffffff'], mark: ['Marcado', '#ff5aa0'], regen: ['Regeneração', '#7dee6a'], furia: ['Agressividade', '#ff5a2a'] };
const BARS = ['#c8262c', '#d8791c', '#c9b01e', '#3a9a3c', '#1f86b8', '#6a48c8'];
const KEYS: Record<string, WinId> = { KeyI: 'inv', KeyK: 'skills', KeyJ: 'quests', KeyM: 'map' };

export function install(root: HTMLElement, ctx: UiCtx) {
  injectStyle(); const g = ctx.game, bus = g.bus, save = ctx.save;
  let scale = 1; const rescale = () => { scale = Math.max(0.8, Math.min(1.8, Math.min(innerHeight / 780, innerWidth / 1300))); root.style.setProperty('--s', String(scale)); }; addEventListener('resize', rescale); rescale();
  const world = h('hud hidden', '', root), nums = overlay(world, g), hud = h('hud', '', world);
  const mira = h('mira hidden', '', hud); mira.style.top = (1 - MIRA_Y) * 50 + '%';
  const vig = h('vig', '', hud), tip = tooltip(root);
  const sfx = (id: string) => bus.emit('sfx', { id });

  // ---------------- barra inferior
  const bot = h('a-bot', '', hud); bot.style.height = '150px';
  const status = h('status', '', bot), skills = h('skills', '', bot), util = h('skills d', '', bot);
  const barra = (side: string, grad: string) => { const o = h('vb ' + side, '<div class="cx"></div><div class="in"><i class="gh"></i><i class="fi"></i></div>', bot), [gh, fill] = [...o.querySelectorAll('i')] as HTMLElement[], num = h('', '', o, 'b'), name = h('', '', o, 'small'); fill.style.background = grad; return { num: memo<string>((v) => (num.textContent = v)), pct: memo<number>((v) => (fill.style.width = gh.style.width = v + '%')), name }; };
  const hpOrb = barra('l', 'linear-gradient(90deg,#8a0c18,#e02a30 70%,#ff5a48)'), mpOrb = barra('r', 'linear-gradient(90deg,#12389a,#2a7fe8 70%,#5ac4ff)'), emb = h('orb', '', bot); let gauge: HTMLElement | null = null; hpOrb.name.textContent = 'Vida';
  const xpEl = h('xp', '<i></i>', hud), xpFill = xpEl.firstElementChild as HTMLElement, lvl = h('lvl', '', bot);
  const potSk = h('sk pot', icon('pocao') + '<span class="cd"></span><kbd>1</kbd>'), potN = h('n', '', potSk); const potCd = potSk.querySelector('.cd') as HTMLElement; tip.bind(potSk, () => '<b>Poção de cura</b> <span class="dim">[1]</span><br>Recupera 45% da vida. Recarga de 8 s.');
  const cerSk = h('sk pot cer', icon('cerveja') + '<kbd>2</kbd>'), cerN = h('n', '', cerSk); tip.bind(cerSk, () => '<b>Cerveja</b> <span class="dim">[2]</span><br>Agressividade por 2 min: dano +25%, crítico +10%, golpes recarregam 12% antes, mas você apanha 10% mais.<br><span class="dim">Venda com os vendedores de isopor, perto dos Marcos.</span>');
  const dashes = h('dashes', '<div></div><span class="dim">Dash [Shift]</span>'), dash = [0, 1, 2].map(() => h('dash', '<i></i>', dashes.firstElementChild!).firstElementChild as HTMLElement);
  const menu = h('menu', '', h('a-br', '', hud)), mbtn: Record<string, HTMLElement> = {};
  for (const [id, ic, k, name] of [['inv', 'bolsa', 'I', 'Bolsa'], ['skills', 'livro', 'K', 'Habilidades'], ['quests', 'missao', 'J', 'Missões'], ['map', 'mapa', 'M', 'Mapa'], ['menu', 'engrenagem', 'Esc', 'Menu']] as const) { mbtn[id] = btn(`${linha(ic)}${name.replace('Habilidades', 'Golpes')} <kbd>${k}</kbd>`, () => toggle(id), menu); tip.bind(mbtn[id], () => `${name} <span class="dim">[${k}]</span>`); }
  let slots: { s: SkillDef; el: HTMLElement; cd: HTMLElement; t: HTMLElement; last: string; cls: string; cooling: boolean }[] = [], builtFor: any = null;
  const buildSkills = () => {
    builtFor = g.player; skills.innerHTML = util.innerHTML = ''; const hero = g.hero; mpOrb.name.textContent = hero.resource;
    const order = ['Q', 'E', 'R', 'F', 'Z', 'X', 'C', 'V', 'RMB'], cls = g.save.cls; emb.innerHTML = brasao(cls) + '<div class="ga"></div>'; emb.style.setProperty('--cc', COR_CLASSE[cls]); gauge = emb.lastElementChild as HTMLElement;
    slots = [...hero.skills].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)).map((s) => { const el = h('sk' + (s.key === 'RMB' ? ' rmb' : s.key === 'V' ? ' ult' : ''), `${golpe(cls, s.key)}<span class="cd"></span><span class="t"></span>${s.cost ? `<em>${s.cost}</em>` : ''}<kbd>${s.key === 'RMB' ? 'BD' : s.key}</kbd>`, s.key === 'RMB' || s.key === 'V' ? util : skills); tip.bind(el, () => skillTip(s, hero.resource, g.player.level(s.id), g.player.unlocked(s), g.player.cdOf(s))); return { s, el, cd: el.querySelector('.cd') as HTMLElement, t: el.querySelector('.t') as HTMLElement, last: '', cls: '', cooling: false }; }); skills.append(potSk); util.append(cerSk); util.append(dashes);
  };

  // ---------------- canto superior esquerdo e loot
  const tl = h('a-tl', '', hud), heroNm = h('hero-nm', '', tl), goldEl = h('gold', '', tl);
  const feed = h('feed', '', h('a-bl', '', hud));
  const howto = h('howto pnl hidden', [['WASD', 'andar'], ['Botão direito', 'atacar (segure)'], ['Q E R F', 'habilidades'], ['Shift', 'dash (3 cargas)'], ['Tab', 'câmera livre'], ['Botão do meio', 'girar a câmera'], ['G', 'falar e usar'], ['1 e 2', 'poção e cerveja'], ['Esc', 'menu e todos os controles']].map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join('') + '<i>Siga a seta e o losango amarelo: é o seu objetivo.</i>', tl);
  // ---------------- minimapa e missão
  const tr = h('a-tr', '', hud), mini = h('', '', tr, 'canvas') as HTMLCanvasElement; mini.className = 'mini'; const north = h('north', 'N', tr); north.style.top = '108px';
  const where = h('where', '<b></b><span></span>', tr), zoneNm = where.firstElementChild as HTMLElement, street = where.lastElementChild as HTMLElement;
  const questBox = h('quest pnl hidden', '', h('a-r', '', hud)); const minimap = new Minimap(mini, g);
  // ---------------- chefe
  const top = h('a-top', '', hud), boss = h('boss hidden', `<div class="em"></div><div class="cab"><div class="nm"></div><div class="tt"></div></div><div class="hp"><div class="cx"></div><div class="in"><i></i><i></i><i></i></div><span class="n"></span><span class="x"></span></div><div class="sg"><i></i></div><div class="br-t"></div>`, top);
  const $ = (q: string) => boss.querySelector(q) as HTMLElement, bNm = $('.nm'), bTt = $('.tt'), bN = $('.hp .n'), bX = $('.hp .x'), bSg = $('.sg'), bSgF = $('.sg i'), bBr = $('.br-t'), [bUnder, bGhost, bFill] = [...boss.querySelectorAll('.hp i')] as HTMLElement[];
  const mechWrap = h('', '', top); mechWrap.style.textAlign = 'center'; let mechText = '', ghost = 1, ghostN = 0;
  // ---------------- avisos
  const prompt = h('prompt pnl hidden', '', hud), arrow = h('arrow hidden', `<svg viewBox="0 0 34 34"><path d="M31 17 L8 5 L13 17 L8 29 Z" fill="#ffd45a" stroke="#3a2400" stroke-width="2"/></svg><span></span>`, hud), arrowSvg = arrow.firstElementChild as SVGElement, arrowTxt = arrow.lastElementChild as HTMLElement;
  const toasts = h('toasts', '', root), banners = h('hud', '', root);
  const temp = (parent: HTMLElement, cls: string, html: string) => { const d = h(cls, html, parent); d.addEventListener('animationend', (e) => { if (e.target === d) d.remove(); }); return d; };
  const toast = (text: string, kind?: 'info' | 'warn' | 'good') => { const last = toasts.lastElementChild; if (last?.textContent === text) return; while (toasts.childElementCount > 3) toasts.firstElementChild!.remove(); temp(toasts, 'toast ' + (kind ?? ''), esc(text)); };
  const banner = (big: string, sub = '', small = '') => { banners.innerHTML = ''; temp(banners, 'zone', `<b>${esc(big)}</b><div class="hr"></div>${sub ? `<i>${esc(sub)}</i>` : ''}${small ? `<small>${esc(small)}</small>` : ''}`); };

  // ---------------- janelas, diálogo, morte
  const layer = h('hud', '', root); let open: WinId | null = null, winEl: HTMLElement | null = null, death: HTMLElement | null = null;
  let dlg: { el: HTMLElement; ln: HTMLElement; lines: string[]; i: number; n: number; onEnd?: () => void } | null = null;
  let title: ReturnType<typeof titleScreen> | null = null, target: Target = null;
  const sync = () => { g.input.blocked = !!(open || dlg || death || title); g.paused = open === 'menu'; if (g.input.blocked) { g.input.keys.clear(); g.input.solta(); } else g.input.prende(); };
  const close = () => { if (!open) return; bus.emit('panel', { id: open, open: false }); winEl?.remove(); winEl = null; open = null; tip.hide(); sfx('ui_clique'); sync(); };
  const toggle = (id: WinId) => {
    if (!g.player || title || dlg || death) return; if (open === id) return close(); if (open) close(); open = id; sfx('ui_abre');
    winEl = buildWindow(id, layer, { ctx, tip, target: () => target, close, toast, changed: () => { g.refreshStats(); goldT = 0; } }); sync(); bus.emit('panel', { id, open: true });
  };
  layer.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button') && !(e.target as HTMLElement).closest('.x')) sfx('ui_clique'); }, true);
  const line = () => { dlg!.n = 0; dlg!.ln.textContent = ''; };
  const advance = () => { if (!dlg) return; const full = dlg.lines[dlg.i] ?? ''; if (dlg.n < full.length) { dlg.n = full.length; dlg.ln.textContent = full; return; } sfx('ui_clique'); if (++dlg.i < dlg.lines.length) return line(); const end = dlg.onEnd; dlg.el.remove(); dlg = null; sync(); end?.(); };
  bus.on('dialog', (e) => {
    if (open) close(); dlg?.el.remove();
    const el = h('dlg', `<div class="box pnl"><div class="por">${esc(e.name.charAt(0))}</div><div class="nm">${esc(e.name)}</div><div class="hr"></div><div class="ln"></div><div class="go">[G] · [Espaço] · clique ▸ &nbsp; [Esc] pula</div></div>`, layer);
    dlg = { el, ln: el.querySelector('.ln') as HTMLElement, lines: e.lines, i: 0, n: 0, onEnd: e.onEnd }; el.onclick = advance; sfx('ui_abre'); sync();
  });
  addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement)?.tagName === 'INPUT' && (e.target as HTMLInputElement).type !== 'range') return; if (e.repeat || title || !g.player) return;
    if (dlg) { if (e.code === 'KeyG' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); g.input.pressed.clear(); advance(); } else if (e.code === 'Escape') { dlg.i = dlg.lines.length - 1; dlg.n = 1e9; advance(); } return; }
    if (e.code === 'Escape') { if (open) close(); else toggle('menu'); } else if (KEYS[e.code]) toggle(KEYS[e.code]);
  });
  const die = () => {
    if (death) return; if (open) close();
    death = h('death', `<h1>VOCÊ CAIU</h1><div class="hr orn"></div><div class="dim">O Caos avança sobre a cidade…</div>`, layer);
    btn('Renascer no Marco', () => { death?.remove(); death = null; sfx('ui_clique'); g.respawn(); sync(); }, death, 'pri'); sync();
  };

  // ---------------- tela final (depois do epílogo)
  const vitoria = () => {
    if (death) return; if (open) close(); const s = g.save, t = Math.floor(s.time / 60);
    death = h('death fim', `<h1>A ARCA ESTÁ SELADA</h1><div class="hr orn"></div><div class="sub">Salvador está em paz</div><div>${esc(s.name)} · ${esc(g.hero.name)} · nível ${s.level}</div><div class="dim">${s.relics.length}/6 Relíquias · ${s.kills} inimigos derrotados · ${s.done.length} missões · ${Math.floor(t / 60)}h${String(t % 60).padStart(2, '0')}</div><div class="dim">Obrigado por jogar. As Fendas, os guardiões e a vizinhança continuam esperando.</div><div class="credito dim">${CREDITOS}</div>`, root);
    btn('Continuar explorando', () => { death?.remove(); death = null; sfx('ui_clique'); sync(); }, death, 'pri'); sync(); ctx.persist();
  };
  addEventListener('arca:vitoria', () => setTimeout(vitoria, 0));
  // ---------------- eventos
  bus.on('toast', (e) => toast(e.text, e.kind));
  bus.on('playerDeath', die);
  bus.on('respawn', () => { death?.remove(); death = null; nums.clear(); sync(); });
  bus.on('levelup', (e) => { banner('Nível ' + e.level, 'Sua lenda cresce pelas ladeiras', '+1 ponto de habilidade [K]'); const n = g.hero.skills.find((s) => s.unlock === e.level); if (n) toast('Nova habilidade: ' + n.name + ' [' + n.key + ']', 'good'); });
  bus.on('relic', (e) => banner(e.name, 'Relíquia recuperada', `${save.chars.length ? g.save.relics.length : 0} de 6`));
  bus.on('quest', (e) => { questT = 0; if (e.done) toast('Missão concluída', 'good'); });
  bus.on('loot', (e) => { const r = RARITY[e.item.rarity]; while (feed.childElementCount > 4) feed.firstElementChild!.remove(); temp(feed, '', `${peca(e.item.slot, e.item.cls ?? g.save.cls)}<span style="color:${r.color}">${esc(e.item.name)}</span>`); });
  bus.on('bossEnd', (e) => { if (e.won) banner('Guardião derrotado', e.boss.name); });
  bus.on('bossCounter', (e) => { if (e.ok) banner('Contra-ataque!'); });
  let zoneId = '';
  const zone = (id: string, name: string, sub: string, lv: [number, number]) => { zoneNm.textContent = name; if (id === zoneId || g.boss.active) return; // durante a luta o nome da região não cobre os avisos
  zoneId = id; banner(name, sub, `Inimigos de nível ${lv[0]}–${lv[1]}`); };
  bus.on('bossStart', () => { banners.innerHTML = ''; if (dlg) { dlg.i = dlg.lines.length - 1; dlg.n = 1e9; advance(); } });
  bus.on('zone', (e) => zone(e.id, e.name, e.sub, e.lv));

  // ---------------- quadro
  let slowT = 0, miniT = 0, questT = 0, goldT = 0, questHtml = '';
  const setStatus = memo<string>((v) => (status.innerHTML = v)), setPrompt = memo<string>((v) => { prompt.classList.toggle('hidden', !v); prompt.innerHTML = v; }), setLvl = memo<string>((v) => (lvl.textContent = v)), setXp = memo<number>((v) => (xpFill.style.width = v / 10 + '%')), setGold = memo<string>((v) => (goldEl.innerHTML = v)), setHeroNm = memo<string>((v) => (heroNm.textContent = v)), setPotN = memo<string>((v) => (potN.textContent = v)), setCerN = memo<string>((v) => { cerN.textContent = v; cerSk.style.opacity = v === 'x0' ? '.5' : '1'; }), setVig = memo<number>((v) => (vig.style.opacity = String(v / 20))), setStreet = memo<string>((v) => (street.textContent = v)), setGauge = memo<number>((v) => { if (!gauge) return; gauge.style.background = `conic-gradient(var(--cc) ${v * 4}deg,#0008 0)`; emb.classList.toggle('cheio', v === 90); }), setPotCd = memo<string>((v) => (potCd.style.background = v));
  const setBoss = (dt: number) => {
    const a = g.boss.active, d = g.boss.def; boss.classList.toggle('hidden', !a);
    const m = g.boss.mech?.text ?? ''; if (m !== mechText) { mechText = m; mechWrap.innerHTML = m ? `<div class="mech">${esc(m)}</div>` : ''; }
    if (!a || !d) { ghostN = 0; return; }
    const rem = Math.max(0, a.hp / a.hpMax) * d.bars, n = Math.max(1, Math.ceil(rem - 1e-6)), f = Math.max(0, rem - (n - 1));
    if (n !== ghostN) { ghostN = n; ghost = 1; bFill.style.background = BARS[(n - 1) % BARS.length]; bUnder.style.background = n > 1 ? BARS[(n - 2) % BARS.length] : '#0a0608'; bNm.textContent = a.name; { const rel = BOSSES.find((q) => q.id === g.boss.def!.id)?.relic, c = RELIC_COLOR[rel ?? ''] ?? '#ff6a5a'; boss.style.setProperty('--cb', c); $('.em').innerHTML = `<svg viewBox="0 0 80 80"><path d="M40 2L78 40 40 78 2 40z" fill="#08070d" stroke="#e8c878" stroke-width="2.5"/><path d="M40 10L70 40 40 70 10 40z" fill="${c}33" stroke="${c}" stroke-width="1.5"/><path d="M40 20c-11 0-16 7-16 15 0 6 3 9 6 11v7h5l1-4h8l1 4h5v-7c3-2 6-5 6-11 0-8-5-15-16-15z" fill="#f4ead2"/><circle cx="33" cy="37" r="4.500" fill="#120a10"/><circle cx="47" cy="37" r="4.500" fill="#120a10"/><path d="M40 41l3 5h-6z" fill="#120a10"/></svg>`; } bTt.textContent = `${d.title} · nível ${a.level}`; bX.textContent = '×' + n; }
    ghost = ghost > f ? Math.max(f, ghost - dt * 0.6) : f; bFill.style.width = f * 100 + '%'; bGhost.style.width = ghost * 100 + '%'; bGhost.style.background = '#fff8'; bFill.style.zIndex = '1'; bUnder.style.width = '100%'; bUnder.style.filter = 'brightness(.55)'; bN.style.zIndex = bX.style.zIndex = '2'; bN.textContent = `${Math.ceil(a.hp).toLocaleString('pt-BR')} / ${Math.ceil(a.hpMax).toLocaleString('pt-BR')}`;
    const br = g.boss.staggered > 0; bSg.classList.toggle('br', br); bSgF.style.width = (br ? 100 : Math.max(0, a.data.stagger / a.data.staggerMax) * 100) + '%'; bBr.textContent = br ? 'QUEBRADO!' : '';
  };
  const update = (dt: number) => {
    if (title) { title.update(dt); return; }
    if (!g.player) return;
    if (builtFor !== g.player) { world.classList.remove('hidden'); buildSkills(); questT = goldT = slowT = 0; }
    const P = g.player, a = P.a, s = g.save;
    nums.update(g.paused ? 0 : dt, scale);
    if (dlg) { const full = dlg.lines[dlg.i] ?? ''; if (dlg.n < full.length) { dlg.n = Math.min(full.length, dlg.n + dt * 55); dlg.ln.textContent = full.slice(0, Math.floor(dlg.n)); } }
    if (a.dead) die();
    if (dlg && !a.dead && !g.boss.active && !P.bot) g.status(a, 'invuln', 0.15); // ninguém apanha lendo
    toasts.style.top = g.boss.active ? '32%' : '';
    hpOrb.pct(Math.round((a.hp / a.hpMax) * 100)); hpOrb.num(`${Math.ceil(a.hp).toLocaleString('pt-BR')} / ${Math.round(a.hpMax).toLocaleString('pt-BR')}`); mpOrb.pct(Math.round((P.mp / P.mpMax) * 100)); mpOrb.num(`${Math.floor(P.mp)} / ${Math.round(P.mpMax)}`);
    const low = a.hp / a.hpMax; setVig(low < 0.35 && !a.dead ? Math.round((1 - low / 0.35) * 14 + 4 + Math.sin(g.time * 6) * 2) : 0);
    for (const k of slots) {
      const left = P.cds[k.s.id] ?? 0, total = k.s.key === 'RMB' ? k.s.cd : P.cdOf(k.s), show = left > 0.05 && total > 0.9, un = P.unlocked(k.s);
      const key = !un ? 'L' : show ? `${Math.round((left / total) * 120)}|${left < 3 ? left.toFixed(1) : Math.ceil(left)}` : '';
      if (key !== k.last) { k.last = key; k.cd.style.background = un && show ? `conic-gradient(transparent ${(1 - left / total) * 360}deg,#02030acc 0)` : ''; k.t.textContent = !un ? String(k.s.unlock) : show ? (left < 3 ? left.toFixed(1) : String(Math.ceil(left))) : ''; }
      const cls = !un ? 'lock' : P.mp < k.s.cost ? 'nomp' : ''; if (cls !== k.cls) { if (k.cls) k.el.classList.remove(k.cls); if (cls) k.el.classList.add(cls); k.cls = cls; }
      if (show !== k.cooling) { k.cooling = show; k.el.classList.toggle('ready', !show); }
    }
    { const v = slots.find((k) => k.s.key === 'V'); if (v) { const un = P.unlocked(v.s), q = un ? 1 - (P.cds[v.s.id] ?? 0) / P.cdOf(v.s) : 0; setGauge(Math.round(Math.max(0, Math.min(1, q)) * 90)); } }
    setCerN('x' + (s.cervejas ?? 0)); mira.classList.toggle('hidden', !g.input.preso);
    setPotN('x' + s.potions); setPotCd(P.potionCd > 0 ? `conic-gradient(transparent ${Math.round((1 - P.potionCd / 8) * 36) * 10}deg,#02030acc 0)` : '');
    dash.forEach((d, i) => { const w = i < P.dashes ? 100 : i === P.dashes ? Math.round((1 - P.dashCd / DASH_CD) * 20) * 5 : 0; if (d.dataset.w !== String(w)) { d.dataset.w = String(w); d.style.width = w + '%'; d.style.opacity = w === 100 ? '1' : '.45'; } });
    setLvl(s.level >= MAX_LEVEL ? `Nível ${s.level} · máximo` : `Nível ${s.level} · ${Math.floor((s.xp / xpNeed(s.level)) * 100)}%`); setXp(s.level >= MAX_LEVEL ? 1000 : Math.round((s.xp / xpNeed(s.level)) * 1000));
    setStatus(a.statuses.map((q) => `<span class="st" style="color:${STATUS[q.id][1]}">${STATUS[q.id][0]}${q.dur < 100 ? ' ' + Math.ceil(q.t) : ''}</span>`).join(''));
    setBoss(dt);
    const near = g.near; setPrompt(near && !open && !dlg && !death ? `<kbd>G</kbd>${esc(near.label)}` : '');

    if ((miniT -= dt) <= 0) { miniT = 0.06; minimap.draw(target); const y = g.stage.yaw; north.style.transform = `translate(${(Math.sin(y) * 108).toFixed(1)}px,${(-Math.cos(y) * 108).toFixed(1)}px)`; }
    if ((goldT -= dt) <= 0) { goldT = 0.3; setHeroNm(`${s.name} · ${g.hero.name}`); setGold(`<span>${icon('moeda')}${s.gold.toLocaleString('pt-BR')}</span><span>${icon('estilhaco')}${s.shards}</span>${s.relics.length ? `<span>${icon('sol')}${s.relics.length}/6</span>` : ''}`); mbtn.skills.classList.toggle('dot', s.skillPts > 0); howto.classList.toggle('hidden', !((s.quest.id === 'q1' || s.quest.id === 'q2') && s.level < 4)); }
    if ((slowT -= dt) <= 0) { slowT = 0.5; const z = zoneAt(a.x, a.z); zone(z.id, z.name, z.sub, z.lv); setStreet(g.city.streetAt(a.x, a.z, 24)); const port = PORTS.find((p) => !s.ports.includes(p.id) && Math.hypot(p.x - a.x, p.z - a.z) < 8); if (port) { s.ports.push(port.id); toast('Marco de Azulejo descoberto: ' + port.name, 'good'); } }
    if ((questT -= dt) <= 0) {
      questT = 0.3; const q = (g as any).questInfo?.() as { title: string; text: string; progress?: string | number; target?: Target } | null | undefined; target = q?.target ?? null;
      const html = q ? `<h4>${icon('missao')}${esc(q.title)}</h4><p>${esc(q.text)}</p>${q.progress != null && q.progress !== '' ? `<div class="pg">${esc(String(q.progress))}</div>` : ''}` : '';
      if (html !== questHtml) { questHtml = html; questBox.innerHTML = html; questBox.classList.toggle('hidden', !html); }
    }
    // seta para o objetivo: gira conforme a câmera
    const dx = target ? target.x - a.x : 0, dz = target ? target.z - a.z : 0, d = Math.hypot(dx, dz), showArrow = !!target && d > 6 && !g.boss.active;
    arrow.classList.toggle('hidden', !showArrow);
    if (showArrow) { const y = g.stage.yaw, sx = dx * Math.cos(y) - dz * Math.sin(y), sy = dx * Math.sin(y) + dz * Math.cos(y), ang = Math.atan2(sy, sx); arrow.style.transform = `translate(${(innerWidth / 2 + Math.cos(ang) * innerHeight * 0.3).toFixed(0)}px,${(innerHeight / 2 + Math.sin(ang) * innerHeight * 0.26).toFixed(0)}px)`; arrow.style.left = arrow.style.top = '0'; arrowSvg.style.transform = `rotate(${ang.toFixed(3)}rad)`; arrowTxt.textContent = Math.round(d) + ' m'; }
  };

  if (!new URLSearchParams(location.search).has('auto')) { title = titleScreen(root, ctx, () => { title = null; sync(); }); g.input.blocked = true; }
  return { update };
}
