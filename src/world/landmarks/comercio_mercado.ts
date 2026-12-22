import * as THREE from 'three';
import { Kit, PAL, arch } from '../kit';
import type { LandmarkBuilder } from '../../core/types';
import { TRIM, Pt, plantaLocal, paredes, aoLongo, contorno, segsDe, janela, porta, pilastra, cornija, frontao, torreSineira, balaustrada, escadaria, telhado, telhadoCone, runas, rachadura, bandeira } from './pecas';

const AM = '#ecbd58', AM2 = '#d9a23f', LIOZ = '#e2dbc9';
export const landmarks: Record<string, LandmarkBuilder> = {
  mercado_modelo(info) {
    const k = new Kit(), group = new THREE.Group(), pts = plantaLocal(info), H = 11;
    k.prism(pts, H, AM, 0, { ao: 0.16 }); k.prism(pts, 2.5, PAL.pedra, -2);
    contorno(k, pts, 0, 0.8, 0.28, LIOZ); contorno(k, pts, 5.3, 0.45, 0.42); contorno(k, pts, H - 0.3, 0.4, 0.4); contorno(k, pts, H + 0.1, 0.35, 0.8);
    // arcadas: portas no térreo, janelas em arco no 1º andar, em toda a volta
    aoLongo(pts, 4.5, (at, i) => k.at(at, () => {
      porta(k, { x: 0, y: 0.1, w: 2.2, h: 4.2, madeira: i % 3 ? '#2f5d4a' : '#6b4226' });
      janela(k, { x: 0, y: 6.3, w: 1.9, h: 3.2, sacada: i % 4 === 0 });
      pilastra(k, 2.25, 0.6, H - 0.8, { w: 0.62 });
      if (i % 5 === 2) runas(k, 2.25, 2.4, 0.26, 1);
      if (i % 9 === 4) rachadura(k, 1.6, 0.5, 0.12, 4);
    }));
    aoLongo(pts, 4.5, (at) => k.at(at, () => k.lathe([[0.28, 0], [0.15, 0.25], [0.32, 0.6], [0, 1.15]], TRIM, [2.25, H + 0.4, -0.2], { seg: 7 })));
    // telhados: quatro águas no corpo, meia-rotunda cônica voltada para o mar
    telhado(k, 47.5, 44.4, 5.4, { x: -11.55, y: H + 0.55, tipo: 'duas', beiral: 0 });
    telhadoCone(k, 22.2, 5.4, { x: 12.2, y: H + 0.55, a0: 0, a1: Math.PI });
    k.cyl(4, 4, 3, AM, [12.2, H + 3.6, 0], { seg: 12 }); k.cyl(4.5, 4.5, 0.4, TRIM, [12.2, H + 6.4, 0], { seg: 12 });
    for (let i = 0; i < 12; i++) k.at({ p: [12.2, H + 4.1, 0], r: [0, (i * Math.PI) / 6 + Math.PI / 12, 0] }, () => janela(k, { x: 0, y: 0, z: 3.9, w: 0.9, h: 1.8 }));
    telhadoCone(k, 4.7, 2.6, { x: 12.2, y: H + 6.8 }); k.sphere(0.45, PAL.ouro, [12.2, H + 9.6, 0], { seg: 8, metal: 0.9, rough: 0.3 });
    // pórtico principal (lado da praça, -x)
    k.at({ p: [-35.45, 0, 0], r: [0, -Math.PI / 2, 0] }, () => {
      k.box(15, H + 0.4, 1.2, AM2, [0, 0, 0.3]);
      for (const x of [-4.6, 0, 4.6]) { porta(k, { x, y: 0.1, z: 0.9, w: 3, h: 4.8 }); janela(k, { x, y: 6.2, z: 0.9, w: 2.3, h: 3.6, sacada: true }); }
      for (const x of [-7.1, -2.3, 2.3, 7.1]) pilastra(k, x, 0, H + 0.4, { w: 0.9, z: 0.95 });
      cornija(k, 15, 5.3, { z: 0.8, alt: 0.5, sal: 0.55 }); cornija(k, 15, H + 0.3, { z: 0.6, alt: 0.8, sal: 0.8 });
      frontao(k, { y: H + 1.3, z: 0.8, w: 15.4, h: 4.6, cor: AM, tipo: 'triangular' });
      escadaria(k, { z: 0.9, y0: -0.2, y1: 0.35, w: 17, prof: 1.6 }); runas(k, 0, H + 1.6, 1, 8);
    });
    group.add(k.mesh());
    const bs = [-7, 7].map((x) => { const m = new Kit(); m.cyl(0.14, 0.08, 6, PAL.ferro, [0, 0, 0], { metal: 0.6 }); const p = m.mesh(); p.position.set(-35, H + 1, x); const b = bandeira(3.2, 2); b.obj.position.set(-35, H + 7, x); group.add(p, b.obj); return b; });
    return { group, segs: 'poly', update(t) { bs.forEach((b, i) => b.update(t + i)); } };
  },

  conceicao_da_praia(info, height) {
    // fachada para o mar (-x); a encosta sobe atrás da igreja
    const k = new Kit(), group = new THREE.Group(), pts = plantaLocal(info), fundo = height(-20, 0);
    const y0 = fundo * 0.3 + 1.2, H = 17, ym = Math.min(fundo, height(-30, 0)) - 1;
    k.prism(pts, y0 - ym, '#b9b19f', ym, { ao: 0.3 }); contorno(k, pts, y0 - 0.5, 0.55, 0.5);
    const nave: Pt[] = [[-17, -9.6], [6, -9.6], [9, -5], [18.6, -5], [18.6, 5.2], [9, 5.2], [6, 10], [-17, 10]];
    k.prism(nave, H, LIOZ, y0, { ao: 0.12 });
    contorno(k, nave, y0 + 8, 0.4, 0.35); contorno(k, nave, y0 + H - 0.5, 0.5, 0.55);
    paredes(nave, (len, _i, at) => { if (at.p![0] < -16) return; k.at(at, () => { const n = Math.max(1, Math.round(len / 4.6)); for (let i = 0; i < n; i++) { const x = -len / 2 + (len / n) * (i + 0.5); janela(k, { x, y: y0 + 2, w: 1.5, h: 3.2 }); janela(k, { x, y: y0 + 10, w: 1.5, h: 3.4 }); pilastra(k, x + len / n / 2, y0, H, { w: 0.6, cor: '#cfc7b3' }); } }); });
    telhado(k, 23.5, 19.6, 5, { x: -5.5, y: y0 + H, z: 0.2, tipo: 'duas', beiral: 0.35 });
    telhado(k, 12.6, 10.2, 3, { x: 12.4, y: y0 + H, z: 0.1, beiral: 0.35 });
    // frontispício em lioz
    k.at({ p: [-17, y0, 0.2], r: [0, -Math.PI / 2, 0] }, () => {
      k.box(13, H + 0.6, 1, LIOZ, [0, 0, 0.3]);
      for (const x of [-6, -2.2, 2.2, 6]) { pilastra(k, x, 0, 8.6, { w: 0.85, z: 0.85 }); pilastra(k, x, 9.2, H - 8.6, { w: 0.7, z: 0.85 }); }
      cornija(k, 13, 8.5, { z: 0.8, alt: 0.7, sal: 0.55 }); cornija(k, 13, H + 0.3, { z: 0.7, alt: 0.8, sal: 0.75 });
      porta(k, { x: 0, y: 0, z: 0.8, w: 3.2, h: 6 }); for (const x of [-4.1, 4.1]) porta(k, { x, y: 0, z: 0.8, w: 2, h: 4.4 });
      for (const x of [-4.1, 0, 4.1]) janela(k, { x, y: 10.4, z: 0.8, w: 1.8, h: 3.8, sacada: true });
      for (const x of [-4.1, 4.1]) janela(k, { x, y: 5.6, z: 0.8, w: 1.2, h: 1.8 });
      frontao(k, { y: H + 1.4, z: 0.7, w: 13, h: 6.4, cor: LIOZ, cruz: true });
      runas(k, 0, 7.2, 1.0, 5); rachadura(k, 5.2, 0, 0.84, 6);
    });
    // torres em DIAGONAL (45°) nos cantos da fachada
    for (const z of [-7.6, 8]) torreSineira(k, { x: -15.6, z, y: y0, w: 6, h: 27, yaw: Math.PI / 4, cor: LIOZ, topo: 'piramide' });
    // adro e escadaria descendo para a Cidade Baixa
    const queda = y0 - height(-29, 0), prof = Math.max(3, Math.min(11, queda * 1.15));
    escadaria(k, { x: -19.6, z: 0.2, yaw: -Math.PI / 2, y0: y0 - queda, y1: y0, w: 11, prof });
    for (const s of [-1, 1]) { const z = 0.2 + s * 6; k.box(prof, queda * 0.55 + 0.6, 0.8, '#b9b19f', [-19.6 - prof / 2, y0 - queda - 0.5, z]); k.lathe([[0.5, 0], [0.25, 0.5], [0.55, 1.1], [0, 1.7]], TRIM, [-19.6 - prof + 0.5, y0 - queda * 0.45, z], { seg: 8 }); balaustrada(k, -19, s * 10.6, -19, s * 6, y0, {}); }
    group.add(k.mesh());
    const x1 = -19.6 - prof;
    return { group, segs: [...segsDe(pts), ...segsDe([[x1, -6.2], [-19.4, -6.2], [-19.4, 6.6], [x1, 6.6]])] };
  },
};
