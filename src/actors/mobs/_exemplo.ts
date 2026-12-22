import type { MobDef } from '../../core/types';
import { meleeSwing } from '../../game/ai';
import { HUMAN, HUMAN_ANIMS, RigBuilder } from '../rig';
export const mobs: MobDef[] = [{ id: 'boneco', name: 'Boneco', desc: '', tier: 'fraco', hp: 60, atk: 9, def: 2, speed: 3.6, r: 0.45, xp: 8, aggro: 13,
  model: () => { const b = new RigBuilder(HUMAN(1.7), 'boneco'); b.part('chest', (k) => k.box(0.4, 0.5, 0.25, '#6a5a8a', [0, -0.3, 0])); b.part('head', (k) => k.sphere(0.15, '#ddd', [0, 0.1, 0])); for (const s of ['L', 'R']) { b.part('upArm' + s, (k) => k.box(0.1, 0.5, 0.1, '#ccc', [0, -0.5, 0])); b.part('upLeg' + s, (k) => k.box(0.13, 0.85, 0.13, '#444', [0, -0.86, 0])); } return b.build({ height: 1.7, anims: { ...HUMAN_ANIMS, attack: { dur: 0.8, keys: { 0: { upArmR: { r: [0, 0, 0] } }, 0.45: { upArmR: { r: [-2.6, 0, 0] } }, 0.6: { upArmR: { r: [-0.4, 0, 0] } }, 1: { upArmR: { r: [0, 0, 0] } } } } } }); },
  attacks: [{ id: 'g', range: 1.2, cd: 1.8, windup: 0.5, run: (g, m, t) => meleeSwing(g, m, t, { windup: 0.5, r: 1.8, mult: 1, knock: 3 }) }] }];
