/** Clima visual de cada zona (ver `atmos` em game/zones.ts).
 *  Regra de leitura: o ceu (hemiI) nunca fica abaixo de ~1.3 com sol fraco, para herois e monstros nao virarem silhueta; a nevoa so comeca depois da area de combate. */
import type * as THREE from 'three';
export interface Atmosphere { sun: THREE.ColorRepresentation; sunI: number; sky: THREE.ColorRepresentation; ground: THREE.ColorRepresentation; hemiI: number; fog: THREE.ColorRepresentation; fogNear: number; fogFar: number; /** direcao de onde vem o sol */ dir: [number, number, number]; exposure: number; corrupt: number }
/** Tudo dark: lua fria ou resto de brasa no ceu, nevoa escura, cidade acesa por lampiao. O claro vem de tras/lado (dir) para recortar os corpos. */
export const ATMOS: Record<string, Atmosphere> = {
  titulo: { sun: '#d8321c', sunI: 1.7, sky: '#343c6a', ground: '#2c1e28', hemiI: 1.35, fog: '#2c1722', fogNear: 60, fogFar: 300, dir: [-0.86, 0.34, 0.4], exposure: 0.85, corrupt: 0.95 },
  tarde: { sun: '#a9bce8', sunI: 2.2, sky: '#6a7cae', ground: '#3c3640', hemiI: 1.35, fog: '#252c40', fogNear: 45, fogFar: 200, dir: [-0.55, 0.78, 0.42], exposure: 0.95, corrupt: 0.4 },
  /** tempestade chegando do mar */
  barra: { sun: '#b4c6ee', sunI: 2.5, sky: '#6b80b4', ground: '#40404c', hemiI: 1.4, fog: '#2a3448', fogNear: 45, fogFar: 200, dir: [-0.78, 0.6, 0.34], exposure: 0.95, corrupt: 0.45 },
  /** mangueiras a noite: verde doente */
  vitoria: { sun: '#a8c4b8', sunI: 2.0, sky: '#5f8088', ground: '#343c34', hemiI: 1.45, fog: '#1f2f2e', fogNear: 36, fogFar: 165, dir: [-0.5, 0.8, 0.4], exposure: 0.95, corrupt: 0.5 },
  /** brasa atras dos casaroes */
  centro: { sun: '#ff9a68', sunI: 2.3, sky: '#7c84b4', ground: '#54404a', hemiI: 1.85, fog: '#33232f', fogNear: 36, fogFar: 160, dir: [-0.8, 0.5, 0.4], exposure: 0.95, corrupt: 0.8 },
  comercio: { sun: '#9ab8f0', sunI: 2.1, sky: '#5670b0', ground: '#343848', hemiI: 1.5, fog: '#1b2740', fogNear: 32, fogFar: 150, dir: [-0.72, 0.62, 0.42], exposure: 0.95, corrupt: 0.65 },
  dique: { sun: '#b4d0a4', sunI: 1.9, sky: '#5c8c80', ground: '#323e34', hemiI: 1.45, fog: '#22362e', fogNear: 20, fogFar: 112, dir: [-0.5, 0.78, 0.45], exposure: 0.95, corrupt: 0.6 },
  cidade: { sun: '#a4b6e4', sunI: 2.2, sky: '#6678ac', ground: '#3a3844', hemiI: 1.4, fog: '#242a3e', fogNear: 42, fogFar: 180, dir: [-0.5, 0.82, 0.4], exposure: 0.95, corrupt: 0.5 },
  /** lua roxa, corrupcao no talo */
  itapagipe: { sun: '#c49aff', sunI: 2.2, sky: '#6a62b8', ground: '#382c48', hemiI: 1.45, fog: '#2b1c42', fogNear: 30, fogFar: 150, dir: [-0.74, 0.6, 0.42], exposure: 0.96, corrupt: 1 },
};
