/** Montaria [T]: a fera de armadura vermelha. O herói sobe na sela e o bicho galopa por baixo; não muda a colisão. */
import type { Game } from '../game';
import type { ActorModel } from '../../core/types';
import { fera } from '../../actors/npcs/fera';
import { hypot } from '../../core/math';

const SELA = 0.66; // quanto o herói sobe

export function install(g: Game) {
  let m: ReturnType<typeof fera> | null = null, heroi: ActorModel | null = null, postAntes: any, px = 0, pz = 0, vel = 0, po = 0;
  const fumaca = () => { const P = g.player?.a; if (!P) return; g.fx.burst({ x: P.x, y: P.y + 0.8, z: P.z, color: 0xff7a3a, n: 26, speed: 3.5, up: 2, life: 0.7, size: 0.35 }); g.fx.ring(P.x, P.z, 2.4, 0xd8401a, 0.45); };
  function desce() {
    if (!m) return; m.dispose(); m = null;
    const h = heroi as any; if (h) { if (h.o) h.o.post = postAntes; if (h.body) h.body.position.set(0, 0, 0); } heroi = null;
  }
  function sobe() {
    desce(); const P = g.player.a, h = P.model as any; if (!h) return;
    try { m = fera(); } catch (e) { console.error('[montaria]', e); return; }
    heroi = h; h.root.add(m.root); px = P.x; pz = P.z; vel = 0;
    if (h.body) h.body.position.set(0, SELA, -0.06);
    if (h.o && h.bones) { // pernas abertas e dobradas sobre a sela, depois da pose normal
      postAntes = h.o.post;
      h.o.post = (b: any, t: number, dt: number) => {
        postAntes?.(b, t, dt);
        for (const [s, q] of [['L', 1], ['R', -1]] as const) { b['upLeg' + s]?.rotation.set(-1.12, q * 0.2, q * 0.78); b['loLeg' + s]?.rotation.set(1.3, 0, -q * 0.5); b['foot' + s]?.rotation.set(-0.15, 0, 0); }
        if (b.hips) { const c = (m as any)?.bones?.body; b.hips.position.y = 0.95 + (c ? c.position.y - 1.12 : 0); b.hips.rotation.set(0.12 + (c ? c.rotation.x * 0.6 : 0) + Math.min(1, vel / 9) * 0.14, 0, 0); }
      };
    }
  }
  g.bus.on('mount', ({ on }) => { if (on) { sobe(); fumaca(); g.bus.emit('sfx', { id: 'portal', vol: 0.5 }); } else if (m) { desce(); fumaca(); } });
  g.systems.push({ update(dt) {
    if (!m) return; const P = g.player.a;
    if (heroi !== P.model || !g.player.mounted || P.dead) { if (g.player.mounted && !P.dead && heroi !== P.model) { heroi = null; m = null; sobe(); } else { desce(); return; } }
    if (!m) return;
    vel += (Math.min(16, hypot(P.x - px, P.z - pz) / Math.max(dt, 1e-3)) - vel) * Math.min(1, dt * 10); px = P.x; pz = P.z; m.setMove(vel); m.update(dt);
    if ((po -= dt) <= 0 && vel > 5) { po = 0.14; g.fx.burst({ x: P.x, y: P.y + 0.15, z: P.z, color: 0x6a5a48, n: 4, speed: 1.2, up: 0.8, size: 0.3, life: 0.5, kind: 'smoke' }); }
  } });
}
