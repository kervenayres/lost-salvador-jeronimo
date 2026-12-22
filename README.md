# Lost Salvador - Jeronimo

RPG de ação com câmera isométrica, no navegador, em cima do mapa real de Salvador. Seis Relíquias trancavam o Caos embaixo da Baía de Todos-os-Santos; elas se partiram, e cada uma foi parar com um guardião do folclore. Você junta as seis e fecha a Arca na Colina do Bonfim.

[![Tela de abertura](docs/fotos/v4/titulo.png)](https://lost-salvador-jeronimo.vercel.app)

![Heróis](docs/fotos/v4/herois.png)

![Montaria](docs/fotos/v4/montaria.png)

## Jogar

### ▶ [Jogar agora no navegador](https://lost-salvador-jeronimo.vercel.app)

Precisa de computador com teclado e mouse; Chrome ou Edge funcionam melhor.

### No seu computador

Dois cliques em **JOGAR.bat**. Abre o jogo no navegador em `http://localhost:5180`. Deixe a janela preta aberta enquanto joga; para sair, feche-a. Precisa do Node.js. Se você baixou o projeto do GitHub, rode antes `npm install` e `npm run build`, uma vez só.

O progresso fica salvo no próprio navegador, sozinho, com até 3 personagens.

## Comandos

| Tecla | O que faz |
|---|---|
| W A S D | andar (sempre em relação à câmera) |
| Botão direito (segure) | atacar na direção do mouse |
| Q E R F Z X C V | habilidades (abrem conforme o nível) |
| Shift | dash (3 cargas) |
| 1 | poção |
| 2 | Cerveja: por 2 min, dano +25% e crítico +10%, mas você apanha 10% mais |
| G | falar, abrir selo de chefe, usar Marco, entrar na Fenda |
| T | montaria |
| M · I · K · J · Esc | mapa · inventário e forja · habilidades · missões · opções |
| Tab | câmera livre: o mouse olha para todos os lados e a mira fica no centro; Tab de novo volta |
| Roda do mouse | aproximar e afastar |
| Botão do meio (arraste) ou setas | girar e inclinar a câmera; **Home** volta ao padrão |

## Dicas

- Monstro com o nome em **vermelho** ataca quem chega perto. Nome **claro** só briga se você bater nele.
- **Cerveja** se compra com os vendedores de isopor e guarda-sol, perto de 12 Marcos.
- Círculo **azul** em volta do chefe: acerte-o de frente com uma habilidade de contra-ataque.
- Barra **roxa** embaixo da vida do chefe: quando zera, ele cai e fica indefeso.
- Área **vermelha** no chão: saia antes de ela encher.
- Os 33 **Marcos de Azulejo** são os teletransportes: despertam quando você passa perto; depois é só usar um deles ou clicar no mapa.
- Se o Windows perguntar das "Teclas de Aderência" ao apertar Shift várias vezes, responda Não (dá para desligar nas configurações de Acessibilidade).
- Se estiver pesado: Esc → Opções → Qualidade.

## O que tem

- 3 classes (Guerreiro, Mago, Arqueiro), cada uma com ataque básico e 8 habilidades; nível máximo 30.
- 9 regiões da cidade, do nível 1 (Barra) ao 30 (Península de Itapagipe), com ruas, relevo e plantas dos prédios reais.
- 30 marcos feitos à mão em código: Farol da Barra, Elevador Lacerda, Mercado Modelo, igrejas do Pelourinho, Bonfim, Fonte Nova, fortes…
- 21 inimigos e 6 chefes: Rei Siri, Mula sem Cabeça, Almirante Fantasma, Boitatá, Cuca e Anhangá.
- Campanha de 15 missões, 6 missões extras, Fendas do Caos, itens, forja e montaria.
- Música e sons gerados em código.

## Para mexer no projeto

```powershell
npm run dev
```
Abre a versão de desenvolvimento. Outros comandos: `npm run build` (gera `dist`, que o JOGAR.bat usa), `npm run data` (refaz o mapa a partir de `data/raw`, que não vai para o GitHub por causa do tamanho), `npm run bot -- tudo` (robô testador: anda por todas as ruas, luta e enfrenta os chefes; precisa do servidor de desenvolvimento ligado).

`docs/CONTRATO.md` explica como o código é dividido. `lab.html` mostra qualquer modelo isolado, por exemplo `lab.html?boss=cuca`.

## Créditos

Mapa © colaboradores do OpenStreetMap, sob a licença ODbL. Relevo: Terrarium/Mapzen (AWS Terrain Tiles). Corpo humano usado como base dos três heróis e de parte dos inimigos (ossos, cabeças e mãos): Z-Anatomy / BodyParts3D (DBCLS), licença CC BY-SA 4.0, modificado; as malhas em `public/herois` e `public/criaturas` seguem a mesma licença. Motor gráfico: three.js. Personagens, inimigos, nomes, música e modelos são originais; o jogo é inspirado no gênero de RPG de ação isométrico e não usa nada de outro jogo.
