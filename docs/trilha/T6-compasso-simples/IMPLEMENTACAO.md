# T6 · Implementação (fase 8)

Registro da implementação da T6 (branch `feat/t6-compasso-simples`). A fonte é a [FICHA](FICHA.md) e o [CONFIGURACAO.yaml](CONFIGURACAO.yaml) desta pasta, na versão **2.1 candidata**, a especificação vigente na `main`. Nada pedagógico foi mudado para caber no código. Implementada não quer dizer aprovada: V1–V5 continuam pendentes ([protocolo](VALIDACAO-PEDAGOGICA.md)).

## O que existe

| Parte | Níveis (objetivos) | Mecânicas |
|---|---|---|
| T6.1 O compasso e as barras | identificar_barras_e_contar_compassos | Relâmpago |
| T6.2 Tempo forte e tempos fracos | localizar_acento, interpretar_agrupamento | Ouça e responda, Relâmpago |
| T6.3 Fórmula e unidades | interpretar_formula, relacionar_compasso_e_subdivisao, generalizar_unidades_compasso_simples | Relâmpago |
| T6.4 Monte o compasso | completar_inteiros, completar_meios_tempos, completar_com_pausas | Monte o compasso, Relâmpago |
| T6.5 O compasso está correto? | identificar_e_quantificar_erro_de_duracao, organizar_grafia_metrica | Ache o erro, Relâmpago, Monte o compasso (E4) |
| T6.6 Ligadura de prolongamento | somar_e_ouvir_ligadura, interpretar_ligadura_entre_compassos | Relâmpago, Ache o erro, Ouça e responda |
| T6.7 Ponto de aumento | determinar_valor_pontuado, aplicar_ponto_no_compasso | Relâmpago, Ouça e responda, Monte o compasso |
| T6.8 Ouça e reconstrua | distinguir_binario_ternario, distinguir_binario_ternario_quaternario, reconstruir_ritmo_em_metrica | Ouça e responda, Monte a sequência |
| T6.9 Revisão | integrar_compasso, transferir_conhecimentos_da_etapa (3 rodadas boas, variantes A, B e C) | todas |

9 partes, 20 níveis e objetivos, 46 famílias, 22 receitas, 5 jogos e 20 cartões. No D11 são 30 rodadas boas no mínimo. O piloto híbrido (21) fica só como dado, inativo.

### Famílias no código

Todas em `packages/games/src/rhythm/`. A tabela `T6_FAMILIES` e as receitas `T6_RECIPES` ficam em `t6-v2.ts`, iguais às do YAML, e `t6-v2.test.ts` confere os dois.

| Famílias | Tipo de pergunta (`kind`) | Arquivo |
|---|---|---|
| B1–B3, A3, A6 | `meter` (Relâmpago: barras, compassos, tempo forte) | `t6-bars.ts` |
| A1, A2, A4, A5 | `listen` (`t6LoudestBeat`, `t6Louder`/`t6Softer`, `t6AccentEvery`, `t6WhichDiagram`) | `t6-bars.ts` |
| F1–F9 | `meter` (fórmula, unidade de tempo e de compasso, C e C cortado) | `t6-formula.ts` |
| M1 | `fill` com fórmula e começo fixo (Monte o compasso) | `t6-measure.ts` |
| M2, M3, E2, E3, E5, E6 | `meter` | `t6-measure.ts` |
| E1 | `meter` com `spot` (Ache o erro) | `t6-measure.ts` |
| E4 | `meter` com `confirm` (escolher o lugar da barra e confirmar com "Pronto") | `t6-measure.ts` |
| L1, L4, P1–P3, P6, P7 | `meter` | `t6-ties.ts` |
| L3, L6 | `meter` com `spot` | `t6-ties.ts` |
| L2, L5, P4 | `listen` (`t6TiedSound`, `t6TwoAttacks`, `t6NoReattack`, `t6NoAttackAtBar`, `t6DottedSound`) | `t6-ties.ts` |
| P5 | `fill` com figura pontuada | `t6-ties.ts` |
| O1–O5 | `listen` (`t6CountingBy`, `t6WhichMeter`, `t6WhichDiagram`, `t6SilentBeat`, `t6WhichNotation`) | `t6-listen.ts` |
| O6 | `rhythmSequence` com fórmula (Monte a sequência de ouvido) | `t6-listen.ts` |

Teoria em `packages/theory/src/meter.ts`: fórmula (`TimeSignature`, numerador 2/3/4 e denominador 2/4/8), unidade de tempo e de compasso, acentos (forte, meio-forte e fraco), soma exata em semicolcheias, divisão em compassos, lugar das barras, barras de colcheia por tempo (`beatBeams`), ligadura (um som só, `meterEvents`) e assinatura sonora (`meterSignature`). O ponto de aumento (`dotted`, `dottedUnits`) ficou em `rhythm.ts`, ao lado das durações da T5.

