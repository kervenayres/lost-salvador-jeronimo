/** Regioes da cidade: cada ponto pertence a zona da semente mais proxima. */
export interface Zone { id: string; name: string; sub: string; lv: [number, number]; atmos: string; music: string; seeds: [number, number][]; mobs: Record<string, number>; elite: string[]; density: number }
export const ZONES: Zone[] = [
  { id: 'barra', name: 'Barra', sub: 'O Farol Partido', lv: [1, 6], atmos: 'barra', music: 'barra', seeds: [[-2250, 4200], [-1500, 4100], [-2300, 3500], [-900, 4050]], mobs: { siri: 5, caranguejo_mago: 2, afogado: 3, urubu: 2 }, elite: ['siri_couracado'], density: 0.55 },
  { id: 'vitoria', name: 'Corredor da Vitória', sub: 'Mangueiras do Desassossego', lv: [6, 12], atmos: 'vitoria', music: 'vitoria', seeds: [[-1700, 2800], [-1100, 1900], [-700, 2600], [-1500, 3200]], mobs: { careta: 5, saci: 3, urubu: 2, assombracao: 2 }, elite: ['careta_mor'], density: 0.55 },
  { id: 'centro', name: 'Centro Histórico', sub: 'Pelourinho Assombrado', lv: [12, 18], atmos: 'centro', music: 'centro', seeds: [[180, 150], [350, -50], [600, -500], [900, -900], [-150, 700], [-350, 1250]], mobs: { soldado_holandes: 5, mosqueteiro_holandes: 3, assombracao: 2, careta: 1 }, elite: ['capitao_holandes'], density: 0.6 },
  { id: 'comercio', name: 'Comércio', sub: 'Cais das Almas', lv: [15, 21], atmos: 'comercio', music: 'comercio', seeds: [[-330, 120], [-50, -350], [250, -900], [500, -1600], [-650, 900], [-690, -170]], mobs: { pirata: 5, afogado: 3, fogo_fatuo: 3, mosqueteiro_holandes: 1 }, elite: ['pirata_bruto'], density: 0.55 },
  { id: 'dique', name: 'Dique do Tororó', sub: 'Águas da Cuca', lv: [18, 24], atmos: 'dique', music: 'dique', seeds: [[500, 1500], [790, 800], [250, 2000], [1400, 1300]], mobs: { jacare: 4, saci: 2, caboclo_dagua: 3, fogo_fatuo: 2 }, elite: ['jacare_alfa'], density: 0.6 },
  { id: 'liberdade', name: 'Liberdade', sub: 'Ladeiras em Vigília', lv: [18, 25], atmos: 'cidade', music: 'centro', seeds: [[1300, -1700], [1700, -2800], [2400, -1200], [2600, -3800]], mobs: { careta: 3, assombracao: 3, soldado_holandes: 2, saci: 2 }, elite: ['careta_mor', 'capitao_holandes'], density: 0.45 },
  { id: 'riovermelho', name: 'Rio Vermelho', sub: 'Maré do Caos', lv: [10, 16], atmos: 'barra', music: 'barra', seeds: [[2200, 4700], [1100, 4400], [200, 4100], [1800, 3400]], mobs: { afogado: 4, caranguejo_mago: 3, caboclo_dagua: 2, siri: 2 }, elite: ['siri_couracado'], density: 0.45 },
  { id: 'brotas', name: 'Brotas', sub: 'Vales Esquecidos', lv: [14, 22], atmos: 'cidade', music: 'vitoria', seeds: [[2400, 900], [2700, 2400], [1500, 2500], [1900, 0]], mobs: { urubu: 2, saci: 3, careta: 3, jacare: 1 }, elite: ['jacare_alfa'], density: 0.4 },
  { id: 'itapagipe', name: 'Península de Itapagipe', sub: 'A Colina Sagrada', lv: [23, 30], atmos: 'itapagipe', music: 'itapagipe', seeds: [[370, -5200], [-650, -4600], [900, -5800], [800, -4300], [900, -3300]], mobs: { cultista: 4, devorador: 3, assombracao: 2, pirata: 2 }, elite: ['colosso'], density: 0.6 },
];
export function zoneAt(x: number, z: number): Zone { let b = ZONES[0], d = 1e18; for (const q of ZONES) for (const [a, c] of q.seeds) { const e = (x - a) ** 2 + (z - c) ** 2; if (e < d) { d = e; b = q; } } return b; }
/** nivel dos inimigos cresce ao se afastar da primeira semente da zona */
export function levelAt(q: Zone, x: number, z: number) { const d = Math.hypot(x - q.seeds[0][0], z - q.seeds[0][1]); return Math.round(q.lv[0] + (q.lv[1] - q.lv[0]) * Math.min(1, d / 1100)); }
export interface BossSpot { id: string; x: number; z: number; r: number; lv: number; relic: string; relicName: string; place: string }
export const BOSSES: BossSpot[] = [
  { id: 'rei_siri', x: -2259, z: 4256, r: 19, lv: 6, relic: 'mar', relicName: 'Relíquia do Mar', place: 'Farol da Barra' },
  { id: 'mula', x: -1117, z: 1876, r: 19, lv: 12, relic: 'fogo', relicName: 'Relíquia do Fogo', place: 'Campo Grande' },
  { id: 'almirante', x: 183, z: 192, r: 18, lv: 18, relic: 'memoria', relicName: 'Relíquia da Memória', place: 'Terreiro de Jesus' },
  { id: 'boitata', x: -223, z: 196, r: 18, lv: 21, relic: 'luz', relicName: 'Relíquia da Luz', place: 'Praça Cairu' },
  { id: 'cuca', x: 655, z: 1290, r: 20, lv: 24, relic: 'agua', relicName: 'Relíquia da Água', place: 'Dique do Tororó' },
  { id: 'anhanga', x: 389, z: -5172, r: 21, lv: 30, relic: 'ceu', relicName: 'Relíquia do Céu', place: 'Colina do Bonfim' },
];
/** Marcos de Azulejo: viagem rapida. `safe` = raio sem inimigos */
export interface Port { id: string; name: string; x: number; z: number; safe: number }
export const PORTS: Port[] = [
  { id: 'farol', name: 'Farol da Barra', x: -2230, z: 4205, safe: 26 }, { id: 'porto', name: 'Porto da Barra', x: -2241, z: 3614, safe: 20 }, { id: 'campogrande', name: 'Campo Grande', x: -1175, z: 1930, safe: 22 }, { id: 'piedade', name: 'Praça da Piedade', x: -393, z: 1266, safe: 20 },
  { id: 'castroalves', name: 'Praça Castro Alves', x: -345, z: 648, safe: 20 }, { id: 'pelourinho', name: 'Largo do Pelourinho', x: 335, z: 4, safe: 24 }, { id: 'santoantonio', name: 'Santo Antônio Além do Carmo', x: 870, z: -915, safe: 20 }, { id: 'mercado', name: 'Mercado Modelo', x: -335, z: 82, safe: 20 },
  { id: 'dique', name: 'Dique do Tororó', x: 287, z: 1640, safe: 20 }, { id: 'riovermelho', name: 'Largo da Mariquita', x: 2490, z: 4660, safe: 20 }, { id: 'bonfim', name: 'Colina do Bonfim', x: 359, z: -5100, safe: 18 }, { id: 'montesserrat', name: 'Ponta de Humaitá', x: -857, z: -4748, safe: 16 },
  // praças e largos reais acrescentados depois
  { id: 'vitoria', name: 'Largo da Vitória', x: -1752, z: 2747, safe: 16 },
  { id: 'graca', name: 'Largo da Graça', x: -1321, z: 3063, safe: 16 },
  { id: 'ondina', name: 'Orla de Ondina', x: -754, z: 4040, safe: 16 },
  { id: 'doisdejulho', name: 'Largo Dois de Julho', x: -545, z: 1162, safe: 16 },
  { id: 'aflitos', name: 'Largo dos Aflitos', x: -924, z: 1423, safe: 16 },
  { id: 'lacerda', name: 'Elevador Lacerda', x: -136, z: 345, safe: 16 },
  { id: 'fontenova', name: 'Fonte Nova', x: 686, z: 526, safe: 16 },
  { id: 'polvora', name: 'Campo da Pólvora', x: 404, z: 835, safe: 16 },
  { id: 'inglaterra', name: 'Praça da Inglaterra', x: -175, z: -36, safe: 16 },
  { id: 'barbalho', name: 'Barbalho', x: 1224, z: -933, safe: 16 },
  { id: 'soledade', name: 'Largo da Soledade', x: 1358, z: -1545, safe: 16 },
  { id: 'lapinha', name: 'Largo da Lapinha', x: 1249, z: -1775, safe: 16 },
  { id: 'planoinclinado', name: 'Plano Inclinado da Liberdade', x: 1423, z: -2588, safe: 16 },
  { id: 'calcada', name: 'Estação da Calçada', x: 1149, z: -2837, safe: 16 },
  { id: 'tanque', name: 'Largo do Tanque', x: 2285, z: -3469, safe: 16 },
  { id: 'roma', name: 'Largo de Roma', x: 581, z: -3917, safe: 16 },
  { id: 'boaviagem', name: 'Boa Viagem', x: -228, z: -4444, safe: 16 },
  { id: 'ribeira', name: 'Ribeira', x: 955, z: -5403, safe: 16 },
  { id: 'paranhos', name: 'Largo dos Paranhos', x: 1679, z: 655, safe: 16 },
  { id: 'garibaldi', name: 'Praça da Garibaldi', x: 711, z: 3298, safe: 16 },
  { id: 'federacao', name: 'Federação', x: 403, z: 2462, safe: 16 },
];
