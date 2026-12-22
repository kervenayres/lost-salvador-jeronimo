/** Ícones desenhados à mão em SVG (48x48). `icon(id)` devolve o SVG inline; id desconhecido vira uma runa genérica. */
const O = '#140d08'; // contorno
const P = (d: string, f: string, extra = '') => `<path d="${d}" fill="${f}" stroke="${O}" stroke-width="1.4" stroke-linejoin="round" ${extra}/>`;
const L = (d: string, c: string, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const C = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${O}" stroke-width="1.2"/>`;
const steel = '#dfe7f2', steel2 = '#8d9bb3', gold = '#f0c14b', gold2 = '#a8761f', wood = '#8a5a30', red = '#e4483c', fire = '#ff8a2a', fire2 = '#ffd45a', ice = '#9fe6ff', ice2 = '#3a9fe0', arc = '#c48bff', arc2 = '#7a3fe0', grn = '#8ee05a', grn2 = '#3f8f3a', skin = '#f1d3a4';
const blade = P('M38 5 L43 10 L22 33 L15 26 Z', steel) + L('M39 9 L20 29', steel2, 1.5) + P('M10 24 L24 38 L21 41 L7 27 Z', gold) + P('M13 32 L16 35 L9 43 L5 39 Z', wood) + C(7, 41, 3, gold);
const arrow = (x: number) => L(`M${x} 42 L${x} 14`, wood, 2.6) + P(`M${x} 4 L${x + 5} 15 L${x - 5} 15 Z`, steel) + P(`M${x} 36 L${x + 4} 42 L${x + 4} 46 L${x} 42 L${x - 4} 46 L${x - 4} 42 Z`, red);
const flame = P('M24 3 C28 13 39 17 38 30 C38 39 31 45 24 45 C17 45 10 39 10 30 C10 22 16 20 17 12 C21 15 22 18 22 21 C26 17 26 10 24 3 Z', fire) + P('M24 22 C27 28 32 30 31 36 C31 40 28 43 24 43 C20 43 17 40 17 36 C17 31 22 29 24 22 Z', fire2);
const G: Record<string, string> = {
  espada: blade,
  corte: L('M6 34 C14 14 30 8 43 12', fire2, 5) + L('M10 40 C20 26 32 20 44 22', fire, 3) + P('M38 5 L43 10 L22 33 L15 26 Z', steel) + P('M10 24 L24 38 L21 41 L7 27 Z', gold) + P('M13 32 L16 35 L9 43 L5 39 Z', wood),
  corrente: [[13, 35], [21, 27], [29, 19]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="4.5" transform="rotate(-45 ${x} ${y})" fill="none" stroke="${steel}" stroke-width="3.5"/>`).join('') + P('M30 6 L44 4 L42 18 L38 14 L34 18 L30 14 L34 10 Z', gold) + C(8, 40, 4, gold),
  explosao: P('M24 2 L29 14 L40 7 L36 19 L47 24 L35 29 L41 42 L29 35 L24 46 L19 35 L7 42 L13 29 L1 24 L12 19 L8 7 L19 14 Z', fire) + P('M24 12 L28 20 L36 24 L28 28 L24 36 L20 28 L12 24 L20 20 Z', fire2) + C(24, 24, 4, '#fff'),
  escudo: P('M24 4 L41 10 C41 28 35 38 24 45 C13 38 7 28 7 10 Z', gold) + P('M24 9 L37 13 C36 27 32 34 24 40 C16 34 12 27 11 13 Z', '#2f5f9e') + P('M24 15 L28 23 L24 33 L20 23 Z', gold),
  machado: L('M10 43 L34 13', wood, 5) + P('M25 6 C36 2 46 12 43 25 C38 19 33 18 29 20 L22 13 Z', steel) + P('M22 13 L29 20 C24 24 18 24 14 20 C18 19 21 17 22 13 Z', steel2),
  giro: L('M40 20 A17 17 0 0 0 9 17', fire2, 4) + L('M8 29 A17 17 0 0 0 39 32', fire, 4) + P('M5 9 L17 17 L6 23 Z', fire2) + P('M43 39 L31 31 L42 25 Z', fire) + P('M24 12 L28 22 L26 36 L22 36 L20 22 Z', steel),
  salto: L('M6 34 C10 8 30 4 36 24', fire2, 4) + P('M28 22 L44 20 L37 35 Z', fire2) + L('M8 43 L18 39 L24 45 L31 38 L42 43', fire, 3),
  grito: P('M6 18 C12 14 18 17 20 22 L20 30 C18 35 12 36 6 32 Z', skin) + L('M24 17 Q30 26 24 35', gold, 3) + L('M30 12 Q40 26 30 40', fire, 3) + L('M36 7 Q50 26 36 45', red, 3),
  terra: P('M4 40 L14 26 L19 34 L25 14 L31 31 L37 23 L44 40 Z', '#b9834a') + P('M25 14 L28 24 L23 30 Z', '#e8b878') + L('M8 45 L40 45', gold, 2.5) + P('M9 14 L14 9 L17 15 L12 18 Z', wood) + P('M36 9 L41 12 L37 17 Z', wood),
  fogo: flame,
  meteoro: P('M4 6 C18 8 30 14 37 22 L26 37 C18 30 8 20 4 6 Z', fire) + P('M14 14 C24 18 30 22 34 27 L28 33 C22 28 17 22 14 14 Z', fire2) + C(33, 33, 11, '#7a3b2a') + C(30, 30, 3, fire) + C(37, 37, 2, fire2),
  gelo: L('M24 4 V44 M7 14 L41 34 M41 14 L7 34', ice2, 5) + L('M24 4 V44 M7 14 L41 34 M41 14 L7 34', ice, 2) + L('M18 8 L24 13 L30 8 M18 40 L24 35 L30 40', ice, 2) + P('M24 17 L30 24 L24 31 L18 24 Z', '#e8fbff'),
  raio: P('M28 2 L9 27 L21 27 L16 46 L40 18 L27 18 L35 2 Z', fire2) + L('M29 6 L16 24', '#fff', 2),
  arcano: P('M24 3 L30 18 L45 24 L30 30 L24 45 L18 30 L3 24 L18 18 Z', arc) + P('M24 14 L27 21 L34 24 L27 27 L24 34 L21 27 L14 24 L21 21 Z', '#f0e0ff') + C(9, 9, 2.5, arc) + C(39, 39, 2.5, arc),
  orbe: C(24, 22, 17, arc2) + C(24, 22, 11, arc) + C(19, 17, 4, '#fff') + P('M12 38 L36 38 L40 46 L8 46 Z', gold),
  teleporte: `<ellipse cx="24" cy="38" rx="18" ry="6" fill="none" stroke="${arc}" stroke-width="3"/>` + L('M24 34 V10 M15 18 L24 8 L33 18', ice, 4) + L('M11 30 V16 M37 30 V16', arc, 2.5),
  tempestade: P('M13 24 C4 24 4 13 13 13 C14 3 30 3 32 11 C43 9 46 24 34 24 Z', '#6f7fb0') + P('M24 22 L16 35 L23 35 L19 46 L32 30 L25 30 L29 22 Z', fire2) + L('M10 30 L7 37 M39 30 L36 37', ice, 2.5),
  flecha: `<g transform="rotate(45 24 24)">${arrow(24)}</g>`,
  chuva: `<g transform="rotate(200 24 24) translate(0 2)">${arrow(12)}${arrow(36)}</g><g transform="rotate(200 24 24) translate(0 -5) scale(1)">${arrow(24)}</g>`,
  armadilha: `<ellipse cx="24" cy="34" rx="19" ry="8" fill="#4a3522" stroke="${gold}" stroke-width="2"/>` + P('M6 33 L10 18 L15 30 L19 14 L24 29 L29 14 L33 30 L38 18 L42 33 C32 38 16 38 6 33 Z', steel) + C(24, 36, 3, red),
  vento: L('M5 17 H30 C39 17 39 6 31 7', ice, 4) + L('M5 26 H37 C47 26 46 39 37 37', '#d8fff0', 4) + L('M9 35 H24 C31 35 31 43 25 43', grn, 3.5),
  falcao: P('M3 15 C14 12 20 16 24 22 C28 16 34 12 45 15 C40 19 39 21 41 23 C36 22 35 25 36 28 C31 26 29 28 28 32 L31 42 L24 37 L17 42 L20 32 C19 28 17 26 12 28 C13 25 12 22 7 23 C9 21 8 19 3 15 Z', '#c88b4a') + P('M24 17 L28 23 L24 30 L20 23 Z', skin) + P('M24 25 L22 22 L26 22 Z', gold),
  mira: `<circle cx="24" cy="24" r="16" fill="none" stroke="${red}" stroke-width="3.5"/><circle cx="24" cy="24" r="8" fill="none" stroke="${gold}" stroke-width="2.5"/>` + L('M24 2 V14 M24 34 V46 M2 24 H14 M34 24 H46', steel, 3) + C(24, 24, 2.5, red),
  veneno: P('M19 6 H29 V15 C36 18 40 24 40 31 C40 40 33 45 24 45 C15 45 8 40 8 31 C8 24 12 18 19 15 Z', '#cfe8d8') + P('M10 30 C16 26 22 34 38 28 C40 39 33 43 24 43 C15 43 9 39 10 30 Z', grn) + P('M18 3 H30 V8 H18 Z', wood) + C(19, 34, 3, grn2) + C(29, 37, 2, grn2),
  olho: P('M3 24 C12 9 36 9 45 24 C36 39 12 39 3 24 Z', '#f4ecd8') + C(24, 24, 10, gold) + C(24, 24, 5, O) + C(21, 21, 2, '#fff'),
  coracao: P('M24 43 C6 31 4 20 8 13 C13 5 21 8 24 14 C27 8 35 5 40 13 C44 20 42 31 24 43 Z', red) + L('M11 17 Q13 11 19 11', '#ffb3a8', 3),
  cerveja: P('M10 14 H33 V42 C33 45 10 45 10 42 Z', '#e8a01e') + P('M33 19 H40 C43 19 44 21 44 24 V32 C44 35 43 37 40 37 H33 V33 H38 C39 33 40 32 40 31 V25 C40 24 39 23 38 23 H33 Z', '#cfd8e6') + L('M16 22 V38 M22 22 V38 M28 22 V38', '#ffd97a', 2) + P('M8 16 C5 10 11 5 16 8 C19 3 27 3 29 8 C35 6 38 12 34 17 C30 20 27 15 24 18 C20 21 17 16 14 18 C11 20 9 18 8 16 Z', '#fff6e0'),
  pocao: P('M19 5 H29 V17 C36 20 39 26 39 32 C39 40 32 45 24 45 C16 45 9 40 9 32 C9 26 12 20 19 17 Z', '#e8d8d8') + P('M11 29 C18 25 28 33 37 28 C39 38 33 43 24 43 C15 43 10 38 11 29 Z', red) + P('M17 3 H31 V9 H17 Z', wood) + L('M14 29 Q14 36 19 39', '#ffd0c8', 2.5),
  bota: P('M16 4 H31 V27 C35 31 45 31 45 39 V43 H13 V29 C15 22 16 14 16 4 Z', wood) + P('M13 39 H45 V44 H13 Z', '#4a2f1a') + P('M16 4 H31 V10 H16 Z', gold) + L('M19 18 L28 16 M19 25 L28 23', skin, 2),
  elmo: P('M8 30 C8 12 15 6 24 6 C33 6 40 12 40 30 L40 42 L30 42 L29 30 L26 30 L24 37 L22 30 L19 30 L18 42 L8 42 Z', steel) + P('M22 2 H26 V27 H22 Z', gold) + P('M8 24 H40 V28 H8 Z', steel2),
  peito: P('M15 5 L19 9 C22 12 26 12 29 9 L33 5 L45 13 L40 23 L36 21 V44 H12 V21 L8 23 L3 13 Z', steel2) + P('M17 16 H31 L29 34 L24 40 L19 34 Z', steel) + P('M24 18 L28 24 L24 31 L20 24 Z', gold),
  luvas: P('M13 45 V30 L8 21 C8 17 12 16 14 20 L17 25 V9 C17 5 22 5 22 9 V22 V6 C22 2 28 2 28 6 V22 V9 C28 5 34 5 34 9 V24 V15 C34 11 39 11 39 15 V31 L35 38 V45 Z', wood) + P('M13 38 H35 V45 H13 Z', gold),
  amuleto: L('M10 4 C10 18 20 20 24 24 C28 20 38 18 38 4', gold, 2.5) + P('M24 20 L37 32 L24 46 L11 32 Z', gold) + P('M24 25 L32 32 L24 41 L16 32 Z', '#46d5ff') + P('M24 25 L28 32 L20 32 Z', '#d8f8ff'),
  moeda: C(24, 24, 19, gold) + C(24, 24, 13, gold2) + P('M24 13 L27 21 L35 24 L27 27 L24 35 L21 27 L13 24 L21 21 Z', fire2),
  estilhaco: P('M26 3 L38 19 L30 45 L18 34 Z', '#46d5ff') + P('M26 3 L30 45 L18 34 Z', '#a8f0ff') + P('M10 16 L17 23 L12 37 L6 26 Z', arc) + P('M39 28 L44 35 L36 43 Z', ice2),
  mapa: P('M4 10 L17 5 L31 11 L44 6 V38 L31 43 L17 37 L4 42 Z', '#e8d4a0') + P('M17 5 L31 11 V43 L17 37 Z', '#cdb377') + L('M9 33 Q16 18 24 27 T38 17', red, 2.2) + C(38, 16, 3, red),
  missao: P('M11 4 H37 V36 C37 42 33 45 29 45 H11 C15 43 15 40 15 36 H11 Z', '#ecdcae') + P('M22 11 H28 L27 27 H23 Z', red) + C(25, 34, 3, red),
  bolsa: P('M15 14 C5 24 5 44 24 44 C43 44 43 24 33 14 Z', wood) + P('M14 5 L24 9 L34 5 L32 15 H16 Z', '#a8703c') + P('M15 13 H33 V17 H15 Z', gold) + C(24, 30, 6, gold2),
  livro: P('M7 7 C15 4 21 6 24 10 C27 6 33 4 41 7 V39 C33 36 27 38 24 43 C21 38 15 36 7 39 Z', '#7a2f2f') + P('M11 11 C17 10 21 11 23 14 V37 C20 34 16 33 11 34 Z', '#f0e4c4') + P('M37 11 C31 10 27 11 25 14 V37 C28 34 32 33 37 34 Z', '#e0d0a8') + L('M31 16 V27', gold, 3),
  engrenagem: P('M21 3 H27 L29 10 L35 7 L40 12 L37 18 L45 21 V27 L38 29 L41 36 L36 40 L30 37 L27 45 H21 L19 38 L13 41 L8 36 L11 30 L3 27 V21 L10 19 L7 13 L12 8 L18 11 Z', steel2) + C(24, 24, 7, '#1a2035'),
  porto: `<ellipse cx="24" cy="39" rx="18" ry="6" fill="#123a52" stroke="#46d5ff" stroke-width="2.5"/>` + P('M24 3 L33 20 L24 36 L15 20 Z', '#46d5ff') + P('M24 3 L24 36 L15 20 Z', '#c8f6ff') + L('M7 16 L10 22 M41 16 L38 22', gold, 2.5),
  caveira: P('M24 4 C12 4 6 12 6 22 C6 29 10 32 13 34 V42 H19 L21 38 L24 42 L27 38 L29 42 H35 V34 C38 32 42 29 42 22 C42 12 36 4 24 4 Z', '#ece5d2') + C(16, 23, 5, O) + C(32, 23, 5, O) + P('M24 27 L27 33 H21 Z', O),
  sol: L('M24 2 V9 M24 39 V46 M2 24 H9 M39 24 H46 M8 8 L13 13 M35 35 L40 40 M8 40 L13 35 M35 13 L40 8', gold, 3.5) + C(24, 24, 11, gold) + C(24, 24, 6, fire2),
};
const GENERIC = P('M24 3 L43 24 L24 45 L5 24 Z', '#4b5578') + L('M24 12 L17 24 L24 36 L31 24 Z M24 18 V30', gold, 2.5);
const FOLHA: Record<string, [number, number]> = { elmo: [0, 3], amuleto: [1, 3], pocao: [2, 3], moeda: [3, 3], estilhaco: [4, 3] }, CLS = ['guerreiro', 'mago', 'arqueiro'], TECLAS = ['RMB', 'Q', 'E', 'R', 'F', 'Z', 'X', 'C', 'V'], PECAS = ['arma', 'peito', 'luvas', 'botas'];
/** golpe pintado (public/ui/golpes.webp, feito por tools/icones) */
export const golpe = (cls: string, key: string) => `<i class="ic gp" style="background-position:${TECLAS.indexOf(key) * 12.5}% ${CLS.indexOf(cls) * 50}%"></i>`;
const pc = (x: number, y: number) => `<i class="ic pc" style="background-position:${x * 25}% ${(y * 100) / 3}%"></i>`;
/** peca de equipamento da classe (public/ui/pecas.webp) */
export const peca = (slot: string, cls = 'guerreiro') => (FOLHA[slot] ? pc(...FOLHA[slot]) : pc(PECAS.indexOf(slot), Math.max(0, CLS.indexOf(cls))));
const LINHA: Record<string, string> = { bolsa: 'M8 9V7a4 4 0 0 1 8 0v2M5 9h14l1 11H4zM9 13h6', livro: 'M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zM12 6v13', missao: 'M6 4h12v13a3 3 0 0 1-3 3H6zM9 8h6M9 12h6M9 16h3', mapa: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', engrenagem: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2' };
/** icone de traco fino do menu */
export const linha = (id: string) => `<svg class="ln-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="${LINHA[id]}"/></svg>`;
export const COR_CLASSE: Record<string, string> = { guerreiro: '#ff7a48', mago: '#86a8ff', arqueiro: '#5fe8a0' };
/** brasao da classe: losango, crescentes e simbolo aceso */
export function brasao(cls: string) {
  const c = COR_CLASSE[cls] ?? '#ffd27a', g = { guerreiro: 'M60 28l5 8v30l-5 9-5-9V36zM46 72h28M60 72v14M56 88h8', mago: 'M60 34a13 13 0 1 0 .1 0M60 26v-5M60 60v6M43 47h-6M83 47h-6M48 35l-4-4M72 35l4-4M60 66v24M53 72l7 6 7-6', arqueiro: 'M48 30c26 6 26 52 0 60M48 30v60M40 60h40M80 60l-9-6M80 60l-9 6' }[cls] ?? '';
  return `<svg viewBox="0 0 120 120"><defs><linearGradient id="br-o" x2="0" y2="1"><stop stop-color="#fff0c0"/><stop offset=".5" stop-color="#c8963c"/><stop offset="1" stop-color="#5a3c10"/></linearGradient><radialGradient id="br-f"><stop stop-color="${c}" stop-opacity=".55"/><stop offset=".7" stop-color="#0b0f1e"/><stop offset="1" stop-color="#05060c"/></radialGradient></defs>
<path d="M60 3L117 60 60 117 3 60z" fill="#070912" stroke="url(#br-o)" stroke-width="2"/><path d="M60 11L109 60 60 109 11 60z" fill="none" stroke="#c8963c55"/><circle cx="60" cy="60" r="40" fill="url(#br-f)" stroke="url(#br-o)" stroke-width="2.5"/>
<path d="M22 28C4 44 4 76 22 92 14 76 14 44 22 28zM98 28c18 16 18 48 0 64 8-16 8-48 0-64z" fill="url(#br-o)"/><g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${g}" stroke="${c}" stroke-width="7" opacity=".35"/><path d="${g}" stroke="#fff6e0" stroke-width="2.6"/></g>
<path d="M60 -1l7 9-7 9-7-9zM60 103l7 9-7 9-7-9z" fill="${c}" stroke="#fff0c0" stroke-width="1.2"/></svg>`;
}
export function icon(id: string): string { if (id === 'pocao' || id === 'moeda' || id === 'estilhaco') return peca(id); return `<svg class="ic" viewBox="0 0 48 48" aria-hidden="true">${G[id] ?? GENERIC}</svg>`; }
