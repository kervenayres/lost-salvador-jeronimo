/** Luz de preenchimento sem sombra presa a camera: a face virada para o jogador nunca fica preta, venha o sol de onde vier. */
import * as THREE from 'three';
import type { World, Extra } from '../world';
import type { Stage } from '../../render/stage';
const _c = new THREE.Color();
export function install(_w: World, stage: Stage): Extra {
  const l = new THREE.DirectionalLight('#fff', 0.6); l.name = 'preenchimento'; stage.scene.add(l, l.target);
  return { update() {
    // baixa e de frente: acende corpos e fachadas mais do que o chao; forca maior quando o sol esta atras da cena
    const y = stage.yaw, sx = Math.sin(y), cz = Math.cos(y), d = stage.atmos.dir, h = Math.hypot(d[0], d[2]) || 1, tras = 0.5 - 0.5 * ((d[0] * sx + d[2] * cz) / h);
    l.target.position.copy(stage.focus); l.position.set(stage.focus.x + sx * 10 + cz * 3, stage.focus.y + 5.5, stage.focus.z + cz * 10 - sx * 3); l.target.updateMatrixWorld();
    l.color.copy(stage.hemi.color).lerp(_c.copy(stage.sun.color), 0.45); l.intensity = 0.55 + 1.15 * tras;
  } };
}
