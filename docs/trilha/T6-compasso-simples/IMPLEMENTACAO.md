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

Todas em `packages/games/src/rhythm/`. A tabela `T6_FAMILIES` fica em `t6-v2.ts`; as receitas vêm do YAML (`trail/generated/t6.ts`, gerado por `pnpm sheets`).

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
- **Carimbo:** o símbolo da T6 é a fórmula 3/4, com os glifos da Bravura (desde a Fase 9.2, no catálogo de figurinhas, `apps/web/src/components/atoms/stickers/catalog.ts`).

## Decisões de implementação

1. **Um tipo de pergunta novo, `meter`** (Relâmpago e Ache o erro), no contrato único de `packages/games/src/contracts/`, com DTOs, Swagger, cliente gerado, leitura validada (zod) e projeção pública (`correctIndex` é secreto). O resto reaproveita o que existia: `listen` com 4 tipos de opção novos (`number`, `meter`, `pulses`, `score`), `fill` com `time`, `prefix` e `dotted`, e `rhythmSequence` com `time` e `partialMinimum`. Nenhuma mecânica nova.
2. **Monte o compasso (M1, P5) corrige por soma e composição**, como o Complete os tempos da T5: ✓ quando a soma e a composição pedida (pausas e pontuadas) estão exatas; ~ quando falta ou sobra até 1 tempo, ou a soma está certa com outra composição; ✗ no resto. Uma soma certa nunca basta sem a composição pedida: na T6.7, a figura sem ponto no lugar da pontuada fica em ~, nunca ✓ (teste de API). O comprimento a completar não aparece na tela; o aluno lê a fórmula e o começo escrito.
3. **O6 corrige pelo que soa** (`meterSignature`): ✓ o mesmo ritmo; ~ pelo menos metade dos lugares certos, arredondada para cima (`partialMinimum`); ✗ o resto.
4. **Modalidade** de cada família conforme os `familyContracts` do YAML: auditiva em A1, A2, A4, A5, L2, L5, P4 e O1–O6 (O6 conta como auditiva, A+P); construtiva em M1, P5 e E4; visual no resto. Usa os valores de `evidence_modality` que já existiam: **nenhuma migração**.
5. **Variantes da T6.9.N2 (A, B, C)** escolhidas como na T5: pelas rodadas boas já feitas no nível. A rodada final exige 2/4, 3/4 e 4/4 (`requireAllThreeMetersInFinal`), exatamente 2 itens de ouvido e pelo menos 3 jogos.
6. **Ordem fixa das opções:** nas opções de duração, da mais longa para a mais curta; em E6, P1 e P2, a ordem que a ficha manda. Nessas três famílias o equilíbrio de posições não se aplica (está registrado no teste). As outras famílias com 4 opções sorteiam a posição da resposta (`positions`), e o teste confere a distribuição em 300 rodadas por nível.
7. **Disponibilidade por ambiente** ([arquitetura](../../arquitetura.md#etapas-abertas-por-ambiente)): a T6 está construída (`STAGES`). Na homologação (`STAGE_AVAILABILITY=implemented`), funciona como as outras etapas em todos os fluxos (trilha, liberação pelo professor, tarefas, relatórios, Treino livre por etapa e por parte, Revisão, Desafio do dia, experimentação, rodada interrompida). Em produção, não está em `AUTHORIZED_STAGES` e aparece como "em breve". Não há flag própria da T6.
8. O campo `status` do YAML passou a `implementada-aberta-em-homologacao-nao-autorizada-em-producao-validacao-v1-v5-pendente`. `active: false`, o piloto híbrido inativo, receitas, objetivos e decisões continuam como estavam.

### Divergências e escolhas registradas

- **Evidência da F5 (T6-I01):** a ficha diz "F1–F5 C14.c", e o objetivo da F5 (`relacionar_compasso_e_subdivisao`) não lista C14.e; só o quadro de evidências dizia C14.c/e. A F5 grava só `C14.c`. YAML, quadro de evidências e código foram harmonizados; C14.e fica como possibilidade pendente de avaliação pedagógica, sem registro.
- **Melodia da T6.8.N2 (T6-I02):** a ficha permite uma pequena melodia original sobre o pulso, sem exigi-la. A implementação usa percussão (o clique e a nota lá 4), o que cumpre a ficha. Estímulos melódicos podem entrar depois da V3.
- **Treino livre por parte:** a pergunta a mais das partes de 3 níveis (T6.3, T6.4, T6.8: 4 · 3 · 3) ia sempre para o N1. Agora muda de nível com a semente (`drawMixedRound`, regra transversal, vale para todas as etapas e para o Treino livre de várias partes); `variety.test.ts` confere que cada nível recebe a pergunta a mais em alguma rodada.

### Situação de cada coisa

| Situação | O quê |
|---|---|
| Implementado | As 9 partes, 20 níveis, 46 famílias, 22 receitas, 20 cartões e o carimbo; integração com trilha, Treino livre (por etapa e por parte), Revisão, Desafio do dia, tarefas, relatórios, liberação, experimentação e rodada interrompida |
| Opcional, não implementado | Melodia na T6.8.N2 (T6-I02) |
| Experimental, inativo | Piloto híbrido (21 rodadas), CP experimental, feedback enxuto, Laboratório de Ritmo |
| Pendente de validação | V1–V5; calibração do som em celulares reais; C14.e na F5 (T6-I01) |
| Não autorizado para produção | A T6 inteira (fora de `AUTHORIZED_STAGES`) |

### Som: o que o app garante e o que não garante

Conferido no código e nos testes:
- **Duração e marcas:** os sons comparados de uma pergunta terminam no mesmo instante; os estímulos métricos têm 2 cliques de preparação, 12 pulsos e a marca final no mesmo lugar em 2/4, 3/4 e 4/4, e só a força dos pulsos muda (`t6-v2.test.ts`).
- **Timbre:** o timbre do pulso (`tick` ou `wood`) se alterna por pergunta (`timbreOf`), sem relação com o compasso; numa comparação, os dois sons têm o mesmo timbre. Na T6.8 (O1 e O2), cada compasso tem o seu rodízio de timbre e a repetição do mesmo compasso na mesma família leva o outro timbre (`timbreOfMeter`, T6-CS1): as 10 questões saem distintas e cada compasso é ouvido nos dois timbres em toda rodada.
- **Ouvir até o fim:** as respostas só abrem depois de cada som tocar inteiro com o som do app ligado (`useHeardSounds`, o mesmo da T1 à T5). Som interrompido não conta como ouvido; com o som desligado as respostas ficam fechadas e nada é gravado; falha ao tocar pede para ouvir de novo e não vira erro. Ouvir de novo é livre.

Limitações:
- **Quem garante a escuta é o app, não a API.** A API não tem como provar que o som tocou; confia no app, como nas etapas anteriores.
- **Não há como anular uma questão já respondida.** A ambiguidade é evitada na geração: os ritmos em compasso sempre trazem a fórmula, e onde 2/4 e 4/4 são alternativas de ouvido (A4 e A5 da T6.2.N2, O1–O3 da T6.8.N2, O1 da revisão A) o 4/4 se distingue pelo meio-forte (0,7 contra 1 no 3º pulso). O app não mede se o aparelho reproduz essa diferença e não tem botão para marcar uma questão como inválida. Se a V3 mostrar que o meio-forte não se distingue em celular, a solução é mudar o estímulo, não penalizar o aluno.

## Banco de dados

Nenhuma migração. A T6 usa as tabelas e os valores de `evidence_modality` que já existiam (incluindo `constructive`, da T5). Nenhum dado de homologação ou produção foi tocado.

## Testes

- `packages/theory` (`meter.test.ts`): fórmulas, unidades, soma exata, divisão em compassos, barras, acentos, ligadura, ponto e barras de colcheia.
- `packages/games` (`t6-v2.test.ts`, lido contra o YAML): 9 partes, 20 níveis, objetivos e receitas, 46 famílias e 5 jogos; os 34 pedidos do Monte o compasso; revisões e variantes; disponibilidade por ambiente; competências e modalidade de cada família; 300 rodadas por nível (10 perguntas, sem Sim/Não, no máximo 3 do mesmo tipo seguidas, 3 ou 4 famílias, posições equilibradas); projeção pública sem resposta; correção musical de cada grupo (B, F, M, E, L, P, O); estímulo métrico (2 cliques, 12 pulsos, acentos, marca final); sons da mesma pergunta com a mesma duração; ligadura como um som só. `variety.test.ts` cobre o Treino livre por parte da T6 (um teste por etapa, para o tempo de cada etapa nova não estourar o limite de um teste só).
- API (`t6.e2e.test.ts`, 27 testes): produção fechada em todas as rotas; na homologação, quem termina a T5 recebe a T6.1 e a progressão anda (rodadas boas, carimbo uma vez, erros na Revisão); liberação, abertura para um aluno, tarefa e relatório; Treino livre por etapa e por parte; Desafio do dia; experimentação de todos os níveis sem gravar nada; rodada interrompida do Monte o compasso, que volta igual e grava cada resposta uma vez; correção da P5.
- Navegador (`apps/web/e2e/t6.spec.ts`, em celular 412, celular 360×800 e computador): uma rodada toda certa por parte, cabendo na tela; Monte o compasso com fórmula e erro; E4 com "Pronto"; cartões da T6.8 sem rolagem lateral.

## Pendências

- **Validação pedagógica V1–V5** ([protocolo](VALIDACAO-PEDAGOGICA.md)): nenhuma etapa feita. Nenhum especialista nem aluno avaliou a T6.
- **Versão candidata:** a especificação ainda é a 2.1 candidata (`consolidacao_candidata_validacao_pendente`). Se a ficha mudar na validação, o código e `t6-v2.test.ts` mudam junto.
- **Calibração do som (parâmetros provisórios):** 80 BPM, acentos de 0,4, 0,7 e 1, timbres e marca final foram testados só em computador. Conferir em celulares reais, antes de abrir a T6 em produção (V3), se o meio-forte se distingue do forte num alto-falante pequeno ("acento secundário claramente mais fraco que o principal", ficha); se não se distinguir, o item é inválido, e não um erro do aluno (veja as limitações do som).
- **C14.e na F5** (T6-I01): decisão pedagógica.
- **T6.8 N1 entre rodadas** (T6-CS1): as 10 questões da rodada agora são distintas, mas o nível tem 12 possíveis, então duas rodadas seguidas compartilham ao menos 8 (80% medidos). Baixar isso exige variar timbre ou andamento ([análise](../../auditorias/repetitividade/DECISOES-PEDAGOGICAS.md#51-t68-n1-manter-variar-o-andamento-ou-variar-o-timbre)): decisão pedagógica, com medição na V3.
- **Autorizar a T6 para produção:** acrescentar `T6` a `AUTHORIZED_STAGES` (`packages/games/src/trail/stages.ts`), só com autorização e depois das validações.
- **Piloto híbrido, CP experimental e Laboratório de Ritmo:** fora desta fase, como manda a ficha.