### Som

São 80 BPM, com 2 cliques neutros de preparação, os pulsos com os acentos da ficha (2/4 = 1 e 0,4; 3/4 = 1, 0,4 e 0,4; 4/4 = 1, 0,4, 0,7 e 0,4) e uma marca final neutra um tempo depois do último compasso (`meter-sounds.ts`). Os estímulos métricos têm 12 pulsos, então 2/4, 3/4 e 4/4 duram o mesmo e só a força distingue o agrupamento. Nos ritmos em compassos (L5, O4–O6), o pulso continua, com os acentos, por baixo das notas; a ligadura é um som só (sem novo ataque), e a pausa é silêncio com o pulso seguindo. Todos os sons de uma pergunta duram o mesmo. A resposta só abre depois de ouvir até o fim com o som ligado (`soundRequired`, `mustHear`). Como na T5, as esperas passam pelo relógio do som (`soundMs`).

### Tela

- **`MeterScoreView`** (`meter-drawing.ts`, VexFlow): pauta de sol ou linha rítmica (cinco linhas quando uma pausa de semibreve ou de mínima precisa delas), fórmula em números, C ou C cortado, barras simples e final, ponto, ligadura, barras de colcheia por tempo, "?" da figura que falta, contorno do par ligado, contorno da barra perguntada, lugares numerados (E4) e pausa de compasso inteiro no meio do compasso. O que a pergunta aponta é marcado em volta, nunca pelo tamanho ou pela cor das notas.
- **`PulseDiagramView`**: o forte é um círculo grande cheio, o meio-forte um círculo meio cheio e o fraco um círculo pequeno vazio. O peso aparece pelo tamanho e pelo símbolo, nunca só pela cor. Quando há lugares numerados (B3), todas as marcas ficam à mesma distância, porque um intervalo maior denunciaria a resposta.
- **`MeterView`**: uma tela para o Relâmpago e o Ache o erro da T6, com as opções desenhadas todas do mesmo jeito. Cartões longos e fileiras de pulsos ficam um embaixo do outro, na largura da tela.
- Telas que já existiam ganharam o que a T6 precisa: `FillView` (fórmula, começo fixo, figuras pontuadas, "um jeito certo" escrito no compasso), `RhythmSequenceView` (fórmula, cartões de colcheia e de pausa de colcheia, "~" da O6), `ListenView` e `ListenOption` (opções de número, fórmula, pulsos e compasso escrito, e o compasso perguntado acima do som).
- **Cartões** (`MeterCardExample`): um por nível, com texto curto, exemplo resolvido, desenho e, nos de ouvido, o som.
- **Carimbo:** o símbolo da T6 é a fórmula 3/4, com os glifos da Bravura (`stamp-symbols.ts`).

## Decisões de implementação

