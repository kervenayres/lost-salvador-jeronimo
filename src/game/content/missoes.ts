/** Campanha (Barra → Bonfim), missões repetíveis e `questInfo()` para o HUD. */
import type { Game } from '../game';
import type { CharSave, Actor } from '../../core/types';
import { BOSSES, PORTS, zoneAt } from '../zones';
import { MAX_LEVEL, xpNeed } from '../balance';
import { NPC_NAMES } from '../../actors/npcs/npcs';
import { pontoNpc } from './npcs';
import type { Loot, MakeOpts } from './itens';

type Meta = { t: 'talk'; npc: string; port: string } | { t: 'kill'; mobs?: string[]; zone?: string; n: number; x: number; z: number } | { t: 'rift'; n: number; x: number; z: number } | { t: 'goto'; x: number; z: number; r: number } | { t: 'boss'; id: string };
interface Quest { id: string; title: string; text: string; meta: Meta; quem: string; intro: string[]; fim?: string[]; /** nível ao terminar: parte do caminho vem do XP da missão */ lv: number; /** nível mínimo garantido ao terminar */ min: number; gold: number; shards: number; premio?: MakeOpts }

export const CAMPANHA: Quest[] = [
  { id: 'q1', title: 'O Mestre do Farol', text: 'Fale com Mestre Tião, ao pé do Farol da Barra.', meta: { t: 'talk', npc: 'tiao', port: 'farol' }, quem: 'quiteria', lv: 2, min: 2, gold: 40, shards: 2, premio: { slot: 'arma', rarity: 1 },
    intro: ['Acorde, forasteiro. Sou Quitéria. Já briguei por esta terra quando ela ainda cheirava a pólvora.', 'Em 1549, seis Relíquias trancaram o Caos debaixo da Baía. Esta noite a Arca se partiu. O céu ficou roxo e até siri criou opinião.', 'Procure Mestre Tião junto ao Farol: chegue perto e aperte G. Ande com WASD; se um bicho vier, segure o botão direito do mouse.'],
    fim: ['Então é você que Quitéria escolheu? Hum. Já vi escolhas piores, mas faz tempo.', 'Tome esta arma. Ande com WASD, bata com o botão direito e, quando o bicho levantar a garra, esquive com Shift. Orgulho não desvia golpe.'] },
  { id: 'q2', title: 'Patas na Areia', text: 'Derrote 8 crustáceos corrompidos nas areias e ruas da Barra.', meta: { t: 'kill', mobs: ['siri', 'caranguejo_mago', 'siri_couracado'], zone: 'barra', n: 8, x: -2140, z: 4130 }, quem: 'tiao', lv: 3, min: 3, gold: 60, shards: 4, premio: { slot: 'botas', rarity: 1 },
    intro: ['Os siris saíram da maré com olho roxo e mau humor. Um deles beliscou o sorveteiro. Passou do limite.', 'Limpe a orla. Oito já dão um recado. E um caldo, se sobrar.'], fim: ['Bonito de ver. A vizinhança agradece, e Dona Zefa também: siri corrompido não serve nem pra moqueca.'] },
  { id: 'q3', title: 'A Primeira Fenda', text: 'Feche uma Fenda Roxa (rasgos no chão das praças). Interaja com [G] e sobreviva às ondas.', meta: { t: 'rift', n: 1, x: -2220, z: 3900 }, quem: 'quiteria', lv: 5, min: 5, gold: 90, shards: 6, premio: { slot: 'peito', rarity: 2 },
    intro: ['Sente esse cheiro de trovão? É uma Fenda. É por ali que o Caos respira.', 'Abra caminho até uma delas e feche à força. Se não couber na força, use a teimosia.'], fim: ['Fechou! A maré sossegou um palmo. Mas o que mandou os siris ainda está no Farol, e está de coroa.'] },
  { id: 'q4', title: 'Vossa Majestade, o Rei Siri', text: 'Enfrente o Rei Siri no selo do Farol da Barra e recupere a Relíquia do Mar.', meta: { t: 'boss', id: 'rei_siri' }, quem: 'tiao', lv: 7, min: 7, gold: 200, shards: 12, premio: { slot: 'arma', rarity: 2 },
    intro: ['Tem um siri do tamanho de um trio elétrico sentado em cima da primeira Relíquia. Chama a si mesmo de Rei.', 'Ninguém votou nele. Vá lá no selo, ao lado do Farol, e destrone o moço. Olho na carapaça: quando brilhar azul, contra-ataque.'], fim: ['A Relíquia do Mar! O Farol voltou a piscar. A Bahia inteira vai dizer que sempre acreditou em você.'] },
  { id: 'q5', title: 'A Mulher de Azul', text: 'Encontre Quitéria no Campo Grande.', meta: { t: 'talk', npc: 'quiteria', port: 'campogrande' }, quem: 'tiao', lv: 8, min: 8, gold: 80, shards: 5, premio: { slot: 'elmo', rarity: 2 },
    intro: ['A próxima Relíquia puxa para o alto da cidade. Suba o Corredor da Vitória até o Campo Grande.', 'Quitéria espera junto ao monumento. Não chegue suando muito; assombração repara.'], fim: ['Chegou inteiro. As mangueiras da Vitória escondem os Caretas: máscaras sem gente dentro, ou gente demais.', 'Atrás deles galopa uma Mula sem cabeça, e nela arde a Relíquia do Fogo.'] },
  { id: 'q6', title: 'Carnaval Fora de Época', text: 'Derrote 12 assombrações do Corredor da Vitória (caretas, sacis e afins).', meta: { t: 'kill', mobs: ['careta', 'careta_mor', 'saci', 'urubu', 'assombracao'], zone: 'vitoria', n: 12, x: -1300, z: 2200 }, quem: 'quiteria', lv: 11, min: 11, gold: 160, shards: 10, premio: { slot: 'luvas', rarity: 2 },
    intro: ['Enquanto os Caretas dançarem, a Mula não aparece: eles fazem a guarda dela.', 'Acabe com o bloco. Sem corda, sem abadá, sem pena.'], fim: ['A rua calou. Ouviu o casco batendo na pedra portuguesa? É ela.'] },
  { id: 'q7', title: 'Fogo no Campo Grande', text: 'Enfrente a Mula sem Cabeça no Campo Grande.', meta: { t: 'boss', id: 'mula' }, quem: 'quiteria', lv: 13, min: 13, gold: 350, shards: 18, premio: { slot: 'amuleto', rarity: 3 },
    intro: ['O selo acendeu no meio da praça. Ela não tem cabeça, então nem tente argumentar.', 'Quando o fogo riscar o chão, saia da frente. Quando ela cansar, desça o braço.'], fim: ['A Relíquia do Fogo! Guarde longe do fogareiro de Dona Zefa, que ali já tem fogo de sobra.'] },
  { id: 'q8', title: 'Ladeira Acima', text: 'Vá ao Largo do Pelourinho.', meta: { t: 'goto', x: 335, z: 4, r: 30 }, quem: 'quiteria', lv: 14, min: 14, gold: 150, shards: 8, premio: { slot: 'botas', rarity: 2 },
    intro: ['No Centro Histórico, soldados holandeses de 1624 levantaram da terra achando que a invasão ainda está de pé.', 'Suba até o Largo do Pelourinho. E cuidado no calçamento: derruba herói e almirante.'], fim: ['Sobrados com janelas acesas e ninguém dentro... Eles tomaram o Centro outra vez.'] },
  { id: 'q9', title: 'A Segunda Expulsão', text: 'Derrote 14 soldados e mosqueteiros fantasmas no Centro Histórico.', meta: { t: 'kill', mobs: ['soldado_holandes', 'mosqueteiro_holandes', 'capitao_holandes'], zone: 'centro', n: 14, x: 420, z: -120 }, quem: 'tiao', lv: 17, min: 17, gold: 260, shards: 14, premio: { slot: 'peito', rarity: 3 },
    intro: ['Em 1625 a gente botou essa turma pra correr. Fantasma tem memória curta.', 'Relembre a eles. Quatorze, pra ficar didático.'], fim: ['O capitão deles fugiu gritando por um Almirante. Deve ser quem guarda a Relíquia da Memória.'] },
  { id: 'q10', title: 'O Almirante Afogado', text: 'Enfrente o Almirante no Terreiro de Jesus.', meta: { t: 'boss', id: 'almirante' }, quem: 'quiteria', lv: 20, min: 20, gold: 500, shards: 24, premio: { slot: 'arma', rarity: 3 },
    intro: ['Ele voltou do fundo do mar com a frota na cabeça e alga no bigode.', 'Está no Terreiro de Jesus. Tome de volta a Memória desta cidade: ela não é dele.'], fim: ['A Memória voltou. Agora eu lembro de tudo... inclusive de quanto Seu Bira me deve.'] },
  { id: 'q11', title: 'Olhos na Cidade Baixa', text: 'Desça ao Comércio e enfrente o Boitatá na Praça Cairu.', meta: { t: 'boss', id: 'boitata' }, quem: 'tiao', lv: 22, min: 22, gold: 600, shards: 28, premio: { slot: 'elmo', rarity: 3 },
    intro: ['Uma cobra de fogo com mil olhos se enrolou perto do Mercado. Nem pirata chega perto, e pirata chega perto de tudo.', 'Desça à Praça Cairu. O Boitatá engoliu a Relíquia da Luz.'], fim: ['Luz! A baía brilha de novo. Falta a Água, e quem segura a Água não dorme.'] },
  { id: 'q12', title: 'Águas Agitadas', text: 'Derrote 14 criaturas nas margens do Dique do Tororó.', meta: { t: 'kill', mobs: ['jacare', 'caboclo_dagua', 'jacare_alfa', 'saci', 'fogo_fatuo'], zone: 'dique', n: 14, x: 556, z: 1399 }, quem: 'quiteria', lv: 23, min: 23, gold: 420, shards: 20, premio: { slot: 'luvas', rarity: 3 },
    intro: ['O Dique está fervendo de jacaré com três fileiras de opinião contrária.', 'Limpe as margens antes de chamar a dona da água.'], fim: ['Lá no meio a água fez um redemoinho. Ela percebeu. E não gostou.'] },
  { id: 'q13', title: 'Sono Proibido', text: 'Enfrente a Cuca no Dique do Tororó.', meta: { t: 'boss', id: 'cuca' }, quem: 'tiao', lv: 25, min: 25, gold: 800, shards: 34, premio: { slot: 'amuleto', rarity: 3 },
    intro: ['A dona do Dique faz a gente cochilar antes de dar o bote. Hoje quem pega de surpresa é você.', 'Não durma no ponto. Literalmente.'], fim: ['Cinco Relíquias. A última está na Colina Sagrada, e quem a vigia é o próprio Anhangá.'] },
  { id: 'q14', title: 'A Colina Sitiada', text: 'Rompa o cerco em Itapagipe: derrote 24 servos de Anhangá.', meta: { t: 'kill', mobs: ['cultista', 'devorador', 'colosso'], zone: 'itapagipe', n: 24, x: 600, z: -4600 }, quem: 'quiteria', lv: 28, min: 28, gold: 900, shards: 40, premio: { slot: 'arma', rarity: 4 },
    intro: ['Anhangá cercou a Colina com cultistas e coisas que comem cultistas.', 'Atravesse a península e quebre o cerco. O povo do Bonfim está rezando, fazendo café e esperando você.'], fim: ['O cerco rompeu. Receba isto: guardei por duzentos anos para quem chegasse até aqui.'] },
  { id: 'q15', title: 'A Arca de Salvador', text: 'Enfrente Anhangá na Colina do Bonfim e sele a Arca.', meta: { t: 'boss', id: 'anhanga' }, quem: 'quiteria', lv: 30, min: 29, gold: 3000, shards: 90, premio: { slot: 'amuleto', rarity: 4 },
    intro: ['Ele está abrindo a Arca. Se abrir, a Baía vira um buraco e a cidade inteira escorrega pra dentro.', 'Vá ao Bonfim. Leve as cinco Relíquias, poções, e a certeza de que a Bahia não cai em dia de semana nem em feriado.'] },
];
const EPILOGO = ['Acabou... A sexta Relíquia se encaixou, e a Arca fechou com um baque que sacudiu até Itaparica.', 'O roxo foi embora do céu. Ouça: sino, berimbau, buzina e alguém vendendo picolé. É Salvador de volta.', 'Eu posso descansar agora. Ou quase: ainda há Fendas pelos cantos e guardiões que teimam em voltar. A lenda é sua. Cuide dela com axé... e com protetor solar.'];

