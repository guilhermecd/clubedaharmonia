# T5 · Implementação (fase 7)

Registro da implementação da T5 v2.0 (branch `feat/t5-figuras-e-pausas`). A fonte é a [FICHA](FICHA.md) e o [CONFIGURACAO.yaml](CONFIGURACAO.yaml) vigentes; nada pedagógico foi mudado para caber no código. **A T5 está em pré-visualização:** só o professor a experimenta (`PREVIEW_PARTS`); não abre para alunos, não entra em tarefa, liberação, Desafio do dia nem Treino livre.

## O que existe

| Parte | Níveis (objetivos) | Mecânicas |
|---|---|---|
| T5.1 O pulso | O01 | Ouça e responda |
| T5.2 As figuras e suas partes | O02, O03, O04 | Relâmpago, Ache o erro |
| T5.3 Quanto vale | O05, O06, O07 | Relâmpago, Ache o erro |
| T5.4 Dobro e metade | O08, O09 | Relâmpago, Pares |
| T5.5 As pausas | O10, O11 | Relâmpago, Pares, Ache o erro |
| T5.6 Complete os tempos | O12, O13, O14 | Complete os tempos (nova), Relâmpago |
| T5.7 Ouça o ritmo | O15, O16, O17 | Ouça e responda, Monte a sequência |
| T5.8 Revisão | O18, O19 (3 rodadas boas) | todas |

19 níveis, 19 objetivos, 34 famílias, 6 mecânicas e 19 cartões. No D11 são 28 rodadas boas no mínimo (uma por nível, duas no último nível de cada parte e três na O19); o piloto híbrido (20) fica só como dado, inativo.

### Famílias no código

Todas em `packages/games/src/rhythm/` (tabela `T5_FAMILIES` em `t5-v2.ts`, receitas em `T5_RECIPES`, iguais às do YAML; `t5-v2.test.ts` confere os dois).

| Famílias | Tipo de pergunta (`kind`) | Arquivo |
|---|---|---|
| PC, PI, PR, REG | `listen` (`t5CountBeats`, `t5WhichLasts`, `t5CompareLength`, `t5Regular`) | `t5-figures.ts` |
| FN, NF, FB, FG, HD, HL, FV, VF, VC | `rhythm` (Relâmpago) | `t5-figures.ts` |
| FE, HE, VE, RE | `rhythmSpot` (Ache o erro) | `t5-figures.ts`, `t5-proportions.ts` |
| EQ, DM, GC, RN, NR, RV, RC | `rhythm` | `t5-proportions.ts` |
| EP, RP | `rhythmPairs` (Pares) | `t5-proportions.ts` |
| FILL | `fill` (Complete os tempos) | `t5-fill.ts` |
| SUM, GAP | `rhythm` | `t5-fill.ts` |
| AI, AS, AL, LA | `listen` (`t5WhichFigure`, `t5WhichSound`, `t5WhichLine`, `t5SoundOfLine`) | `t5-listen.ts` |
| RS | `rhythmSequence` (Monte a sequência de ouvido) | `t5-listen.ts` |

Teoria em `packages/theory/src/rhythm.ts`: durações em semicolcheias (semibreve 16 … semicolcheia 1; a semínima vale 1 tempo), figuras, pausas, assinatura rítmica (`rhythmSignature`, só os eventos de som) e haste (`stemOf`).

### Som

80 BPM, 4 cliques de preparação neutros (ruído curto), sons em lá 4 (onda triangular) com 60 ms de respiro antes do próximo ataque. Toda janela tem a mesma duração dentro de uma pergunta, para a duração total nunca denunciar a resposta. A resposta só abre depois de ouvir até o fim com o som ligado (`mustHear`, `soundRequired`). Esperas pelo relógio do som (`soundMs`), como no resto do app. O teste confere que o ritmo ouvido é o escrito.

### Tela

Figuras desenhadas com VexFlow (`RhythmLine`, `rhythm-drawing.ts`): sem pauta, salvo as pausas de mínima e de semibreve, em cinco linhas sem clave; hastes na pauta com clave (`Staff` com `figure`). Uma tela por tipo em `apps/web/src/games/` (`RhythmView`, `RhythmSpotView`, `RhythmPairsView`, `FillView`, `RhythmSequenceView`); o Pares reaproveita o `PairsBoard` e as duas montagens reaproveitam o `useSequenceBoard` com banco reutilizável. Os cartões (`RhythmCardExample`) mostram, em cada parte, um cartão por nível: texto, exemplo resolvido, desenho e, nos de ouvido, o som.

