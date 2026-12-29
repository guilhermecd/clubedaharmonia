# Motor da rodada inteira e guarda permanente de diversidade

Revisão da arquitetura do motor de rodadas (29/12/2026), depois das Frentes A, B e C. A pergunta era se a repetição evitável que ainda sobrava precisava ser corrigida nível a nível ou se tinha uma causa no motor compartilhado. A regra permanente está em [docs/arquitetura.md](../../arquitetura.md#diversidade-das-questões-diretriz-permanente-fases-111-e-112).

## 1. Diagnóstico

Cada lugar da rodada sorteia até 8 candidatas (Frente A), mas o lugar da resposta certa (`placesOfAnswers`) e os turnos de uma família (`halves`, `turns`) são fixados antes, e cada candidata volta ao mesmo estado. Às vezes isso deixa a um lugar só questões que a rodada já tem, embora a família tenha outras: as 8 candidatas saem iguais ou caem todas em questões já usadas. O defeito é do motor, não de cada nível, e aparecia em 38 unidades.

O script `scripts/causes.ts` separa cada repetição dentro da rodada pela causa, contra o universo de questões que a família deu em toda a amostra:

- **universo:** a família deu menos questões diferentes do que os lugares que tem na rodada, então tantas repetições são forçadas, caiam onde caírem;
- **posição:** havia questões novas na família, mas não com o lugar da resposta que o motor fixou;
- **colapso:** havia questões novas com esse lugar, mas as 8 candidatas saíram iguais;
- **amostragem:** as candidatas variaram, mas nenhuma acertou uma questão nova.

As três últimas são evitáveis.

## 2. A solução: rodada inteira

A primeira rodada válida que não repete nada em si é a rodada, a mesma de antes. Uma que repete fica guardada enquanto se sorteiam outras rodadas inteiras, até 4 válidas (`ROUNDS_TRIED`), e fica a que menos repete dentro de si; no empate, a primeira encontrada. A memória das últimas rodadas (Frente B) não entra nessa escolha nem aumenta as tentativas: continua só na escolha da candidata. Todas as regras da ficha valem em cada tentativa, e a mesma entrada dá a mesma rodada.

Diferença para o protótipo da revisão: o protótipo escolhia entre as rodadas pelo custo total, memória incluída; o definitivo compara só a repetição dentro da rodada. O resultado é praticamente o mesmo (seção 3).

## 3. Resultados

Motor real, 186 unidades (todo nível e toda variante de revisão), 1.000 rodadas por unidade em 100 sequências de 10, cada rodada com a memória das 3 anteriores: 1.860.000 questões. A referência é a `main` com as correções de consistência (PR #85, `a3e1443`), reproduzida no mesmo código com `ROUNDS_TRIED` = 1 e o gerador EQ de antes; cada lado gravou numa pasta própria (`dados/main-a3e1443`, `dados/motor-global-final`).

### 3.1 Repetição dentro da rodada, pela assinatura do produto

| | Antes (`main`) | Depois (rodada inteira + T5-CS1) |
|---|---|---|
| Repetições na rodada | 5.860 | 2.141 |
| Forçadas pelo universo | 2.000 | 2.000 |
| Evitáveis | 3.860 | 141 |
| Evitáveis: posição / colapso / amostragem | 1.049 / 2.304 / 507 | 17 / 92 / 32 |
| Unidades com alguma evitável | 36 | 9 |
| Unidades com 1% ou mais evitável | 14 | 0 |

As 2.000 forçadas são da T5.3 N1 (FV ×4, 3 figuras) e da T5.7 N1 (AI ×4, 3 figuras ouvidas): uma por rodada em cada, decididas como estão (T5-FC2 e T5-FC5).

As 141 evitáveis que sobram ficam em 9 unidades, todas abaixo de 1%: T9.4 N1 0,68%, T2.5 N1 0,34%, T3.3 N1 0,11%, T5.3 N3 0,10%, T8.3 N1 0,07%, T3.1 N1 0,05%, T5.8 N1 0,04%, T3.4 N1 e T9.4 N2 0,01%. As 14 que passavam de 1% antes eram T9.4 N1 5,42%, T2.5 N1 5,01%, T8.3 N1 2,91%, T6.3 N1 2,69%, T5.8 N1 2,45%, T5.3 N3 2,24%, T5.4 N1 2,01%, T3.1 N1 1,85%, T3.5 N1 1,77%, T3.3 N1 1,61%, T5.2 N2 1,45%, T8.3 N2 1,43%, T4.1 N1 1,21% e T6.2 N2 1,17%.

**As três unidades acima de 1% no protótipo da revisão** (T5.3 N1, T5.7 N1 e T5.4 N1):

- **T5.3 N1 e T5.7 N1:** a primeira classificação, feita lugar a lugar, atribuía parte da repetição a posição e colapso. Julgada por família na rodada inteira, toda ela é forçada pelo universo: a família pede 4 e o currículo do nível tem 3 figuras. É repetição comprovadamente inevitável, com a decisão registrada (T5-FC2 e T5-FC5).
- **T5.4 N1 (2,01%):** defeito do gerador, não do motor. A ficha (T5-P03) pede uma questão de cada razão (2, 4 e 8) entre as três EQ do O08. O gerador deixava isso ao balanceamento comum das questões de 3 opções, que nas rodadas 5, 7 e 8 (de cada 10) dava a mesma razão duas vezes. A razão 8 só tem uma questão, que saía repetida. Corrigido em commit próprio (T5-CS1, [registro da T5](../../trilha/T5-figuras-e-pausas/REGISTRO-DE-DECISOES.md)); agora 0%.

**Protótipo × definitivo** (medidos antes do PR #85, contra a `main` `2b09d4c`): 387 e 390 evitáveis, 1 unidade acima de 1% nos dois (a T5.4 N1, antes da T5-CS1). A diferença de desenho (o protótipo escolhia pelo custo total, memória incluída) não muda o resultado; o definitivo não deixa a memória pesar na escolha.

### 3.2 Régua da auditoria (K3) e sobreposição entre rodadas

| Indicador (média das 186 unidades) | Antes | Depois |
|---|---|---|
| Repetição na rodada (K3) % | 0,40 | 0,22 |
| R1 exata % | 0,16 | 0,11 |
| R2 embaralhamento % | 0,00 | 0,00 |
| R3 semântica % | 0,24 | 0,11 |
| Rodadas com alguma repetição % | 3,45 | 1,80 |
| Sobreposição com a anterior % (mediana) | 12,38 (1,2) | 12,53 (1,2) |
| Sobreposição com as 3 anteriores % (mediana) | 25,42 (10,25) | 25,52 (10,25) |
| Unidades com repetição K3 ≥ 5% | 5 | 3 |
| Unidades com repetição K3 ≥ 10% | 2 | 2 |

As 3 unidades com 5% ou mais na régua da auditoria são as T5.3 N1 e T5.7 N1 (forçadas) e a T3.3 N1. Na T3.3 N1 é a régua que conta como iguais formas diferentes do SG, que o produto trata como questões diferentes (0,11% na assinatura do produto).

A sobreposição com a rodada anterior sobe um pouco nos níveis com poucas questões (T9.4 N1 52,9 → 57,3%; T2.5 N1 41,0 → 45,7%; T5.3 N3 30,9 → 34,6%). É o mesmo efeito da Fase 11.1: sem repetir dentro da rodada, cada rodada cobre mais do banco. Pelo limiar diagnóstico, a T4.1 N1 passa de "alta" a "crítica" (sobreposição com a anterior de 58,8% para 60%), e as unidades críticas vão de 9 para 10. As questões distintas por unidade, a participação das famílias e a questão mais sorteada não mudam.

### 3.3 Identidade, equilíbrio e competências

- **Identidade** (`identity.ts`, cada versão com o seu próprio histórico; numa sequência, a comparação para na primeira rodada que muda): das 172.468 rodadas que não repetiam nada em si, 172.368 saíram idênticas. As 100 que mudaram são todas da T5.4 N1, cujo gerador muda de propósito (T5-CS1); nas outras 185 unidades, nenhuma mudou. Das 3.488 rodadas que repetiam, 1.546 mudaram. Medição anterior, com o mesmo histórico nas duas versões e antes da T5-CS1: as 179.581 rodadas sem repetição saíram idênticas.
- **Equilíbrio das respostas:** o maior desvio do lugar da resposta certa por unidade é o mesmo em 185 unidades; muda só na T5.4 N1, onde a EQ passa a ter uma resposta em cada lugar.
- **Competências e cotas:** as receitas não mudam; os testes de cada etapa conferem cotas, competências e modalidades em todos os níveis.

### 3.4 Tempo do sorteio

186.000 rodadas, com a memória, cada versão medida sozinha (`bench.ts`):

| | Antes | Depois |
|---|---|---|
| Média | 2,62 ms | 2,93 ms |
| Pior p95 de uma unidade | 56,8 ms | 66,5 ms |
| Pior p99 de uma unidade | 76,9 ms | 92,0 ms |
| Pior rodada | 116 ms (T6.9 N2 B) | 181 ms (T9.8 N2) |
| Rodadas inteiras sorteadas, média por unidade | 1,08 | 1,15 |
| Rodadas impossíveis | 0 | 0 |

O maior aumento é onde a repetição é forçada, porque ali as 4 rodadas sempre se sorteiam: T5.7 N1 4,6 → 16,7 ms em média (p95 22,3 ms), T5.3 N1 2,0 → 8,4 ms. T2.7 N3, acompanhada desde a Fase 11.2: p95 27,2 → 30,0 ms, pior 86 → 101 ms. O pico de 223 ms da Fase 11.2 não se repetiu. As medições oscilam entre execuções: numa medição anterior, com a mesma máquina, a média foi 2,70 → 2,85 ms e a pior rodada 206 → 168 ms. O custo é pequeno perto da rede (cerca de 324 ms até a API).

### 3.5 Unidades que mudaram

As unidades em que algum indicador mudou (36; as outras 150 ficaram iguais). "Evitável" é a assinatura do produto (`causes.ts`); a matriz completa está em [MATRIZ.md](MATRIZ.md).

| Unidade | Evitável (produto) % | Repetição K3 % | Sobrep. anterior % | Sobrep. 3 anteriores % |
|---|---|---|---|---|
| T2.2 N1 | 0.01 → 0 | 0 → 0 | 23.7 → 23.7 | 64.3 → 64.4 |
| T2.5 N1 | 5.01 → 0.34 | 5 → 0.3 | 41 → 45.7 | 89.3 → 90.8 |
| T2.6 N1 | 0.14 → 0 | 0.1 → 0 | 16.9 → 16.8 | 54.5 → 54.3 |
| T3.1 N1 | 1.85 → 0.05 | 1.9 → 0 | 28.4 → 31.3 | 72.9 → 73.1 |
| T3.3 N1 | 1.61 → 0.11 | 5 → 5 | 65.9 → 66 | 95.5 → 95.6 |
| T3.4 N1 | 0.89 → 0.01 | 0.9 → 0 | 48.3 → 50 | 66.5 → 66.8 |
| T3.4 N2 | 0.1 → 0 | 0.1 → 0 | 30.2 → 30.4 | 66.3 → 66.3 |
| T3.5 N1 | 1.77 → 0 | 1.8 → 0 | 58.9 → 61 | 77.4 → 77.8 |
| T4.1 N1 | 1.21 → 0 | 1.2 → 0 | 58.8 → 60 | 76.1 → 76.2 |
| T4.2 N1 | 0.06 → 0 | 0.1 → 0 | 20.1 → 20.2 | 52.6 → 52.6 |
| T4.3 N1 | 0.03 → 0 | 0 → 0 | 19.5 → 19.6 | 55.8 → 55.8 |
| T4.4 N1 | 0.03 → 0 | 0 → 0 | 19.8 → 19.9 | 55.5 → 55.5 |
| T4.7 N1 | 0.12 → 0 | 0.1 → 0 | 29.9 → 30.1 | 47.7 → 47.8 |
| T5.2 N2 | 1.45 → 0 | 1.4 → 0 | 22.7 → 23.9 | 84.4 → 85 |
| T5.3 N1 | 0.15 → 0 | 13.1 → 13 | 88.5 → 88.5 | 98.3 → 98.4 |
| T5.3 N3 | 2.24 → 0.1 | 2.2 → 0.1 | 30.9 → 34.6 | 63.1 → 63.5 |
| T5.4 N1 | 2.01 → 0 | 2 → 0 | 22.5 → 22.4 | 66.7 → 69.8 |
| T5.4 N2 | 0.01 → 0 | 0 → 0 | 5.7 → 5.7 | 20.1 → 20.1 |
| T5.5 N2 | 0.76 → 0 | 0.8 → 0 | 23.9 → 24.6 | 58.6 → 59.1 |
| T5.8 N1 | 2.45 → 0.04 | 2.4 → 0 | 14.4 → 15.6 | 30.5 → 31.7 |
| T6.2 N2 | 1.17 → 0 | 1.2 → 0 | 48 → 49.7 | 92.2 → 92.6 |
| T6.3 N1 | 2.69 → 0 | 2.7 → 0 | 22.9 → 24.6 | 49 → 50.1 |
| T6.3 N3 | 0.06 → 0 | 0.1 → 0 | 33.2 → 33.2 | 70.1 → 70.2 |
| T6.8 N3 | 0.62 → 0 | 0.6 → 0 | 3.5 → 3.6 | 18 → 18.8 |
| T7.2 N1 | 0.74 → 0 | 0.7 → 0 | 9.5 → 8.4 | 23.8 → 25.2 |
| T8.2 N1 | 0.01 → 0 | 0 → 0 | 2.9 → 2.9 | 19 → 19 |
| T8.3 N1 | 2.91 → 0.07 | 0.1 → 0 | 5.6 → 5.9 | 14.4 → 15.6 |
| T8.3 N2 | 1.43 → 0 | 1.6 → 0.2 | 14.5 → 15.1 | 48.4 → 49.7 |
| T8.6 N1 | 0.55 → 0 | 0.5 → 0 | 6.1 → 6.1 | 15.3 → 15.7 |
| T8.7 N1 | 0.08 → 0 | 0.1 → 0 | 2 → 2 | 5.6 → 5.6 |
| T8.7 N2 | 0.07 → 0 | 0.1 → 0 | 1.2 → 1.2 | 2.9 → 2.8 |
| T9.4 N1 | 5.42 → 0.68 | 5.4 → 0.7 | 52.9 → 57.3 | 85.7 → 88 |
| T9.4 N2 | 0.91 → 0.01 | 0.9 → 0 | 13.5 → 13.9 | 45 → 45.7 |
| T9.4 N3 | 0.01 → 0 | 0 → 0 | 2 → 2 | 11.8 → 11.8 |
| T9.6 N1 | 0.02 → 0 | 0 → 0 | 0.2 → 0.2 | 0.6 → 0.6 |
| T9.7 N1 | 0.01 → 0 | 0 → 0 | 0.1 → 0.1 | 0.4 → 0.4 |

## 4. Guarda permanente

`packages/games/src/v2/diversity.test.ts` percorre `STAGES`, então todo nível e toda variante de revisão construídos entram sozinhos, inclusive os das etapas futuras. São 100 rodadas por unidade, nas rodadas 0 a 9. A primeira versão sorteava só as rodadas 0 a 3 e não via a T5.4 N1, que só repete nas rodadas 5, 7 e 8. A classificação é a da seção 1, por família na rodada inteira:

- **evitável:** a prova é a existência da questão na amostra;
- **comprovadamente inevitável:** só com o universo declarado e a decisão que o fixa (`PROVEN_UNIVERSES`: T5.3 N1 → T5-FC2, T5.7 N1 → T5-FC5), e a amostra precisa encontrar exatamente esse universo;
- **indeterminada:** em qualquer outro caso. Não ter aparecido na amostra nunca basta para chamar de inevitável.

O limite geral é 1% de evitável e 1% de indeterminada. Não afrouxa regra mais rigorosa da ficha (`STRICTER`: a T1 pede "não repetir item idêntico na rodada", limite 0). Não há exceção aceita. A exceção provisória da T3.3 N1 (Fase 11.1) saiu. Com o motor antigo (`ROUNDS_TRIED` = 1) e a T5-CS1 já corrigida, o teste falha em 7 etapas.

O teste também confere, em todas as unidades, que a mesma entrada com histórico dá a mesma rodada.

Na API, `round-engine.e2e.test.ts` abre 8 rodadas da T2.5 N1 pelo banco de teste, com as sementes de uma sequência fixa:

- **O motor tenta outra rodada inteira, e isso fica provado:** o `check` do nível é observado durante o sorteio. Em 5 das 8 rodadas, a primeira rodada válida repetia uma questão. Em 4 delas, a API gravou outra rodada, sem repetição. Na quinta, as 4 rodadas válidas repetiam, e ficou a primeira, como manda a regra do empate.
- **Rodadas gravadas:** cada rodada gravada é igual ao sorteio do pacote com o histórico que a API leu, é lida de volta pelo leitor validado e continua igual depois das rodadas seguintes.
- **Rodada interrompida:** uma rodada deixada na 4ª resposta, com a semente trocada no banco, continua com as questões gravadas e as 4 respostas.

A correção usa a cópia gravada desde a Fase 6.2 (`games.e2e.test.ts`). O Desafio do dia, a memória e a retomada continuam passando nos seus testes de ponta a ponta.

## 5. T6.8 N1 e o PR #85

Medida antes do PR #85, só com o motor global, a T6.8 N1 caía de 6,98% para 0,46% de evitável. A correção do gerador no PR #85 (T6-CS1, já integrada) garante, por construção, 10 questões distintas e cada compasso nos dois timbres em toda rodada; com ela, a T6.8 N1 fica em 0 nos dois motores. O motor global não substitui essa garantia, por dois motivos:

- ele é uma escolha entre até 4 rodadas: quando as 4 repetem, fica a que menos repete, e a repetição não chega a 0;
- ele só conhece a repetição de questões, não a regra da ficha de cada compasso nos dois timbres.

A troca de EM04 por EM05 na T8.10 B e a decisão da T9.9 B são do PR #85; esta mudança não mexe nelas.

## 6. Verificações antes do merge e limpeza (29/12/2026)

**Repetição indeterminada:** nenhuma, antes e depois. Na auditoria (1.000 rodadas por unidade), as únicas repetições forçadas são as 1.000 da T5.3 N1 e as 1.000 da T5.7 N1, iguais nas duas versões. As duas famílias deram exatamente o universo declarado, 3 questões cada, então essas repetições se comprovam inevitáveis. Nenhuma outra unidade tem repetição sem alternativa observada, então nada fica escondido como indeterminado.

**Impactos residuais aceitos** (sem nova otimização agora):

- **Tempo:** o sorteio fica cerca de 0,3 ms mais lento em média, mais nos níveis com repetição forçada (T5.7 N1, cerca de 17 ms em média). É pouco perto da rede.
- **Sobreposição entre rodadas:** sobe 0,15 ponto na média (até 6 pontos nos níveis com poucas questões), porque cada rodada cobre mais do banco.
- **Repetição evitável:** as 9 unidades que sobram ficam abaixo de 0,7%.
- **T5.3 N1 e T5.7 N1:** a repetição é curricular e intencional.

**Limpeza do que as Frentes A, B e C e esta mudança deixaram para trás:**

- **Volta ao sorteio sem memória:** saiu do motor (`MEMORY_TRIES`, depois de 100 rodadas inválidas). Em 186.000 rodadas, nenhuma passou de 21 tentativas, então nunca disparou. A memória só escolhe entre as candidatas de um lugar e nunca recusa uma rodada; o teste com o banco inteiro na memória continua passando.
- **Scripts temporários:** saíram `proto.ts`, `proposals.ts`, `probe-t6.ts`, `hash-rounds.ts` e `dump-kinds.ts`, que ficam no Git até `a3e1443`. O que eles mediam está nos documentos que os citam.
- **Cópia congelada do motor antigo:** nunca foi versionada.
- **O que fica e por quê:**
  - `CANDIDATES_PER_PLACE` e a escolha da candidata (Frente A): a rodada inteira não substitui, porque resolve a repetição dentro de cada tentativa;
  - a memória (Frente B);
  - `eachPlaceOnce` e as cotas da Frente C;
  - a guarda antiga de candidatas (`variety.test.ts`), que confere o estado do sorteio.
- **Código antigo como alternativa:** nenhum.
- **Fora do escopo:** 32 exports sem uso nos geradores e contratos das etapas (por exemplo, `pickMeter`, `figureKey`, `pickOne`). Na `4de5236`, antes da Fase 11.1, todos já só apareciam na própria definição, então não são resto das Frentes.

## 7. Limitações

- O universo de cada família é o que a amostra encontrou: um limite inferior do real. Questão rara pode não aparecer; nesse caso a repetição fica indeterminada, nunca inevitável.
- Uma regra da ficha que restringe o sorteio, como o turno das formas do SG na T3.3, aparece como evitável. É por isso que uma exceção precisa da decisão registrada.
- Os números são de simulação, não de uso real; a sobreposição entre rodadas depende do histórico de cada aluno.

## 8. Encerramento do ciclo de evolução do motor (29/12/2026)

Integrado no PR #86 (merge `e351370`), com o CI verde no SHA final `43385a9`. Na `main`, depois do merge, passam games 1.273, API 591, web 336, theory 141 e i18n 3, além de lint, formatação, tipos e links. Com isso se encerram as Frentes A (PR #82), B (PR #83) e C (PR #84), as correções de consistência (PR #85) e a rodada inteira (PR #86).

**Resolvido:**

- **Dentro da rodada:** na régua da auditoria, a repetição média caiu de 2,78% (antes da Frente A) para 0,22%. Na assinatura do produto, a repetição evitável caiu de 3.860 (com as Frentes A, B e C e o #85) para 141 em 1.860.000 questões, e nenhuma unidade passa de 1%.
- **Reembaralhamento:** a mesma questão só reembaralhada praticamente sumiu.
- **Memória entre rodadas:** funciona também na API, com a assinatura estável depois do banco.
- **Guarda permanente:** cobre sozinha todo nível futuro.

**Limitações aceitas pelo Guilherme:**

- **Repetição evitável:** as 9 unidades que sobram ficam abaixo de 0,7%.
- **T5.3 N1 e T5.7 N1:** a repetição é curricular (T5-FC2, T5-FC5).
- **Fluência:** os 11 níveis registrados como fluência.
- **Sobreposição entre rodadas:** sobe pouco.
- **Custo de sorteio:** em média, cerca de 0,3 ms a mais.

**Rejeitado:**

- construir Ré a Ré com as notas de Dó maior como variação de Dó maior;
- T4.1 N1 com REF ×1 · CLV ×3 (T4-FC1);
- FV ×3 · VC ×4 na T5.3 N1;
- AC15 e AC22 no lugar de AC13 e AC20 na T9.9 B.

**Depende de validação pedagógica (com professores e alunos, nas validações V1–V5 de cada etapa):**

- **T8.1 N2:** duração e dificuldade da rodada com 1 construção inteira (V3 da T8).
- **T3.4 N1 e T3.5 N1:** cotas adiadas (T3-FC3).
- **T9.9 B:** 2 das 10 questões voltam iguais quando a variante é refeita (T9-CS1). Fica decidir entre aceitar ou rever o "resolva um novo item" da ficha.
- **Fluência:** os 11 níveis aceitos como fluência (T3, T5, T6, T8 e T9; entre eles a T5.3 N1), e a receita mantida da T5.7 N1 (T5-FC5).
- **Sobreposição alta:** nos níveis com poucas questões, como a T4.1 N1 (60% com a rodada anterior, "crítica" pelo limiar diagnóstico) e a T6.8 N1 (cerca de 80%, piso estrutural).

**A acompanhar em produção:** os números de repetição são de simulação. O tempo de sorteio da T2.7 N3 (p95 de cerca de 30 ms, pior de cerca de 100 ms) e da T5.7 N1 (cerca de 17 ms em média).

**Antes de retomar a T10:**

- **Diretriz de receitas:** avaliar cada receita com os scripts desta pasta antes da aprovação: quantas questões cada família dá, quantas a receita pede, a repetição dentro da rodada e a sobreposição entre rodadas. Família com menos questões do que a cota exige decisão registrada, nunca exceção silenciosa.
- **Regra mais rigorosa da ficha:** a ficha da T10 pede "não repetir estímulo semântico em rodada". Os níveis dela devem entrar em `STRICTER` com limite 0 no PR que construir a etapa; a guarda já os percorre sozinha.
- **Geradores novos:** todo estado da rodada fica no `DrawState`. Família em que o lugar da resposta decide o estímulo usa `eachPlaceOnce` ou regra própria de posições (a T5-CS1 mostrou o risco de deixar isso ao balanceamento comum). As regras da ficha sobre posições ficam no gerador, não no acaso.
- **Som:** vale a diretriz do som conferido contra a música.
- **Etapas ainda sem validação:** a T6 à T9 continuam fechadas em produção, à espera da validação V1–V5. Construir a T10 sobre elas sem esse retorno é risco de retrabalho, e a decisão de retomar é do Guilherme.

