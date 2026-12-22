/** Título e seleção de personagem. O cenário atrás é a própria cidade em 3D (Farol da Barra) girando devagar. */
import * as THREE from 'three';
import type { UiCtx } from './ui';
import type { ActorModel, CharSave, ClassId, HeroDef } from '../core/types';
import { HEROES } from '../game/registry';
import { newChar, writeSave } from '../game/save';
import { ATMOS } from '../render/atmos';
import { brasao, golpe, icon } from './icons';
import { ambiente } from '../render/ambiente';
import { btn, esc, h } from './dom';
import { CREDITOS } from './windows';

const CLASSES: ClassId[] = ['guerreiro', 'mago', 'arqueiro'];
const NAME: Record<ClassId, string> = { guerreiro: 'Guerreiro', mago: 'Mago', arqueiro: 'Arqueiro' };

/** modelo da classe girando num canvas próprio */
function preview(host: HTMLElement) {
  let r: THREE.WebGLRenderer | null = null, model: ActorModel | null = null, spin = 0;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 340 / 440, 0.1, 50);
  try { r = new THREE.WebGLRenderer({ alpha: true, antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(340, 440, false); r.toneMapping = THREE.ACESFilmicToneMapping; host.append(r.domElement); } catch (e) { console.error('[preview]', e); }
  cam.position.set(0, 1.75, 5.2); cam.lookAt(0, 1.05, 0);
  scene.environment = ambiente(); scene.environmentIntensity = 0.5; const luz = (c: number, i: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); }; scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x4a2a1a, 0.7)); luz(0xffe2b8, 3.2, -2, 3, 3.5); luz(0x7aa8ff, 5, 3, 2.5, -3); luz(0xffb060, 4, -3, 2, -2.5);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 0.9, 48), new THREE.MeshBasicMaterial({ color: 0xd9a836 })), disc = new THREE.Mesh(new THREE.CircleGeometry(0.82, 48), new THREE.MeshStandardMaterial({ color: 0x171c34, roughness: 0.8 })); ring.rotation.x = disc.rotation.x = -Math.PI / 2; ring.position.y = 0.002; scene.add(ring, disc);
  return {
    set(def: HeroDef | undefined) { if (model) { scene.remove(model.root); model.dispose(); model = null; } if (def) try { model = def.model(); scene.add(model.root); } catch (e) { console.error('[preview modelo]', e); } },
    update(dt: number) { if (!r) return; spin += dt * 0.35; if (model) { model.root.rotation.y = spin; model.setMove(0); model.update(dt); } r.render(scene, cam); },
    dispose() { this.set(undefined); r?.dispose(); r?.forceContextLoss(); r = null; },
  };
}

