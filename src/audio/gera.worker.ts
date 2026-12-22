/** Sintetiza os efeitos sonoros fora do fio principal: antes, a primeira vez de cada som travava o jogo por ate 160 ms. */
import { SFX, ambient, receita } from './sfx';
self.onmessage = (e: MessageEvent<{ sr: number; antes: string[] }>) => {
  const { sr, antes } = e.data, manda = (m: { id: string; v: number; d: Float32Array; sr: number }) => (self as any).postMessage(m, [m.d.buffer]);
  const todos = [...antes, ...Object.keys(SFX).filter((k) => !antes.includes(k))];
  for (const id of todos) manda({ id, v: 0, d: receita(sr, id, 0).d, sr });
  for (const k of ['mar', 'vento', 'cigarra'] as const) manda({ id: '@' + k, v: 0, d: ambient(22050, k).d, sr: 22050 });
  for (const v of [1, 2]) for (const id of todos) manda({ id, v, d: receita(sr, id, v).d, sr }); (self as any).close();
};
