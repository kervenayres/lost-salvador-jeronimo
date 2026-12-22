/** Pequenos ajudantes de DOM usados pela interface. */
export function h(cls: string, html = '', parent?: Element, tag = 'div'): HTMLElement { const d = document.createElement(tag); if (cls) d.className = cls; if (html) d.innerHTML = html; parent?.append(d); return d; }
export function btn(label: string, on: () => void, parent?: Element, cls = ''): HTMLButtonElement { const b = h(cls, label, parent, 'button') as HTMLButtonElement; b.addEventListener('click', (e) => { e.stopPropagation(); b.blur(); on(); }); return b; }
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** só escreve no DOM quando o valor muda */
export function memo<T>(f: (v: T) => void) { let last: T | undefined; return (v: T) => { if (v !== last) { last = v; f(v); } }; }
/** dica flutuante ao passar o mouse */
export function tooltip(root: HTMLElement) {
  const t = h('tip pnl hidden', '', root);
  return {
    bind(el: Element, html: () => string) {
      el.addEventListener('mouseenter', () => { t.innerHTML = html(); t.classList.remove('hidden'); const r = el.getBoundingClientRect(), w = t.offsetWidth, hh = t.offsetHeight; t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; t.style.top = (r.top - hh - 14 > 8 ? r.top - hh - 14 : r.bottom + 12) + 'px'; });
      el.addEventListener('mouseleave', () => t.classList.add('hidden'));
    },
    hide() { t.classList.add('hidden'); },
  };
}
export type Tooltip = ReturnType<typeof tooltip>;
