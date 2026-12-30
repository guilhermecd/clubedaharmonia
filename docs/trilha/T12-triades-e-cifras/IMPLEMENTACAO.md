# T12 · Implementação (fase 14)

Registro da implementação da T12 (branch `feat/t12-triades-e-cifras`, 30/12/2026). A fonte é a [FICHA](FICHA.md) (normativa) e o [CONFIGURACAO.yaml](CONFIGURACAO.yaml) (dados) desta pasta, na autoria 2.1 (PR #92), cuja implementação integral o Guilherme autorizou em 30/12/2026.

| | Situação |
|---|---|
| **Implementação** | completa: 11 partes, 25 níveis e objetivos, 73 famílias, 27 receitas, 12 figurinhas (11 de bronze e a prata) |
| **Aprovação documental** | autoria 2.1 revisada, integrada e autorizada para implementação; C24 oficial na matriz v0.13 desde 30/12/2026 |
| **Decisões desta fase** | [T12-I01 a I10](REGISTRO-DE-DECISOES.md#decisões-da-implementação-30122026), aprovadas pelo Guilherme em 30/12/2026 |
| **Validação pedagógica** | V1–V5 não iniciadas ([protocolo](VALIDACAO-PEDAGOGICA.md)); nenhum especialista nem aluno avaliou a T12 |
| **Autorização para produção** | não há; aberta na homologação e no desenvolvimento, não autorizada para produção, ambiente ainda não publicado (`AUTHORIZED_STAGES` vazia desde 30/12/2026) |
| **Fora desta fase** | laboratório, figurinha de ouro, modelo híbrido, CP da C24, dia 30, conteúdo da Trilha 2 |

## O que existe

| Assunto | Onde |
|---|---|
| Tríades: grafia, inversões, posição fechada, cifras e variantes | `packages/theory/src/triads.ts` |
| Famílias e receitas | `packages/games/src/chord/t12-*.ts` (`basics`, `forms`, `qualities`, `inversions`, `listen`, `music`, `cards`, `common`, `v2`), sobre `triads.ts` e `sounds.ts` (catálogo e sons por assunto); etapa em `trail/t12.ts` e `trail/generated/t12.ts` |
| Contratos | um tipo de pergunta novo, `chord` (Relâmpago e Ache o erro); campos a mais em `find`, `place`, `listen`, `scaleSequence` e `keyPairs` |
| Telas | `ChordView`, `ChordPlaceView`; textos em `game-text/chord-text.ts` e `packages/i18n` (`chord`) |
| Cartões e figurinhas | `components/organisms/chord-cards.ts`, `components/atoms/stickers/catalog.ts` |
| Conferidores | `chord/t12-v2.test.ts`, `triads.test.ts`, `chord-text.test.ts`, `chord-cards.test.ts`, `apps/api/test/t12.e2e.test.ts`, `apps/web/e2e/t12.spec.ts` |

**Banco:** nenhuma migração. D11: **37 rodadas boas** no mínimo.

**Catálogo próprio.** As 34 tríades da ficha não passam por `hasUsualSpelling`: esse filtro continua só para os acordes sorteados do Acordei, sem mudança.

## Auditoria técnica

### Diversidade

A T12 usa a assinatura, as candidatas, a rodada inteira e a memória do motor, sem nada próprio. Entra em `v2/diversity.test.ts` com limite **zero** dentro da rodada.

Medição de 30/12/2026: 30 históricos de 6 rodadas em cada nível e forma da revisão, com os geradores reais e a memória ligada (4.860 rodadas).

- **Dentro da rodada:** nenhuma questão repetida.
- **Entre rodadas** (questões que voltam entre as 3 anteriores do nível):

| Nível | Voltam | Famílias que mais voltam |
|---|---:|---|
| T12.6 N2 | 47,4% | TR34, TR36 |
| T12.5 N2 | 46,8% | TR28, TR30 |
| T12.3 N2 | 43,2% | TR16, TR18 |
| T12.4 N2 | 42,3% | TR22, TR24 |
| T12.2 N1 | 37,9% | TR08, TR09 |
| T12.1 N2 | 21,4% | TR05 |
| T12.3 N1 | 20,1% | TR14 |
| T12.6 N1 | 18,8% | TR33 |
| T12.5 N1 | 18,2% | TR27 |
| T12.2 N2 | 17,4% | TR10 |
| T12.4 N1 | 15,6% | TR20 |

Os outros onze níveis e as três formas da revisão ficam abaixo de 1%.

**Leitura:** nas partes 2 a 6 a ficha trabalha uma qualidade por vez, com poucas raízes, e o universo de cada família é menor que quatro rodadas de cota. Mudar cota ou raiz para melhorar o número contraria a ficha. **O risco é o aluno decorar em vez de construir;** a V3 deve começar por T12.5 N2 e T12.6 N2 e comparar com a T12.7, onde as qualidades se misturam e quase nada volta.

### Correção musical e som

- As 34 tríades foram digitadas à mão no teste, sem usar o código do jogo; cada questão de rodadas de todos os níveis e formas é resolvida de novo por essa tabela.
- As alturas, a simultaneidade e a duração dos sons das questões e dos cartões são comparadas com a tabela.
- **Chamadas ao player, tela por tela** (`TrailRound.test.tsx`, "T12 · the chords sent to the audio"): o que cada tela manda tocar com resposta certa, parcial e errada, contra semitons escritos à mão.

| Tela | Antes do "Pronto" | Depois da resposta |
|---|---|---|
| Monte o acorde (teclado) | teclas em silêncio; na TR58, só o som da pergunta | certa: o acorde; parcial ou errada: a tentativa e depois o certo |
| Escreva na pauta (TR43), nas duas claves | silêncio | o acorde certo, qualquer que seja a resposta |
| Relâmpago e Ache o erro | silêncio | só no botão de ouvir: as notas escritas; `°` e `dim` sem explicação não oferecem som |
| Monte a sequência | silêncio | só no botão de ouvir: o acorde certo, nota por nota |
| Ouça e responda | os sons da pergunta | no botão de ouvir: os mesmos sons |

  Relâmpago, Ache o erro e Ouça e responda não têm resposta parcial. Os Pares não tocam som.
- Nenhuma questão pede a fundamental ou a inversão de uma aumentada só pelo som: quando a pergunta depende disso, a fundamental é dita e tocada antes.
- `°` e `dim` só valem como três notas com a legenda da ficha. Sem ela, a resposta é "não dá para saber", e o app não toca o símbolo, para não inventar um acorde.
- **O som foi validado só por software.** Ganho por acorde, clareza das inversões e volume em aparelho real esperam a V2.

### Defeitos encontrados e corrigidos nesta fase

- TR45 podia desenhar uma nota errada fora da extensão da clave de fá.
- Em "Monte a sequência", o "Pronto" ficava ativo com a linha dada sem nenhuma mudança (TR40).
- Os teclados da TR59 tinham todos o mesmo nome para leitor de tela; agora dizem as distâncias.
- **"Pronto" cortado em 1280×800** (pendência da T11.7 N1): corrigido no `RoundTemplate`, com teste.

## Dependências não validadas

A T12 foi feita sem esperar a validação das anteriores. Se mudarem, ela é revista: T4 (clave de fá e linhas suplementares), T7 (sinais e enarmonia), T8 e T11 (graus e formas menores: T12.10), T9 (armadura: T12.10), T10 (terças e quintas: todas as partes).

## Arquitetura plug and play: o que a T12 mostrou

**Reutilizado sem mudança:** motor, memória, diversidade, progressão, relatório, álbum, Treino livre, Desafio do dia, Revisão dos erros e retomada. Partes, níveis, cotas, objetivos e origens vieram do YAML por `pnpm sheets`.

**Estendido nas peças comuns:** seleção de várias teclas com uma dada (`find`), várias notas numa coluna (`StaffWriter`, `place`), acordes na pauta (`staff-drawing`), pontos no tempo (`AttacksDrawing`), linha já preenchida (`SequenceBoard`) e pergunta ao lado das respostas no celular deitado (`beside`, no `RoundTemplate`).

**Custo:** cerca de 6.500 linhas novas fora de testes e arquivos gerados, para 73 famílias (89 por família; T11, 72; T10, 57). É a etapa mais cara: acorde é um objeto novo no app (texto, tela, contrato), e não uma escala a mais. A Trilha 2 parte dessa base.

## Pendências

- **V1–V5** e as pendências do [registro de decisões](REGISTRO-DE-DECISOES.md); calibração do som em aparelhos reais.
- **Celular deitado:** em "Ache o erro" com quatro pautas (TR45), o número dos cartões de baixo passa 21 px do fim da tela; é preciso rolar um pouco. Não há "Pronto" nessa pergunta.
- **Autorizar para produção:** acrescentar `T12` a `AUTHORIZED_STAGES`, só com autorização e com as anteriores abertas. **Reverter:** tirar a etapa de `STAGES`; não há migração a desfazer.
