# Plano técnico recomendado: diversidade das questões

Auditoria de repetitividade, 2ª versão (28/12/2026). **Situação:** Frente A integrada (Fase 11.1, PR #82, [comparativo](COMPARATIVO-FASE-11-1.md)); Frente B integrada (Fase 11.2, PR #83, [comparativo](COMPARATIVO-FASE-11-2.md)); Frente C decidida, integrada e encerrada na Fase 11.3, PR #84 ([decisões](DECISOES-PEDAGOGICAS.md), [comparativo](COMPARATIVO-FASE-11-3.md)). O texto abaixo é a proposta como foi aprovada; o que a implementação mudou está nos comparativos. Os números vêm de um protótipo fora do produto (`scripts/proto.ts`): uma cópia de `drawLevel` que, sem as mudanças, gera rodadas **idênticas** ao motor real (conferido em 930 rodadas de todas as unidades). Cada política foi sorteada em 186 unidades × 300 rodadas = 55.800 rodadas, sem nenhuma rodada impossível.

O plano preserva a metodologia, os objetivos, as receitas atuais (salvo as decisões da frente C), a correção e a progressão D11/D17. Também não exige migração.

## Resultado em uma tabela

Médias por unidade (186). "Na rodada" = % das 10 questões que repetem outra da mesma rodada (assinatura K3 revisada). "Anterior" e "3 anteriores" = % das 10 que já estavam na rodada anterior ou nas 3 anteriores. Os pisos são o mínimo inevitável com as receitas atuais.

| Política | Na rodada | Unidades ≥ 10% | Anterior (mediana) | Unidades ≥ 50% | 3 anteriores (mediana) | Sorteios de família por rodada (média · p95 · máx.) | Tempo de sorteio (média · p95 · máx.) |
|---|---|---|---|---|---|---|---|
| Hoje | 2,75 | 22 | 20,9 (12,2) | 23 | 34,0 (27,7) | 10,8 · 14 · 30 | 0,6 · 2,5 · 7 ms |
| **A** | **0,71** | **7** | 22,1 (12,2) | 26 | 34,7 (27,8) | 11,7 · 18 · 30 | 1,2 · 3,0 · 9 ms |
| A sem A3 + B (última rodada) | 1,00 | 10 | 12,3 (0,9) | 14 | 32,5 (23,1) | 21 · 52 · 86 | 1,6 · 5,5 · 8 ms |
| A sem A3 + B (3 últimas) | 0,99 | 10 | 12,3 (0,8) | 14 | 25,4 (10,0) | 31 · 71 · 111 | 2,2 · 6,9 · 19 ms |
| **A + B (3 últimas)** | **0,70** | **7** | **12,6 (0,9)** | **14** | **25,5 (10,3)** | 31 · 71 · 111 | 2,2 · 6,7 · 19 ms |
| piso teórico | 0,43 | 7 | 9,5 | 13 | — | — | — |

Referência de ruído: o motor atual com outras sementes dá 2,76 / 20,8 / 34,0. As diferenças acima são reais, não variação da amostra.

## Frente A: diversidade dentro da rodada

Problema (comprovado): repetições evitáveis em 154 famílias. O `pickVaried` só impede a mesma chave 3 vezes seguidas, e a regra "mesma resposta no máximo 3 seguidas" compara índices de cartões nas sequências e nos Pares.

**A1. Uma assinatura musical única, em `packages/games`.** Uma função pura `musicalSignature(question)`: valores no lugar de índices (cartões, banco, sons, pares), coleções de escolha sem ordem, sem metadados. Mantém o estímulo, a resposta, a janela do teclado e os sons comparados ("Som 1", "nota 1"); só tira os distratores quando a questão tem estímulo próprio. É a K3 revisada da auditoria, que serve de protótipo e de casos de teste. Fica junto do contrato das perguntas (`contracts/`) e é coberta por testes de exemplos iguais e diferentes de cada mecânica.

**A2. `rightAnswerKey` por valor** nas oito formas indexadas (`scaleSequence`, `pathSequence`, `soundSequence`, `rhythmSequence` e os quatro Pares). As regras que já existem (`longestRun ≤ 3`, e `≤ 2` na T6) passam a enxergar sequências e pares. Sem isso, 100% das construções idênticas da T8.1 N2 passam pela regra.

**A3. Sem reposição onde o espaço é enumerável: posições.** Em 20 famílias, a posição da resposta certa decide o estímulo, porque as opções ficam sempre na mesma ordem (FN, NF, FV, VF, RN, NR, AI, NM da T3.3, ES, A3, P2, F6, EM02; lista em `dados/estimulo-por-posicao.csv`). Nelas, a repetição vem do balanceamento de posições, que é calculado junto com as outras famílias de mesmo número de opções. A correção é usar o gancho que já existe (`Family.positions`, como `distinctOfFour` da T6) para sortear cada posição uma vez antes de repetir. Isso é sorteio sem reposição de verdade, sem nenhuma tentativa extra. Sozinho, leva a T5.2 N1 de 18% para 0.

**A4. Preferência por questão inédita na rodada, com candidatas por lugar.** Para as demais famílias, o motor sorteia até 8 candidatas para cada lugar e fica com a primeira que não repete a rodada (ou a de menor custo). Cada candidata parte de uma **cópia do estado de sorteio** (`DrawState`), e o motor fica com o estado da escolhida.

- **Por que a cópia é obrigatória (achado do protótipo):** algumas famílias já fazem sorteio sem reposição próprio pelo `state.used` (por exemplo, M2 da T6.4). Sem a cópia, as candidatas extras esgotam esse registro e a família lança erro: 270 de 300 rodadas falharam na T6.4 N1 antes da correção.
- **Por que não sorteio sem reposição em tudo:** os geradores são procedurais e não têm lista do banco. Enumerar o banco exigiria reescrever cerca de 400 famílias.
- **Por que não rejeitar a rodada inteira:** o laço de 300 tentativas já existe, mas uma rodada com 10 questões precisa acertar todas ao mesmo tempo. A rejeição por lugar resolve localmente e mantém as tentativas de rodada em 1,08 por rodada, igual a hoje.
- **Custo medido:** 10,8 → 11,7 sorteios de família por rodada; 0,6 → 1,2 ms; nenhuma rodada impossível.
- **Distribuição preservada:** a distância entre a distribuição de família × conteúdo de hoje e a da frente A é de 0,8% em média (máximo 7%), contra 7,2% do ruído de amostra. A frente A não desequilibra as receitas, as escalas nem as posições.

**Onde A não resolve:** nas 7 unidades com cota maior que o banco (frente C) e onde 8 candidatas não acham a última inédita (T6.8 N1 fica em 7%).

**Risco e mitigação.** Uma família pode ficar sem candidata válida. Nesse caso vale a de menor custo, e a regra é preferência, nunca proibição: não cria rodada impossível. O motor fica um pouco menos previsível para quem lê o código. Um teste no padrão do `variety.test.ts` sorteia 1.000 rodadas de cada nível e confere que nenhuma repete uma questão evitável. Esse teste vira a regra que vale para a T10 em diante.

## Frente B: diversidade entre rodadas

Problema (comprovado): o sorteio não sabe o que saiu antes. A metodologia pede "repetir receita com novos itens", e a ficha da T8 pede "repetir variante falhada com estímulos inéditos".

**B1. Histórico já gravado, sem migração.** As questões de toda rodada da Trilha já estão em `game_sessions.questions`. A API lê as 3 últimas sessões do aluno na mesma parte e nível, terminadas ou abandonadas, porque o aluno viu as duas. Lê pelo leitor validado (`@clube/games/stored`); registro que não cabe é ignorado, nunca corrigido. O índice `(student_id, started_at desc)` já existe. É uma consulta de até 3 linhas, a mesma ordem de grandeza da `countFinishedAtLevel` que já roda nessa abertura.

**B2. Preferência, não proibição.** O repositório lê, o `TrailService` monta, e o `drawLevel` recebe as assinaturas recentes como parâmetro opcional. No custo das candidatas da frente A entra "saiu na rodada X atrás": a mais antiga custa menos, então, sem inédita, vem a menos recente. Repetir dentro da rodada continua custando mais que tudo. Se as regras da ficha recusarem 100 rodadas seguidas, a memória sai e a rodada se sorteia sem ela; no protótipo isso nunca aconteceu.

**Última rodada ou três últimas?**

| | Última | 3 últimas |
|---|---|---|
| Sobreposição com a anterior | 12,3% (mediana 0,9) | 12,3% (mediana 0,8) |
| Sobreposição com as 3 anteriores | 32,5% (mediana 23) | **25,4% (mediana 10)** |
| Custo | 21 sorteios, 5,5 ms p95 | 31 sorteios, 6,9 ms p95, máx. 19 ms |

(Comparação feita com a frente A sem o A3, para isolar a memória; com o A3 os números de memória são praticamente iguais: 12,6% e 25,5%.)

Recomendo **as 3 últimas**: o custo é o mesmo na consulta e desprezível no sorteio. A latência medida da rodada é de cerca de 324 ms, e quase toda é rede (Fase 9.1), então alguns milissegundos não aparecem para o aluno. As 3 últimas cobrem o caso que importa: o aluno que repete um nível 3 ou 4 vezes seguidas.

**Onde B não alcança:** 14 unidades continuam com 50% ou mais de sobreposição, porque o banco é menor que duas rodadas. Nelas, a repetição é curricular (frente C, "F").

**Onde B não entra:**
- **Desafio do dia:** tem que ser igual para a turma toda.
- **Rodada interrompida:** continua a rodada gravada (Fase 7.1).
- **Treino livre e Revisão dos erros:** ficam como hoje; podem receber a memória depois, se houver necessidade.
- **Revisão da etapa (A/B/C):** entra, porque é Trilha. Isso cumpre o "estímulos inéditos" da ficha da T8 (hoje, 4% a 24% de repetição ao refazer uma variante).

**Efeito colateral a aceitar:** o sorteio deixa de depender só de semente + rodada + rodadas boas, porque passa a depender também do histórico. A correção não muda, porque usa a cópia gravada. A reprodução de uma rodada antiga continua possível pela cópia gravada, não pela semente. Isso precisa ficar escrito em `docs/arquitetura.md`.

**Risco e mitigação:**
- **Dados antigos com outra versão:** ler só a mesma `content_version`.
- **Teste de integração:** abrir 3 rodadas seguidas no mesmo nível e conferir que a terceira evita as anteriores quando o banco permite.
- **Teste de ponta a ponta:** a regra de acesso continua: só as sessões do próprio aluno.

## Frente C: revisão pedagógica

Separada em `DECISOES-PEDAGOGICAS.md`: os 9 níveis forçados e os 17 de sobreposição alta da 1ª versão, um a um, com receita, causa, proposta simulada e justificativa.

Em resumo: 7 mudanças de cota recomendadas, todas entre famílias do mesmo objetivo (T8.1 N2, T8.1 N1, T6.2 N1, T9.2 N2, T9.3 N2, T5.3 N1, T5.7 N1); 11 casos para confirmar como fluência intencional; 3 opcionais.

T8.1 N2 com EM04×1 · EM05×4 · EM06×5: repetição na rodada de 20% para 0, sobreposição com a anterior de 44% para 18% (com B), sem rodada impossível. **Sem** Ré a Ré com as notas de Dó maior.

## Ordem sugerida

1. **Frente A** (A1 + A2 + A3 + A4), num PR só, com o teste de 1.000 rodadas por nível e os testes da assinatura. Não depende de nenhuma decisão pedagógica: cumpre o que o contrato v1.3 (item 3) já pede.
2. **Frente C**, em paralelo, como decisão. As cotas aprovadas entram num PR por etapa, com ficha, `CONFIGURACAO.yaml`, registro de decisões e evidência por família. A T5.3 N1 e a T5.7 N1 só melhoram com a frente A já feita.
3. **Frente B** depois de A, porque usa o custo das candidatas. Um PR: repositório, serviço, parâmetro do sorteio, `docs/arquitetura.md` e os testes de integração e de ponta a ponta.

**O que não proponho:** personalização pelo histórico de erros, tabela nova, sorteio sem reposição em todos os geradores ou ampliar bancos onde a repetição é curricular.

## Benefícios e riscos por frente

| | Benefício | Risco | Complexidade | Banco | Aprovação pedagógica |
|---|---|---|---|---|---|
| A | repetição na rodada de 2,75% para 0,71%; unidades ≥ 10% de 22 para 7 (os 7 forçados) | candidatas com estado copiado: erro sutil se uma família guardar estado fora do `DrawState` (o protótipo não achou nenhuma) | baixa a média: assinatura, cópia do estado, 20 `positions`, custo por lugar | nenhum | não (cumpre o contrato) |
| B | anterior de 20,9% para 12,6% (mediana de 12 para 0,9); 3 anteriores de 34% para 25,5% | sorteio depende do histórico; precisa de teste de integração | média: repositório, serviço, parâmetro | nenhuma migração; uma leitura a mais por abertura de rodada | não para "preferir inédito" |
| C | resolve os 7 forçados; deixa a repetição curricular registrada como decisão | muda a evidência por família de níveis já validados | baixa por nível | nenhum | **sim, nível a nível** |
