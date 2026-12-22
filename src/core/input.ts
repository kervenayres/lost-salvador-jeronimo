/** Teclado e mouse. `mx,my` em NDC (-1..1). A UI marca `blocked` quando uma janela esta aberta. */
export class Input {
  keys = new Set<string>(); pressed = new Set<string>(); mx = 0; my = 0; px = 0; py = 0; wheel = 0; dragX = 0; dragY = 0; blocked = false; private mid = false;
  /** camera livre: o mouse gira a camera e a mira fica no centro da tela. `livre` = a pessoa escolheu; `preso` = o cursor esta mesmo capturado agora */
  livre = false; get preso() { return document.pointerLockElement === this.el; }
  prende() { if (this.livre && !this.preso && !this.blocked) try { void (this.el.requestPointerLock() as any)?.catch?.(() => {}); } catch { /* o navegador pede um clique antes */ } }
  solta() { if (this.preso) document.exitPointerLock(); }
  constructor(private el: HTMLElement) {
    addEventListener('keydown', (e) => { if ((e.target as HTMLElement)?.tagName === 'INPUT') return; const k = norm(e); if (['Space', 'Tab', 'F1'].includes(k) || k.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) this.pressed.add(k); this.keys.add(k); });
    addEventListener('keyup', (e) => this.keys.delete(norm(e)));
    addEventListener('blur', () => { this.keys.clear(); this.mid = false; });
    addEventListener('mousemove', (e) => { if (this.mid || this.preso) { this.dragX += e.movementX; this.dragY += e.movementY; } this.px = e.clientX; this.py = e.clientY; this.mx = (e.clientX / innerWidth) * 2 - 1; this.my = -(e.clientY / innerHeight) * 2 + 1; });
    el.addEventListener('mousedown', (e) => { const b = ['LMB', 'MMB', 'RMB'][e.button]; if (!b) return; if (this.livre && !this.preso) this.prende(); if (b === 'MMB') { this.mid = true; e.preventDefault(); } this.keys.add(b); this.pressed.add(b); });
    addEventListener('mouseup', (e) => { const b = ['LMB', 'MMB', 'RMB'][e.button]; if (b === 'MMB') this.mid = false; if (b) this.keys.delete(b); });
    addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY || e.deltaX); }, { passive: true });
  }
  down(k: string) { return this.keys.has(k); }
  hit(k: string) { return this.pressed.has(k); }
  endFrame() { this.pressed.clear(); this.wheel = 0; this.dragX = this.dragY = 0; }
}
const norm = (e: KeyboardEvent) => (e.code.startsWith('Key') ? e.code.slice(3) : e.code.startsWith('Digit') ? e.code.slice(5) : e.code);
