# Fase 11.2: antes e depois da Frente B (memória das últimas rodadas)

Clube da Harmonia · 28/12/2026 · branch `feat/fase-11-2-memoria-entre-rodadas`, sobre a `main` `88ff6ff` (Fase 11.1 integrada). Política e decisões em [docs/arquitetura.md](../../arquitetura.md#diversidade-das-questões-diretriz-permanente-fases-111-e-112).

## Como foi medido

- **Mesmo código, duas simulações**, cada uma na sua pasta: `dados/fase-11-1-final/` (sem histórico, `MEMORY=0`) e `dados/fase-11-2/` (`MEMORY=3`). Sem histórico, o motor da Fase 11.2 dá exatamente as rodadas da Fase 11.1: a impressão digital de 30 rodadas em cada uma das 186 unidades (`scripts/hash-rounds.ts`, retirado depois do motor da rodada inteira; no Git até `a3e1443`) é a mesma na `main` e na branch, e a matriz sem memória é idêntica, byte a byte, à medição final do PR #82.
- **1.000 rodadas por unidade** (100 sequências de 10 rodadas seguidas no mesmo nível), nas 186 unidades. Cada rodada recebe as 3 anteriores da sequência, como a API passa as 3 últimas do aluno: é o histórico de quem repete o nível (rodadas terminadas; rodada deixada no meio entra com menos questões).
- **Régua:** as assinaturas da auditoria (K1, K2, K3), as mesmas da Fase 11.1. O motor lembra pela assinatura musical do produto.
- **Revisões A/B/C:** cada variante é uma unidade; a sequência repete a variante, como o aluno que não alcança a nota (D17).
- Comando: `python scripts/compare.py fase-11-1-final fase-11-2`.

## 1. Resumo

| Indicador (por unidade) | Fase 11.1: média · mediana · p95 · máx. | Fase 11.2: média · mediana · p95 · máx. |
|---|---|---|
| Sobreposição com a rodada anterior, % das questões | 22,0 · 12,5 · 68,9 · 91,5 | **12,8 · 1,4** · 55,1 · 88,5 |
| Sobreposição com as 3 rodadas anteriores | 34,6 · 27,6 · 89,0 · 97,9 | **25,7 · 10,5** · 89,3 · 98,3 |
| Repetição dentro da rodada | 0,77 · 0 · 5,0 · 20,0 | 0,77 · 0 · 5,0 · 20,0 |
| Rodadas com alguma repetição dentro da rodada | 6,6% | 6,6% |
| Unidades com repetição na rodada ≥ 10% | 7 | 7 |
| Rodadas impossíveis | 0 em 186.000 | 0 em 186.000 |
| Tentativas de rodada inteira (média · máx.) | 1,08 · 20 | 1,08 · 17 |
| Sorteios de família por rodada (média · máx.) | 11,7 · 200 | 30,5 · 777 |
| Tempo para montar uma rodada: média · p95 entre unidades · pior rodada | 0,8 · 4,6 · 76 ms | 2,5 · 14,5 · 223 ms (uma rodada isolada da T2.7 N3; p95 dela 33 ms) |

As referências do protótipo eram 12,6% com a rodada anterior e 25,5% com as 3 anteriores; o implementado dá 12,8% e 25,7%. A memória nunca caiu para o sorteio sem ela: nenhuma rodada precisou de 100 tentativas.

Criticidade (limiares **diagnósticos** de `scripts/lib_crit.py`): Fase 11.1 com 20 críticas, 10 altas, 24 médias e 132 baixas; Fase 11.2 com **14, 4, 20 e 148**.

## 2. Revisões A/B/C (repetir a mesma variante)

| Variante | Sobrep. anterior % | Sobrep. 3 anteriores % |
|---|---|---|
| T5.8 N2 A · B · C | 10,4 → 0 · 13,2 → 4,1 · 9,6 → 1,2 | 28,2 → 7,7 · 29,3 → 16,7 · 22,8 → 3,3 |
| T6.9 N2 A · B · C | 15,6 → 5,8 · 6,3 → 0,1 · 7,9 → 0,8 | 30,9 → 15,1 · 23,1 → 13,6 · 22,9 → 9,6 |
| T7.11 N2 A · B · C | 3,9 → 0 · 1,8 → 0 · 4 → 0 | 9,3 → 0,8 · 4,3 → 0 · 9,2 → 2 |
| T8.10 N1 A · B · C | 10,4 → 2,4 · 18 → 10,6 · 4 → 0 | 19,8 → 12,5 · 25,8 → 19,7 · 9,4 → 0,6 |
| T9.9 N1 A · B · C | 7,6 → 0 · 23,9 → 20 · 3,7 → 0 | 17,2 → 0,7 · 28,5 → 20,9 · 8,3 → 0,9 |

O que resta na T8.10 B e na T9.9 B é EM04 (uma escala possível, Dó maior) e AC13 e AC20 (um par possível cada): a mesma questão volta em toda variante B. A ficha da T8 pede "variante falhada com estímulos inéditos"; isso passa a valer onde há estímulo inédito, e esses três casos são da Frente C.

## 3. O que continua repetitivo, e por quê

**Sobreposição com a rodada anterior ≥ 50%** (13 unidades): em todas, alguma família pede por rodada tantas questões quantas consegue dar, e toda rodada mostra o banco inteiro dela. A memória não tem o que trocar. É limitação curricular (cota e banco da ficha), não do sorteio, e fica para a Frente C ([decisões pedagógicas](DECISOES-PEDAGOGICAS.md)).

| Unidade | Sobrep. anterior % | Famílias que esgotam o banco em toda rodada (por rodada · possíveis) |
|---|---|---|
| T5.3 N1 | 88,5 | FV 4 · 3, VF 3 · 3 |
| T5.2 N1 | 84,5 | FN 4 · 4, NF 4 · 4 |
| T5.5 N1 | 80,6 | RN 4 · 4, NR 3 · 4 |
| T9.5 N2 | 80,0 | AC35 4 · 4, AC36 4 · 4 |
| T6.8 N1 | 76,4 | O1 4 · 4, O2 4 · 4 |
| T5.3 N2 | 69,2 | FV 4 · 4, VF 3 · 4 |
| T3.3 N1 | 65,9 | NM 4 · 4 |
| T9.5 N1 | 64,2 | AC31 4 · 5, AC33 4 · 5 |
| T3.5 N1 | 58,9 | NM 5 · 5 |
| T4.1 N1 | 58,8 | NOM 4 · 4, REF 2 · 2 |
| T5.7 N1 | 55,1 | AI 4 · 3 |
| T9.4 N1 | 52,9 | AC25 2 · 2 |
| T8.2 N3 | 50,4 | EM15 2 · 2 |

**Sobreposição com as 3 anteriores que sobe** (6 unidades, de 2,5 a 4,8 pontos: T7.3 N2, T5.2 N2, T6.8 N2, T8.2 N3, T3.3 N1, T2.5 N1): bancos pequenos. Rodadas que se evitam umas às outras cobrem juntas mais do banco, e a rodada nova encontra mais dessa união, mesmo repetindo menos a anterior. Em média, nas unidades com até 40 questões diferentes, a sobreposição com as 3 anteriores ainda cai 3,2 pontos; nas outras, 10 pontos.

**Repetição dentro da rodada:** igual à da Fase 11.1, com os mesmos 7 níveis forçados pela receita (T5.3 N1, T5.7 N1, T6.2 N1, T8.1 N1, T8.1 N2, T9.2 N2, T9.3 N2).

## 4. Desempenho

- **Consulta ao histórico** (`GameSessionsRepository.latestAtLevel`): usa o índice `(student_id, started_at desc)`, que já existia, filtra parte, nível, modo e versão na linha e só lê o JSON das 3 linhas devolvidas. A contagem de respostas usa o índice único `(game_sessions_id, position)`. Medida num banco descartável com 600 mil rodadas de 2.000 alunos e um aluno de 5.000 rodadas cujas 3 do nível pedido eram as mais antigas (pior caso, 4.997 linhas descartadas): **1,4 ms**, 320 páginas em cache. Para um aluno com 300 rodadas: 0,2 ms. O limite de 3 linhas não garante isso sozinho: quem garante é o índice começar pelo aluno. Nenhum índice novo é necessário enquanto um aluno tiver no máximo alguns milhares de rodadas.
- **Leitura:** até 3 rodadas gravadas, de 3 a 26 KB cada, validadas pelo leitor de sempre.
- **Sorteio:** com a memória, cada lugar testa mais candidatas (11,7 → 30,5 sorteios por rodada). Média de 0,8 → 2,5 ms por rodada (2,1 ms antes da assinatura independente da ordem dos campos, seção 5.1, que custa cerca de 0,4 ms). O nível mais pesado é a T5.6 N1 (ritmos com som): 5 → 21 ms em média e pior rodada de 104 ms, com a sobreposição dele com a rodada anterior caindo de 26,4% para 1,1%. O tempo varia uns 20% de uma medição para outra na mesma máquina.

## 5. Testes

- `variety.test.ts`: mesma semente, rodada e histórico dão a mesma rodada; um histórico de outro nível não muda nada; com todas as questões do nível na memória, todo nível ainda sorteia uma rodada válida; em todos os níveis, a memória nunca traz de volta, em média, mais da rodada anterior do que o sorteio sem ela.
- `apps/api/test/round-memory.e2e.test.ts`: cada rodada aberta pela API é igual ao sorteio com o histórico esperado (as 3 últimas terminadas, a mais recente primeiro; a primeira sem histórico); a rodada deixada no meio entra com as respondidas e a da tela; as rodadas de outro aluno e o teste do professor nunca entram.
- Continuam valendo os testes da rodada interrompida (`round-recovery.e2e.test.ts`), do Desafio do dia (`daily-challenge.e2e.test.ts`) e dos modos (`modes.e2e.test.ts`), que não passam pela memória.

### 5.1 Assinatura depois do banco (revisão do PR #83)

A revisão perguntou se uma questão lida do histórico tem a mesma assinatura da mesma questão recém-sorteada. **Não tinha.** O `jsonb` do Postgres reordena os campos dos objetos (e o leitor validado, Zod, os escreve na ordem do esquema), e o `stableText` usava `JSON.stringify` direto, que segue a ordem dos campos. No banco de teste, a assinatura mudava depois do `jsonb` em quase todos os tipos de pergunta (sons, notas, figuras, compassos, armaduras, sequências) e, em parte deles, também depois do Zod. Na API, portanto, a memória só reconhecia parte das questões recentes. A simulação não pegou isso porque passava as questões direto, sem gravar.

**Correção:** `stableText` escreve os campos de todo objeto, em qualquer profundidade, em ordem de nome, e mantém a ordem dos itens das listas (numa sequência, num ritmo ou nos sons de uma pergunta, a ordem é música). Uma função só, a mesma que a Fase 11.1 já usava.

**Comprovação:**
- `apps/api/test/signature-stability.e2e.test.ts`: 3 rodadas de cada uma das 186 unidades, todas as mecânicas, passam por `jsonb` no Postgres de teste e pelo leitor da API, com as duas assinaturas iguais nas três formas. Antes da correção, o mesmo teste falhava em 377 combinações nível × tipo de pergunta.
- `signature.test.ts`: os objetos escritos em outra ordem dão a mesma assinatura; a mesma escala com as notas em outra ordem continua sendo outra questão.
- **Nada muda sem histórico:** a impressão digital das rodadas das 186 unidades continua a da `main` (`b8733c08…`). A matriz com memória é idêntica byte a byte à anterior (`dados/fase-11-2-final/` contra `dados/fase-11-2/`), porque a simulação nunca reordenou campos. Os números deste documento passam a valer também para a API.

### 5.2 Aprovações técnicas (revisão do PR #83, 28/12/2026)

Aprovadas: a memória pela assinatura musical, os pesos em camadas (na rodada 1.000.000 e 1.000; recente 3, 2 e 1), o sorteio sem memória depois de 100 tentativas, a memória que segue o aluno e não a turma, o teste do professor sem memória, o teste por média no lugar do teste rodada a rodada e o efeito dos bancos pequenos na sobreposição com as 3 anteriores. **Ressalva registrada:** numa rodada deixada no meio, tomar como vista a questão que estava na tela é uma aproximação aceitável, não uma confirmação de que o aluno a viu.

## 6. Limitações e ressalvas para acompanhamento

A Frente B está encerrada (PR #83). Ficam duas ressalvas para acompanhar depois:

- **Os índices de repetição são de simulação.** São referências do comportamento do motor, não resultados comprovados em produção: o histórico simulado é de rodadas terminadas e sequências de 10 rodadas, sem alunos reais. Medir de verdade pede ler `game_sessions` da homologação ou da produção (por exemplo, a sobreposição de cada rodada com as 3 anteriores do mesmo aluno), o que ainda não existe.
- **Desempenho da T2.7 N3.** Média de 11 ms, p95 de 33 ms, e uma rodada isolada de 223 ms na medição final (93 ms na medição anterior com memória; 76 ms sem memória). Acompanhar quando houver métricas de tempo de resposta da abertura de rodada; se o pico se repetir, o primeiro lugar a olhar é o custo das candidatas desse nível.

Limitações da medição:


- **A simulação usa histórico de rodadas terminadas.** Rodadas deixadas no meio entram na API com menos questões; não foram simuladas à parte.
- **A rodada depende do histórico.** As mesmas entradas dão a mesma rodada, mas a semente gravada sozinha não refaz uma rodada antiga; a correção e a retomada usam a cópia gravada.
- **A memória olha só o mesmo nível da mesma parte.** Uma questão vista em outro nível ou parte (por exemplo, numa revisão da etapa) não conta.
- **Sem dados de alunos.** Os números são de simulação.

## 7. Por parte

| Parte | Unidades | Repetição % antes → depois (média) | Pior unidade depois | Sobrep. anterior % antes → depois (média) | Sobrep. 3 anteriores % antes → depois (média) |
|---|---|---|---|---|---|
| T1.1 | 1 | 0 → 0 | T1.1 N1 (0) | 10.8 → 1.8 | 22.8 → 12.9 |
| T1.2 | 5 | 0 → 0 | T1.2 N1 (0) | 5.6 → 0 | 13.4 → 0 |
| T1.3 | 4 | 0 → 0 | T1.3 N1 (0) | 3.5 → 0 | 8.6 → 0 |
| T1.4 | 3 | 0 → 0 | T1.4 N1 (0) | 2.7 → 0 | 7.3 → 0 |
| T1.5 | 3 | 0 → 0 | T1.5 N1 (0) | 5.1 → 0 | 12.7 → 0 |
| T1.6 | 3 | 0 → 0 | T1.6 N1 (0) | 17.7 → 0.6 | 37.2 → 23.7 |
| T1.7 | 3 | 0 → 0 | T1.7 N1 (0) | 0.6 → 0 | 2.5 → 0 |
| T2.1 | 1 | 0 → 0 | T2.1 N1 (0) | 14.2 → 3.8 | 32.2 → 12.6 |
| T2.2 | 1 | 0 → 0 | T2.2 N1 (0) | 42.4 → 23.7 | 67.9 → 64.3 |
| T2.3 | 3 | 0 → 0 | T2.3 N1 (0) | 11 → 1.6 | 24.8 → 8.3 |
| T2.4 | 3 | 0 → 0 | T2.4 N1 (0) | 18.2 → 5.2 | 37.6 → 25.3 |
| T2.5 | 3 | 1.9 → 1.7 | T2.5 N1 (5) | 43 → 29.4 | 63.8 → 56.9 |
| T2.6 | 2 | 0.1 → 0 | T2.6 N1 (0.1) | 26.4 → 10 | 47.5 → 33.7 |
| T2.7 | 3 | 0 → 0 | T2.7 N1 (0) | 10.4 → 3.3 | 20.9 → 14 |
| T2.8 | 2 | 0 → 0 | T2.8 N1 (0) | 5.2 → 0 | 11.9 → 0.3 |
| T3.1 | 2 | 1 → 1 | T3.1 N1 (1.9) | 56 → 36 | 74 → 73.2 |
| T3.2 | 2 | 0 → 0 | T3.2 N1 (0) | 10.1 → 0 | 25.2 → 0.2 |
| T3.3 | 1 | 5 → 5 | T3.3 N1 (5) | 76.8 → 65.9 | 92.6 → 95.5 |
| T3.4 | 2 | 0.4 → 0.5 | T3.4 N1 (0.9) | 52.5 → 39.2 | 71.3 → 66.4 |
| T3.5 | 2 | 1 → 0.9 | T3.5 N1 (1.8) | 53.2 → 35.2 | 71 → 64.7 |
| T3.6 | 3 | 0 → 0 | T3.6 N1 (0) | 13.9 → 0.3 | 29.2 → 15.6 |
| T3.7 | 2 | 0.6 → 0.6 | T3.7 N1 (1) | 5 → 1.5 | 12.8 → 3.7 |
| T3.8 | 2 | 0 → 0 | T3.8 N1 (0) | 7.1 → 1.4 | 19.6 → 5.2 |
| T4.1 | 1 | 1.2 → 1.2 | T4.1 N1 (1.2) | 70.6 → 58.8 | 83.4 → 76.1 |
| T4.2 | 2 | 0 → 0 | T4.2 N1 (0.1) | 28 → 11 | 45.3 → 43.4 |
| T4.3 | 1 | 0.1 → 0 | T4.3 N1 (0) | 31.3 → 19.5 | 56.9 → 55.8 |
| T4.4 | 1 | 0.1 → 0 | T4.4 N1 (0) | 31.4 → 19.8 | 56.4 → 55.5 |
| T4.5 | 2 | 0.7 → 0.6 | T4.5 N2 (1.2) | 17.4 → 2.8 | 36.2 → 24.4 |
| T4.6 | 2 | 0 → 0 | T4.6 N1 (0) | 21.9 → 0.1 | 44.7 → 25.1 |
| T4.7 | 2 | 0 → 0 | T4.7 N1 (0.1) | 20.1 → 14.9 | 28.9 → 23.9 |
| T4.8 | 1 | 0 → 0 | T4.8 N1 (0) | 1.6 → 0.2 | 4.2 → 0.6 |
| T4.9 | 2 | 0 → 0 | T4.9 N1 (0) | 6.8 → 0.6 | 16.1 → 6.2 |
| T5.1 | 1 | 0 → 0 | T5.1 N1 (0) | 42.2 → 23.2 | 64.9 → 55.3 |
| T5.2 | 3 | 1.1 → 1.2 | T5.2 N1 (2.2) | 47.4 → 36 | 62.4 → 61.4 |
| T5.3 | 3 | 5.8 → 5.7 | T5.3 N1 (13.1) | 70.2 → 62.9 | 88 → 84.9 |
| T5.4 | 2 | 1 → 1 | T5.4 N1 (2) | 30.5 → 14.1 | 53.9 → 43.4 |
| T5.5 | 2 | 0.5 → 0.4 | T5.5 N2 (0.8) | 63.6 → 52.2 | 83.2 → 78.2 |
| T5.6 | 3 | 0 → 0 | T5.6 N1 (0) | 31.7 → 20.4 | 45.9 → 39.4 |
| T5.7 | 3 | 4.8 → 4.9 | T5.7 N1 (14.8) | 37.6 → 25 | 55.5 → 41.6 |
| T5.8 | 4 | 0.6 → 0.6 | T5.8 N1 (2.4) | 13.6 → 4.9 | 30.6 → 14.6 |
| T6.1 | 1 | 0 → 0 | T6.1 N1 (0) | 11.3 → 0 | 25.9 → 1.5 |
| T6.2 | 2 | 5.5 → 5.6 | T6.2 N1 (10) | 53.5 → 38.5 | 76.9 → 73.4 |
| T6.3 | 3 | 0.7 → 0.9 | T6.3 N1 (2.7) | 36.4 → 25.4 | 56 → 48.6 |
| T6.4 | 3 | 0 → 0 | T6.4 N1 (0) | 34.8 → 13.6 | 54.4 → 44.4 |
| T6.5 | 2 | 0 → 0 | T6.5 N1 (0) | 16.9 → 15 | 19.7 → 15.1 |
| T6.6 | 2 | 0 → 0 | T6.6 N1 (0) | 3.2 → 0 | 8.1 → 0.1 |
| T6.7 | 2 | 0 → 0 | T6.7 N1 (0) | 50.1 → 29.2 | 69.8 → 67 |
| T6.8 | 3 | 3.3 → 3.3 | T6.8 N1 (7) | 50.4 → 36.8 | 71.3 → 67.9 |
| T6.9 | 4 | 0 → 0 | T6.9 N1 (0) | 11.7 → 4.2 | 28.2 → 15.6 |
| T7.1 | 1 | 0 → 0 | T7.1 N1 (0) | 3 → 0 | 7 → 0 |
| T7.2 | 2 | 0.4 → 0.4 | T7.2 N1 (0.7) | 11.5 → 4.8 | 21.1 → 11.9 |
| T7.3 | 2 | 0 → 0 | T7.3 N1 (0) | 25.2 → 0.4 | 49.5 → 40.6 |
| T7.4 | 2 | 0 → 0 | T7.4 N1 (0) | 33.2 → 20.5 | 48.1 → 33.5 |
| T7.5 | 3 | 0 → 0 | T7.5 N1 (0) | 7.2 → 0 | 17.3 → 1.2 |
| T7.6 | 3 | 0 → 0 | T7.6 N1 (0) | 3.7 → 0 | 9.1 → 0.1 |
| T7.7 | 2 | 0 → 0 | T7.7 N1 (0) | 1.8 → 0 | 4.5 → 0 |
| T7.8 | 1 | 0 → 0 | T7.8 N1 (0) | 2.3 → 0 | 5.5 → 0 |
| T7.9 | 3 | 0 → 0 | T7.9 N1 (0) | 7.6 → 0 | 18 → 0.3 |
| T7.10 | 2 | 0 → 0 | T7.10 N1 (0) | 0.8 → 0 | 1.9 → 0 |
| T7.11 | 4 | 0 → 0 | T7.11 N1 (0) | 2.9 → 0 | 6.7 → 0.7 |
| T8.1 | 2 | 15 → 15 | T8.1 N2 (20) | 41.2 → 33 | 53.5 → 42.3 |
| T8.2 | 3 | 0 → 0 | T8.2 N1 (0) | 33.5 → 21.1 | 48.1 → 40.6 |
| T8.3 | 2 | 0.9 → 0.8 | T8.3 N2 (1.6) | 18.8 → 10.1 | 39.2 → 31.4 |
| T8.4 | 2 | 0 → 0 | T8.4 N1 (0) | 43.8 → 35.2 | 55.6 → 47.9 |
| T8.5 | 2 | 0 → 0 | T8.5 N1 (0) | 43.6 → 34.5 | 56.2 → 50.8 |
| T8.6 | 2 | 0.2 → 0.2 | T8.6 N1 (0.5) | 11.5 → 4.8 | 24.4 → 11.8 |
| T8.7 | 3 | 0 → 0.1 | T8.7 N1 (0.1) | 6.3 → 1.1 | 15 → 2.9 |
| T8.8 | 3 | 0.2 → 0.2 | T8.8 N2 (0.6) | 5 → 1.2 | 12 → 3.4 |
| T8.9 | 2 | 0 → 0 | T8.9 N1 (0) | 2.4 → 0 | 5.9 → 0 |
| T8.10 | 3 | 0 → 0 | T8.10 N1 A (0) | 10.8 → 4.3 | 18.3 → 10.9 |
| T9.1 | 2 | 0 → 0 | T9.1 N1 (0) | 9.9 → 1.7 | 18.9 → 12 |
| T9.2 | 2 | 5 → 5 | T9.2 N2 (10) | 50.6 → 32.3 | 66.3 → 64 |
| T9.3 | 2 | 5 → 5 | T9.3 N2 (10) | 49.9 → 31.8 | 65.1 → 61.6 |
| T9.4 | 3 | 2.2 → 2.1 | T9.4 N1 (5.4) | 34.5 → 22.8 | 56.5 → 47.5 |
| T9.5 | 2 | 0 → 0 | T9.5 N1 (0) | 79.2 → 72.1 | 91.3 → 87.7 |
| T9.6 | 3 | 0 → 0 | T9.6 N1 (0) | 2.3 → 0.1 | 5.4 → 0.3 |
| T9.7 | 4 | 0 → 0 | T9.7 N1 (0) | 2.8 → 0.1 | 6.8 → 0.4 |
| T9.8 | 3 | 0 → 0 | T9.8 N1 (0) | 4.9 → 0 | 11.9 → 0.1 |
| T9.9 | 3 | 0 → 0 | T9.9 N1 A (0) | 11.7 → 6.7 | 18 → 7.5 |

## 8. Por nível

Fase 11.1 → Fase 11.2. Repetição = R1 + R2 + R3 (% das 10 questões que repetem outra da mesma rodada). Sobreposição = % das questões cuja forma K3 esteve na rodada anterior (ou numa das 3 anteriores). Maior concentração = máximo de vezes que a mesma questão apareceu numa rodada.

| Etapa | Parte | Nível | Repetição % antes → depois | R1 % | R2 % | R3 % | Sobrep. anterior % | Sobrep. 3 anteriores % | Maior concentração | Criticidade antes → depois |
|---|---|---|---|---|---|---|---|---|---|---|
| T1 | T1.1 | T1.1 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 10.8 → 1.8 | 22.8 → 12.9 | 1 → 1 | baixa → baixa |
| T1 | T1.2 | T1.2 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.2 → 0 | 8.2 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.2 | T1.2 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.2 → 0 | 12.8 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.2 | T1.2 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6.2 → 0 | 15.8 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.2 | T1.2 N4 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 12.6 → 0 | 29 → 0.2 | 1 → 1 | baixa → baixa |
| T1 | T1.2 | T1.2 N5 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.6 → 0 | 1.4 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.3 | T1.3 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2.2 → 0 | 6 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.3 | T1.3 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.4 → 0 | 8.3 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.3 | T1.3 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 8.1 → 0 | 19.6 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.3 | T1.3 N4 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.2 → 0 | 0.6 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.4 | T1.4 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3 → 0 | 8.8 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.4 | T1.4 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2 → 0 | 4.6 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.4 | T1.4 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.1 → 0 | 8.6 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.5 | T1.5 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6 → 0 | 15.1 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.5 | T1.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.7 → 0 | 9 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.5 | T1.5 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.6 → 0 | 14 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.6 | T1.6 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 20.4 → 1.8 | 39.9 → 31.4 | 1 → 1 | baixa → baixa |
| T1 | T1.6 | T1.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 18 → 0 | 39 → 30.3 | 1 → 1 | baixa → baixa |
| T1 | T1.6 | T1.6 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 14.8 → 0 | 32.7 → 9.5 | 1 → 1 | baixa → baixa |
| T1 | T1.7 | T1.7 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.3 → 0 | 1.1 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.7 | T1.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.7 → 0 | 3.2 → 0 | 1 → 1 | baixa → baixa |
| T1 | T1.7 | T1.7 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.8 → 0 | 3.2 → 0 | 1 → 1 | baixa → baixa |
| T2 | T2.1 | T2.1 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 14.2 → 3.8 | 32.2 → 12.6 | 1 → 1 | baixa → baixa |
| T2 | T2.2 | T2.2 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 42.4 → 23.7 | 67.9 → 64.3 | 2 → 2 | média → baixa |
| T2 | T2.3 | T2.3 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 15.5 → 2.8 | 34.3 → 15.6 | 1 → 1 | baixa → baixa |
| T2 | T2.3 | T2.3 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 11.6 → 1.6 | 25.1 → 7.7 | 1 → 1 | baixa → baixa |
| T2 | T2.3 | T2.3 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6 → 0.5 | 15 → 1.7 | 1 → 1 | baixa → baixa |
| T2 | T2.4 | T2.4 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 24.8 → 6 | 46.7 → 40.4 | 1 → 1 | baixa → baixa |
| T2 | T2.4 | T2.4 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 18.7 → 8.1 | 40.5 → 28.6 | 1 → 1 | baixa → baixa |
| T2 | T2.4 | T2.4 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 11 → 1.6 | 25.6 → 7 | 1 → 1 | baixa → baixa |
| T2 | T2.5 | T2.5 N1 | 5.6 → 5 | 0 → 0 | 0 → 0 | 5.6 → 5 | 62.2 → 41 | 86.8 → 89.3 | 2 → 2 | crítica → média |
| T2 | T2.5 | T2.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 54.2 → 44.1 | 77.2 → 72.6 | 1 → 1 | alta → média |
| T2 | T2.5 | T2.5 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 12.5 → 3.1 | 27.5 → 8.7 | 1 → 1 | baixa → baixa |
| T2 | T2.6 | T2.6 N1 | 0.3 → 0.1 | 0.3 → 0.1 | 0 → 0 | 0 → 0 | 40.3 → 16.9 | 66.3 → 54.5 | 2 → 2 | média → baixa |
| T2 | T2.6 | T2.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 12.5 → 3.1 | 28.7 → 12.9 | 1 → 1 | baixa → baixa |
| T2 | T2.7 | T2.7 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 29 → 9.9 | 56.6 → 41.9 | 1 → 1 | baixa → baixa |
| T2 | T2.7 | T2.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.5 → 0 | 4.1 → 0 | 1 → 1 | baixa → baixa |
| T2 | T2.7 | T2.7 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.8 → 0 | 2 → 0 | 1 → 1 | baixa → baixa |
| T2 | T2.8 | T2.8 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6.5 → 0 | 14.6 → 0.4 | 1 → 1 | baixa → baixa |
| T2 | T2.8 | T2.8 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.8 → 0 | 9.2 → 0.3 | 1 → 1 | baixa → baixa |
| T3 | T3.1 | T3.1 N1 | 2.1 → 1.9 | 0 → 0 | 0 → 0 | 2.1 → 1.8 | 50.4 → 28.4 | 73.6 → 72.9 | 2 → 2 | alta → baixa |
| T3 | T3.1 | T3.1 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 61.5 → 43.7 | 74.4 → 73.6 | 2 → 1 | alta → média |
| T3 | T3.2 | T3.2 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 8.3 → 0 | 21.9 → 0 | 1 → 1 | baixa → baixa |
| T3 | T3.2 | T3.2 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 11.9 → 0 | 28.6 → 0.5 | 1 → 1 | baixa → baixa |
| T3 | T3.3 | T3.3 N1 | 5 → 5 | 1.6 → 1.6 | 0 → 0 | 3.4 → 3.4 | 76.8 → 65.9 | 92.6 → 95.5 | 2 → 2 | crítica → crítica |
| T3 | T3.4 | T3.4 N1 | 0.8 → 0.9 | 0 → 0 | 0 → 0 | 0.8 → 0.9 | 57.8 → 48.3 | 74 → 66.5 | 2 → 2 | alta → média |
| T3 | T3.4 | T3.4 N2 | 0.1 → 0.1 | 0 → 0 | 0 → 0 | 0.1 → 0.1 | 47.2 → 30.2 | 68.6 → 66.3 | 2 → 2 | média → média |
| T3 | T3.5 | T3.5 N1 | 1.9 → 1.8 | 0 → 0 | 0 → 0 | 1.9 → 1.8 | 68.9 → 58.9 | 78.9 → 77.4 | 2 → 2 | alta → alta |
| T3 | T3.5 | T3.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 37.4 → 11.5 | 63 → 52 | 1 → 1 | média → baixa |
| T3 | T3.6 | T3.6 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 24.2 → 1 | 45.3 → 46.2 | 1 → 1 | baixa → baixa |
| T3 | T3.6 | T3.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 9.6 → 0 | 24 → 0.3 | 1 → 1 | baixa → baixa |
| T3 | T3.6 | T3.6 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 7.9 → 0 | 18.3 → 0.2 | 1 → 1 | baixa → baixa |
| T3 | T3.7 | T3.7 N1 | 1.1 → 1 | 0 → 0 | 0 → 0 | 1.1 → 1 | 4.5 → 2.6 | 12 → 6.2 | 3 → 3 | baixa → baixa |
| T3 | T3.7 | T3.7 N2 | 0.2 → 0.2 | 0 → 0 | 0 → 0 | 0.2 → 0.2 | 5.5 → 0.4 | 13.6 → 1.1 | 2 → 2 | baixa → baixa |
| T3 | T3.8 | T3.8 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 9.4 → 2.7 | 27.6 → 10.2 | 1 → 1 | baixa → baixa |
| T3 | T3.8 | T3.8 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4.8 → 0 | 11.7 → 0.2 | 1 → 1 | baixa → baixa |
| T4 | T4.1 | T4.1 N1 | 1.2 → 1.2 | 0 → 0 | 0.2 → 0.2 | 1 → 1 | 70.6 → 58.8 | 83.4 → 76.1 | 2 → 2 | crítica → alta |
| T4 | T4.2 | T4.2 N1 | 0 → 0.1 | 0 → 0 | 0 → 0 | 0 → 0.1 | 37.1 → 20.1 | 57 → 52.6 | 2 → 2 | média → baixa |
| T4 | T4.2 | T4.2 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 18.9 → 1.8 | 33.6 → 34.2 | 1 → 1 | baixa → baixa |
| T4 | T4.3 | T4.3 N1 | 0.1 → 0 | 0 → 0 | 0 → 0 | 0.1 → 0 | 31.3 → 19.5 | 56.9 → 55.8 | 2 → 2 | média → baixa |
| T4 | T4.4 | T4.4 N1 | 0.1 → 0 | 0 → 0 | 0 → 0 | 0.1 → 0 | 31.4 → 19.8 | 56.4 → 55.5 | 2 → 2 | média → baixa |
| T4 | T4.5 | T4.5 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 9.7 → 0 | 22.4 → 1.5 | 1 → 1 | baixa → baixa |
| T4 | T4.5 | T4.5 N2 | 1.4 → 1.2 | 0 → 0 | 0 → 0 | 1.4 → 1.2 | 25.2 → 5.6 | 50.1 → 47.2 | 2 → 2 | baixa → baixa |
| T4 | T4.6 | T4.6 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 19 → 0 | 40.7 → 16.3 | 1 → 1 | baixa → baixa |
| T4 | T4.6 | T4.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 24.9 → 0.3 | 48.6 → 33.9 | 1 → 1 | baixa → baixa |
| T4 | T4.7 | T4.7 N1 | 0.1 → 0.1 | 0.1 → 0.1 | 0 → 0 | 0 → 0 | 36.4 → 29.9 | 48.9 → 47.7 | 2 → 2 | média → baixa |
| T4 | T4.7 | T4.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.9 → 0 | 8.9 → 0 | 1 → 1 | baixa → baixa |
| T4 | T4.8 | T4.8 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.6 → 0.2 | 4.2 → 0.6 | 2 → 2 | baixa → baixa |
| T4 | T4.9 | T4.9 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.7 → 0.6 | 16.1 → 1.7 | 1 → 1 | baixa → baixa |
| T4 | T4.9 | T4.9 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 8 → 0.7 | 16.2 → 10.7 | 1 → 1 | baixa → baixa |
| T5 | T5.1 | T5.1 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 42.2 → 23.2 | 64.9 → 55.3 | 1 → 1 | média → baixa |
| T5 | T5.2 | T5.2 N1 | 2.2 → 2.2 | 0 → 0 | 0 → 0 | 2.3 → 2.2 | 89.4 → 84.5 | 95.8 → 96.8 | 2 → 2 | crítica → crítica |
| T5 | T5.2 | T5.2 N2 | 1.2 → 1.4 | 0.1 → 0.1 | 0 → 0 | 1.1 → 1.3 | 48.2 → 22.7 | 80.3 → 84.4 | 2 → 2 | média → baixa |
| T5 | T5.2 | T5.2 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4.6 → 0.7 | 11.1 → 2.9 | 1 → 1 | baixa → baixa |
| T5 | T5.3 | T5.3 N1 | 13 → 13.1 | 10.2 → 10.1 | 0 → 0 | 2.8 → 2.9 | 91.5 → 88.5 | 97.9 → 98.3 | 2 → 2 | crítica → crítica |
| T5 | T5.3 | T5.3 N2 | 2.3 → 1.9 | 0 → 0 | 0 → 0 | 2.3 → 1.9 | 74.4 → 69.2 | 92.8 → 93.4 | 2 → 2 | crítica → crítica |
| T5 | T5.3 | T5.3 N3 | 2.2 → 2.2 | 0 → 0 | 0 → 0 | 2.3 → 2.2 | 44.6 → 30.9 | 73.4 → 63.1 | 2 → 2 | média → média |
| T5 | T5.4 | T5.4 N1 | 2 → 2 | 2 → 2 | 0 → 0 | 0 → 0 | 40.9 → 22.5 | 67.1 → 66.7 | 2 → 2 | média → baixa |
| T5 | T5.4 | T5.4 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 20.1 → 5.7 | 40.8 → 20.1 | 1 → 2 | baixa → baixa |
| T5 | T5.5 | T5.5 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 84.9 → 80.6 | 97.1 → 97.7 | 1 → 1 | crítica → crítica |
| T5 | T5.5 | T5.5 N2 | 0.9 → 0.8 | 0 → 0 | 0 → 0 | 0.9 → 0.8 | 42.3 → 23.9 | 69.3 → 58.6 | 2 → 2 | média → baixa |
| T5 | T5.6 | T5.6 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 26.4 → 1.1 | 48.9 → 40.4 | 1 → 1 | baixa → baixa |
| T5 | T5.6 | T5.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 35.8 → 30 | 47.7 → 38.9 | 1 → 1 | média → média |
| T5 | T5.6 | T5.6 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 32.8 → 30 | 41.2 → 38.9 | 1 → 1 | média → média |
| T5 | T5.7 | T5.7 N1 | 14.3 → 14.8 | 10 → 10 | 0 → 0 | 4.3 → 4.8 | 70.4 → 55.1 | 89.3 → 90.4 | 3 → 3 | crítica → crítica |
| T5 | T5.7 | T5.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 26.8 → 20 | 44.3 → 29.3 | 1 → 1 | baixa → baixa |
| T5 | T5.7 | T5.7 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 15.7 → 0 | 32.8 → 5 | 1 → 1 | baixa → baixa |
| T5 | T5.8 | T5.8 N1 | 2.4 → 2.4 | 0 → 0 | 0 → 0 | 2.5 → 2.5 | 21.2 → 14.4 | 41.9 → 30.5 | 2 → 2 | baixa → baixa |
| T5 | T5.8 | T5.8 N2 A | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 10.4 → 0 | 28.2 → 7.7 | 1 → 1 | baixa → baixa |
| T5 | T5.8 | T5.8 N2 B | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 13.2 → 4.1 | 29.3 → 16.7 | 1 → 1 | baixa → baixa |
| T5 | T5.8 | T5.8 N2 C | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 9.6 → 1.2 | 22.8 → 3.3 | 1 → 1 | baixa → baixa |
| T6 | T6.1 | T6.1 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 11.3 → 0 | 25.9 → 1.5 | 1 → 1 | baixa → baixa |
| T6 | T6.2 | T6.2 N1 | 10 → 10 | 0 → 0 | 10 → 10 | 0 → 0 | 44.6 → 29 | 63.5 → 54.6 | 2 → 2 | crítica → crítica |
| T6 | T6.2 | T6.2 N2 | 1.1 → 1.2 | 1.1 → 1.2 | 0 → 0 | 0 → 0 | 62.5 → 48 | 90.3 → 92.2 | 2 → 2 | crítica → média |
| T6 | T6.3 | T6.3 N1 | 2.1 → 2.7 | 2.2 → 2.7 | 0 → 0 | 0 → 0 | 33 → 22.9 | 54.8 → 49 | 2 → 2 | média → baixa |
| T6 | T6.3 | T6.3 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 29.7 → 20.1 | 40.8 → 26.7 | 1 → 1 | baixa → baixa |
| T6 | T6.3 | T6.3 N3 | 0 → 0.1 | 0.1 → 0.1 | 0 → 0 | 0 → 0 | 46.4 → 33.2 | 72.4 → 70.1 | 2 → 2 | média → média |
| T6 | T6.4 | T6.4 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 52.3 → 32.5 | 73.5 → 58.9 | 1 → 1 | alta → média |
| T6 | T6.4 | T6.4 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 29.5 → 6.4 | 50.7 → 40.6 | 1 → 1 | baixa → baixa |
| T6 | T6.4 | T6.4 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 22.6 → 1.8 | 38.9 → 33.8 | 1 → 1 | baixa → baixa |
| T6 | T6.5 | T6.5 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.3 → 0 | 8 → 0.2 | 1 → 1 | baixa → baixa |
| T6 | T6.5 | T6.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 30.6 → 30 | 31.4 → 30 | 1 → 1 | média → média |
| T6 | T6.6 | T6.6 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.4 → 0 | 13.1 → 0.2 | 1 → 1 | baixa → baixa |
| T6 | T6.6 | T6.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.1 → 0 | 3 → 0 | 1 → 1 | baixa → baixa |
| T6 | T6.7 | T6.7 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 65.1 → 47.4 | 82.9 → 81.8 | 1 → 1 | crítica → média |
| T6 | T6.7 | T6.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 35.2 → 11 | 56.6 → 52.2 | 1 → 1 | média → baixa |
| T6 | T6.8 | T6.8 N1 | 7.2 → 7 | 5.5 → 5.1 | 1.8 → 1.9 | 0 → 0 | 82.9 → 76.4 | 95.4 → 96.5 | 2 → 2 | crítica → crítica |
| T6 | T6.8 | T6.8 N2 | 2.3 → 2.3 | 2.3 → 2.3 | 0 → 0 | 0 → 0 | 53.3 → 30.5 | 85.9 → 89.2 | 2 → 2 | alta → média |
| T6 | T6.8 | T6.8 N3 | 0.4 → 0.6 | 0.4 → 0.6 | 0 → 0 | 0 → 0 | 15.1 → 3.5 | 32.6 → 18 | 2 → 2 | baixa → baixa |
| T6 | T6.9 | T6.9 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 17 → 10 | 35.8 → 24 | 1 → 1 | baixa → baixa |
| T6 | T6.9 | T6.9 N2 A | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 15.6 → 5.8 | 30.9 → 15.1 | 1 → 1 | baixa → baixa |
| T6 | T6.9 | T6.9 N2 B | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6.3 → 0.1 | 23.1 → 13.6 | 1 → 1 | baixa → baixa |
| T6 | T6.9 | T6.9 N2 C | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 7.9 → 0.8 | 22.9 → 9.6 | 1 → 1 | baixa → baixa |
| T7 | T7.1 | T7.1 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3 → 0 | 7 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.2 | T7.2 N1 | 0.8 → 0.7 | 0.8 → 0.7 | 0 → 0 | 0 → 0 | 21.1 → 9.5 | 37.5 → 23.8 | 2 → 2 | baixa → baixa |
| T7 | T7.2 | T7.2 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.8 → 0 | 4.7 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.3 | T7.3 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 17.1 → 0.3 | 38.4 → 15.8 | 1 → 1 | baixa → baixa |
| T7 | T7.3 | T7.3 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 33.2 → 0.6 | 60.7 → 65.5 | 1 → 1 | média → baixa |
| T7 | T7.4 | T7.4 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 9.2 → 0 | 22.5 → 0.1 | 1 → 1 | baixa → baixa |
| T7 | T7.4 | T7.4 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 57.3 → 41 | 73.8 → 67 | 1 → 1 | alta → média |
| T7 | T7.5 | T7.5 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 8.5 → 0 | 19.5 → 0.6 | 1 → 1 | baixa → baixa |
| T7 | T7.5 | T7.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 9.1 → 0.1 | 21.6 → 2.9 | 1 → 1 | baixa → baixa |
| T7 | T7.5 | T7.5 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4.1 → 0 | 10.7 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.6 | T7.6 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2.5 → 0 | 6.5 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.6 | T7.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 7 → 0 | 16.2 → 0.3 | 1 → 1 | baixa → baixa |
| T7 | T7.6 | T7.6 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.7 → 0 | 4.6 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.7 | T7.7 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.6 → 0 | 3.9 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.7 | T7.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2 → 0 | 5.1 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.8 | T7.8 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2.3 → 0 | 5.5 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.9 | T7.9 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 13.2 → 0 | 31.3 → 0.4 | 1 → 1 | baixa → baixa |
| T7 | T7.9 | T7.9 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 7.2 → 0 | 16.8 → 0.4 | 1 → 1 | baixa → baixa |
| T7 | T7.9 | T7.9 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2.3 → 0 | 5.8 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.10 | T7.10 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.4 → 0 | 3.2 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.10 | T7.10 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.3 → 0 | 0.6 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.11 | T7.11 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.7 → 0 | 4.1 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.11 | T7.11 N2 A | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.9 → 0 | 9.3 → 0.8 | 1 → 1 | baixa → baixa |
| T7 | T7.11 | T7.11 N2 B | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.8 → 0 | 4.3 → 0 | 1 → 1 | baixa → baixa |
| T7 | T7.11 | T7.11 N2 C | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4 → 0 | 9.2 → 2 | 1 → 1 | baixa → baixa |
| T8 | T8.1 | T8.1 N1 | 10 → 10 | 10 → 10 | 0 → 0 | 0 → 0 | 38 → 30 | 48.2 → 31.1 | 2 → 2 | crítica → crítica |
| T8 | T8.1 | T8.1 N2 | 20 → 20 | 0 → 0 | 20 → 20 | 0 → 0 | 44.4 → 36 | 58.8 → 53.5 | 3 → 3 | crítica → crítica |
| T8 | T8.2 | T8.2 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 20.1 → 2.9 | 38.7 → 19 | 2 → 2 | baixa → baixa |
| T8 | T8.2 | T8.2 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 12.4 → 10 | 15.9 → 10 | 1 → 1 | baixa → baixa |
| T8 | T8.2 | T8.2 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 67.9 → 50.4 | 89.7 → 92.8 | 1 → 1 | crítica → alta |
| T8 | T8.3 | T8.3 N1 | 0.1 → 0.1 | 0 → 0 | 0.1 → 0.1 | 0 → 0 | 9.5 → 5.6 | 22.2 → 14.4 | 2 → 2 | baixa → baixa |
| T8 | T8.3 | T8.3 N2 | 1.7 → 1.6 | 0 → 0 | 0 → 0 | 1.7 → 1.6 | 28.1 → 14.5 | 56.3 → 48.4 | 2 → 2 | baixa → baixa |
| T8 | T8.4 | T8.4 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 40.8 → 30.5 | 56.5 → 52 | 1 → 1 | média → média |
| T8 | T8.4 | T8.4 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 46.7 → 40 | 54.8 → 43.8 | 1 → 1 | média → média |
| T8 | T8.5 | T8.5 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 38.3 → 28.2 | 54.4 → 50.3 | 1 → 1 | média → baixa |
| T8 | T8.5 | T8.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 49 → 40.9 | 58 → 51.3 | 1 → 1 | média → média |
| T8 | T8.6 | T8.6 N1 | 0.5 → 0.5 | 0 → 0 | 0.5 → 0.5 | 0 → 0 | 17.4 → 6.1 | 35.4 → 15.3 | 2 → 2 | baixa → baixa |
| T8 | T8.6 | T8.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.6 → 3.4 | 13.3 → 8.2 | 1 → 1 | baixa → baixa |
| T8 | T8.7 | T8.7 N1 | 0 → 0.1 | 0 → 0 | 0 → 0 | 0 → 0.1 | 12.1 → 2 | 27.5 → 5.6 | 2 → 2 | baixa → baixa |
| T8 | T8.7 | T8.7 N2 | 0.1 → 0.1 | 0 → 0 | 0 → 0 | 0.1 → 0.1 | 5.6 → 1.2 | 13.9 → 2.9 | 2 → 2 | baixa → baixa |
| T8 | T8.7 | T8.7 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.3 → 0.1 | 3.6 → 0.2 | 1 → 1 | baixa → baixa |
| T8 | T8.8 | T8.8 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.5 → 0 | 3.8 → 0 | 1 → 1 | baixa → baixa |
| T8 | T8.8 | T8.8 N2 | 0.6 → 0.6 | 0 → 0 | 0 → 0 | 0.6 → 0.6 | 10.2 → 3.7 | 24 → 10.3 | 2 → 2 | baixa → baixa |
| T8 | T8.8 | T8.8 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.3 → 0 | 8.2 → 0 | 1 → 1 | baixa → baixa |
| T8 | T8.9 | T8.9 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.5 → 0 | 3.8 → 0 | 1 → 1 | baixa → baixa |
| T8 | T8.9 | T8.9 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.3 → 0 | 8 → 0 | 1 → 1 | baixa → baixa |
| T8 | T8.10 | T8.10 N1 A | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 10.4 → 2.4 | 19.8 → 12.5 | 1 → 1 | baixa → baixa |
| T8 | T8.10 | T8.10 N1 B | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 18 → 10.6 | 25.8 → 19.7 | 1 → 1 | baixa → baixa |
| T8 | T8.10 | T8.10 N1 C | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4 → 0 | 9.4 → 0.6 | 1 → 1 | baixa → baixa |
| T9 | T9.1 | T9.1 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 13 → 3.3 | 22.6 → 19.4 | 1 → 1 | baixa → baixa |
| T9 | T9.1 | T9.1 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6.8 → 0.1 | 15.1 → 4.6 | 1 → 1 | baixa → baixa |
| T9 | T9.2 | T9.2 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 54.7 → 41.4 | 65.3 → 66.7 | 1 → 1 | alta → média |
| T9 | T9.2 | T9.2 N2 | 10 → 10 | 0.5 → 0.4 | 9.5 → 9.6 | 0 → 0 | 46.5 → 23.2 | 67.4 → 61.2 | 2 → 2 | crítica → crítica |
| T9 | T9.3 | T9.3 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 53.1 → 40.5 | 62.4 → 61.9 | 1 → 1 | alta → média |
| T9 | T9.3 | T9.3 N2 | 10 → 10 | 0.5 → 0.4 | 9.5 → 9.6 | 0 → 0 | 46.7 → 23 | 67.8 → 61.4 | 2 → 2 | crítica → crítica |
| T9 | T9.4 | T9.4 N1 | 5.8 → 5.4 | 0 → 0 | 0 → 0 | 5.8 → 5.4 | 63.7 → 52.9 | 85.7 → 85.7 | 2 → 2 | crítica → alta |
| T9 | T9.4 | T9.4 N2 | 0.8 → 0.9 | 0 → 0 | 0 → 0 | 0.8 → 0.9 | 24 → 13.5 | 50.7 → 45 | 2 → 2 | baixa → baixa |
| T9 | T9.4 | T9.4 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 15.7 → 2 | 33.1 → 11.8 | 2 → 2 | baixa → baixa |
| T9 | T9.5 | T9.5 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 74.3 → 64.2 | 93.7 → 95.1 | 1 → 1 | crítica → crítica |
| T9 | T9.5 | T9.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 84.1 → 80 | 89 → 80.3 | 1 → 1 | crítica → crítica |
| T9 | T9.6 | T9.6 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4 → 0.2 | 8.8 → 0.6 | 2 → 2 | baixa → baixa |
| T9 | T9.6 | T9.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.2 → 0 | 0.6 → 0 | 1 → 1 | baixa → baixa |
| T9 | T9.6 | T9.6 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2.8 → 0.1 | 6.8 → 0.4 | 1 → 1 | baixa → baixa |
| T9 | T9.7 | T9.7 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4.1 → 0.1 | 10.5 → 0.4 | 1 → 2 | baixa → baixa |
| T9 | T9.7 | T9.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.8 → 0 | 1.8 → 0 | 1 → 1 | baixa → baixa |
| T9 | T9.7 | T9.7 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.3 → 0.1 | 12.5 → 1.1 | 1 → 1 | baixa → baixa |
| T9 | T9.7 | T9.7 N4 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1 → 0 | 2.5 → 0 | 1 → 1 | baixa → baixa |
| T9 | T9.8 | T9.8 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2.9 → 0 | 7.4 → 0 | 1 → 1 | baixa → baixa |
| T9 | T9.8 | T9.8 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6.6 → 0 | 15.8 → 0 | 1 → 1 | baixa → baixa |
| T9 | T9.8 | T9.8 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.3 → 0 | 12.6 → 0.2 | 1 → 1 | baixa → baixa |
| T9 | T9.9 | T9.9 N1 A | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 7.6 → 0 | 17.2 → 0.7 | 1 → 1 | baixa → baixa |
| T9 | T9.9 | T9.9 N1 B | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 23.9 → 20 | 28.5 → 20.9 | 1 → 1 | baixa → baixa |
| T9 | T9.9 | T9.9 N1 C | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.7 → 0 | 8.3 → 0.9 | 1 → 1 | baixa → baixa |
