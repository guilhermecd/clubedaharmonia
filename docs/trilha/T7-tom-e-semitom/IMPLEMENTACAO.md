# T7 · Implementação (fase 9)

Registro da implementação da T7 (branch `feat/t7-tom-e-semitom`). A fonte é a [FICHA](FICHA.md) e o [CONFIGURACAO.yaml](CONFIGURACAO.yaml) desta pasta, na **v2.0 aprovada** (consolidação documental de 21/12/2026), a especificação vigente na `main`. Nada pedagógico foi mudado para caber no código.

Quatro coisas diferentes, que não se confundem:

| | Situação |
|---|---|
| **Aprovação documental** | v2.0 aprovada, consolidada em 21/12/2026 |
| **Implementação** | completa nesta fase (tudo o que a especificação aprovada pede, abaixo) |
| **Disponibilidade** | aberta a alunos e turmas na homologação; não autorizada para produção, ambiente ainda não publicado (`AUTHORIZED_STAGES` vazia desde 30/12/2026) |
| **Validação pedagógica** | V1–V5 pendentes ([protocolo](VALIDACAO-PEDAGOGICA.md)); nenhum especialista nem aluno avaliou a T7 |

## O que existe

| Parte | Níveis (habilidades do YAML) | Mecânicas |
|---|---|---|
| T7.1 A distância entre os sons | comparar_distancias | Ouça e responda, Relâmpago |
| T7.2 Tom e semitom | classificar_distancias_naturais, construir_tom_semitom | Ache no instrumento, Relâmpago |
| T7.3 Os sinais de alteração | aplicar_sustenido_bemol, cancelar_com_bequadro | Relâmpago, Ache no instrumento |
| T7.4 Notas alteradas e enarmonia | associar_enarmonia_pretas, associar_enarmonia_brancas | Relâmpago, Pares, Ache no instrumento |
| T7.5 Leia e escreva notas alteradas | ler_alteradas_sol, ler_alteradas_fa, escrever_grafia_alterada | Relâmpago, Ache no instrumento, Ache o erro, Ponha na pauta |
| T7.6 Os acidentes no compasso | interpretar_persistencia_barra, interpretar_cancelamento_oitava, interpretar_ligadura_acidente | Relâmpago, Ache o erro, Ache no instrumento |
| T7.7 Medindo distâncias entre notas alteradas | medir_com_teclado, medir_sem_teclado | Relâmpago, Ache no instrumento, Ache o erro |
| T7.8 Semitom cromático e diatônico | classificar_grafia_semitom | Relâmpago, Ache o erro |
| T7.9 Ouça o tom e o semitom | discriminar_com_referencia, reconhecer_ascendentes, reconhecer_ambas_direcoes | Ouça e responda |
| T7.10 Caminho das notas | construir_dois_passos, construir_tres_passos_direcao | Ache no instrumento (`pitch_path`), Monte a sequência, Relâmpago, Ache o erro |
| T7.11 Revisão | integrar_distancias_sinais, transferir_conhecimentos (3 rodadas boas; variantes A e B) | todas |

11 partes, 23 níveis e objetivos, 58 famílias, 25 receitas, 7 mecânicas (Relâmpago, Ache no instrumento, Ouça e responda, Pares, Ache o erro, Ponha na pauta, Monte a sequência) e o `pitch_path`, 23 cartões e o carimbo. No D11 são 35 rodadas boas no mínimo (350 itens). O piloto híbrido (24/240) fica só como dado, inativo.

### Famílias no código

Todas em `packages/games/src/pitch/`. A tabela `T7_FAMILIES` fica em `t7-v2.ts`; as receitas, os objetivos e as origens da revisão vêm do YAML (`trail/generated/t7.ts`, gerado por `pnpm sheets`).

