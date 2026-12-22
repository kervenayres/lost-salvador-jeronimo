/** Terreiro de Jesus, São Francisco e Pelourinho. */
import * as THREE from 'three';
import { PAL } from '../kit';
import type { LandmarkBuilder } from '../../core/types';
import { TRIM, janela, porta, pilastra, cornija, frontao, telhado } from './pecas';
import { igreja, ret, azulejos, claustro, cruzeiro, caos, selo } from './centro_base';

/** nicho com figura de pedra (decoração de fachada) */
class TorusG extends THREE.TorusGeometry { constructor(r: number, t = 0.24) { super(r, t, 5, 16); } }
const nicho = (k: Parameters<typeof porta>[0], x: number, y: number, z: number) => {
  k.box(1.3, 2.2, 0.16, '#8a8272', [x, y, z]); k.box(1.6, 0.2, 0.5, TRIM, [x, y - 0.2, z + 0.12]); k.box(1.6, 0.25, 0.4, TRIM, [x, y + 2.2, z + 0.1]);
  k.lathe([[0.34, 0], [0.22, 0.7], [0.26, 1.1], [0.1, 1.3], [0, 1.35]], '#f4efe0', [x, y, z + 0.28], { seg: 8 }); k.sphere(0.17, '#f4efe0', [x, y + 1.46, z + 0.28], { seg: 8 });
};