export function titleScreen(root: HTMLElement, ctx: UiCtx, onEntered: () => void) {
  const { game: g, save } = ctx, el = h('title', '', root), col = h('col', '', el), st = g.stage, t0 = { pitch: st.pitch, yaw: st.yaw };
  const focus = { x: -2259, y: 0, z: 4256 }; focus.y = g.height(focus.x, focus.z) + 7; let time = 0, view: ReturnType<typeof preview> | null = null, done = false;
  st.setAtmos('titulo'); st.atmos = { ...ATMOS.titulo };
  // camera de abertura: passeia devagar em volta do Farol, com o mar e o sol ao fundo
  const V = THREE.Vector3, cam = (t: number) => { const a = 2.28 + Math.sin(t * 0.07) * 0.24; st.cine = { pos: new V(-2322 + Math.sin(a) * 78, 27 + Math.sin(t * 0.05) * 3, 4291 + Math.cos(a) * 78), look: new V(-2325, 28, 4291), w: 1 }; }; cam(0);
  st.pitch = 0.42; st.distT = 30; st.focus.set(focus.x, focus.y, focus.z);
  const click = () => g.bus.emit('sfx', { id: 'ui_clique' });
  el.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button')) click(); }, true);
  const header = () => h('', `<h1 class="logo">LOST SALVADOR</h1><div class="hr orn"></div><div class="sub">Jeronimo</div>`, col, 'header');
  const clear = () => { view?.dispose(); view = null; col.innerHTML = ''; header(); };

  const home = () => { clear(); h('start', '', col).append(btn('JOGAR', () => select(), undefined, 'pri')); h('start dim', 'Em 1549, seis Relíquias selaram o Caos sob a Baía de Todos-os-Santos. A Arca se partiu.', col).style.bottom = '30px'; h('start dim credito', CREDITOS, col).style.bottom = '4px'; };

  const enter = async (c: CharSave) => {
    if (done) return; done = true; view?.dispose(); view = null;
    const load = h('load', `<div class="sub">${esc(c.name)}</div><div class="dim">Atravessando a cidade…</div>`, root);
    st.cine = null; st.pitch = t0.pitch; st.yaw = t0.yaw; st.distT = 14; el.remove();
    try { await ctx.enter(c); ctx.persist(); } catch (e) { console.error('[entrar]', e); }
    load.remove(); onEntered();
  };

  const select = () => {
    clear(); const row = h('slots', '', col);
    for (let i = 0; i < 3; i++) {
      const c = save.chars[i], s = h('slot pnl', '', row);
      if (!c) { h('em', icon('sol'), s).style.opacity = '.35'; h('dim', 'Espaço vazio', s); btn('Criar herói', () => create(), s, 'pri'); continue; }
      s.classList.add('tem'); { const f = h('fig', '', s, 'img') as HTMLImageElement; f.src = `ui/${c.cls}.webp`; f.alt = ''; } h('n', esc(c.name), s); h('', `${NAME[c.cls]} · nível ${c.level}`, s); h('dim', `${c.relics.length}/6 relíquias · ${Math.floor(c.time / 3600)}h${String(Math.floor(c.time / 60) % 60).padStart(2, '0')}`, s);
      const b = h('btns', '', s); btn('Entrar', () => void enter(c), b, 'pri').disabled = !HEROES[c.cls]; btn('Apagar', () => confirmDelete(c), b, 'bad');
    }
    h('start', '', col).append(btn('Voltar', home));
  };

  const confirmDelete = (c: CharSave) => {
    const a = h('ask', '', el), p = h('pnl', `<h2>Apagar herói</h2><div class="hr"></div>Apagar <b>${esc(c.name)}</b> (nível ${c.level}) para sempre?<br><span class="dim">Não há como desfazer.</span>`, a), b = h('btns', '', p); b.style.justifyContent = 'center';
    btn('Cancelar', () => a.remove(), b); btn('Apagar', () => { const i = save.chars.indexOf(c); if (i >= 0) save.chars.splice(i, 1); writeSave(save); a.remove(); select(); }, b, 'bad');
  };

  const create = () => {
    clear(); const row = h('create', '', col), list = h('classes', '', row), mid = h('stagec', '', row), info = h('info pnl', '', row);
    let cls: ClassId = CLASSES.find((c) => HEROES[c]) ?? 'guerreiro'; view = preview(mid);
    const bar = h('namebar', '', col), input = h('', '', bar, 'input') as HTMLInputElement; input.maxLength = 16; input.placeholder = 'Nome do herói';
    const go = () => { const n = input.value.trim(); if (!n) { input.focus(); input.placeholder = 'Digite um nome'; return; } if (!HEROES[cls] || save.chars.length >= 3) return; const c = newChar(cls, n); save.chars.push(c); writeSave(save); void enter(c); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    btn('Começar jornada', go, bar, 'pri'); btn('Voltar', select, bar);
    const buttons = CLASSES.map((id) => { const b = btn(`<span class="ic">${brasao(id)}</span><span>${NAME[id]}</span>`, () => pick(id), list); b.disabled = !HEROES[id]; return b; });
    const pick = (id: ClassId) => {
      cls = id; buttons.forEach((b, i) => b.classList.toggle('on', CLASSES[i] === id)); const d = HEROES[id]; view!.set(d); if (!d) return;
      const b = d.base, attr = ([['Vida', b.hp, 320], [d.resource, b.mp, 200], ['Ataque', b.atk, 30], ['Defesa', b.def, 20], ['Velocidade', b.speed, 8], ['Crítico', Math.round(b.crit * 100), 30]] as [string, number, number][]).map(([n, v, m]) => `<span>${n}</span><i><b style="width:${Math.min(100, (v / m) * 100)}%"></b></i><span>${n === 'Crítico' ? v + '%' : v}</span>`).join('');
      info.innerHTML = `<h2>${esc(d.name)}</h2><div style="font-style:italic;color:#bfe8ff">${esc(d.title)}</div><div class="hr"></div><div>${esc(d.desc)}</div><div class="attr">${attr}</div><div class="hr"></div><div class="sklist">${d.skills.map((s) => `<div title="${esc(s.desc)}">${golpe(id, s.key)}<span><b style="color:#f5d98a">${s.key === 'RMB' ? 'Botão dir.' : s.key}</b> ${esc(s.name)}<br><span class="dim">nível ${s.unlock}</span></span></div>`).join('')}</div>`;
    };
    pick(cls);
  };
  home();
  return {
    update(dt: number) {
      if (done) return; time += dt; st.yaw = 2.28; st.distT = 30; cam(time);
      g.world?.update(focus.x, focus.z, time, dt); st.update(dt, time, focus); view?.update(dt);
      const s = Math.min(innerWidth / 1200, innerHeight / 700); el.style.setProperty('--ts', String(s));
    },
  };
}