interface Lateral { id: string; npc: string; title: string; text: string; meta: { t: 'kill' | 'rift' | 'elite'; mobs?: string[]; n: number }; oferta: string[]; fim: string[] }
export const LATERAIS: Lateral[] = [
  { id: 's_caruru', npc: 'zefa', title: 'Feira de Zefa', text: 'Derrote 10 siris ou caranguejos para Dona Zefa.', meta: { t: 'kill', mobs: ['siri', 'caranguejo_mago', 'siri_couracado'], n: 10 }, oferta: ['Meu rei, esses siris estão derrubando meu tabuleiro. Me traga dez a menos deles e eu lhe pago direitinho.'], fim: ['Ô glória! Tome seu agrado. E coma alguma coisa, que saco vazio não derruba encantado.'] },
  { id: 's_roda', npc: 'tiao', title: 'Treino de Roda', text: 'Derrote 20 inimigos, quaisquer, para Mestre Tião.', meta: { t: 'kill', n: 20 }, oferta: ['Braço parado enferruja. Vinte encantados e volte aqui. Conte direito, que eu conto também.'], fim: ['Vinte. Ginga melhorou. Ainda cai como jaca, mas uma jaca com estilo.'] },
  { id: 's_ferro', npc: 'damiao', title: 'Ferro de Além-Mar', text: 'Derrote 10 soldados ou piratas para o Ferreiro Damião.', meta: { t: 'kill', mobs: ['soldado_holandes', 'mosqueteiro_holandes', 'pirata', 'pirata_bruto', 'capitao_holandes'], n: 10 }, oferta: ['Ferro de fantasma dá uma liga que é uma beleza. Derrube dez desses armados e eu aproveito a sucata.'], fim: ['Isso é ferro bom! Metade vira estilhaço pra você. A outra metade vira panela.'] },
  { id: 's_almas', npc: 'quiteria', title: 'Almas sem Descanso', text: 'Liberte 12 assombrações e afogados.', meta: { t: 'kill', mobs: ['assombracao', 'afogado', 'fogo_fatuo'], n: 12 }, oferta: ['Há gente presa entre a maré e o sono. Liberte doze. Com firmeza, mas com respeito.'], fim: ['Doze velas acesas. Obrigada: eles já acharam o caminho.'] },
  { id: 's_lendas', npc: 'lia', title: 'Caçadora de Lendas', text: 'Derrote 2 inimigos de elite para o caderno de Lia.', meta: { t: 'elite', n: 2 }, oferta: ['Eu anoto todo bicho grandão no meu caderno. Mas minha mãe não deixa chegar perto. Você derruba dois e me conta TUDO?', 'Tem que ter o tamanho, a cor e o bafo.'], fim: ['Uau! Bafo de "maré com alho". Anotado. Toma, achei isso aqui brilhando num bueiro.'] },
  { id: 's_mare', npc: 'bira', title: 'Maré Limpa', text: 'Feche 1 Fenda Roxa para Seu Bira.', meta: { t: 'rift', n: 1 }, oferta: ['Com fenda aberta o peixe some e o freguês também. Feche uma pra mim e a gente acerta.'], fim: ['O peixe voltou! Tome, e não conte a Quitéria que eu tenho dinheiro.'] },
];