export const landmarks: Record<string, LandmarkBuilder> = {
  catedral_basilica: igreja({
    frente: 'px', vf: 30, W: 23.4, H: 17, prof: 46, cor: '#ddd3bd', trim: '#f3ecd9', Hb: 11, portas: 3, adro: 3,
    torres: { n: 2, w: 4.8, h: 22.5, topo: 'cupula', azulejo: false }, frontao: { h: 5.5, w: 14, tipo: 'volutas' },
    telhados: [[-11.7, -6, -29.5, 24], [6, 11.7, -29.5, 24]],
    extra: (c) => {
      const { k, y0, vf, H } = c;
      for (const x of [-4.4, 0, 4.4]) nicho(k, x, y0 + H * 0.4 - 0.4, vf + 0.3);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.geo(new TorusG(1.3 - i * 0.3), '#f3ecd9', { p: [s * (7.6 - i * 0.55), y0 + H + 1.4 + i * 1.1, vf - 0.1] });
      for (let y = 1.2; y < H - 1; y += 1.3) k.box(13.6, 0.06, 0.04, '#bfb49c', [0, y0 + y, vf + 0.21]); // juntas do lioz
    },
  }),

  igreja_sao_francisco: igreja({
    frente: 'pz', uc: -20, vf: 28, W: 30, H: 16, prof: 46, cor: '#d9bd8a', trim: '#f4ead2', Hb: 10, portas: 3, adro: 3,
    torres: { n: 2, w: 6.4, h: 30, topo: 'piramide', azulejo: true }, frontao: { h: 7, w: 17, tipo: 'volutas' },
    corpo: [ret(-39.5, -3, -18, 27), ret(-70, -39.5, -20, 16)], telhados: [[-39, -28, -18, 22], [-12, -3, -18, 22], [-70, -40, -20, 16]],
    extra: (c) => {
      const { k, y0, vf, W, H, uc, hF } = c;
      // pirâmides azulejadas: xadrez azul e branco nas faces
      for (const s of [-1, 1]) for (let f = 0; f < 4; f++) k.at({ p: [uc + s * (W / 2 - 3.2), y0 + 30.55 + 0.5, vf - 2.75], r: [0, (f * Math.PI) / 2, 0] }, () => { const h = 6.4 * 1.1, r = 6.4 * 0.475 * Math.SQRT1_2; for (let j = 0; j < 7; j++) { const t = j / 7, a = r * (1 - t), n = 7 - j; for (let i = 0; i < n; i++) k.box(((2 * a) / n) * 0.6, h / 7 * 0.6, 0.06, (i + j) % 2 ? '#f1f3f4' : '#6da6dc', [-a + ((2 * a) / n) * (i + 0.5), t * h + 0.1, a - r * 0.06], { rough: 0.2 }, [-Math.atan(r / h), 0, 0]); } });
      for (const x of [-4.6, 4.6]) nicho(k, uc + x, y0 + 7, vf + 0.3);
      // convento com grande claustro
      claustro(c, [-3, 78, -29, 19], [12, 63, -17, 7], 9.5);
      // Ordem Terceira: fachada lavrada
      k.at({ p: [-55, y0, 16.2] }, () => {
        k.box(16, 11, 0.8, '#c9a56c', [0, 0, 0]); for (const x of [-7.5, -4.5, -1.8, 1.8, 4.5, 7.5]) pilastra(k, x, 0, 10.8, { w: 0.6, z: 0.4, cor: '#e8d2a0' });
        porta(k, { x: 0, y: 0, z: 0.45, w: 2.4, h: 4.4, cor: '#e8d2a0' }); for (const x of [-3.2, 0, 3.2]) janela(k, { x, y: 6, z: 0.45, w: 1.4, h: 2.8, cor: '#e8d2a0' });
        for (let i = 0; i < 24; i++) k.sphere(0.22, '#f0dcae', [-7 + ((i % 8) * 14) / 7, 2 + Math.floor(i / 8) * 3.6, 0.5], { seg: 4 });
        cornija(k, 16, 10.8, { z: 0.2, alt: 0.6, sal: 0.55, cor: '#f4ead2' }); frontao(k, { y: 11.7, z: 0.1, w: 13, h: 5, cor: '#c9a56c', trim: '#f4ead2', cruz: true });
      });
      for (let i = 0; i < 6; i++) azulejos(k, -68 + i * 4.6, y0 + 1, 16.1, 1.6, 2.2);
      // cruzeiro no largo, à frente
      const yc = hF(-23, 75) - 0.1; cruzeiro(k, -23, yc, 75, 11); c.circles.push(-23, 75, 2.4);
      for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; k.box(0.55, 0.06, 0.12, PAL.runa, [-23 + Math.cos(t) * 3.6, yc + 0.08, 75 + Math.sin(t) * 3.6], { glow: 0.6 }, [0, -t, 0]); }
      selo(c, -8.5, H - 2.2, 2); selo(c, 8.5, H - 2.2, 2);
    },
  }),

  rosario_dos_pretos: igreja({
    frente: 'px', vf: 19, W: 22, H: 14.5, prof: 33, cor: '#79bfe6', trim: '#ffffff', corNave: '#9fd0ec', Hb: 8.5, portas: 3, adro: 2.4,
    torres: { n: 2, w: 5.4, h: 24.5, topo: 'bulbo', azulejo: true }, frontao: { h: 6.4, w: 12.5, tipo: 'volutas' },
    telhados: [[-11, -5.5, -18.5, 14], [5.5, 11, -18.5, 14]],
    extra: (c) => {
      const { k, y0, vf, W, H } = c;
      for (const s of [-1, 1]) {
        const u = s * (W / 2 - 2.7), v = vf - 2.25;
        // coroa de pináculos e colo dourado em volta dos bulbos
        for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; k.lathe([[0.2, 0], [0.34, 0.3], [0.12, 0.65], [0, 0.95]], i % 2 ? '#2f67b0' : '#ffffff', [u + Math.cos(t) * 2.35, y0 + 25.55, v + Math.sin(t) * 2.35], { seg: 7, rough: 0.25 }); }
        k.geo(new TorusG(2.3, 0.14), PAL.ouro, { p: [u, y0 + 25.6, v], r: [Math.PI / 2, 0, 0] }, { metal: 0.8, rough: 0.3 });
        azulejos(k, u, y0 + 5.4, vf + 0.5, 2.4, 2);
      }
      azulejos(k, -2.9, y0 + 6.1, vf + 0.32, 1, 1.6); azulejos(k, 2.9, y0 + 6.1, vf + 0.32, 1, 1.6);
      for (const s of [-1, 1]) azulejos(k, s * 2.9, y0 + H + 1.2, vf + 0.3, 1.3, 1.3);
      selo(c, 0, H - 1.6, 4, 0.9);
    },
  }),

  sao_pedro_clerigos: igreja({
    frente: 'px', uc: -4.5, vf: 18, W: 19, H: 13, prof: 30, cor: '#eecfae', trim: '#fbf4e4', Hb: 9, portas: 3, adro: 1.6,
    torres: { n: 1, w: 5.2, h: 23.5, topo: 'bulbo', azulejo: true, lado: 1 }, frontao: { h: 5.4, tipo: 'volutas', cor: '#e8b9a4' },
    telhados: [[-14, -10.5, -17.5, 17], [6.5, 14, -17.5, 2.5]],
    extra: (c) => { for (const x of [-5.4, 0.2]) azulejos(c.k, c.uc + x, c.y0 + 5.6, c.vf + 0.32, 1, 1.4); },
  }),

  ordem_terceira_sao_domingos: igreja({
    frente: 'nx', uc: 1, vf: 20, W: 23, H: 14, prof: 32, cor: '#f0dfb4', trim: '#fffaf0', Hb: 9, portas: 3, adro: 1.6,
    torres: { n: 2, w: 5, h: 23, topo: 'bulbo', azulejo: false }, frontao: { h: 6.8, w: 13, tipo: 'volutas', cor: '#e6c9a0' },
    telhados: [[-17, -11, -9.5, 19], [13, 19, -4.5, 4.5], [-17, -11, -19.5, -10]],
    extra: (c) => {
      const { k, y0, vf, uc, H } = c;
      // conchas e guirlandas rococó
      for (const x of [-4.3, 0, 4.3]) { for (let i = -3; i <= 3; i++) k.box(0.14, 0.75, 0.1, '#fffaf0', [uc + x, y0 + H - 2.3, vf + 0.34], {}, [0, 0, -i * 0.36]); k.sphere(0.24, PAL.ouro, [uc + x, y0 + H - 2.3, vf + 0.42], { seg: 8, metal: 0.8 }); }
      for (const s of [-1, 1]) { k.geo(new TorusG(0.9, 0.2), '#fffaf0', { p: [uc + s * 5.6, y0 + H + 1.6, vf] }); k.geo(new TorusG(0.55, 0.15), '#fffaf0', { p: [uc + s * 4.4, y0 + H + 3.2, vf] }); }
      telhado(k, 8, 8, 2.4, { x: uc, y: y0 + 9.2, z: -16 }); caos(c, -5.6, 0.4, 5);
    },
  }),
};