| Famílias | Tipo de pergunta (`kind`) | Arquivo |
|---|---|---|
| D1, D2, L1–L9 | `listen` (prompts `t7*`: salto mais curto ou mais longo, qual é o tom ou o semitom, mesma distância, semitom ou tom) | `t7-listen.ts` |
| D3, T1–T3, T5, T6, M1, M3, M4, M6, C1, C2 | `pitch` (Relâmpago: teclas, pares de nomes, palavras) | `t7-distance.ts` |
| A1, A3, A4, A6, E1, E4, P1 | `pitch` | `t7-signs.ts` |
| K1, K4, K7 | `pitch` (trecho com compasso) | `t7-measure.ts` |
| Q3 | `pitch` | `t7-path.ts` |
| C3, K2, K5, K8, M5, P3, Q6 | `pitch` com `spot` (Ache o erro: cartões com afirmação) | vários |
| T4, M2 | `find` com prompt `move` (de uma tecla, um tom ou semitom acima ou abaixo) | `t7-distance.ts` |
| A2, E3, E6 | `find` com prompt `spelled` (toque o Ré♭) | `t7-signs.ts` |
| A5 | `find` com prompt `cancel` (o ♮ depois de ♯ ou ♭) | `t7-signs.ts` |
| P2 | `find` com prompt `staff` (a nota alterada na pauta) | `t7-signs.ts` |
| K3, K6, K9 | `find` com prompt `measure` (a nota marcada no compasso) | `t7-measure.ts` |
| Q1, Q4 | `find` com prompt `path` (`pitch_path`) | `t7-path.ts` |
| E2, E5 | `notePairs` (Pares de nomes com o mesmo som) | `t7-signs.ts` |
| P4 | `place` com `signs` (Ponha na pauta: lugar e sinal) | `t7-signs.ts` |
| Q2, Q5 | `pathSequence` (Monte o caminho) | `t7-path.ts` |

Teoria em `packages/theory/src/accidentals.ts`: sinal impresso (`PrintedSign`: sem sinal, ♯, ♭, ♮) separado do acidente efetivo, distância em semitons pela altura (`semitonesBetween`, `distanceClass`), enarmonia pela altura (`areEnharmonicPitches`), semitom cromático ou diatônico pela grafia (`semitoneKind`: mesma letra ou letras vizinhas), grafias simples de uma tecla (`simpleSpellings`), altura efetiva das notas de um compasso (`effectivePitches`: o acidente vale até a barra, na mesma oitava, e atravessa a barra só pela ligadura) e o caminho de notas (`pathKeys`, `pathStepsRight`). Nome, acidente, oitava, altura e distância continuam separados, como manda a regra "notas valem pelo nome" (`sameNote` para grafia, altura só para som e distância).

### `pitch_path` (Caminho das notas)

O YAML declara `pitch_path` como **variante do Ache no instrumento** (`baseGame: find`), não como mecânica nova. Foi implementado assim: um prompt novo (`path`) da pergunta `find`, sem tipo de pergunta próprio (T7-I03).

- **Q1** (T7.10.N1, 2 passos) e **Q4** (N2, 3 passos, com direção mista e volta à altura anterior): partida acesa sem nome, a lista dos passos (`tom ↓, tom ↓`). O aluno toca uma tecla por passo, cada passo partindo da última tecla tocada; uma tecla pode voltar (`pitchPathAllowRepeatedPitch`). "Apagar" tira a última; "Pronto" só quando todos os passos têm tecla.
- **Correção por passo** (`pathStepsRight`): cada passo é conferido a partir da tecla que o aluno escolheu antes, não só o destino final, então um erro no começo não esconde os passos certos depois dele (ficha, critérios de correção). ✓ a sequência inteira; ~ pelo menos metade dos passos, arredondando para cima (limiar da ficha), sem valer como acerto; ✗ o resto. A evidência grava `right/total` em `components`.
- **Retorno:** quantos passos estão certos, qual é o primeiro que não confere (número e passo, "3º (tom ↑)") e, quando o aluno mediu certo a partir de uma tecla já fora do caminho, que o erro se propagou. Depois da resposta, o caminho certo toca a partir da tecla acesa (e de novo no botão de ouvir).
- **Altura, não grafia:** o caminho vale pela tecla (altura), como pede o objetivo; o nome não é pedido.
- **Recuperação:** a rodada interrompida volta com a mesma pergunta; o caminho montado pela metade não é guardado (regra geral: só a resposta enviada).

### Som

Dois sons de piano, um depois do outro, com a mesma duração e a mesma intensidade: 550 ms cada, 180 ms de silêncio entre eles, 450 ms entre dois pares (cartões). São os valores **propostos** do YAML (`noteDurationMsProposed`, `gapMsProposed`, `betweenPairsMsProposed`), a calibrar na V3; estão em `t7-common.ts` (`T7_NOTE_SECONDS`, `T7_GAP_SECONDS`, `T7_BETWEEN_PAIRS_SECONDS`). As notas nunca soam juntas nem deslizam.