export interface Quests { talk(npc: string): boolean; rift(x: number, z: number): void; hint(npc: string): '!' | '?' | '' }
type Lado = { id: string; n: number } | undefined;
const ladoDe = (s: CharSave) => (s as any).side as Lado;

export function install(g: Game) {
  let fila: { npc: string; lines: string[]; t: number }[] = [], dono: CharSave | null = null;
  const loot = () => (g as any).loot as Loot | undefined;
  const fala = (npc: string, lines: string[], t = 0) => fila.push({ npc, lines, t });
  const atual = () => CAMPANHA.find((q) => q.id === g.save.quest.id);
  const xpAte = (lv: number) => { const s = g.save; let v = -s.xp; for (let l = s.level; l < lv; l++) v += xpNeed(l); return Math.max(0, v); };
  const soma = (a: number, b: number) => { let v = 0; for (let l = a; l < b; l++) v += xpNeed(l); return v; };

  function avanca() {
    const q = atual(); if (!q) return; const s = g.save, i = CAMPANHA.indexOf(q), prox = CAMPANHA[i + 1];
    s.done.push(q.id); g.bus.emit('quest', { id: q.id, step: 2, done: true }); g.bus.emit('sfx', { id: 'missao' });
    const xp = Math.max(Math.round(soma(i ? CAMPANHA[i - 1].lv : 1, q.lv) * 0.55), xpAte(Math.min(MAX_LEVEL, q.min)));
    g.gainXp(xp); g.gold(q.gold); s.shards += q.shards;
    if (q.premio) loot()?.give(loot()!.make(Math.max(1, s.level), q.premio));
    g.bus.emit('toast', { text: `Recompensa: ${xp} XP · ${q.gold} ouro · ${q.shards} estilhaços`, kind: 'good' });
    if (q.fim) fala(q.meta.t === 'talk' ? q.meta.npc : q.quem, q.fim);
    s.quest = prox ? { id: prox.id, step: 0, n: 0 } : { id: 'fim', step: 0, n: 0 };
    if (!prox) fala('quiteria', EPILOGO);
  }
  const conta = (n = 1) => { const q = atual(); if (!q || (q.meta.t !== 'kill' && q.meta.t !== 'rift')) return; const s = g.save; s.quest.n += n; g.bus.emit('quest', { id: q.id, step: 1, done: false }); if (s.quest.n >= q.meta.n) avanca(); };
  const contaLado = (ok: (l: Lateral) => boolean) => { const st = ladoDe(g.save), l = st && LATERAIS.find((q) => q.id === st.id); if (!st || !l || st.n >= l.meta.n || !ok(l)) return; st.n++; if (st.n >= l.meta.n) g.bus.emit('toast', { text: `${l.title}: volte a falar com ${NPC_NAMES[l.npc]}`, kind: 'good' }); };

  g.bus.on('kill', ({ dst }: { dst: Actor }) => {
    if (dst.kind !== 'mob' || !dst.def_) return; const id = dst.def_.id, q = atual();
    if (q?.meta.t === 'kill' && (q.meta.mobs?.includes(id) || (q.meta.zone && zoneAt(dst.x, dst.z).id === q.meta.zone))) conta();
    contaLado((l) => (l.meta.t === 'kill' && (!l.meta.mobs || l.meta.mobs.includes(id))) || (l.meta.t === 'elite' && (dst.def_ as any).tier === 'elite'));
  });

  const quests: Quests = {
    rift() { if (atual()?.meta.t === 'rift') conta(); contaLado((l) => l.meta.t === 'rift'); },
    talk(npc) {
      const q = atual(), s = g.save;
      if (q?.meta.t === 'talk' && q.meta.npc === npc) { fila = fila.filter((f) => f.lines !== q.intro); avanca(); return true; }
      const st = ladoDe(s), l = st && LATERAIS.find((x) => x.id === st.id);
      if (st && l && l.npc === npc) {
        if (st.n < l.meta.n) { fala(npc, [`Ainda falta: ${l.text} (${st.n}/${l.meta.n})`]); return true; }
        (s as any).side = undefined; if (!s.done.includes(l.id)) s.done.push(l.id);
        const xp = Math.round(xpNeed(Math.min(MAX_LEVEL - 1, s.level)) * 0.3), ouro = 40 + s.level * 14, frag = 4 + Math.floor(s.level / 2);
        g.gainXp(xp); g.gold(ouro); s.shards += frag; if (g.rand() < 0.5) loot()?.give(loot()!.make(s.level, { luck: 0.4 }));
        g.bus.emit('quest', { id: l.id, step: 2, done: true }); g.bus.emit('sfx', { id: 'missao' }); g.bus.emit('toast', { text: `${l.title}: +${xp} XP · ${ouro} ouro · ${frag} estilhaços`, kind: 'good' }); fala(npc, l.fim); return true;
      }
      const nova = !st && s.done.includes('q1') && LATERAIS.find((x) => x.npc === npc);
      if (nova) { (s as any).side = { id: nova.id, n: 0 }; g.bus.emit('quest', { id: nova.id, step: 1, done: false }); fala(npc, [...nova.oferta, `Missão extra aceita: ${nova.title}. (${nova.text})`]); return true; }
      return false;
    },
    hint(npc) {
      const q = atual(); if (q?.meta.t === 'talk' && q.meta.npc === npc) return '?';
      const st = ladoDe(g.save), l = st && LATERAIS.find((x) => x.id === st.id); if (l && l.npc === npc) return st!.n >= l.meta.n ? '?' : '';
      return !st && g.save.done.includes('q1') && LATERAIS.some((x) => x.npc === npc) ? '!' : '';
    },
  };
  (g as any).quests = quests;

  (g as any).questInfo = (): { title: string; text: string; progress?: string; target?: { x: number; z: number } } | null => {
    if (!g.save) return null; const q = atual(), st = ladoDe(g.save), l = st && LATERAIS.find((x) => x.id === st.id), extra = l ? `Extra · ${l.title}: ${st!.n}/${l.meta.n}` : '';
    if (!q) return { title: 'Salvador em paz', text: 'A Arca está selada. Feche Fendas, reenfrente guardiões e ajude a vizinhança.', progress: extra || undefined };
    const m = q.meta; let target: { x: number; z: number } | undefined, progress = '';
    if (m.t === 'talk') { target = pontoNpc(m.npc, m.port); } else if (m.t === 'boss') { const b = BOSSES.find((x) => x.id === m.id)!; target = { x: b.x, z: b.z }; } else if (m.t === 'goto') target = { x: m.x, z: m.z };
    else { progress = `${g.save.quest.n}/${m.n}`; const P = g.player.a; if (m.t === 'rift') { const f = (g as any).rifts?.nearest(P.x, P.z); target = f ?? { x: m.x, z: m.z }; } else { // aponta o inimigo que conta mais próximo; sem nenhum à vista, o ponto da caçada
      let d = 90; for (const a of g.actors) { if (a.kind !== 'mob' || a.dead || !a.def_) continue; if (!(m.mobs?.includes(a.def_.id) || (m.zone && zoneAt(a.x, a.z).id === m.zone))) continue; const e = Math.hypot(a.x - P.x, a.z - P.z); if (e < d) { d = e; target = { x: a.x, z: a.z }; } }
      target ??= { x: m.x, z: m.z }; } }
    return { title: q.title, text: q.text, progress: [progress, extra].filter(Boolean).join('  ·  ') || undefined, target };
  };

  let pausa = 0;
  g.systems.push({ update(dt) {
    const s = g.save, P = g.player.a; if (dono !== s) { dono = s; fila = []; pausa = 1.2; }
    const q = atual();
    if (q) {
      if (s.quest.step === 0 && !fila.length) { s.quest.step = 1; fala(q.quem, q.intro, 0.6); g.bus.emit('quest', { id: q.id, step: 1, done: false }); }
      else if (q.meta.t === 'goto' && (P.x - q.meta.x) ** 2 + (P.z - q.meta.z) ** 2 < q.meta.r ** 2) avanca();
      else if (q.meta.t === 'boss') { const b = BOSSES.find((x) => x.id === (q.meta as { id: string }).id)!; if (s.relics.includes(b.relic)) avanca(); }
    }
    pausa -= dt;
    // falas só aparecem em momento calmo
    if (fila.length && pausa <= 0 && !P.dead && !g.boss.active && g.player.inCombat <= 0 && !g.input.blocked) { const f = fila[0]; if ((f.t -= dt) <= 0) { fila.shift(); pausa = 0.8; g.bus.emit('dialog', { npc: f.npc, name: NPC_NAMES[f.npc] ?? f.npc, lines: f.lines, onEnd: f.lines === EPILOGO ? () => window.dispatchEvent(new CustomEvent('arca:vitoria')) : undefined }); } }
  } });
  void PORTS;
}
