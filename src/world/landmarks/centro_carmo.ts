/** Carmo, Santo Antônio, São Bento e Piedade. */
import * as THREE from 'three';
import { PAL } from '../kit';
import type { LandmarkBuilder } from '../../core/types';
import { TRIM, balaustrada, cornija, telhado } from './pecas';
import { igreja, ret, azulejos, claustro, cupula, caos, selo } from './centro_base';

export const landmarks: Record<string, LandmarkBuilder> = {
  igreja_do_passo: igreja({
    frente: 'px', vf: 16, W: 18, H: 13, prof: 30, cor: '#f2e6c8', trim: '#fffaf0', Hb: 8.5, portas: 3, adro: 3, degraus: 15,
    torres: { n: 2, w: 4.6, h: 21.5, topo: 'bulbo', azulejo: true }, frontao: { h: 4.8, w: 10, tipo: 'volutas' },
    corpo: [ret(-9, 9, -21, 16)],
    extra: (c) => {
      for (const s of [-1, 1]) for (const y of [4.6, 10.6]) azulejos(c.k, s * 6.7, c.y0 + y, c.vf + 0.55, 2.4, 2.2);
      selo(c, 0, 12.2, 3, 0.9);
    },
  }),

  convento_do_carmo: igreja({
    frente: 'nz', uc: 36, vf: 24, W: 24, H: 13.5, prof: 40, cor: '#f6f2e8', trim: '#d8cdb4', Hb: 10, portas: 3, adro: 1.6,
    torres: { n: 1, w: 5.6, h: 24, topo: 'cupula', azulejo: false, lado: -1 }, frontao: { h: 5.6, tipo: 'volutas' },
    corpo: [ret(23, 50, -23, 23)], telhados: [[41, 50, -23, 19]],
    extra: (c) => { claustro(c, [-50, 23, -23.5, 23.5], [-36, 9, -10, 10], 10, '#f6f2e8'); caos(c, 7, 0.4, 6); },
  }),

  ordem_terceira_carmo: igreja({
    frente: 'px', vf: 18, W: 22, H: 13, prof: 33, cor: '#f8f4ea', trim: '#cdbf9f', Hb: 9, portas: 3, adro: 1.6,
    torres: { n: 1, w: 5, h: 21, topo: 'piramide', azulejo: false, lado: 1 }, frontao: { h: 6, tipo: 'volutas' },
    telhados: [[-11, -6, -17.5, 13], [6, 11, -17.5, 12]],
    extra: (c) => { for (const x of [-7, -2.4, 2.4]) azulejos(c.k, x, c.y0 + 5.5, c.vf + 0.32, 1.2, 1.5); },
  }),

  igreja_santo_antonio: igreja({
    frente: 'px', vf: 21, W: 20, H: 12, prof: 36, cor: '#f7f0dc', trim: '#e9b64f', corNave: '#f7f0dc', Hb: 8, portas: 3, adro: 2,
    torres: { n: 2, w: 4.8, h: 19.5, topo: 'bulbo', azulejo: true }, frontao: { h: 5, w: 11, tipo: 'volutas' },
    telhados: [[-12, -6.5, -20.5, 15], [6.5, 12, -20.5, 15]],
    extra: (c) => selo(c, 0, 10.8, 3, 0.85),
  }),

  mosteiro_sao_bento: igreja({
    frente: 'px', uc: 6, vf: 45, W: 32, H: 17, prof: 74, cor: '#eadfc4', trim: '#fbf6e8', Hb: 11.5, portas: 5, adro: 3,
    torres: { n: 2, w: 7, h: 29, topo: 'cupula', azulejo: false }, frontao: { h: 6, w: 18, tipo: 'volutas' },
    corpo: [ret(-10, 34, -40, 45)], telhados: [[22, 34, -39, 37], [-10, -2, -39, 37]],
    extra: (c) => {
      const { k, y0, uc, H } = c;
      // transepto e grande cúpula no cruzeiro
      k.box(34, H - 2, 15, '#eadfc4', [uc, y0, -4]); telhado(k, 34, 15, 4, { x: uc, y: y0 + H - 1.8, z: -4, tipo: 'duas' });
      k.box(17, 7, 17, '#eadfc4', [uc, y0 + H - 2, -4]); for (const s of [-1, 1]) for (const t of [-1, 1]) k.lathe([[0.9, 0], [0.5, 0.8], [0.8, 1.6], [0.2, 2.6], [0, 3.6]], TRIM, [uc + s * 7.6, y0 + H + 5, -4 + t * 7.6], { seg: 8 });
      cupula(k, uc, y0 + H + 5, -4, 8, { cor: '#b9603a' });
      claustro(c, [-40, -10, -16, 49], [-33, -17, -5, 36], 11.5);
    },
  }),

  igreja_da_piedade: igreja({
    frente: 'nx', uc: 0, vf: 40, W: 28, H: 15, prof: 52, cor: '#f1e9d6', trim: '#fffdf6', Hb: 10, portas: 3, adro: 3,
    torres: { n: 2, w: 5.6, h: 24, topo: 'cupula', azulejo: false },
    corpo: [ret(-22.5, 22.5, 6, 38), ret(-22.5, -7, -41, 6)], telhados: [[-22.5, -15, 8, 37], [15, 22.5, 8, 37], [-22, -8, -40, 5]],
    extra: (c) => {
      const { k, y0, vf, H } = c;
      // pórtico neoclássico: colunas, entablamento e frontão triangular
      for (const x of [-8, -4.8, -1.9, 1.9, 4.8, 8]) { k.box(1.3, 0.6, 1.3, PAL.lioz, [x, y0, vf + 1.3]); k.cyl(0.55, 0.45, H - 3.2, TRIM, [x, y0 + 0.6, vf + 1.3], { seg: 12 }); k.box(1.35, 0.55, 1.35, TRIM, [x, y0 + H - 2.6, vf + 1.3]); }
      k.box(18, 1.3, 2.6, '#f1e9d6', [0, y0 + H - 2.05, vf + 0.8]); cornija(k, 18, y0 + H - 0.75, { z: vf + 1.1, alt: 0.6, sal: 1 });
      k.extrude([[-9.6, 0], [9.6, 0], [0, 4.6]], 2.2, '#f1e9d6', { p: [0, y0 + H - 0.15, vf + 0.9] });
      for (const s of [-1, 1]) k.box(10.7, 0.45, 2.8, TRIM, [s * 4.8, y0 + H + 1.95, vf + 1], {}, [0, 0, -s * Math.atan2(4.6, 9.6)]);
      k.geo(new THREE.TorusGeometry(1.1, 0.22, 5, 16), PAL.ouro, { p: [0, y0 + H + 1.5, vf + 2.1] }, { metal: 0.8 });
      // grande cúpula clara
      k.box(22, 4, 22, '#f1e9d6', [0, y0 + H - 2, 16]);
      cupula(k, 0, y0 + H + 2, 16, 10, { cor: '#dcd5c2', nerv: '#b9a878' });
      balaustrada(k, -11, 27, 11, 27, y0 + H + 2); balaustrada(k, -11, 5, 11, 5, y0 + H + 2);
    },
  }),
};