- **Sem pistas:** a partida varia (Dó4 a Si4; Sol3 a Dó5 na T7.9.N3), a direção é equilibrada (`evenly`), o timbre é sempre o mesmo, e as alternativas de uma pergunta duram o mesmo.
- **Sem ouvido absoluto:** as perguntas de ouvido pedem distância (semitom, tom, mais curto, mais longo), nunca o nome de uma nota. Nenhuma pede a grafia (enarmonia, cromático ou diatônico) só pelo som: isso fica nas perguntas de leitura.
- **Ouvir até o fim:** as respostas só abrem depois de cada som tocar inteiro com o som do app ligado (`useHeardSounds`, o mesmo das outras etapas). Som interrompido não conta como ouvido; com o som desligado as respostas ficam fechadas e nada é gravado; falha ao tocar pede para ouvir de novo e não vira erro. Ouvir de novo é livre (`unlimitedAudioReplay`). As esperas passam pelo relógio do som (`soundMs`).

### Tela

- **`PitchView`**: uma tela para o Relâmpago e o Ache o erro da T7, com teclas acesas sem nomes, pares de nomes, notas na pauta com o sinal, o trecho com compasso e o caminho, e as opções desenhadas todas do mesmo jeito. Cor e tamanho não dizem a resposta: o que a pergunta aponta é marcado em volta.
- **`NotePairsView`** (`PairsBoard` em modo de desenhos) e **`PathSequenceView`** (`useSequenceBoard`), sem mecânica nova.
- Telas que já existiam ganharam o que a T7 precisa: `FindView` (caminho com "Apagar" e "Pronto", trecho com compasso acima do teclado), `PlaceView`/`StaffWriter` (seletor de sinal obrigatório "Sem sinal · ♯ · ♭ · ♮" e nota de contexto no mesmo compasso), `ListenOption` (salto curto ou longo, desenhado do mesmo tamanho), `Staff` e `meter-drawing.ts` (sinal impresso e contorno da nota marcada).
- **Cartões** (`PitchCardExample`): um por nível (23), com texto curto e exemplo resolvido de `CARTOES-PEDAGOGICOS.md`, o desenho (teclas, pauta ou compasso) e, nos de som, o exemplo para ouvir.
- **Carimbo:** o símbolo da T7 é um sustenido (desde a Fase 9.2, no catálogo de figurinhas, `apps/web/src/components/atoms/stickers/catalog.ts`).
- **Objetivos para o aluno:** "Nesta etapa você vai treinar" e "Nesta parte você vai treinar" (`trail.goals`, `goals.ts`), conferidos por `goals.test.ts`.

## Decisões de implementação

