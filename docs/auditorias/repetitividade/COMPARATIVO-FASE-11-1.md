# Fase 11.1: antes e depois da Frente A

Clube da Harmonia · 28/12/2026 · branch `feat/fase-11-1-diversidade-rodadas`. Comparação da [auditoria](RELATORIO.md) (antes: `main` em `4de5236`) com os geradores implementados na Fase 11.1 (depois), pelos mesmos scripts e as mesmas sementes: **1.000 rodadas em cada uma das 186 unidades** da T1 à T9 (10.000 questões por unidade). As regras implementadas estão em [docs/arquitetura.md](../../arquitetura.md#diversidade-das-questões-diretriz-permanente-fases-111-e-112); a matriz completa de hoje, em [MATRIZ.md](MATRIZ.md).

Receitas, cotas, correção, progressão, banco e telas não mudaram. A repetição é medida pela assinatura **da auditoria** (K1, K2, K3 de `scripts/lib/signatures.ts`), não pela do produto, para a régua ser a mesma do diagnóstico (diferenças entre as duas na seção 7).

## 1. Resumo

| Indicador (por unidade) | Antes: média · p95 · máx. | Depois: média · p95 · máx. |
|---|---|---|
| Repetição dentro da rodada (R1 + R2 + R3), % das questões | 2,78 · 14,0 · 24,1 | **0,77** · 5,0 · 20,0 |
| R1, repetição exata | 1,15 · 6,4 · 21,2 | 0,26 · 0,5 · 10,2 |
| R2, a mesma questão reembaralhada | 0,54 · 2,4 · 20,0 | 0,28 · 0,0 · 20,0 |
| R3, semântica (mesmo estímulo e resposta, outros distratores) | 1,09 · 6,8 · 17,3 | 0,24 · 1,9 · 5,8 |
| Rodadas com alguma repetição, % das rodadas | 19,7 · 90,8 · 100 | 6,6 · 46,3 · 100 |
| Rodadas com 2 ou mais repetições, % das rodadas | 6,4 · 43,8 · 100 | 1,1 · 0,2 · 100 |
| Maior concentração da mesma questão numa rodada | máx. 5 | máx. 3 |
| Unidades com repetição ≥ 5% · ≥ 10% · ≥ 20% | 34 · 22 · 2 | **11 · 7 · 1** |
| Sobreposição com a rodada anterior, % das questões | 20,9 · 64,3 · 84,1 | 22,0 · 68,9 · 91,5 |
| Sobreposição com as 3 anteriores | 34,0 · 84,9 · 95,6 | 34,6 · 89,0 · 97,9 |
| Rodadas impossíveis (o motor desiste depois de 300 tentativas) | 0 em 186.000 | 0 em 186.000 |

As referências do protótipo eram 2,75% → 0,71% e 22 → 7 unidades com repetição ≥ 10%. O resultado (0,77% e 7) fica perto, sem relaxar nenhuma regra: a diferença está no peso dado à semelhança (o produto mantém os distratores de uma escolha entre duas; seção 7).

Criticidade (limiares **diagnósticos** de `scripts/lib_crit.py`, não regra oficial): antes 19 críticas, 16 altas, 23 médias e 128 baixas; depois **20, 10, 24 e 132**. O número de críticas não cai porque a maioria delas vem da sobreposição entre rodadas em bancos pequenos, que a Frente A não trata (seção 4).

## 2. As famílias em que o lugar da resposta decide o estímulo (A3)

Das 20 combinações de nível e família da auditoria (`estimulo-por-posicao.csv`), 15 passaram a usar `eachPlaceOnce` (FN, NF, FV, VF, RN, NR, AI e EM02). Em NM, ES e P2 cada lugar já vinha uma vez por rodada, e A3 e F6 só têm uma questão possível. Depois da revisão do PR, A4, A5 e A6 da T6.2 N2 também passaram a usá-lo (seção 3.1). Com uma questão só da família na rodada (revisões), a posição volta ao balanceamento comum da rodada. Repetição exata dentro da família:

| Nível | Família | Por rodada · questões possíveis | Antes → depois |
|---|---|---|---|
| T5.2 N1 | FN · NF | 4 · 4 | 21,3% → 0 |
| T5.3 N1 | VF | 3 · 3 | 22,5% → 0 |
| T5.3 N1 | FV | 4 · 3 | 32,3% → 25% (forçada: 4 pedidas, 3 possíveis) |
| T5.3 N2 | FV · VF | 4 e 3 · 4 | 21% e 14,8% → 0 |
| T5.5 N1 | RN · NR | 4 e 3 · 4 | 21,5% e 14,6% → 0 |
| T5.7 N1 | AI | 4 · 3 | 25% → 25% (forçada) |
| T8.1 N1 | EM02 | 3 · 2 | 33,3% → 33,3% (forçada) |

## 3. Repetições que continuam (repetição ≥ 5% depois)

| Unidade | Antes → depois | Família e causa |
|---|---|---|
| T8.1 N2 | 20 → 20 | **EM04 ×3, uma escala possível** (Dó maior): R2 por construção. Receita, Frente C. |
| T5.7 N1 | 19,9 → 14,3 | **AI ×4 com 3 possíveis** (forçada); AL ×3 com 5 possíveis: o que resta é R3 da régua da auditoria (escolha entre dois; seção 7). |
| T5.3 N1 | 24,1 → 13 | **FV ×4 com 3 possíveis** (forçada); VC 10% de R3. |
| T6.2 N1 | 11 → 10 | **A3 ×2, uma questão possível**: R2 por construção. |
| T8.1 N1 | 12 → 10 | **EM02 ×3 com 2 possíveis** (forçada). |
| T9.2 N2 | 10 → 10 | **AC13 ×2, um par possível** (Fá♯ e Dó♯): R2 por construção. |
| T9.3 N2 | 10 → 10 | **AC20 ×2, um par possível**: R2 por construção. |
| T6.8 N1 | 18,6 → 7,2 | O1 e O2 ×4 com 2 fórmulas (2/4 e 3/4), cada uma duas vezes por regra da ficha: o mesmo compasso volta, só o timbre muda. Seção 3.1. |
| T9.4 N1 | 8,9 → 5,8 | AC23 e AC24: só R3 (mesmo estímulo e resposta, outras opções): semelhança, permitida. |
| T2.5 N1 | 15,9 → 5,6 | V1 e V2: só R3 da régua da auditoria, que ignora o trecho do teclado; para o produto, outro trecho é outra questão. |
| T3.3 N1 | 6,8 → 5 | SG: as duas formas vêm em turno (2 e 1 por rodada, regra da ficha) e a forma "linha da clave" tem poucas questões. |

**Os 7 níveis com repetição forçada pela receita continuam identificados** (T5.3 N1, T5.7 N1, T6.2 N1, T8.1 N1, T8.1 N2, T9.2 N2, T9.3 N2): são exatamente os 7 com repetição ≥ 10% depois, e nenhuma receita foi alterada. As propostas para eles estão em [DECISOES-PEDAGOGICAS.md](DECISOES-PEDAGOGICAS.md) e esperam decisão (Frente C).

### 3.1 T6.2 N2 e T6.8 N1: `eachPlaceOnce` avaliado na revisão do PR #82

**T6.2 N2: aplicado em A4, A5 e A6.** As três famílias têm 3 respostas (agrupamento de 2, 3 ou 4 tempos), e a resposta decide o que se ouve ou vê; só o timbre ou a forma da pergunta mudam. O balanceamento comum das respostas de 3 opções às vezes dava à mesma família o mesmo agrupamento duas vezes (A5 em 300 rodadas: 331, 297 e 272 por lugar). Com `eachPlaceOnce(3)`, cada agrupamento vem uma vez antes de repetir (A5 e A6: um de cada; A4, com 4 questões: 2, 1 e 1, o extra girando pela rodada). Resultado com 1.000 rodadas:

| T6.2 N2 | Fase 11.1 | Com `eachPlaceOnce` |
|---|---|---|
| Repetição dentro da rodada | 7,3% | **1,1%** |
| Rodadas com alguma repetição | 55,9% | 11,4% |
| A4 · A5 · A6 (questões repetidas dentro da família) | 7,7 · 4,6 · 9,4% | 2,9 · 0 · 0% |
| Sobreposição com a rodada anterior | 59,8% | 62,5% |

A participação de cada família, as tentativas de rodada (1,0) e o desvio de posição da resposta (0,67 ponto) não mudaram; nenhuma rodada impossível; o balanceamento das respostas da rodada (diferença de no máximo 1 por lugar) continua conferido pelos testes. Nas revisões da T6.9, essas famílias têm uma questão só e voltam ao balanceamento comum: nada mudou nelas. Nenhum outro nível mudou. O que resta (1,1%) é o A4: 4 questões para 3 agrupamentos, então um agrupamento volta em toda rodada, diferente só se o timbre for outro. A sobreposição com a rodada anterior subiu 2,7 pontos, pelo mesmo efeito da seção 4, e o nível passa a "crítica" pelo limiar diagnóstico (sobreposição ≥ 60% com até 20 questões diferentes).

**T6.8 N1: não aplicado, sem efeito.** O1 e O2 já sorteiam o lugar sem reposição com `eachTarget`, que dá cada fórmula o mesmo número de vezes, como pede a ficha (em 300 rodadas: 600 e 600). A repetição de 7,2% vem da receita e do timbre: 4 questões para 2 fórmulas (2/4 e 3/4), cada uma duas vezes, com o mesmo pulsar e só o timbre (tique ou madeira) mudando. O timbre vem de uma alternância da rodada inteira (`timbreOf`, `evenly` em todas as questões ouvidas da T6), que as candidatas não podem reordenar sem mexer nessa regra auditiva. Reduzir mais exige mudar a cota (Frente C) ou a regra do timbre, e as duas coisas estão fora do escopo desta fase. (O PR atribuía as duas repetições ao balanceamento de posições, o que só vale para a T6.2 N2.)

### 3.2 Aprovações técnicas (revisão do PR #82, 28/12/2026)

O Guilherme aprovou as decisões técnicas da Fase 11.1: a assinatura do produto diferente da régua da auditoria, os pesos (mesma questão 1000, semelhante 1), a família com uma questão só na rodada voltando ao balanceamento comum, o estado da rodada só no `DrawState`, a assinatura exportada pelo pacote, a exceção da T3.3 N1 e o tempo-limite de 30 s nos testes de `packages/games`. Com estas condições:

- **O limite de 1% de repetição evitável** (`variety.test.ts`) é uma **referência técnica** contra regressão do motor, **não um critério pedagógico validado**.
- **A exceção da T3.3 N1** (até 3%, pelas duas formas do SG em turno) é **provisória**: será revista com a Frente C ou com a validação da etapa.
- **O tempo-limite de 30 s** vale para o pacote inteiro. Dar tempo-limite próprio só aos testes mais pesados fica como **melhoria futura, não impeditiva**.

## 4. Efeito colateral: sobreposição entre rodadas nos bancos pequenos

A sobreposição média com a rodada anterior subiu um ponto (20,9% → 21,9%) e, nos níveis com até cerca de 20 questões diferentes, até 17 pontos: T5.2 N1 72,8 → 89,4; T5.3 N1 79,6 → 91,5; T4.1 N1 55,3 → 70,6; T3.5 N1 53,9 → 68,9; T2.5 N1 56 → 62,2. Era esperado: sem repetir dentro da rodada, cada rodada cobre mais do banco, e duas rodadas seguidas passam a ter mais questões em comum. Por isso T2.5 N1 e T4.1 N1 passam de "alta" a "crítica" pelo limiar diagnóstico (sobreposição ≥ 60% com até 20 questões diferentes). O aluno vê menos repetição dentro da rodada e, nesses níveis, um pouco mais de "já vi isso na rodada passada". A Frente B (memória das 3 últimas rodadas) é o que trata isso; os bancos pequenos por definição, a Frente C.

## 5. Distribuição, balanceamento e desempenho

- **Famílias:** a participação de cada família em cada unidade é idêntica antes e depois (as cotas vêm da receita, e o lugar de cada família na rodada não muda). Nenhuma família sumiu nem apareceu.
- **Conteúdos:** a maior mudança na participação de um conteúdo é de 3,6 pontos (T6.4 N1: a resposta mais frequente caiu de 13,6% para 10%, ficando mais uniforme). 51 rótulos de "resposta" da auditoria mudaram de nome porque a chave da resposta agora é o valor (A2), sem mudar a distribuição.
- **Posição da resposta certa:** o desvio máximo por unidade é o mesmo (média 1,95 pontos; o motor decide as posições antes de sortear as candidatas).
- **Tentativas de rodada** (`check` da ficha e regras de sequência): média 1,085 → 1,082; máximo 20 → 20.
- **Sorteios por rodada:** média 10,85 → 11,65 (as candidatas extras só aparecem quando a primeira repete).
- **Tempo para montar uma rodada** (100 × 10 rodadas por unidade, máquina de desenvolvimento; varia alguns por cento de uma medição para outra): média por unidade 0,69 → 0,78 a 0,82 ms; p95 entre unidades 4,8 → 4,5 a 6,2 ms; pior rodada 88 ms (T9.8 N2, um pico isolado) → 75 a 89 ms (T2.7 N2 e N3, que já levavam até 78 ms antes, pelo próprio sorteio do teclado). Desprezível perto dos ~324 ms de rede medidos na Fase 9.1.
- **Mesma semente, mesma rodada:** conferido em todos os níveis (`variety.test.ts`). O Desafio do dia usa a data e a turma como semente e passa pelo mesmo motor, então continua igual para a turma inteira.

## 6. T8

A Frente A quase não muda a T8: as construções da escala inteira já eram de escalas diferentes na mesma rodada, exceto na T8.1 N2, em que as 3 EM04 são, por receita, a mesma escala de Dó maior com o banco reembaralhado (20% de R2 antes e depois). Na jornada mínima, a mesma construção continua 7 vezes; com repetições de nível, até 32. A redução do que motivou a auditoria depende da Frente C (proposta EM04 ×1, EM05 ×4, EM06 ×5, ainda não aprovada) e, entre rodadas, da Frente B.

## 7. Limitações

- **Duas assinaturas.** A do produto (`questionSignatures`) mantém como diferença os distratores de uma escolha entre duas, os sons comparados por rótulo e o trecho do teclado; a K3 da auditoria ignora os distratores e, na versão "sem janela", o teclado. Por isso parte do R3 que sobra (T5.7 N1 AL, T2.5 N1) é diferença que o produto considera legítima.
- **Preferência, não proibição.** A rodada pode repetir quando a família não tem outra questão, ou quando as 8 candidatas repetem porque o que varia vem de uma regra da rodada inteira, como o timbre da T6 (seção 3.1).
- **Sem dados de alunos.** Os números são de simulação; a percepção de repetição só se confirma com os alunos.
- Tempo medido numa máquina só; o servidor da homologação é outro.

## 8. Por parte

| Parte | Unidades | Repetição % antes → depois (média) | Pior unidade depois | Sobrep. anterior % antes → depois (média) |
|---|---|---|---|---|
| T1.1 | 1 | 0 → 0 | T1.1 N1 (0) | 10.8 → 10.8 |
| T1.2 | 5 | 0 → 0 | T1.2 N1 (0) | 5.6 → 5.6 |
| T1.3 | 4 | 0 → 0 | T1.3 N1 (0) | 3.5 → 3.5 |
| T1.4 | 3 | 0 → 0 | T1.4 N1 (0) | 2.7 → 2.7 |
| T1.5 | 3 | 0 → 0 | T1.5 N1 (0) | 5.1 → 5.1 |
| T1.6 | 3 | 0 → 0 | T1.6 N1 (0) | 17.7 → 17.7 |
| T1.7 | 3 | 0 → 0 | T1.7 N1 (0) | 0.6 → 0.6 |
| T2.1 | 1 | 0 → 0 | T2.1 N1 (0) | 14.2 → 14.2 |
| T2.2 | 1 | 4.9 → 0 | T2.2 N1 (0) | 39.4 → 42.4 |
| T2.3 | 3 | 0.2 → 0 | T2.3 N1 (0) | 11 → 11 |
| T2.4 | 3 | 0 → 0 | T2.4 N1 (0) | 18.2 → 18.2 |
| T2.5 | 3 | 5.3 → 1.9 | T2.5 N1 (5.6) | 40.9 → 43 |
| T2.6 | 2 | 0.9 → 0.1 | T2.6 N1 (0.3) | 26.4 → 26.4 |
| T2.7 | 3 | 0 → 0 | T2.7 N1 (0) | 10.4 → 10.4 |
| T2.8 | 2 | 0.3 → 0 | T2.8 N1 (0) | 5.1 → 5.2 |
| T3.1 | 2 | 9.4 → 1 | T3.1 N1 (2.1) | 52.4 → 56 |
| T3.2 | 2 | 0.7 → 0 | T3.2 N1 (0) | 10.1 → 10.1 |
| T3.3 | 1 | 6.8 → 5 | T3.3 N1 (5) | 76 → 76.8 |
| T3.4 | 2 | 16.4 → 0.4 | T3.4 N1 (0.8) | 41 → 52.5 |
| T3.5 | 2 | 12.6 → 1 | T3.5 N1 (1.9) | 44.2 → 53.2 |
| T3.6 | 3 | 4.9 → 0 | T3.6 N1 (0) | 12.6 → 13.9 |
| T3.7 | 2 | 1.4 → 0.6 | T3.7 N1 (1.1) | 4.8 → 5 |
| T3.8 | 2 | 0.3 → 0 | T3.8 N1 (0) | 7.1 → 7.1 |
| T4.1 | 1 | 16.7 → 1.2 | T4.1 N1 (1.2) | 55.3 → 70.6 |
| T4.2 | 2 | 8.8 → 0 | T4.2 N1 (0) | 23.2 → 28 |
| T4.3 | 1 | 6.3 → 0.1 | T4.3 N1 (0.1) | 28.3 → 31.3 |
| T4.4 | 1 | 6.1 → 0.1 | T4.4 N1 (0.1) | 28.9 → 31.4 |
| T4.5 | 2 | 1.5 → 0.7 | T4.5 N2 (1.4) | 17.4 → 17.4 |
| T4.6 | 2 | 5.2 → 0 | T4.6 N1 (0) | 20.7 → 21.9 |
| T4.7 | 2 | 6.5 → 0 | T4.7 N1 (0.1) | 15.8 → 20.1 |
| T4.8 | 1 | 0 → 0 | T4.8 N1 (0) | 1.6 → 1.6 |
| T4.9 | 2 | 0 → 0 | T4.9 N1 (0) | 6.8 → 6.8 |
| T5.1 | 1 | 3.4 → 0 | T5.1 N1 (0) | 40.4 → 42.2 |
| T5.2 | 3 | 10.9 → 1.1 | T5.2 N1 (2.2) | 39.9 → 47.4 |
| T5.3 | 3 | 17.4 → 5.8 | T5.3 N1 (13) | 62.6 → 70.2 |
| T5.4 | 2 | 1.3 → 1 | T5.4 N1 (2) | 30.4 → 30.5 |
| T5.5 | 2 | 9.5 → 0.5 | T5.5 N2 (0.9) | 57.4 → 63.6 |
| T5.6 | 3 | 1.1 → 0 | T5.6 N1 (0) | 31.5 → 31.7 |
| T5.7 | 3 | 8.6 → 4.8 | T5.7 N1 (14.3) | 36.5 → 37.6 |
| T5.8 | 4 | 0.6 → 0.6 | T5.8 N1 (2.4) | 13.6 → 13.6 |
| T6.1 | 1 | 1.9 → 0 | T6.1 N1 (0) | 10.9 → 11.3 |
| T6.2 | 2 | 12 → 5.5 | T6.2 N1 (10) | 51 → 53.5 |
| T6.3 | 3 | 2.5 → 0.7 | T6.3 N1 (2.1) | 35.7 → 36.4 |
| T6.4 | 3 | 1.2 → 0 | T6.4 N1 (0) | 34.8 → 34.8 |
| T6.5 | 2 | 0.5 → 0 | T6.5 N1 (0) | 17 → 16.9 |
| T6.6 | 2 | 0 → 0 | T6.6 N1 (0) | 3.2 → 3.2 |
| T6.7 | 2 | 0.8 → 0 | T6.7 N1 (0) | 50 → 50.1 |
| T6.8 | 3 | 8.4 → 3.3 | T6.8 N1 (7.2) | 46 → 50.4 |
| T6.9 | 4 | 0 → 0 | T6.9 N1 (0) | 11.7 → 11.7 |
| T7.1 | 1 | 0.4 → 0 | T7.1 N1 (0) | 3 → 3 |
| T7.2 | 2 | 0.7 → 0.4 | T7.2 N1 (0.8) | 11.6 → 11.5 |
| T7.3 | 2 | 0 → 0 | T7.3 N1 (0) | 25.2 → 25.2 |
| T7.4 | 2 | 2.3 → 0 | T7.4 N1 (0) | 32.6 → 33.2 |
| T7.5 | 3 | 1.6 → 0 | T7.5 N1 (0) | 7 → 7.2 |
| T7.6 | 3 | 0.9 → 0 | T7.6 N1 (0) | 3.6 → 3.7 |
| T7.7 | 2 | 0 → 0 | T7.7 N1 (0) | 1.8 → 1.8 |
| T7.8 | 1 | 0 → 0 | T7.8 N1 (0) | 2.3 → 2.3 |
| T7.9 | 3 | 0 → 0 | T7.9 N1 (0) | 7.6 → 7.6 |
| T7.10 | 2 | 0 → 0 | T7.10 N1 (0) | 0.8 → 0.8 |
| T7.11 | 4 | 0 → 0 | T7.11 N1 (0) | 2.9 → 2.9 |
| T8.1 | 2 | 16 → 15 | T8.1 N2 (20) | 41 → 41.2 |
| T8.2 | 3 | 2.4 → 0 | T8.2 N1 (0) | 32.6 → 33.5 |
| T8.3 | 2 | 2.7 → 0.9 | T8.3 N2 (1.7) | 18.1 → 18.8 |
| T8.4 | 2 | 0 → 0 | T8.4 N1 (0) | 43.8 → 43.8 |
| T8.5 | 2 | 0 → 0 | T8.5 N1 (0) | 43.6 → 43.6 |
| T8.6 | 2 | 1.6 → 0.2 | T8.6 N1 (0.5) | 11.1 → 11.5 |
| T8.7 | 3 | 0.7 → 0 | T8.7 N2 (0.1) | 6.3 → 6.3 |
| T8.8 | 3 | 0.9 → 0.2 | T8.8 N2 (0.6) | 5 → 5 |
| T8.9 | 2 | 0.4 → 0 | T8.9 N1 (0) | 2.4 → 2.4 |
| T8.10 | 3 | 0 → 0 | T8.10 N1 A (0) | 10.8 → 10.8 |
| T9.1 | 2 | 0.2 → 0 | T9.1 N1 (0) | 9.9 → 9.9 |
| T9.2 | 2 | 5.9 → 5 | T9.2 N2 (10) | 50 → 50.6 |
| T9.3 | 2 | 5.4 → 5 | T9.3 N2 (10) | 50.2 → 49.9 |
| T9.4 | 3 | 4.7 → 2.2 | T9.4 N1 (5.8) | 33.6 → 34.5 |
| T9.5 | 2 | 0 → 0 | T9.5 N1 (0) | 79.2 → 79.2 |
| T9.6 | 3 | 0.3 → 0 | T9.6 N1 (0) | 2.3 → 2.3 |
| T9.7 | 4 | 0.3 → 0 | T9.7 N1 (0) | 2.8 → 2.8 |
| T9.8 | 3 | 1.1 → 0 | T9.8 N1 (0) | 4.8 → 4.9 |
| T9.9 | 3 | 0 → 0 | T9.9 N1 A (0) | 11.7 → 11.7 |

## 9. Por nível

Repetição = R1 + R2 + R3 (% das 10 questões que repetem outra da mesma rodada, média de 1.000 rodadas). Sobreposição = % das questões cuja forma K3 esteve na rodada anterior. Maior concentração = máximo de vezes que a mesma questão apareceu numa rodada.

| Etapa | Parte | Nível | Repetição % antes → depois | R1 % | R2 % | R3 % | Sobrep. anterior % | Maior concentração | Criticidade antes → depois |
|---|---|---|---|---|---|---|---|---|---|
| T1 | T1.1 | T1.1 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 10.8 → 10.8 | 1 → 1 | baixa → baixa |
| T1 | T1.2 | T1.2 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.2 → 3.2 | 1 → 1 | baixa → baixa |
| T1 | T1.2 | T1.2 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.2 → 5.2 | 1 → 1 | baixa → baixa |
| T1 | T1.2 | T1.2 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6.2 → 6.2 | 1 → 1 | baixa → baixa |
| T1 | T1.2 | T1.2 N4 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 12.6 → 12.6 | 1 → 1 | baixa → baixa |
| T1 | T1.2 | T1.2 N5 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.6 → 0.6 | 1 → 1 | baixa → baixa |
| T1 | T1.3 | T1.3 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2.2 → 2.2 | 1 → 1 | baixa → baixa |
| T1 | T1.3 | T1.3 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.4 → 3.4 | 1 → 1 | baixa → baixa |
| T1 | T1.3 | T1.3 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 8.1 → 8.1 | 1 → 1 | baixa → baixa |
| T1 | T1.3 | T1.3 N4 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.2 → 0.2 | 1 → 1 | baixa → baixa |
| T1 | T1.4 | T1.4 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3 → 3 | 1 → 1 | baixa → baixa |
| T1 | T1.4 | T1.4 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2 → 2 | 1 → 1 | baixa → baixa |
| T1 | T1.4 | T1.4 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.1 → 3.1 | 1 → 1 | baixa → baixa |
| T1 | T1.5 | T1.5 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6 → 6 | 1 → 1 | baixa → baixa |
| T1 | T1.5 | T1.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.7 → 3.7 | 1 → 1 | baixa → baixa |
| T1 | T1.5 | T1.5 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.6 → 5.6 | 1 → 1 | baixa → baixa |
| T1 | T1.6 | T1.6 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 20.4 → 20.4 | 1 → 1 | baixa → baixa |
| T1 | T1.6 | T1.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 18 → 18 | 1 → 1 | baixa → baixa |
| T1 | T1.6 | T1.6 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 14.8 → 14.8 | 1 → 1 | baixa → baixa |
| T1 | T1.7 | T1.7 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.3 → 0.3 | 2 → 1 | baixa → baixa |
| T1 | T1.7 | T1.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.7 → 0.7 | 1 → 1 | baixa → baixa |
| T1 | T1.7 | T1.7 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.8 → 0.8 | 2 → 1 | baixa → baixa |
| T2 | T2.1 | T2.1 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 14.2 → 14.2 | 1 → 1 | baixa → baixa |
| T2 | T2.2 | T2.2 N1 | 4.9 → 0 | 4.9 → 0 | 0 → 0 | 0 → 0 | 39.4 → 42.4 | 2 → 2 | média → média |
| T2 | T2.3 | T2.3 N1 | 0.4 → 0 | 0.4 → 0 | 0 → 0 | 0 → 0 | 15.4 → 15.5 | 2 → 1 | baixa → baixa |
| T2 | T2.3 | T2.3 N2 | 0.2 → 0 | 0.2 → 0 | 0 → 0 | 0 → 0 | 11.6 → 11.6 | 2 → 1 | baixa → baixa |
| T2 | T2.3 | T2.3 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6 → 6 | 1 → 1 | baixa → baixa |
| T2 | T2.4 | T2.4 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 24.8 → 24.8 | 1 → 1 | baixa → baixa |
| T2 | T2.4 | T2.4 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 18.7 → 18.7 | 1 → 1 | baixa → baixa |
| T2 | T2.4 | T2.4 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 11 → 11 | 1 → 1 | baixa → baixa |
| T2 | T2.5 | T2.5 N1 | 15.9 → 5.6 | 0 → 0 | 0 → 0 | 15.9 → 5.6 | 56 → 62.2 | 3 → 2 | alta → crítica |
| T2 | T2.5 | T2.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 54.2 → 54.2 | 1 → 1 | alta → alta |
| T2 | T2.5 | T2.5 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 12.5 → 12.5 | 1 → 1 | baixa → baixa |
| T2 | T2.6 | T2.6 N1 | 1.8 → 0.3 | 1.8 → 0.3 | 0 → 0 | 0 → 0 | 40.3 → 40.3 | 3 → 2 | média → média |
| T2 | T2.6 | T2.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 12.5 → 12.5 | 1 → 1 | baixa → baixa |
| T2 | T2.7 | T2.7 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 29 → 29 | 1 → 1 | baixa → baixa |
| T2 | T2.7 | T2.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.5 → 1.5 | 1 → 1 | baixa → baixa |
| T2 | T2.7 | T2.7 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.8 → 0.8 | 2 → 1 | baixa → baixa |
| T2 | T2.8 | T2.8 N1 | 0.3 → 0 | 0.3 → 0 | 0 → 0 | 0 → 0 | 6.4 → 6.5 | 2 → 1 | baixa → baixa |
| T2 | T2.8 | T2.8 N2 | 0.3 → 0 | 0.3 → 0 | 0 → 0 | 0 → 0 | 3.7 → 3.8 | 2 → 1 | baixa → baixa |
| T3 | T3.1 | T3.1 N1 | 12.3 → 2.1 | 4.4 → 0 | 0.5 → 0 | 7.4 → 2.1 | 46 → 50.4 | 2 → 2 | alta → alta |
| T3 | T3.1 | T3.1 N2 | 6.4 → 0 | 0 → 0 | 0.2 → 0 | 6.2 → 0 | 58.7 → 61.5 | 4 → 2 | alta → alta |
| T3 | T3.2 | T3.2 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 8.3 → 8.3 | 1 → 1 | baixa → baixa |
| T3 | T3.2 | T3.2 N2 | 1.4 → 0 | 1.3 → 0 | 0 → 0 | 0.1 → 0 | 11.9 → 11.9 | 2 → 1 | baixa → baixa |
| T3 | T3.3 | T3.3 N1 | 6.8 → 5 | 2.2 → 1.6 | 1.3 → 0 | 3.4 → 3.4 | 76 → 76.8 | 2 → 2 | crítica → crítica |
| T3 | T3.4 | T3.4 N1 | 19 → 0.8 | 0.3 → 0 | 1.4 → 0 | 17.3 → 0.8 | 43.4 → 57.8 | 5 → 2 | alta → alta |
| T3 | T3.4 | T3.4 N2 | 13.8 → 0.1 | 0.1 → 0 | 0.7 → 0 | 12.9 → 0.1 | 38.5 → 47.2 | 4 → 2 | alta → média |
| T3 | T3.5 | T3.5 N1 | 17.9 → 1.9 | 0.3 → 0 | 0.9 → 0 | 16.7 → 1.9 | 53.9 → 68.9 | 4 → 2 | alta → alta |
| T3 | T3.5 | T3.5 N2 | 7.3 → 0 | 0 → 0 | 0.4 → 0 | 6.8 → 0 | 34.6 → 37.4 | 3 → 1 | média → média |
| T3 | T3.6 | T3.6 N1 | 8.2 → 0 | 8.3 → 0 | 0 → 0 | 0 → 0 | 21.2 → 24.2 | 4 → 1 | média → baixa |
| T3 | T3.6 | T3.6 N2 | 3.3 → 0 | 2.5 → 0 | 0 → 0 | 0.8 → 0 | 9.1 → 9.6 | 3 → 1 | baixa → baixa |
| T3 | T3.6 | T3.6 N3 | 3.2 → 0 | 3.2 → 0 | 0 → 0 | 0 → 0 | 7.6 → 7.9 | 3 → 1 | baixa → baixa |
| T3 | T3.7 | T3.7 N1 | 1.5 → 1.1 | 0.4 → 0 | 0.1 → 0 | 1 → 1.1 | 4.5 → 4.5 | 3 → 3 | baixa → baixa |
| T3 | T3.7 | T3.7 N2 | 1.2 → 0.2 | 1.1 → 0 | 0 → 0 | 0.2 → 0.2 | 5.2 → 5.5 | 3 → 2 | baixa → baixa |
| T3 | T3.8 | T3.8 N1 | 0.6 → 0 | 0 → 0 | 0 → 0 | 0.6 → 0 | 9.3 → 9.4 | 2 → 1 | baixa → baixa |
| T3 | T3.8 | T3.8 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4.8 → 4.8 | 1 → 1 | baixa → baixa |
| T4 | T4.1 | T4.1 N1 | 16.7 → 1.2 | 1.8 → 0 | 4.6 → 0.2 | 10.3 → 1 | 55.3 → 70.6 | 4 → 2 | alta → crítica |
| T4 | T4.2 | T4.2 N1 | 11.2 → 0 | 1.9 → 0 | 0.5 → 0 | 8.8 → 0 | 30.3 → 37.1 | 4 → 2 | alta → média |
| T4 | T4.2 | T4.2 N2 | 6.3 → 0 | 0.8 → 0 | 0 → 0 | 5.5 → 0 | 16.1 → 18.9 | 4 → 1 | média → baixa |
| T4 | T4.3 | T4.3 N1 | 6.3 → 0.1 | 1 → 0 | 0.3 → 0 | 4.9 → 0.1 | 28.3 → 31.3 | 3 → 2 | média → média |
| T4 | T4.4 | T4.4 N1 | 6.1 → 0.1 | 0.8 → 0 | 0.3 → 0 | 5 → 0.1 | 28.9 → 31.4 | 3 → 2 | média → média |
| T4 | T4.5 | T4.5 N1 | 1.1 → 0 | 0 → 0 | 0.1 → 0 | 1.1 → 0 | 9.6 → 9.7 | 2 → 1 | baixa → baixa |
| T4 | T4.5 | T4.5 N2 | 1.9 → 1.4 | 0.3 → 0 | 0.3 → 0 | 1.3 → 1.4 | 25.1 → 25.2 | 2 → 2 | baixa → baixa |
| T4 | T4.6 | T4.6 N1 | 4.7 → 0 | 1.1 → 0 | 0 → 0 | 3.6 → 0 | 18 → 19 | 2 → 1 | baixa → baixa |
| T4 | T4.6 | T4.6 N2 | 5.8 → 0 | 1.3 → 0 | 0 → 0 | 4.5 → 0 | 23.4 → 24.9 | 2 → 1 | média → baixa |
| T4 | T4.7 | T4.7 N1 | 12.1 → 0.1 | 12.1 → 0.1 | 0 → 0 | 0 → 0 | 28 → 36.4 | 4 → 2 | crítica → média |
| T4 | T4.7 | T4.7 N2 | 0.9 → 0 | 0.9 → 0 | 0 → 0 | 0 → 0 | 3.7 → 3.9 | 2 → 1 | baixa → baixa |
| T4 | T4.8 | T4.8 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.6 → 1.6 | 2 → 2 | baixa → baixa |
| T4 | T4.9 | T4.9 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.7 → 5.7 | 1 → 1 | baixa → baixa |
| T4 | T4.9 | T4.9 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 8 → 8 | 1 → 1 | baixa → baixa |
| T5 | T5.1 | T5.1 N1 | 3.4 → 0 | 1 → 0 | 2.4 → 0 | 0 → 0 | 40.4 → 42.2 | 2 → 1 | média → média |
| T5 | T5.2 | T5.2 N1 | 18.8 → 2.2 | 17 → 0 | 0 → 0 | 1.8 → 2.3 | 72.8 → 89.4 | 2 → 2 | crítica → crítica |
| T5 | T5.2 | T5.2 N2 | 14 → 1.2 | 2.1 → 0.1 | 3.5 → 0 | 8.4 → 1.1 | 42.3 → 48.2 | 3 → 2 | alta → média |
| T5 | T5.2 | T5.2 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4.6 → 4.6 | 1 → 1 | baixa → baixa |
| T5 | T5.3 | T5.3 N1 | 24.1 → 13 | 21.2 → 10.2 | 0 → 0 | 3 → 2.8 | 79.6 → 91.5 | 3 → 2 | crítica → crítica |
| T5 | T5.3 | T5.3 N2 | 15.9 → 2.3 | 13.9 → 0 | 0 → 0 | 2 → 2.3 | 64.3 → 74.4 | 2 → 2 | crítica → crítica |
| T5 | T5.3 | T5.3 N3 | 12.3 → 2.2 | 2.6 → 0 | 1 → 0 | 8.7 → 2.3 | 43.9 → 44.6 | 4 → 2 | alta → média |
| T5 | T5.4 | T5.4 N1 | 2.4 → 2 | 2.4 → 2 | 0 → 0 | 0 → 0 | 40.9 → 40.9 | 2 → 2 | média → média |
| T5 | T5.4 | T5.4 N2 | 0.2 → 0 | 0.1 → 0 | 0 → 0 | 0.2 → 0 | 20 → 20.1 | 2 → 1 | baixa → baixa |
| T5 | T5.5 | T5.5 N1 | 13 → 0 | 13 → 0 | 0 → 0 | 0 → 0 | 75 → 84.9 | 2 → 1 | crítica → crítica |
| T5 | T5.5 | T5.5 N2 | 5.9 → 0.9 | 0.7 → 0 | 1.3 → 0 | 3.9 → 0.9 | 39.8 → 42.3 | 3 → 2 | média → média |
| T5 | T5.6 | T5.6 N1 | 2.3 → 0 | 1 → 0 | 0 → 0 | 1.3 → 0 | 26 → 26.4 | 3 → 1 | baixa → baixa |
| T5 | T5.6 | T5.6 N2 | 0.9 → 0 | 0.3 → 0 | 0 → 0 | 0.6 → 0 | 35.8 → 35.8 | 3 → 1 | média → média |
| T5 | T5.6 | T5.6 N3 | 0.2 → 0 | 0.1 → 0 | 0 → 0 | 0.1 → 0 | 32.8 → 32.8 | 2 → 1 | média → média |
| T5 | T5.7 | T5.7 N1 | 19.9 → 14.3 | 12.4 → 10 | 3.4 → 0 | 4.1 → 4.3 | 67.6 → 70.4 | 3 → 3 | crítica → crítica |
| T5 | T5.7 | T5.7 N2 | 2.7 → 0 | 0 → 0 | 0 → 0 | 2.7 → 0 | 26.5 → 26.8 | 3 → 1 | baixa → baixa |
| T5 | T5.7 | T5.7 N3 | 3.1 → 0 | 0 → 0 | 0.1 → 0 | 2.9 → 0 | 15.3 → 15.7 | 3 → 1 | baixa → baixa |
| T5 | T5.8 | T5.8 N1 | 2.4 → 2.4 | 0 → 0 | 0 → 0 | 2.5 → 2.5 | 21.1 → 21.2 | 2 → 2 | baixa → baixa |
| T5 | T5.8 | T5.8 N2 A | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 10.4 → 10.4 | 1 → 1 | baixa → baixa |
| T5 | T5.8 | T5.8 N2 B | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 13.2 → 13.2 | 1 → 1 | baixa → baixa |
| T5 | T5.8 | T5.8 N2 C | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 9.6 → 9.6 | 1 → 1 | baixa → baixa |
| T6 | T6.1 | T6.1 N1 | 1.9 → 0 | 1.9 → 0 | 0 → 0 | 0 → 0 | 10.9 → 11.3 | 2 → 1 | baixa → baixa |
| T6 | T6.2 | T6.2 N1 | 11 → 10 | 0.3 → 0 | 10.8 → 10 | 0 → 0 | 44.9 → 44.6 | 2 → 2 | crítica → crítica |
| T6 | T6.2 | T6.2 N2 | 13 → 1.1 | 13 → 1.1 | 0 → 0 | 0 → 0 | 57 → 62.5 | 3 → 2 | crítica → crítica |
| T6 | T6.3 | T6.3 N1 | 6.4 → 2.1 | 6.4 → 2.2 | 0 → 0 | 0 → 0 | 31 → 33 | 2 → 2 | média → média |
| T6 | T6.3 | T6.3 N2 | 1 → 0 | 0 → 0 | 0 → 0 | 1 → 0 | 29.8 → 29.7 | 2 → 1 | baixa → baixa |
| T6 | T6.3 | T6.3 N3 | 0 → 0 | 0.1 → 0.1 | 0 → 0 | 0 → 0 | 46.4 → 46.4 | 2 → 2 | média → média |
| T6 | T6.4 | T6.4 N1 | 3.6 → 0 | 3.6 → 0 | 0 → 0 | 0 → 0 | 52.2 → 52.3 | 2 → 1 | alta → alta |
| T6 | T6.4 | T6.4 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 29.5 → 29.5 | 1 → 1 | baixa → baixa |
| T6 | T6.4 | T6.4 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 22.6 → 22.6 | 1 → 1 | baixa → baixa |
| T6 | T6.5 | T6.5 N1 | 1.1 → 0 | 0.3 → 0 | 0 → 0 | 0.8 → 0 | 3.4 → 3.3 | 3 → 1 | baixa → baixa |
| T6 | T6.5 | T6.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 30.6 → 30.6 | 1 → 1 | média → média |
| T6 | T6.6 | T6.6 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.4 → 5.4 | 1 → 1 | baixa → baixa |
| T6 | T6.6 | T6.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.1 → 1.1 | 1 → 1 | baixa → baixa |
| T6 | T6.7 | T6.7 N1 | 1.6 → 0 | 0.6 → 0 | 1 → 0 | 0 → 0 | 64.8 → 65.1 | 2 → 1 | crítica → crítica |
| T6 | T6.7 | T6.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 35.2 → 35.2 | 2 → 1 | média → média |
| T6 | T6.8 | T6.8 N1 | 18.6 → 7.2 | 12.2 → 5.5 | 6.3 → 1.8 | 0 → 0 | 71.3 → 82.9 | 2 → 2 | crítica → crítica |
| T6 | T6.8 | T6.8 N2 | 4.5 → 2.3 | 4.5 → 2.3 | 0 → 0 | 0 → 0 | 52.1 → 53.3 | 2 → 2 | alta → alta |
| T6 | T6.8 | T6.8 N3 | 2.1 → 0.4 | 1.3 → 0.4 | 0 → 0 | 0.9 → 0 | 14.6 → 15.1 | 2 → 2 | baixa → baixa |
| T6 | T6.9 | T6.9 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 17 → 17 | 1 → 1 | baixa → baixa |
| T6 | T6.9 | T6.9 N2 A | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 15.6 → 15.6 | 1 → 1 | baixa → baixa |
| T6 | T6.9 | T6.9 N2 B | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6.3 → 6.3 | 1 → 1 | baixa → baixa |
| T6 | T6.9 | T6.9 N2 C | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 7.9 → 7.9 | 1 → 1 | baixa → baixa |
| T7 | T7.1 | T7.1 N1 | 0.4 → 0 | 0.2 → 0 | 0.2 → 0 | 0 → 0 | 3 → 3 | 2 → 1 | baixa → baixa |
| T7 | T7.2 | T7.2 N1 | 1.4 → 0.8 | 1.3 → 0.8 | 0.1 → 0 | 0 → 0 | 21.3 → 21.1 | 2 → 2 | baixa → baixa |
| T7 | T7.2 | T7.2 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.8 → 1.8 | 1 → 1 | baixa → baixa |
| T7 | T7.3 | T7.3 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 17.1 → 17.1 | 1 → 1 | baixa → baixa |
| T7 | T7.3 | T7.3 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 33.2 → 33.2 | 1 → 1 | média → média |
| T7 | T7.4 | T7.4 N1 | 1.8 → 0 | 0.3 → 0 | 1.1 → 0 | 0.4 → 0 | 9.1 → 9.2 | 2 → 1 | baixa → baixa |
| T7 | T7.4 | T7.4 N2 | 2.8 → 0 | 0.1 → 0 | 2.7 → 0 | 0 → 0 | 56.1 → 57.3 | 2 → 1 | alta → alta |
| T7 | T7.5 | T7.5 N1 | 1.9 → 0 | 0.8 → 0 | 0.3 → 0 | 0.7 → 0 | 8.3 → 8.5 | 2 → 1 | baixa → baixa |
| T7 | T7.5 | T7.5 N2 | 1.9 → 0 | 0.8 → 0 | 0.3 → 0 | 0.8 → 0 | 8.7 → 9.1 | 3 → 1 | baixa → baixa |
| T7 | T7.5 | T7.5 N3 | 0.9 → 0 | 0 → 0 | 0 → 0 | 0.8 → 0 | 4 → 4.1 | 3 → 1 | baixa → baixa |
| T7 | T7.6 | T7.6 N1 | 0.6 → 0 | 0.2 → 0 | 0.3 → 0 | 0.1 → 0 | 2.4 → 2.5 | 2 → 1 | baixa → baixa |
| T7 | T7.6 | T7.6 N2 | 1.6 → 0 | 0.4 → 0 | 0.6 → 0 | 0.6 → 0 | 6.8 → 7 | 2 → 1 | baixa → baixa |
| T7 | T7.6 | T7.6 N3 | 0.4 → 0 | 0.2 → 0 | 0.2 → 0 | 0.1 → 0 | 1.7 → 1.7 | 2 → 1 | baixa → baixa |
| T7 | T7.7 | T7.7 N1 | 0.1 → 0 | 0.1 → 0 | 0 → 0 | 0 → 0 | 1.6 → 1.6 | 2 → 1 | baixa → baixa |
| T7 | T7.7 | T7.7 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2 → 2 | 1 → 1 | baixa → baixa |
| T7 | T7.8 | T7.8 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2.3 → 2.3 | 1 → 1 | baixa → baixa |
| T7 | T7.9 | T7.9 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 13.2 → 13.2 | 1 → 1 | baixa → baixa |
| T7 | T7.9 | T7.9 N2 | 0.1 → 0 | 0 → 0 | 0.1 → 0 | 0 → 0 | 7.2 → 7.2 | 2 → 1 | baixa → baixa |
| T7 | T7.9 | T7.9 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 2.3 → 2.3 | 1 → 1 | baixa → baixa |
| T7 | T7.10 | T7.10 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.4 → 1.4 | 1 → 1 | baixa → baixa |
| T7 | T7.10 | T7.10 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.3 → 0.3 | 1 → 1 | baixa → baixa |
| T7 | T7.11 | T7.11 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.7 → 1.7 | 1 → 1 | baixa → baixa |
| T7 | T7.11 | T7.11 N2 A | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.9 → 3.9 | 1 → 1 | baixa → baixa |
| T7 | T7.11 | T7.11 N2 B | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.8 → 1.8 | 1 → 1 | baixa → baixa |
| T7 | T7.11 | T7.11 N2 C | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4 → 4 | 1 → 1 | baixa → baixa |
| T8 | T8.1 | T8.1 N1 | 12 → 10 | 10.1 → 10 | 1.8 → 0 | 0 → 0 | 37.6 → 38 | 2 → 2 | crítica → crítica |
| T8 | T8.1 | T8.1 N2 | 20 → 20 | 0 → 0 | 20 → 20 | 0 → 0 | 44.3 → 44.4 | 3 → 3 | crítica → crítica |
| T8 | T8.2 | T8.2 N1 | 3.6 → 0 | 2.4 → 0 | 1.1 → 0 | 0 → 0 | 18.9 → 20.1 | 2 → 2 | baixa → baixa |
| T8 | T8.2 | T8.2 N2 | 0.3 → 0 | 0 → 0 | 0.3 → 0 | 0 → 0 | 12.4 → 12.4 | 2 → 1 | baixa → baixa |
| T8 | T8.2 | T8.2 N3 | 3.3 → 0 | 3.3 → 0 | 0 → 0 | 0 → 0 | 66.5 → 67.9 | 2 → 1 | crítica → crítica |
| T8 | T8.3 | T8.3 N1 | 0.1 → 0.1 | 0 → 0 | 0.1 → 0.1 | 0 → 0 | 9.5 → 9.5 | 2 → 2 | baixa → baixa |
| T8 | T8.3 | T8.3 N2 | 5.3 → 1.7 | 0.3 → 0 | 0.7 → 0 | 4.3 → 1.7 | 26.8 → 28.1 | 2 → 2 | média → baixa |
| T8 | T8.4 | T8.4 N1 | 0.1 → 0 | 0 → 0 | 0.1 → 0 | 0 → 0 | 40.8 → 40.8 | 2 → 1 | média → média |
| T8 | T8.4 | T8.4 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 46.7 → 46.7 | 1 → 1 | média → média |
| T8 | T8.5 | T8.5 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 38.3 → 38.3 | 2 → 1 | média → média |
| T8 | T8.5 | T8.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 49 → 49 | 1 → 1 | média → média |
| T8 | T8.6 | T8.6 N1 | 3.2 → 0.5 | 0.2 → 0 | 3 → 0.5 | 0 → 0 | 16.7 → 17.4 | 3 → 2 | baixa → baixa |
| T8 | T8.6 | T8.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5.6 → 5.6 | 2 → 1 | baixa → baixa |
| T8 | T8.7 | T8.7 N1 | 1.5 → 0 | 0.3 → 0 | 0.3 → 0 | 0.9 → 0 | 11.9 → 12.1 | 2 → 2 | baixa → baixa |
| T8 | T8.7 | T8.7 N2 | 0.6 → 0.1 | 0.1 → 0 | 0 → 0 | 0.5 → 0.1 | 5.6 → 5.6 | 2 → 2 | baixa → baixa |
| T8 | T8.7 | T8.7 N3 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1.3 → 1.3 | 2 → 1 | baixa → baixa |
| T8 | T8.8 | T8.8 N1 | 0.3 → 0 | 0.1 → 0 | 0.2 → 0 | 0 → 0 | 1.5 → 1.5 | 2 → 1 | baixa → baixa |
| T8 | T8.8 | T8.8 N2 | 1.8 → 0.6 | 0.1 → 0 | 0.5 → 0 | 1.1 → 0.6 | 10.3 → 10.2 | 3 → 2 | baixa → baixa |
| T8 | T8.8 | T8.8 N3 | 0.7 → 0 | 0.7 → 0 | 0 → 0 | 0 → 0 | 3.2 → 3.3 | 2 → 1 | baixa → baixa |
| T8 | T8.9 | T8.9 N1 | 0.4 → 0 | 0 → 0 | 0.4 → 0 | 0 → 0 | 1.5 → 1.5 | 2 → 1 | baixa → baixa |
| T8 | T8.9 | T8.9 N2 | 0.4 → 0 | 0 → 0 | 0.1 → 0 | 0.3 → 0 | 3.2 → 3.3 | 2 → 1 | baixa → baixa |
| T8 | T8.10 | T8.10 N1 A | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 10.4 → 10.4 | 1 → 1 | baixa → baixa |
| T8 | T8.10 | T8.10 N1 B | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 18 → 18 | 1 → 1 | baixa → baixa |
| T8 | T8.10 | T8.10 N1 C | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 4 → 4 | 1 → 1 | baixa → baixa |
| T9 | T9.1 | T9.1 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 13 → 13 | 1 → 1 | baixa → baixa |
| T9 | T9.1 | T9.1 N2 | 0.5 → 0 | 0.5 → 0 | 0 → 0 | 0 → 0 | 6.8 → 6.8 | 2 → 1 | baixa → baixa |
| T9 | T9.2 | T9.2 N1 | 1.8 → 0 | 1.8 → 0 | 0 → 0 | 0 → 0 | 53.6 → 54.7 | 2 → 1 | alta → alta |
| T9 | T9.2 | T9.2 N2 | 10 → 10 | 0.5 → 0.5 | 9.5 → 9.5 | 0 → 0 | 46.5 → 46.5 | 2 → 2 | crítica → crítica |
| T9 | T9.3 | T9.3 N1 | 0.7 → 0 | 0.7 → 0 | 0 → 0 | 0 → 0 | 52.8 → 53.1 | 2 → 1 | alta → alta |
| T9 | T9.3 | T9.3 N2 | 10 → 10 | 0.5 → 0.5 | 9.5 → 9.5 | 0 → 0 | 47.6 → 46.7 | 2 → 2 | crítica → crítica |
| T9 | T9.4 | T9.4 N1 | 8.9 → 5.8 | 0.1 → 0 | 0.9 → 0 | 7.9 → 5.8 | 62.2 → 63.7 | 2 → 2 | crítica → crítica |
| T9 | T9.4 | T9.4 N2 | 2.9 → 0.8 | 0.8 → 0 | 0.7 → 0 | 1.4 → 0.8 | 23.4 → 24 | 2 → 2 | baixa → baixa |
| T9 | T9.4 | T9.4 N3 | 2.4 → 0 | 0.1 → 0 | 1 → 0 | 1.4 → 0 | 15.3 → 15.7 | 2 → 2 | baixa → baixa |
| T9 | T9.5 | T9.5 N1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 74.3 → 74.3 | 1 → 1 | crítica → crítica |
| T9 | T9.5 | T9.5 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 84.1 → 84.1 | 1 → 1 | crítica → crítica |
| T9 | T9.6 | T9.6 N1 | 0.5 → 0 | 0.2 → 0 | 0.3 → 0 | 0 → 0 | 3.9 → 4 | 2 → 2 | baixa → baixa |
| T9 | T9.6 | T9.6 N2 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0.2 → 0.2 | 2 → 1 | baixa → baixa |
| T9 | T9.6 | T9.6 N3 | 0.4 → 0 | 0 → 0 | 0 → 0 | 0.4 → 0 | 2.9 → 2.8 | 2 → 1 | baixa → baixa |
| T9 | T9.7 | T9.7 N1 | 0.3 → 0 | 0 → 0 | 0.3 → 0 | 0 → 0 | 4.1 → 4.1 | 2 → 1 | baixa → baixa |
| T9 | T9.7 | T9.7 N2 | 0.1 → 0 | 0 → 0 | 0.1 → 0 | 0 → 0 | 0.8 → 0.8 | 2 → 1 | baixa → baixa |
| T9 | T9.7 | T9.7 N3 | 0.8 → 0 | 0 → 0 | 0.8 → 0 | 0 → 0 | 5.3 → 5.3 | 2 → 1 | baixa → baixa |
| T9 | T9.7 | T9.7 N4 | 0.2 → 0 | 0.1 → 0 | 0.1 → 0 | 0 → 0 | 1 → 1 | 2 → 1 | baixa → baixa |
| T9 | T9.8 | T9.8 N1 | 0.8 → 0 | 0.5 → 0 | 0.3 → 0 | 0 → 0 | 2.9 → 2.9 | 2 → 1 | baixa → baixa |
| T9 | T9.8 | T9.8 N2 | 2 → 0 | 0.2 → 0 | 0.8 → 0 | 1.1 → 0 | 6.2 → 6.6 | 3 → 1 | baixa → baixa |
| T9 | T9.8 | T9.8 N3 | 0.4 → 0 | 0.2 → 0 | 0.1 → 0 | 0 → 0 | 5.2 → 5.3 | 2 → 1 | baixa → baixa |
| T9 | T9.9 | T9.9 N1 A | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 7.6 → 7.6 | 1 → 1 | baixa → baixa |
| T9 | T9.9 | T9.9 N1 B | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 23.9 → 23.9 | 1 → 1 | baixa → baixa |
| T9 | T9.9 | T9.9 N1 C | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 3.7 → 3.7 | 1 → 1 | baixa → baixa |