1. **Um tipo de pergunta novo, `meter`** (Relâmpago e Ache o erro), no contrato único de `packages/games/src/contracts/`, com DTOs, Swagger, cliente gerado, leitura validada (zod) e projeção pública (`correctIndex` é secreto). O resto reaproveita o que existia: `listen` com 4 tipos de opção novos (`number`, `meter`, `pulses`, `score`), `fill` com `time`, `prefix` e `dotted`, e `rhythmSequence` com `time` e `partialMinimum`. Nenhuma mecânica nova.
2. **Monte o compasso (M1, P5) corrige por soma e composição**, como o Complete os tempos da T5: ✓ quando a soma e a composição pedida (pausas e pontuadas) estão exatas; ~ quando falta ou sobra até 1 tempo, ou a soma está certa com outra composição; ✗ no resto. Uma soma certa nunca basta sem a composição pedida: na T6.7, a figura sem ponto no lugar da pontuada fica em ~, nunca ✓ (teste de API). O comprimento a completar não aparece na tela; o aluno lê a fórmula e o começo escrito.
3. **O6 corrige pelo que soa** (`meterSignature`): ✓ o mesmo ritmo; ~ pelo menos metade dos lugares certos, arredondada para cima (`partialMinimum`); ✗ o resto.
4. **Modalidade** de cada família conforme os `familyContracts` do YAML: auditiva em A1, A2, A4, A5, L2, L5, P4 e O1–O6 (O6 conta como auditiva, A+P); construtiva em M1, P5 e E4; visual no resto. Usa os valores de `evidence_modality` que já existiam: **nenhuma migração**.
5. **Variantes da T6.9.N2 (A, B, C)** escolhidas como na T5: pelas rodadas boas já feitas no nível. A rodada final exige 2/4, 3/4 e 4/4 (`requireAllThreeMetersInFinal`), exatamente 2 itens de ouvido e pelo menos 3 jogos.
6. **Ordem fixa das opções:** nas opções de duração, da mais longa para a mais curta; em E6, P1 e P2, a ordem que a ficha manda. Nessas três famílias o equilíbrio de posições não se aplica (está registrado no teste). As outras famílias com 4 opções sorteiam a posição da resposta (`positions`), e o teste confere a distribuição em 300 rodadas por nível.
7. **Disponibilidade por ambiente** ([arquitetura](../../arquitetura.md#etapas-abertas-por-ambiente)): a T6 está construída (`STAGES`). Na homologação (`STAGE_AVAILABILITY=implemented`), funciona como as outras etapas em todos os fluxos (trilha, liberação pelo professor, tarefas, relatórios, Treino livre por etapa e por parte, Revisão, Desafio do dia, experimentação, rodada interrompida). Em produção, não está em `AUTHORIZED_STAGES` e aparece como "em breve". Não há flag própria da T6.
8. O campo `status` do YAML passou a `implementada-aberta-em-homologacao-nao-autorizada-em-producao-validacao-v1-v5-pendente`. `active: false`, o piloto híbrido inativo, receitas, objetivos e decisões continuam como estavam.

### Divergências da especificação

- **Evidência da F5:** a família F5 pode evidenciar `C14.c/e` (`familyContracts`), e o objetivo dela (interpretar_formula) lista `C14.c`. A F5 grava só `C14.c`, a interseção dos dois, para nunca registrar uma competência que o objetivo não prevê. **Pendência:** confirmar com quem mantém a ficha se `C14.e` deve entrar no objetivo.
- **Melodia da T6.8.N2:** a ficha cita uma opção com melodia; a implementação usa só percussão (o clique e a nota lá 4), que é o que a receita pede. A melodia fica para depois da V3, se os professores pedirem.

## Banco de dados

Nenhuma migração. A T6 usa as tabelas e os valores de `evidence_modality` que já existiam (incluindo `constructive`, da T5). Nenhum dado de homologação ou produção foi tocado.

## Testes

- `packages/theory` (`meter.test.ts`): fórmulas, unidades, soma exata, divisão em compassos, barras, acentos, ligadura, ponto e barras de colcheia.
- `packages/games` (`t6-v2.test.ts`, lido contra o YAML): 9 partes, 20 níveis, objetivos e receitas, 46 famílias e 5 jogos; os 34 pedidos do Monte o compasso; revisões e variantes; disponibilidade por ambiente; competências e modalidade de cada família; 300 rodadas por nível (10 perguntas, sem Sim/Não, no máximo 3 do mesmo tipo seguidas, 3 ou 4 famílias, posições equilibradas); projeção pública sem resposta; correção musical de cada grupo (B, F, M, E, L, P, O); estímulo métrico (2 cliques, 12 pulsos, acentos, marca final); sons da mesma pergunta com a mesma duração; ligadura como um som só. `variety.test.ts` cobre o Treino livre por parte da T6.
- API (`t6.e2e.test.ts`, 27 testes): produção fechada em todas as rotas; na homologação, quem termina a T5 recebe a T6.1 e a progressão anda (rodadas boas, carimbo uma vez, erros na Revisão); liberação, abertura para um aluno, tarefa e relatório; Treino livre por etapa e por parte; Desafio do dia; experimentação de todos os níveis sem gravar nada; rodada interrompida do Monte o compasso, que volta igual e grava cada resposta uma vez; correção da P5.
- Navegador (`apps/web/e2e/t6.spec.ts`, em celular 412, celular 360×800 e computador): uma rodada toda certa por parte, cabendo na tela; Monte o compasso com fórmula e erro; E4 com "Pronto"; cartões da T6.8 sem rolagem lateral.

## Pendências

- **Validação pedagógica V1–V5** ([protocolo](VALIDACAO-PEDAGOGICA.md)): nenhuma etapa feita. Nenhum especialista nem aluno avaliou a T6.
- **Versão candidata:** a especificação ainda é a 2.1 candidata (`consolidacao_candidata_validacao_pendente`). Se a ficha mudar na validação, o código e `t6-v2.test.ts` mudam junto.
- **Calibração do som:** 80 BPM, acentos de 0,4, 0,7 e 1, timbres e marca final foram testados só em computador. Falta conferir em celulares reais (se o meio-forte se distingue do forte num alto-falante pequeno), como pede a V3.
- **Ambiguidade 2/4 × 4/4:** 2/4 e 4/4 só aparecem juntos no N2 da T6.8, em que o 4/4 se distingue pelo meio-forte (0,7 no 3º tempo, contra 1 no 2/4). Conferir na V3 se a diferença é audível em celular; se não for, o item é inválido, e não um erro do aluno.
- **Evidência da F5** (veja Divergências).
- **Abrir a T6 em produção:** acrescentar `T6` a `AUTHORIZED_STAGES` (`packages/games/src/trail/stages.ts`), só com autorização e depois das validações.
- **Piloto híbrido, CP experimental e Laboratório de Ritmo:** fora desta fase, como manda a ficha.
