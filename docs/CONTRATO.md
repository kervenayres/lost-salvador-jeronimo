# Lost Salvador - Jeronimo — contrato para os agentes

ARPG isométrico no navegador (three.js + TypeScript + Vite), conceito de Lost Ark, cenário = Salvador real (OpenStreetMap + relevo).
WASD anda · botão direito (segurar) ataca · Q E R F Z X C V habilidades · Espaço esquiva · 1 poção · G interage · T montaria · M mapa · I inventário · K habilidades · J missões · Esc menu.

## História (tom: fantasia sombria épica, com alma baiana)
Em 1549 seis Relíquias selaram o **Caos** sob a Baía de Todos-os-Santos. A **Arca** se partiu; fendas roxas abriram pela cidade e encantados foram corrompidos. O herói precisa vencer 6 guardiões corrompidos e reaver as Relíquias (Mar, Fogo, Memória, Luz, Água, Céu) até a Colina Sagrada, onde Anhangá quer abrir a Arca.
Cores: mundo quente e ensolarado (ocre, rosa, azul-colonial, telha, pedra portuguesa) × Caos roxo `#8a4bff` × runas ciano `#46d5ff` × ouro `#d9a836`.
**Respeito:** nada de orixás, santos, líderes religiosos ou povos reais como inimigos ou piada. Folclore, crustáceos, fantasmas da invasão holandesa de 1624, piratas, demônios inventados: ok. Tudo é original: não copie nomes, logos ou textos de Lost Ark. Texto do jogo em português do Brasil com acentos.

## Regras de trabalho (IMPORTANTE)
1. **Edite SOMENTE os arquivos da sua tarefa.** Outros agentes trabalham ao mesmo tempo. Precisa de algo em outro arquivo? Contorne; se for impossível, diga no relatório final a mudança exata (arquivo, trecho, motivo).
2. Leia `src/core/types.ts` primeiro, depois só o que precisar. O núcleo (`src/game/game.ts`, `player.ts`, `bosskit.ts`, `src/actors/rig.ts`, `src/world/kit.ts`) é estável: use, não edite.
3. Servidor já está em `http://127.0.0.1:5199` (sem HMR). **Não inicie outro nem mate processos.**
4. Veja o seu trabalho com captura de tela e **olhe a imagem** (ferramenta Read no PNG). Itere até ficar bonito de verdade: silhueta clara vista de cima a 16 m, cores ricas, nada de caixas cruas. Pelo menos 3 rodadas de olhar e melhorar.
   - `node tools/shot.mjs "lab.html?mob=siri" shots/x.png` — modelos (`hero= mob= boss= npc= landmark= prop=`; `&anim=nome` mostra 6 instantes; `&sheet=1` todas; `&speed=6` correndo; `&cyaw= &pitch= &dist=` câmera). Leia o topo de `src/lab.ts`.
   - `node tools/shot.mjs "?auto=guerreiro&x=341&z=-3&nomobs=1&lv=20" shots/y.png --wait 800 --eval "js"` — no jogo. No `--eval`: `__g` (Game), `__stage` (`distT` zoom, `yaw`), `__step(dt,n,render)`. Com `&bot=1` o tempo só anda por `__step` (ótimo para fotografar um instante exato de golpe).
   - Um Chrome por vez por agente; capturas curtas. Prefixe suas imagens: `shots/<sua-tarefa>_*.png`.
   - No bash do Windows a pasta do projeto é `/g/2026 Vibecoding/arca-de-salvador` (com espaço: use aspas).
5. Antes de terminar: `npx tsc --noEmit` sem erros nos seus arquivos, e nenhuma mensagem de erro no console das suas capturas.
6. Sem downloads, sem bibliotecas novas, sem internet, sem git. Tudo em código (geometria, texturas, sons).
7. Não abra subagentes. Não edite `docs/`.
8. Relatório final curto (até 15 linhas): o que fez, o que não ficou bom, mudanças que pede em arquivos dos outros.

