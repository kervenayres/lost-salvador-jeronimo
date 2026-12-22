# Estado (22/12/2026)
Publicado em 22/12/2026: https://lost-salvador-jeronimo.vercel.app (Vercel republica sozinha a cada `git push` na branch main de https://github.com/kervenayres/lost-salvador-jeronimo).
PRONTO: mapa, 3 heróis (9 golpes cada), 21 mobs, 6 chefes, 30 marcos, campanha q1–q15 + 6 extras, fendas, forja, montaria, música e sons, título, README, JOGAR.bat, build em `dist`.

Conferido: `tests/jogador_1..4.mjs` (mouse e teclado reais; na campanha os inimigos são mortos por atalho), `npm run bot -- andar|lutar|chefes`, `tests/camera.mjs`, `tests/final.mjs` (build servido por tools/servir.mjs).

Visual refeito em 22/12 a partir de um vídeo de Lost Ark: heróis e armaduras esculpidos no Blender com textura gravada, reflexo de ambiente, acabamento de imagem, HUD, janelas e ícones pintados. Sons agora nascem em um worker (`src/audio/gera.worker.ts`).

NÃO conferido: dificuldade com uma pessoa jogando; som de ouvido; computador com vídeo integrado.

Lista do usuário de 22/12 (feita): nome "Lost Salvador - Jeronimo"; só nome vermelho persegue (`data.calmo` em ai.ts/spawner.ts); dash no Shift com 3 cargas; câmera livre no Tab (`input.livre`); 33 Marcos; vendedores de Cerveja (`furia`); Guerreiro com pele de lobo, espada e escudo; Mago de túnica azul com lua e estrelas; Arqueiro indígena de cocar; montaria nova (`tools/herois/montaria.py` + `src/actors/npcs/fera.ts`); golpes com `flui` (curva contínua entre poses, rig.ts); músicas e cenários dark; luz dos postes (`render/luzes.ts`); som do arco sem nota. Teste próprio: `node tests/lista4.mjs controles|bravos|lugares`. Heróis e montaria: `blender -b --factory-startup --python tools/herois/<nome>.py -- grava tools/herois/base public/herois`; depois `node tools/icones/gera.mjs`.

Pendências pequenas
- Um calçadão no adro do Bonfim termina na parede (344,-5260); há outro caminho.
- O engasgo de até 160 ms no meio da luta era a síntese dos sons; resolvido. Resta ~80 ms quando o áudio liga (primeiro clique).
- Os 6 chefes e os 21 monstros foram esculpidos no Blender (tools/criaturas) sobre os modelos em código; `?cru=1` mostra os antigos. Moradores (NPCs) e os retratos dos diálogos ainda são simples.
- Equipar uma peça não muda a aparência do herói.
- Asfalto largo ainda liso; pedra esticada em ladeira forte; Itapagipe sem muro de cais.
- `flow.ts` refaz a grade toda (2–5 ms) quando a colisão muda.
- Cuca e Anhangá: `dano()` em `cuca_comum.ts` supõe herói com o dobro da vida real; o dano foi ajustado pelo resultado, não pela anotação.
- `shots/` guarda só capturas e sons de teste; pode ser esvaziada.

Vite sem HMR: arquivo novo em pasta com glob → `touch` no index/registry.
