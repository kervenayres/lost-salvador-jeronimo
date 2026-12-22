import type * as THREE from 'three';
import type { Game } from '../game/game';

/** Convencoes: metros; x = leste, y = cima, z = SUL. yaw 0 olha para +z (sul); frente = (sin yaw, cos yaw). */
export type ClassId = 'guerreiro' | 'mago' | 'arqueiro';
export type Vec2 = { x: number; z: number };

// ---------------------------------------------------------------- formas de area (dano e telegrafos)
export type Shape =
  | { kind: 'circle'; x: number; z: number; r: number }
  | { kind: 'cone'; x: number; z: number; yaw: number; r: number; angle: number } // angle = abertura total (rad)
  | { kind: 'rect'; x: number; z: number; yaw: number; len: number; wid: number } // parte de (x,z) para a frente
  | { kind: 'ring'; x: number; z: number; r0: number; r: number };

// ---------------------------------------------------------------- modelo animado
export interface PlayOpts { dur?: number; loop?: boolean; hold?: boolean; fade?: number }
export interface ActorModel {
  root: THREE.Object3D;
  height: number;
  /** velocidade em m/s e direcao relativa ao olhar (f = frente, r = direita) */
  setMove(speed: number, f?: number, r?: number): void;
  play(anim: string, o?: PlayOpts): void;
  stop(fade?: number): void;
  update(dt: number): void;
  /** pisca o corpo inteiro (dano, contra-ataque azul...) */
  flash(color: number, dur: number): void;
  /** ponto do corpo em coordenadas do mundo */
  anchor(name: 'handR' | 'handL' | 'head' | 'chest' | 'weapon' | 'feet', out: THREE.Vector3): THREE.Vector3;
  dispose(): void;
}

// ---------------------------------------------------------------- status
export type StatusId = 'burn' | 'chill' | 'freeze' | 'stun' | 'bleed' | 'poison' | 'slow' | 'shield' | 'haste' | 'power' | 'armor' | 'invuln' | 'mark' | 'regen' | 'furia';
export interface Status { id: StatusId; t: number; dur: number; v: number; src?: Actor; tick: number }

// ---------------------------------------------------------------- atores
export interface Actor {
  id: number; kind: 'player' | 'mob' | 'boss' | 'npc'; team: 0 | 1; name: string;
  x: number; y: number; z: number; yaw: number; r: number;
  vx: number; vz: number; // impulso (empurrao), amortecido pelo jogo
  lift: number; // altura extra (saltos, arremessos)
  hp: number; hpMax: number; atk: number; def: number; speed: number; level: number;
  dead: boolean; deadT: number; statuses: Status[]; model: ActorModel | null;
  def_?: MobDef | BossDef; data: Record<string, any>;
}

// ---------------------------------------------------------------- dano
export interface HitOpts {
  mult: number; // multiplicador do ataque
  knock?: number; knockFrom?: Vec2; stagger?: number; // stagger quebra a barra roxa dos chefes
  status?: { id: StatusId; dur: number; v?: number }; color?: number; crit?: number; // crit extra 0..1
  counter?: boolean; // golpe que contra-ataca chefe brilhando azul
  sfx?: string; hitstop?: number; noFx?: boolean;
}

// ---------------------------------------------------------------- habilidades
/** Roteiro em gerador: `yield 0.3` espera 0,3 s de jogo. Cancelado se o dono morrer. */
export type Script = Generator<number | void, void, void>;
export interface SkillCtx { game: Game; me: Actor; aim: { x: number; z: number; yaw: number; dist: number }; level: number; held: () => boolean }
export interface SkillDef {
  id: string; key: string; // 'RMB' | 'Q' 'E' 'R' 'F' 'Z' 'X' 'C' 'V'
  name: string; desc: string; icon: string; // icon = id do icone desenhado em ui/icons.ts
  cd: number; cost: number; unlock: number; // nivel que libera
  range: number; tags?: string[]; // 'Contra-ataque', 'Atordoar', 'Área', 'Mobilidade'...
  lock: number; // segundos em que o jogador fica preso ao golpe
  moveMul?: number; // fracao da velocidade enquanto preso (0 = parado)
  run(c: SkillCtx): Script;
}
export interface HeroDef {
  id: ClassId; name: string; title: string; desc: string; color: number;
  base: { hp: number; mp: number; atk: number; def: number; speed: number; crit: number };
  resource: string; // nome do recurso (Furia, Mana, Foco)
  model(): ActorModel; skills: SkillDef[];
}

// ---------------------------------------------------------------- inimigos
export interface MobAttack {
  id: string; range: number; cd: number; windup: number; weight?: number;
  /** roda depois que o mob decide atacar; faca telegrafo + dano aqui */
  run(g: Game, m: Actor, target: Actor): Script;
}
export interface MobDef {
  id: string; name: string; desc: string; tier: 'fraco' | 'normal' | 'elite';
  hp: number; atk: number; def: number; speed: number; r: number; xp: number; aggro: number;
  keep?: number; // distancia que tenta manter (atiradores)
  model(): ActorModel; attacks: MobAttack[];
  onDeath?(g: Game, m: Actor): void;
}
export interface BossDef extends Omit<MobDef, 'tier' | 'attacks'> {
  title: string; bars: number; stagger: number; music?: string; arena: number; // raio da arena
  intro?(g: Game, b: Actor): Script;
  /** laco principal: escolha padroes ate morrer; use game.boss.* helpers */
  brain(g: Game, b: Actor): Script;
}

// ---------------------------------------------------------------- marcos (landmarks)
export interface LandmarkInfo { id: string; name: string; x: number; z: number; w: number; d: number; ang: number; y: number; poly: [number, number][] }
export interface LandmarkResult {
  group: THREE.Object3D; // em coordenadas LOCAIS: origem no centro do retangulo, +x ao longo do lado maior (w), y=0 na altura `y`
  /** 'poly' (padrao) = colide com a planta real; ou segmentos locais [x0,z0,x1,z1,...] e circulos [x,z,r,...] */
  segs?: number[] | 'poly'; circles?: number[];
  update?(t: number, dt: number): void;
}
export type LandmarkBuilder = (info: LandmarkInfo, height: (lx: number, lz: number) => number) => LandmarkResult;

// ---------------------------------------------------------------- personagem salvo
export type Slot = 'arma' | 'elmo' | 'peito' | 'luvas' | 'botas' | 'amuleto';
export type Rarity = 0 | 1 | 2 | 3 | 4; // comum, incomum, raro, epico, lendario, (reliquia = 4)
export interface Item { uid: string; slot: Slot; name: string; rarity: Rarity; ilvl: number; plus: number; stats: Partial<Stats>; cls?: ClassId; icon: string }
export interface Stats { atk: number; hp: number; mp: number; def: number; crit: number; critDmg: number; haste: number; speed: number }
export interface CharSave {
  cls: ClassId; name: string; level: number; xp: number; gold: number; shards: number; // shards = material de aprimoramento
  equip: Partial<Record<Slot, Item>>; bag: Item[]; skillLv: Record<string, number>; skillPts: number;
  potions: number; cervejas?: number; quest: { id: string; step: number; n: number }; done: string[]; relics: string[]; ports: string[];
  pos: Vec2; kills: number; time: number;
}