1. **Três tipos de pergunta novos** no contrato único (`packages/games/src/contracts/`): `pitch` (Relâmpago e Ache o erro), `notePairs` e `pathSequence`, com DTOs, Swagger, cliente gerado, leitura validada (zod) e projeção pública (`correctIndex`, `matches`, `targets` e a ordem certa são secretos). O resto reaproveita o que existia: `find` com 5 prompts novos (`move`, `spelled`, `cancel`, `path`, `measure`) e o prompt `staff` com sinal, `place` com `signs` e `context`, `listen` com prompts `t7*` e a opção `leap`. Nenhuma mecânica nova.
2. **Par de notas como lista de 2** (`PitchPair`): o OpenAPI não tem tupla, e a tupla quebrava o cliente gerado. O tamanho é garantido no zod (`length(2)`), no Swagger (`minItems`/`maxItems`) e no acesso (`pairNotes`, que recusa outro tamanho).
3. **P4 corrige por componentes** (ficha: "sinal impresso explícito não pode ser substituído por ausência de sinal"): ✓ lugar e sinal; ~ só um dos dois (o mesmo som com outro nome, ou outro sinal no lugar certo, nunca é ✓); ✗ nenhum. A resposta sem sinal é recusada (400). O sinal fica gravado na resposta e volta na rodada retomada.
4. **Pares de nomes (E2, E5):** ✓ 3 ligações; ~ 1 (duas certas são impossíveis numa bijeção de três); ✗ nenhuma (ficha).
5. **Monte o caminho (Q2, Q5):** cartões distintos em nome e altura, um a mais que os lugares; ✓ todos no lugar; ~ pelo menos metade; ✗ o resto. A parcial é a regra local da ficha ("preservar parcial local por casas móveis").
6. **Modalidade** conforme a ficha: auditiva em D1, D2 e L1–L9; construtiva em P4, Q1, Q2, Q4 e Q5 (consolidação de 21/12/2026); visual no resto. Usa os valores de `evidence_modality` que já existiam: **nenhuma migração**.
7. **Evidência só com a competência central da família** (`EVIDENCIAS-POR-FAMILIA.md`). As condicionais ("C06 se ordem/nome exigido", "C02 se direção exigida") não são gravadas: o app não sabe, pergunta por pergunta, se a condição foi exigida, e gravar sem saber ampliaria a evidência. É a leitura conservadora, como na F5 da T6 (T7-I02).
8. **Revisão (T7.11):** 3 rodadas boas; as variantes A e B do N2 escolhidas pelas rodadas boas já feitas no nível, como na T5 e na T6. Cada pergunta grava a origem (`originObjectiveId`).
9. **Disponibilidade por ambiente** ([arquitetura](../../arquitetura.md#etapas-abertas-por-ambiente)): a T7 está construída (`STAGES`). Na homologação (`STAGE_AVAILABILITY=implemented`), funciona como as outras etapas em todos os fluxos (trilha, liberação pelo professor, tarefas, relatórios, Treino livre por etapa e por parte, Revisão, Desafio do dia, experimentação, rodada interrompida). Em produção, não está em `AUTHORIZED_STAGES` e aparece como "em breve". Não há flag própria da T7.
10. O campo `status` do YAML passou a `implementada-aberta-em-homologacao-nao-autorizada-em-producao-validacao-v1-v5-pendente`. Receitas, objetivos, famílias e decisões continuam como estavam.

### Divergências e escolhas registradas

- **Evidência da T7.2.N2 (T7-I01, decidida em 26/12/2026):** o quadro de evidências dava `C17.b` às famílias T5 e T6, e o objetivo T7.2.N2 só listava `C17.c`. Decisão do proprietário: **T4 grava `C17.c`** (constrói o deslocamento: toca a tecla de chegada) e **T5 e T6 gravam `C17.b`** (reconhecem, classificam ou comparam distâncias). O objetivo passou a listar as duas dimensões ([OBJETIVOS](OBJETIVOS-DE-APRENDIZAGEM.md)); quadro de evidências, código e testes batem. As competências condicionais (C06/C02) continuam sem gravação automática (T7-I02).
- **Setas de percurso da T6 (T7-I05):** a ficha pede "duas setas de percurso com partida comum" sobre teclas reais. O cartão de teclas ganhou `from` (a tecla de partida) e o teclado desenha embaixo uma seta da partida até a chegada, no centro das teclas reais, do mesmo jeito para um ou dois semitons: só as teclas cobertas dizem a distância.
- **Ordem do título:** "Semitom ou tom?", do menor para o maior, para o título e os botões citarem as coisas na mesma ordem (regra "uma ordem só por tela").
- **Distratores corrigidos na geração:** no K1, um vizinho natural nunca soa igual a outra opção (Fá e Mi♯ juntos seriam duas respostas certas); no E4, nunca duas opções com a mesma altura (Sol♯ e Lá♭ juntos). Os dois casos têm teste.

### Situação de cada coisa

| Situação | O quê |
|---|---|
| Implementado | As 11 partes, 23 níveis, 58 famílias, 25 receitas, 23 cartões, `pitch_path` e o carimbo; integração com trilha, Treino livre (por etapa e por parte), Revisão, Desafio do dia, tarefas, relatórios, liberação, experimentação e rodada interrompida |
| Experimental, inativo | Piloto híbrido (24 rodadas), CP experimental, feedback enxuto, integração com o Laboratório de Escalas (T7-CON05) |
| Pendente de validação | V1–V5; calibração do som (550/180/450 ms) em celulares reais (V3); limiares das parciais na prática com alunos |
| Não autorizado para produção | A T7 inteira (fora de `AUTHORIZED_STAGES`) |

### Laboratório de Escalas

A ficha descreve uma integração preparatória (exploração opcional de passos, sinais, grafias e caminhos), mas o [documento do Laboratório](../../metodologia/LABORATORIO-DE-ESCALAS.md) diz "sem autorização de implementação/ativação" (T7-CON05). Nada do Laboratório foi construído (T7-I04). O que a T7 deixa pronto para ele são peças gerais: as funções de `accidentals.ts`, o teclado com caminho e o sinal impresso na pauta.

### Som: o que o app garante e o que não garante

- **Quem garante a escuta é o app, não a API.** A API não tem como provar que o som tocou; confia no app, como nas etapas anteriores.
- **Não há como anular uma questão já respondida.** O sistema não tem um mecanismo transversal de invalidação: uma questão que se mostre inválida depois de respondida (por exemplo, um par que não se distingue num alto-falante pequeno) continua contando como foi corrigida. Esta fase não construiu esse mecanismo. A ambiguidade é evitada na geração: sons de uma pergunta com a mesma duração e o mesmo timbre, partidas variadas, nenhuma pergunta de ouvido que dependa de grafia. Se a V3 mostrar que algum par não se distingue num alto-falante pequeno, a solução é mudar o estímulo, não penalizar o aluno.

## Banco de dados

Nenhuma migração. A T7 usa as tabelas e os valores de `evidence_modality` que já existiam. O sinal do P4 vai no JSON da resposta, como os outros campos de resposta. Nenhum dado de homologação ou produção foi tocado.

## Testes

- `packages/theory` (`accidentals.test.ts`): sinais e acidentes, distância em semitons, classes de distância, enarmonia (pretas e brancas, com troca de oitava do som: Si♯4 = Dó5, Dó♭4 = Si3), cromático e diatônico, grafias simples, altura efetiva no compasso (barra, oitava, ♮, ligadura) e caminho.
- `packages/games` (`t7-v2.test.ts`, lido contra o YAML): 11 partes, 23 níveis, objetivos, receitas, 58 famílias, jogos, variante `pitch_path` e origens da revisão; 300 rodadas por nível (10 perguntas, variedade, posições equilibradas, sem Sim/Não demais); projeção pública sem resposta; correção musical de cada grupo (D, T, A, E, P, K, M, C, L, Q); a competência gravada consta do objetivo; modalidade de cada família; sons com a mesma duração e sem nota de pista; distratores sem duas respostas certas. `variety.test.ts` cobre o Treino livre por parte da T7 (um teste por etapa). `goals.test.ts` cobre os objetivos da T7.
- API (`t7.e2e.test.ts`, 30 testes): produção fechada em todas as rotas; na homologação, quem termina a T6 recebe a T7.1 e a progressão anda (rodadas boas, carimbo uma vez, erros na Revisão); liberação, abertura para um aluno, tarefa e relatório; Treino livre por etapa sem mexer no progresso; Desafio do dia; experimentação de todos os níveis sem mandar resposta; rodada interrompida do Caminho das notas, que volta igual e grava cada resposta uma vez; evidência dos 23 níveis (objetivo, origem, competência e modalidade); P4 com outro sinal fica em ~.
- Front (`pitch-text.test.ts`): retorno do Caminho das notas (primeiro passo errado, propagação do erro, volta à mesma tecla).
- **Instabilidade antiga da T4** (`t4.spec.ts`, "Ache o erro"): falhava também na `main` com a máquina ocupada. Com o relógio de teste (0,05), as notas dos outros cartões esmaeciam por ~0,1 s, e o primeiro som da página ainda carrega o piano. O teste agora toca esse cartão em tempo real (2 s de esmaecimento) e espera o estado da tela com prazo para o carregamento; a verificação é a mesma, e nada mudou no app. Sob carga: 24/24.
- Navegador (`apps/web/e2e/t7.spec.ts`, em celular 412, celular 360×800 e computador): uma rodada toda certa em cada um dos 23 níveis, cabendo na tela; Caminho das notas com "Apagar" e "Pronto"; P4 com o sinal obrigatório; cartões da T7.9 (com som) e da T7.6 sem rolagem lateral.

## Pendências

- **Validação pedagógica V1–V5** ([protocolo](VALIDACAO-PEDAGOGICA.md)): nenhuma etapa feita. Nenhum especialista nem aluno avaliou a T7.
- **Calibração do som (parâmetros propostos):** 550/180/450 ms, testados só em computador. Conferir em celulares reais (V3).
- **Autorizar a T7 para produção:** acrescentar `T7` a `AUTHORIZED_STAGES` (`packages/games/src/trail/stages.ts`), só com autorização e depois das validações.
- **Piloto híbrido, CP experimental e Laboratório de Escalas:** fora desta fase, como manda a ficha.
