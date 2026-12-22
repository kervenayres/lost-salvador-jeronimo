/** Entrada. Parametros de URL uteis: ?auto=guerreiro (pula menus) &x=&z= (posicao) &lv= &bot=1 (passo manual) &nomobs=1 */
import { aqueceMonstros } from './actors/heroes/pronto';
import { City, loadCityBuffers } from './map/city';
import { Collision } from './map/collision';
import { World } from './world/world';
import { Stage } from './render/stage';
import { Warm } from './render/warm';
import { Fx } from './vfx/fx';
import { Input } from './core/input';
import { Game } from './game/game';
import { BOSS, HEROES, MOBS, loadRegistry } from './game/registry';
import { loadSave, newChar, writeSave } from './game/save';
import type { CharSave, ClassId } from './core/types';

const q = new URLSearchParams(location.search), canvas = document.getElementById('c') as HTMLCanvasElement, ui = document.getElementById('ui')!;
/** modulos opcionais, carregados sem derrubar o jogo se um falhar */
const opt = async <T,>(f: () => Promise<T>, n: string): Promise<T | null> => { try { return await f(); } catch (e) { console.error('[modulo ' + n + ']', e); return null; } };
const nap = (ms = 0) => new Promise((r) => setTimeout(r, ms));
async function boot() {
  // tudo que e rede sai ja, em paralelo; a placa de video compila os shaders enquanto a CPU monta o resto
  const t0 = performance.now(), save = loadSave(), auto = q.get('auto') as ClassId | null, cityP = loadCityBuffers(), regP = loadRegistry(), contP = opt(() => import('./game/content'), 'conteudo'), audP = opt(() => import('./audio/audio'), 'audio');
  const uiMod = await opt(() => import('./ui/ui'), 'ui'), boot = uiMod?.bootScreen?.(ui); boot?.progress(0.05, 'Abrindo o mapa de Salvador');
  const stage = new Stage(canvas); stage.quality = save.opts.quality; stage.resize();
  const city = new City(await cityP), col = new Collision(city), world = new World(city, col); (world as any).col = col; stage.scene.add(world.root); stage.ground = (x, z) => city.height(x, z); const fx = new Fx(stage, (x, z) => city.height(x, z)); boot?.progress(0.3, 'Erguendo a cidade');
  await Promise.all([world.init(stage), regP]); const warm = new Warm(stage); warm.core(); boot?.progress(0.45, 'Acordando os encantados');
  const input = new Input(canvas), game = new Game(city, world, stage, fx, input); fx.shakeMul = save.opts.shake;
  const content = await contP; await content?.install?.(game); const audio = await audP; audio?.install?.(game, save.opts);
  let work = 0, more = true; // sobras do aquecimento: uma tarefa curta por quadro, so quando o quadro anterior foi folgado
  /** geometrias montadas sob demanda (objetos, monstros, chefes): uma por vez, para ninguem travar o primeiro encontro */
  const { NPC_MODELS } = await import('./actors/npcs/npcs'), npcs = Object.keys(NPC_MODELS); // moradores: ha sempre um de cada pronto (montar custa 5 a 30 ms); quando um e usado, outro e feito num quadro folgado
  const feitos: typeof NPC_MODELS = {}, morador = (k: string) => { const f = (feitos[k] ??= NPC_MODELS[k]); try { let m: ReturnType<typeof f> | null = f(); NPC_MODELS[k] = () => { const r = m ?? f(); if (m) { m = null; npcs.push(k); more = true; } return r; }; } catch (e) { console.error('[morador ' + k + ']', e); } };
  const models = [...Object.values(MOBS), ...Object.values(BOSS)], prep = () => { if (world.prepare()) return true; const n = npcs.shift(); if (n) { morador(n); return true; } const d = models.shift(); if (!d) return false; try { d.model().dispose(); } catch (e) { console.error('[modelo ' + d.id + ']', e); } return true; };
  /** objetos instanciados: o desenho das folhas ocupa a CPU, entao so comeca depois de os outros shaders ja estarem na fila da GPU */
  let objP: Promise<void> | null = null; const objs = () => (objP ??= nap(30).then(() => world.loadObjects()).then(() => warm.plants()));
  let running = false; const persist = () => { if (running) writeSave(save); }; setInterval(persist, 5000); addEventListener('beforeunload', persist);
  /** espera os blocos, os marcos e os shaders; aproveita a espera para adiantar modelos */
  let turn = 0; // quem chama por ultimo vale: entrar no jogo cancela a espera do titulo
  const settle = async (x: number, z: number) => { const me = ++turn; world.loading = true; world.pin = { x, z }; await objs(); const t = performance.now(); try { while (me === turn && performance.now() - t < 15000) { world.update(x, z, 0, 0); if (world.readyAt(x, z) && warm.progress === 1) break; prep(); await nap(); } } finally { if (me === turn) { world.loading = false; world.pin = null; } } return me === turn; };
  let seen = !!auto; const show = () => { if (seen) return; seen = true; canvas.style.transition = 'opacity .7s'; canvas.style.opacity = '1'; (window as any).__ready = true; };
  const enter = async (c: CharSave) => { if (!save.chars.includes(c)) save.chars.push(c); game.enter(c); await settle(c.pos.x, c.pos.z); running = true; aqueceMonstros(); fx.warm(stage.renderer, stage.camera); world.loading = true; stage.update(1 / 60, game.time, game.player.a); stage.render(); world.loading = false; stage.render(); show(); game.bus.emit('ready', {}); };
  const hud = uiMod?.install?.(ui, { game, save, enter, persist, audio }); let last = performance.now(), fps = 60;
  const frame = (dt: number, render = true) => { if (running) { hudPre(dt); game.step(dt); stage.rival = game.boss.active; stage.update(dt, game.time, game.player.a); hud?.update(dt); } else hud?.update(dt); input.endFrame(); if (render) stage.render(); };
  const hudPre = (dt: number) => { if (input.wheel && !input.blocked) stage.distT += input.wheel * 1.6; { const k = input.preso ? 0.0028 : 0.006; stage.yaw -= input.dragX * k; } const pd = input.dragY * (input.preso ? 0.0022 : 0.004) + (+input.down('ArrowUp') - +input.down('ArrowDown')) * dt; if (pd) stage.pitch = Math.min(1.48, Math.max(0.1, stage.pitch + pd)); if (input.hit('Tab') && !input.blocked) { input.livre = !input.livre; if (input.livre) { input.prende(); stage.pitch = Math.min(stage.pitch, 0.55); } else input.solta(); game.bus.emit('toast', { text: input.livre ? 'Câmera livre: mova o mouse para olhar em volta [Tab volta]' : 'Câmera normal: o mouse volta a mirar', kind: 'info' }); } if (input.livre && input.blocked) input.solta(); if (input.hit('Home')) { stage.pitch = 0.86; stage.yaw = 0; stage.distT = 14; } if (input.down('ArrowLeft')) stage.yaw -= dt * 1.8; if (input.down('ArrowRight')) stage.yaw += dt * 1.8; };
  if (auto) { const c = newChar(HEROES[auto] ? auto : 'guerreiro', 'Teste'); if (q.get('x')) c.pos = { x: +q.get('x')!, z: +q.get('z')! }; if (q.get('lv')) c.level = +q.get('lv')!; if (q.get('nomobs')) game.spawner.enabled = false; await enter(c); }
  boot?.progress(1, ''); const manual = q.get('bot') === '1';
  if (!auto) { // o menu ja responde; a cidade atras dele aparece quando os shaders terminam de compilar
    canvas.style.opacity = '0'; hud?.update(0); void settle(stage.focus.x, stage.focus.z).then((ok) => { if (!ok) return; if (!running) { fx.warm(stage.renderer, stage.camera); world.loading = true; frame(1 / 60); world.loading = false; } show(); });
  }
  Object.assign(window as any, { __g: game, __stage: stage, __world: world, __city: city, __save: save, __enter: enter, __HEROES: HEROES, __step: (dt = 1 / 30, n = 1, render = false) => { for (let i = 0; i < n; i++) frame(dt, seen && render && i === n - 1); }, __fps: () => fps, /** o aquecimento de fundo terminou? */ __calm: () => !more, __bootMs: performance.now() - t0, __menu: performance.now(), __ready: seen });
  const spare = () => { if (more && work < 7 && !game.boss.active) more = prep() || warm.idle(); };
  if (!manual) stage.renderer.setAnimationLoop(() => { const n = performance.now(), real = (n - last) / 1000, dt = Math.min(0.05, real); last = n; if (dt > 0) fps += (1 / dt - fps) * 0.05; frame(dt, seen); if (!seen) return; stage.pace(real); work = performance.now() - n; spare(); }); else setInterval(spare, 30);
  boot?.done(); setTimeout(() => void world.preload(), 4000);
}
boot().catch((e) => { console.error(e); (window as any).__error = String(e?.stack ?? e); });
