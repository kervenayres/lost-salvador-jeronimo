/** Santo Antônio Além do Carmo e Barbalho. */
import { Kit, PAL } from '../kit';
import type { LandmarkBuilder } from '../../core/types';
import { janela, porta, telhado, runas, rachadura } from './pecas';
import { forte, palmeira } from './orla_comum';

/** ala de casernas com telha; frente em +z local */
const ala = (k: Kit, x: number, y: number, z: number, w: number, d: number, yaw: number, cor = '#f4eedc') => k.at({ p: [x, y, z], r: [0, yaw, 0] }, () => {
  k.box(w, 4, d, cor, [0, 0, 0], { ao: 0.15 }); k.box(w + 0.2, 0.45, d + 0.2, '#3f6f9c');
  for (const s of [0, Math.PI]) k.at({ r: [0, s, 0] }, () => { const n = Math.floor(w / 3.4); for (let i = 0; i < n; i++) { const u = -w / 2 + (w / n) * (i + 0.5); if (i % 3 === 1) porta(k, { x: u, y: 0, z: d / 2, w: 1.3, h: 2.8, cor: '#3f6f9c' }); else janela(k, { x: u, y: 1.1, z: d / 2, w: 1, h: 1.7, cor: '#3f6f9c' }); } });
  telhado(k, w, d, d * 0.28, { y: 4.15, beiral: 0.5 });
});

export const landmarks: Record<string, LandmarkBuilder> = {
  forte_capoeira(info, height) {
    return forte(info, height, { h: 6, esp: 2.6, talude: 1.4, porta: [0.9, -0.43], guaritas: 5, canhoes: 6, cor: '#f5f1e6', piso: 0.75,
      extra(k, y, _g, f) {
        ala(k, 0, y, -27, 40, 9, 0); ala(k, -19, y, -8, 24, 8, Math.PI / 2); ala(k, 20, y, -8, 24, 8, -Math.PI / 2); ala(k, 0, y, 11, 24, 8, Math.PI);
        // roda no pátio
        for (let r = 3; r <= 7; r += 4) k.cyl(r === 3 ? 7 : 6.6, r === 3 ? 7 : 6.6, 0.05 + (r - 3) * 0.008, r === 3 ? '#d9cba8' : '#c4693f', [0, y, -8], { seg: 28 });
        k.cyl(5.8, 5.8, 0.1, '#e2d5b4', [0, y, -8], { seg: 28 });
        for (const x of [-11, 11]) palmeira(k, f, x, y, -8, 8);
        runas(k, 0, y + 3, -22.4, 4);
      } });
  },
  forte_barbalho(info, height) {
    return forte(info, height, { h: 7, esp: 3.4, talude: 1.8, porta: [1, 0], guaritas: 4, canhoes: 10, cor: '#e9e0c8', piso: 0.6, flag: [-42, -42],
      extra(k, y, _g, f) {
        ala(k, 0, y, -31, 46, 10, 0); ala(k, 0, y, 27, 46, 10, Math.PI); ala(k, -30, y, -2, 40, 10, Math.PI / 2); ala(k, 33, y, -18, 22, 9, -Math.PI / 2); ala(k, 33, y, 16, 22, 9, -Math.PI / 2);
        // pátio de armas
        k.box(44, 0.06, 40, '#c9bb99', [0, y, -2]); k.box(3.4, 0.08, 40, '#a59a86', [0, y, -2]); k.box(44, 0.08, 3.4, '#a59a86', [0, y, -2]);
        k.cyl(4.2, 4.2, 0.7, PAL.lioz, [0, y, -2], { seg: 8 }); k.cyl(1, 0.6, 3, PAL.lioz, [0, y + 0.7, -2], { seg: 8 }); k.sphere(0.6, PAL.runa, [0, y + 4.3, -2], { seg: 8, glow: 0.6 });
        for (const [x, z] of [[-14, -14], [14, -14], [-14, 10], [14, 10]]) palmeira(k, f, x, y, z, 9);
        rachadura(k, 10, y + 0.4, -25.8, 3.6);
      } });
  },
};