## Convenções
Metros. x = leste, y = cima, **z = sul**. yaw 0 olha para +z; frente = `(sin yaw, cos yaw)`. Câmera fica ao sul olhando para o norte, inclinada ~55°, a 16 m: **telhados, topos de cabeça, ombros e chão são o que mais aparece**. Heróis têm ~1.9 m; mobs de 0.9 a 2.5 m; elites 2.5–3.5 m; chefes 4–8 m.
Uma malha = um draw call. Use `Kit` (cor por vértice + `rough/metal/glow/sway/ao/jitter`). `glow` 0.3–1.5 acende com bloom. Orçamento: herói ≤ 14 mil tri, mob ≤ 4 mil, elite ≤ 7 mil, chefe ≤ 25 mil, marco ≤ 60 mil, objeto instanciado ≤ 900.
Tempo de jogo só por `game.run(function*(){ ...; yield 0.3; ... }, dono)`: nunca `setTimeout`/`Date.now`. Aleatório de jogo: `game.rand()`.
Dano: `game.hit(quem, forma, {mult, knock, status, stagger, counter})`. Aviso no chão: `game.telegraph(forma, duração, então, {owner})`. Projétil: `game.projectile({...})`. Efeitos: `game.fx.*` (ver `src/vfx/fx.ts`; a API é fixa, a aparência está sendo refeita por outro agente, então use-a com capricho). Som: `game.bus.emit('sfx',{id,x,z})` com ids: `corte impacto pesado flecha arco fogo gelo raio arcano explosao grito_guerra passo esquiva cura nivel moeda item porta portal contra quebra aviso monstro_morre rugido agua sino tiro osso negado ui_clique ui_abre missao`.

## Economia (a cota é limitada — leve a sério)
Meta: até ~25 chamadas de ferramenta. Escreva cada arquivo inteiro de uma vez, bem pensado; não releia o que acabou de escrever; não imprima arquivos grandes. Junte várias capturas num só comando (em paralelo com `&` e `wait`, no máximo 3) e monte folha de contato quando ajudar. 3 a 5 rodadas de imagem bastam. Pare quando estiver bom.


## Heróis, ícones e retratos (gerados)
- `tools/herois/*.py` (Blender 5.2, `-b --factory-startup --python guerreiro.py -- ver|grava <dirNpz> <saída>`) monta corpo + armadura, grava cor/normal/ORM e exporta para `public/herois`. `kit.py` = geometria, `comum.py` = corpo e roupa, `saida.py` = materiais e gravação. `<dirNpz>` contém `pele/cabelo/sobrancelha.npz`, em `tools/herois/base`.
- A ordem dos ossos em `kit.esqueleto` tem de ser a mesma de `ossosCorpo(OPTS)` + `b.bone(...)` no `*_modelo.ts`. ORM: R = brilho, G = aspereza, B = metal.
- `src/actors/heroes/pronto.ts` carrega; se faltar arquivo, o herói volta ao modelo antigo em código.
- `node tools/icones/gera.mjs` (com `npm run dev` ligado) refaz `public/ui`: golpes (9 x 3), peças (5 x 4) e retratos. Rode depois de mudar um herói. Os cinco objetos em `tools/icones/itens` vêm de `tools/herois/itens.py`.

## Chefes e monstros (esculpidos)
- O modelo em código continua sendo a fonte (ossos, formas, cores, animações). `node tools/criaturas/exporta.mjs` (com `npm run dev`) salva as malhas em `tools/criaturas/tmp`; `bash tools/criaturas/faz.sh <chave...|tudo>` esculpe no Blender e grava `public/criaturas` (10 a 40 s cada; Boitatá ~2 min).
- Mudou a forma ou os ossos de uma criatura no código? Exporte e esculpa de novo: o jogo usa a malha esculpida e ignora as peças em código.
- `receitas.py`: material de cada cor, peças novas (`extras`), o que descartar (`tira`), `separa` = ossos que não podem fundir, `pose` = pose aberta usada só para esculpir. `esculpe.py` = motor; `materiais.py` = texturas; `anatomia.py` = ossos, cabeças e mãos reais (Z-Anatomy) e placas de armadura moldadas no corpo; `00_ossos.py` refaz `base/ossos.npz`.
- `pronto.ts`: malhas na abertura, texturas sob demanda (`aquece`), no máximo 2 chefes na memória da placa. O selo do chefe pede a textura a 120 m.