## Decisões de implementação

1. **Cinco tipos de pergunta novos** (`rhythm`, `rhythmSpot`, `rhythmPairs`, `fill`, `rhythmSequence`) no contrato único de `packages/games/src/contracts/`, com DTOs, Swagger e cliente gerado. As de ouvido reaproveitam `listen`, com três tipos de opção novos (`beats`, `figure`, `rhythm`).
2. **Complete os tempos (FILL) corrige por soma, quantidade e pausas**, em qualquer ordem: ✓ tudo exato; ~ até 1 tempo de diferença, ou o total certo com as pausas erradas; ✗ o resto. Nada é secreto; depois da resposta aparece "um jeito certo" (`fillExample`).
3. **Monte a sequência de ouvido (RS) corrige pelo que soa** (`rhythmSignature`), não pela soma: ✓ o mesmo ritmo; ~ ao menos um lugar certo; ✗ nenhum. Os cartões não tocam antes do "Pronto"; depois, dá para ouvir o que se montou.
4. **Modalidade `constructive`** para as respostas montadas (FILL): é uma evidência diferente de escolher uma opção. Exige migração (veja Banco de dados).
5. **Variantes da O19 (A, B, C)** escolhidas pelas rodadas boas já feitas no nível (0 → A, 1 → B, 2 → C): cada uma das 3 rodadas finais é inédita. Na experimentação, o professor escolhe a variante na lista de níveis ("Nível 2 · variante B"; campo opcional `variant` em `POST …/trial-rounds`); ela só escolhe a receita, sem gravar rodada boa nem progresso. Nível sem variantes recusa o campo (400).
6. **FG e a ordem fixa dos nomes (T5-P06):** as opções são 4 das 5 figuras na ordem da mais longa para a mais curta, e a resposta é sempre colcheia ou semicolcheia (as figuras com bandeirola/barra). Para não haver pista: as duas estão sempre entre as opções (a figura longa que fica de fora varia), e a resposta alterna entre o 3º e o 4º lugar, com o lugar a mais trocando de rodada para rodada; as outras famílias compensam, e o equilíbrio por grupo de opções fica em ±1 em todos os níveis. **Exceção inevitável:** a resposta da FG nunca está no 1º nem no 2º lugar, porque a ordem dos nomes não pode mudar; quem só olha a posição fica com 50% entre as duas figuras que precisa distinguir.
7. **HE:** um cartão errado por questão, nunca na 3ª linha; sempre há um cartão certo na 3ª linha (haste para cima ou para baixo, as duas aceitas). O erro alterna entre direção e lado; erro de lado só em mínima e semínima, cuja haste é desenhada à mão do mesmo jeito nos cartões certos e no errado (a haste nativa do VexFlow, só nas figuras com bandeirola, denunciaria o errado). Testes: erros de direção para cima e para baixo, de lado com haste para cima e para baixo, as duas claves e os quatro desenhos de haste aparecem. Conferido também nas imagens de 24 questões (96 cartões).
8. **REG não tem preparação:** os próprios cliques são a pergunta; os outros itens de ouvido têm os 4 cliques. As duas opções têm o mesmo número de cliques, a mesma extensão, o mesmo timbre e o mesmo volume; só muda quando cada clique vem (teste).
9. **Disponibilidade por ambiente** ([arquitetura](../../arquitetura.md#etapas-abertas-por-ambiente)): a T5 está construída (`assetsReady: true`). Na homologação (`STAGE_AVAILABILITY=implemented`) funciona como a T1–T4 em todos os fluxos; em produção não está em `AUTHORIZED_STAGES` e fica "em breve". Isso substituiu a pré-visualização só para o professor (PRs #55 e #57). Aberta na homologação não é aprovação: V1–V5 continuam pendentes, o piloto híbrido inativo e a CP experimental não implementada.
10. O campo `status` do YAML passou a `implementada-aberta-em-homologacao-nao-autorizada-em-producao-validacao-v1-v5-pendente`; `active: false` e o piloto híbrido (`deployed: false`) continuam como estavam. Receitas, objetivos e decisões não mudaram.
11. **Respiro entre notas:** uma nota perde 60 ms no fim só quando outra nota vem logo depois, e nunca mais que 1/4 do valor (a semicolcheia fica com 3/4, 141 ms). Nota isolada, antes de pausa ou no fim mantém o valor inteiro, então a duração pedida de ouvido é a escrita; os ataques ficam sempre no tempo exato. Janelas: 4 cliques, a mesma janela para todos os sons de uma família (passa do ritmo mais longo em pelo menos um tempo), pausas em silêncio e respostas bloqueadas até ouvir o som inteiro (`soundRequired` e `mustHear` em PC, PI, PR, REG, AI, AS, AL, LA e RS), todos com teste.

## Banco de dados

Uma migração: `apps/api/prisma/migrations/20261221120000_answer_modality_constructive` acrescenta `constructive` ao enum `evidence_modality`. Só acrescenta um valor; respostas antigas não mudam.

- **Ensaio:** aplicada no banco de testes local (`clube_test`, pela preparação dos testes da API) e num banco descartável, onde também se ensaiou a reversão. **Não executada em homologação nem produção.**
- **Reversão:** o Postgres não apaga valor de enum; o tipo é recriado sem `constructive`. O SQL pronto está em [`docs/implementacao-v2/reversao/20261221130000_answer_modality_without_constructive/`](../../implementacao-v2/reversao/20261221130000_answer_modality_without_constructive/migration.sql): copiar para `apps/api/prisma/migrations/` só na branch de reversão, junto com o código sem a T5. Se houver respostas com `constructive`, ele para sem mudar nada (decidir antes o que fazer com elas). Ensaiado em 21/12/2026: com uma resposta construtiva, recusou; sem ela, o tipo voltou a `visual, auditory, conceptual` e as outras respostas ficaram.

## Testes

- `packages/theory`: durações, figuras, assinatura e hastes.
- `packages/games` (`t5-v2.test.ts`): partes, jogos, receitas, competências, 34 famílias, variantes e totais de rodadas iguais ao YAML; catálogos e bancos; 400 rodadas por nível (regras da rodada, repetição, equilíbrio de posições); correção musical de cada pergunta; som igual ao escrito; pré-visualização. Contratos: todos os níveis da T5 passam pela projeção pública e pela leitura validada.
- `t5-v2.test.ts` também confere: FG sem pista de posição; variedade da HE; REG controlado; respiro do som; e o FILL em todas as respostas possíveis de todos os pedidos (✓, ~ com soma exata e composição errada, ~ até 1 tempo, ✗ acima disso) contra a regra da ficha, com todas as soluções válidas aceitas em qualquer ordem.
- API (`t5.e2e.test.ts`): rotas fechadas para aluno e turma, experimentação dos 19 níveis, evidência e modalidade de cada resposta, correção do FILL, variantes A/B/C da O19 pelo fluxo do aluno e pela experimentação do professor (sem progresso gravado).
- Navegador (`apps/web/e2e/t5.spec.ts`, celular 412, 360×800 e computador): uma rodada toda certa por parte (cabe na tela), erro no Complete os tempos (~ e "um jeito certo") e no Monte o ritmo, cartões da T5.7.

## Pendências

- **Validação pedagógica V1–V5** ([protocolo](VALIDACAO-PEDAGOGICA.md)): nenhuma feita. A T5 não abre para alunos antes da V1 e da V2.
- **CP experimental:** não implementada (nem como bloqueio, nem como diagnóstico); fica para depois da validação.
- **Calibração do som:** 80 BPM, respiro, envelope e volume do clique foram escolhidos e testados só em computador; falta conferir em celulares reais (latência, alto-falante pequeno, se a semicolcheia com 141 ms soa clara), como pede a V3.
- **Tamanho das figuras:** nas montagens (T5.6 e T5.7), lugares e cartões do banco passaram a 80 px e as peças a 72 px (eram 56 e 52); cabem 6 lugares em 360 px. Nos Pares e nas opções escritas de ouvido continuam em 52 px. Observar a leitura na V3.
- **Abrir a T5 em produção:** acrescentar `T5` a `AUTHORIZED_STAGES` (`packages/games/src/trail/stages.ts`), só com autorização e depois das validações.

## Preparação da T6

Nada da T6 foi implementado. O que ela vai reaproveitar: as durações e a assinatura rítmica de `packages/theory/src/rhythm.ts`, o desenho de figuras (`RhythmLine`, que hoje não desenha barras de compasso de propósito), o som com preparação (`rhythmSound`) e a mecânica Complete os tempos, que na T6 passa a completar compassos. A pausa de semibreve como compasso inteiro é uso novo da T6 ([transição](TRANSICAO-T6.md)).
