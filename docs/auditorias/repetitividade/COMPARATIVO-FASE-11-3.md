# Fase 11.3: antes e depois da Frente C (cotas das receitas)

Clube da Harmonia · 28/12/2026 · branch `feat/fase-11-3-receitas-frente-c`, sobre a `main` `09690d7` (Fases 11.1 e 11.2 integradas). As decisões são do Guilherme, nível a nível, e estão registradas em [DECISOES-PEDAGOGICAS.md](DECISOES-PEDAGOGICAS.md) e no `REGISTRO-DE-DECISOES.md` de cada etapa (IDs `Tn-FCx`).

## 1. As propostas refeitas no motor real (antes da decisão)

Os números de `DECISOES-PEDAGOGICAS.md` vinham de um protótipo de antes das Frentes A e B. Antes de decidir, cada proposta foi sorteada pelo motor atual (`scripts/proposals.ts`, retirado depois do motor da rodada inteira; no Git até `a3e1443`: a spec real do nível copiada, só com as cotas trocadas), com 100 sequências de 10 rodadas e a memória das 3 últimas. Repetição na rodada = % das 10 questões que repetem outra da mesma rodada (K3); sobreposição = % das questões que estavam na rodada anterior (ou numa das 3 anteriores). Aqui a sobreposição com as 3 anteriores só conta da 4ª rodada em diante; por isso difere um pouco da matriz, que a conta desde a 2ª.

| Nível | Receita | Repetição na rodada % | Sobrep. anterior % | Sobrep. 3 anteriores % | Rodadas impossíveis |
|---|---|---|---|---|---|
| T8.1 N2 | atual: EM04x3 EM05x3 EM06x4 | 20 | 36 | 57,1 | 0 |
| T8.1 N2 | EM04x1 EM05x4 EM06x5 | 0 | 17,7 | 54,2 | 0 |
| T8.1 N1 | atual: EM01x4 EM02x3 EM03x3 | 10 | 30 | 31,3 | 0 |
| T8.1 N1 | EM01x4 EM02x2 EM03x4 | 0 | 20 | 21,5 | 0 |
| T6.2 N1 | atual: A1x4 A2x4 A3x2 | 10 | 29 | 58,5 | 0 |
| T6.2 N1 | A1x4 A2x5 A3x1 | 0 | 18,4 | 48,6 | 0 |
| T9.2 N2 | atual: AC09x2 AC10x2 AC11x1 AC12x1 AC13x2 AC14x1 AC15x1 | 10 | 23,2 | 67,5 | 0 |
| T9.2 N2 | AC13x1 AC15x2 | 0 | 13 | 57,5 | 0 |
| T9.3 N2 | atual: AC16x2 AC17x2 AC18x1 AC19x1 AC20x2 AC21x1 AC22x1 | 10 | 23 | 68 | 0 |
| T9.3 N2 | AC20x1 AC22x2 | 0 | 13 | 57,7 | 0 |
| T5.3 N1 | atual: FVx4 VFx3 VCx3 | 13,1 | 88,5 | 99,9 | 0 |
| T5.3 N1 | FVx3 VFx3 VCx4 | 6,6 | 93,5 | 100 | 0 |
| T5.7 N1 | atual: AIx4 ASx3 ALx3 | 14,8 | 55,1 | 95,9 | 0 |
| T5.7 N1 | AIx3 ASx4 ALx3 | 4,4 | 62,4 | 96,5 | 0 |
| T4.1 N1 | atual: NOMx4 REFx2 CLVx2 VIZx2 | 1,2 | 58,8 | 80,7 | 0 |
| T4.1 N1 | REFx1 CLVx3 (opcional) | 1 | 39,2 | 98,2 | 0 |
| T3.4 N1 | atual: NMx6 SPx2 PNx2 | 0,9 | 48,3 | 70 | 0 |
| T3.4 N1 | NMx5 SPx3 (opcional) | 0,1 | 29,8 | 60,4 | 0 |
| T3.5 N1 | atual: NMx5 CPx2 PNx3 | 1,8 | 58,9 | 80 | 0 |
| T3.5 N1 | NMx4 CPx3 (opcional) | 0,1 | 40,7 | 70 | 0 |
| T9.5 N2 | atual: AC31x1 AC33x1 AC35x4 AC36x4 | 0 | 80 | 80,4 | 0 |
| T9.5 N2 | AC35x3 AC36x3 AC31x2 AC33x2 (se não for fluência) | 0 | 50,9 | 91,7 | 0 |

Dois casos renderam menos que o protótipo previa: **T5.3 N1** (a repetição só passava do FV para o VC: 13,1% → 6,6%, com a sobreposição subindo de 88% para 94%) e **T5.7 N1** (14,8% → 4,4%, com a sobreposição subindo de 55% para 62%). A T5.3 N1 ficou como fluência; a T5.7 N1 ficou sem decisão.

## 2. Resultado (186 unidades × 1.000 rodadas, com memória)

Comparação de `dados/fase-11-2-final/` (Fase 11.2, mesmo motor, receitas antigas) com `dados/fase-11-3/`. Só as 5 unidades com cota nova mudaram; as outras 181 têm linhas idênticas, byte a byte.

| Indicador (por unidade) | Fase 11.2: média · p95 · máx. | Fase 11.3: média · p95 · máx. |
|---|---|---|
| Repetição dentro da rodada | 0,77 · 5,0 · 20,0 | **0,45** · 2,2 · 14,8 |
| R2 (a mesma questão reembaralhada) | 0,28 · 0 · 20,0 | **0,01** · 0 · 1,9 |
| Rodadas com alguma repetição | 6,6% | **3,9%** |
| Unidades com repetição ≥ 5% · ≥ 10% · ≥ 20% | 11 · 7 · 1 | **6 · 2 · 0** |
| Sobreposição com a rodada anterior | 12,8 · 55,1 · 88,5 | 12,4 · 55,1 · 88,5 |
| Sobreposição com as 3 anteriores | 25,7 · 89,3 · 98,3 | 25,5 · 89,3 · 98,3 |
| Rodadas impossíveis | 0 | 0 |

Criticidade (limiares **diagnósticos** de `scripts/lib_crit.py`): de 14 críticas, 4 altas, 20 médias e 148 baixas para **9, 4, 20 e 153**. As 5 unidades mudadas passaram de críticas a baixas.

### Os 5 níveis mudados

| Nível | Repetição na rodada % | Sobrep. anterior % | Sobrep. 3 anteriores % | Mesma questão numa rodada (máx.) |
|---|---|---|---|---|
| T6.2 N1 | 10 → 0 | 29 → 18,4 | 54,6 → 44,7 | 2 → 1 |
| T8.1 N1 | 10 → 0 | 30 → 20 | 31,1 → 21,2 | 2 → 1 |
| T8.1 N2 | 20 → 0 | 36 → 17,7 | 53,5 → 48,7 | 3 → 1 |
| T9.2 N2 | 10 → 0 | 23,2 → 13 | 61,2 → 51,2 | 2 → 1 |
| T9.3 N2 | 10 → 0 | 23 → 13 | 61,4 → 51,2 | 2 → 1 |

Na T8.1 N2, o caso que motivou a auditoria: a construção de Dó maior inteira sai uma vez por rodada (antes, três idênticas). No caminho mínimo do nível (2 rodadas boas), o aluno a monta 2 vezes em vez de 6.

## 3. O que continua

- **Repetição na rodada ≥ 10%:** T5.3 N1 (13%, fluência registrada, T5-FC2) e T5.7 N1 (14,8%, receita mantida, T5-FC5). Entre 5% e 10%: T2.5 N1, T3.3 N1, T6.8 N1 e T9.4 N1 (5% a 7%); na T6.8 N1, os 7% vêm do gerador (seção 5.1 das decisões).
- **Sobreposição alta entre rodadas:** as 13 unidades da Fase 11.2 continuam, todas curriculares: 10 registradas como fluência; T5.7 N1 com a receita mantida (T5-FC5); T4.1 N1 com a proposta rejeitada (T4-FC1); T6.8 N1 em análise ([decisões, 5.1](DECISOES-PEDAGOGICAS.md#51-t68-n1-manter-variar-o-andamento-ou-variar-o-timbre)).
- **Revisões T8.10 B e T9.9 B:** EM04, AC13 e AC20 continuam saindo iguais em toda variante B: cada uma só tem uma questão possível, e a ficha pede itens novos na refação. Diagnóstico e alternativas em [decisões, 5.2](DECISOES-PEDAGOGICAS.md#52-revisões-t810-b-em04-e-t99-b-ac13-e-ac20).

## 4. Desempenho e equilíbrio

- Montar uma rodada: média de 2,5 → 2,4 ms, sem falha. A T6.2 N1 às vezes precisa de até 4 tentativas de rodada inteira (antes, 1), porque a A2 com 5 questões tem de equilibrar as duas ordens dos sons; média de 1,05 tentativa, 1,9 ms por rodada.
- O desvio no lugar da resposta certa sobe de 0 para 1 ponto percentual na T6.2 N1 e na T8.1 N2 (cotas ímpares). Na T9.2 N2 e na T9.3 N2, cai de 0,7 para 0.
- A T2.7 N3, que teve um pico isolado de 223 ms na Fase 11.2, teve pior rodada de 91 ms nesta medição (mesmo código nessa unidade): confirma que o pico foi ruído da máquina, mas o acompanhamento continua.

## 5. Testes

- `variety.test.ts`: nos 5 níveis, 1.000 rodadas cada com as cotas exatas da ficha e 10 questões diferentes (assinatura musical) em toda rodada.
- `apps/api/test/frente-c-recipes.e2e.test.ts`: rodadas abertas pela API, lidas de volta de `game_sessions.questions` pelo leitor validado, com as cotas e 10 questões diferentes depois do banco.
- Os testes que leem o `CONFIGURACAO.yaml` da T6, T8 e T9 conferem que código e configuração têm as mesmas receitas.

## 6. Revisão crítica

- **Evidência por competência:** as cotas trocam questões entre famílias do mesmo objetivo e da mesma competência, salvo na T6.2 N1. Lá a A3 (C14.b, visual) passa de 2 para 1 por rodada e a A2 (C04, auditiva) de 4 para 5. As duas A3 de antes eram a mesma questão, então a evidência de C14.b, em questões diferentes, continua 1 por rodada. A ficha da T6 dizia que "A3 usa dois cartões diferentes", e o gerador não fazia isso; agora a ficha diz uma A3.
- **Competências e modalidade** (300 rodadas de cada nível, cotas antigas contra novas): toda competência do nível continua evidenciada em todas as rodadas, e os objetivos são os mesmos. Muda a proporção de modalidades: T6.2 N1 de 8 auditivas e 2 visuais para 9 e 1; T8.1 N2 de 6 construtivas e 4 conceituais para 5 e 5; T9.2 N2 e T9.3 N2 de 2 construtivas por rodada para 1 (as outras 9 visuais ou conceituais). Nenhuma ficha fixa um mínimo por modalidade nesses níveis; a construção dos dois sinais continua em toda rodada.
- **Dificuldade:** na T8.1 N2, a rodada passa a ter 1 construção integral em vez de 3; as outras viram segmentos (EM05) e perguntas de ordem (EM06). A rodada fica mais curta e talvez um pouco mais fácil. **A duração e a dificuldade precisam ser validadas com alunos (V3)**, registrado na T8-FC1 e nas pendências da T8 (`IMPLEMENTACAO.md`).
- **Progressão:** a regra de passagem (D11/D17), a correção e a memória não mudaram. Uma rodada aberta antes desta versão continua com as questões gravadas.
- **Outros modos:** Treino livre e Desafio do dia sorteiam os mesmos níveis e passam a usar as cotas novas. O Desafio continua igual para a turma, porque depende só da data.

## 7. Por parte

| Parte | Unidades | Repetição % antes → depois (média) | Pior unidade depois | Sobrep. anterior % antes → depois (média) | Sobrep. 3 anteriores % antes → depois (média) |
|---|---|---|---|---|---|
| T1.1 | 1 | 0 → 0 | T1.1 N1 (0) | 1.8 → 1.8 | 12.9 → 12.9 |
| T1.2 | 5 | 0 → 0 | T1.2 N1 (0) | 0 → 0 | 0 → 0 |
| T1.3 | 4 | 0 → 0 | T1.3 N1 (0) | 0 → 0 | 0 → 0 |
| T1.4 | 3 | 0 → 0 | T1.4 N1 (0) | 0 → 0 | 0 → 0 |
| T1.5 | 3 | 0 → 0 | T1.5 N1 (0) | 0 → 0 | 0 → 0 |
| T1.6 | 3 | 0 → 0 | T1.6 N1 (0) | 0.6 → 0.6 | 23.7 → 23.7 |
| T1.7 | 3 | 0 → 0 | T1.7 N1 (0) | 0 → 0 | 0 → 0 |
| T2.1 | 1 | 0 → 0 | T2.1 N1 (0) | 3.8 → 3.8 | 12.6 → 12.6 |
| T2.2 | 1 | 0 → 0 | T2.2 N1 (0) | 23.7 → 23.7 | 64.3 → 64.3 |
| T2.3 | 3 | 0 → 0 | T2.3 N1 (0) | 1.6 → 1.6 | 8.3 → 8.3 |
| T2.4 | 3 | 0 → 0 | T2.4 N1 (0) | 5.2 → 5.2 | 25.3 → 25.3 |
| T2.5 | 3 | 1.7 → 1.7 | T2.5 N1 (5) | 29.4 → 29.4 | 56.9 → 56.9 |
| T2.6 | 2 | 0 → 0 | T2.6 N1 (0.1) | 10 → 10 | 33.7 → 33.7 |
| T2.7 | 3 | 0 → 0 | T2.7 N1 (0) | 3.3 → 3.3 | 14 → 14 |
| T2.8 | 2 | 0 → 0 | T2.8 N1 (0) | 0 → 0 | 0.3 → 0.3 |
| T3.1 | 2 | 1 → 1 | T3.1 N1 (1.9) | 36 → 36 | 73.2 → 73.2 |
| T3.2 | 2 | 0 → 0 | T3.2 N1 (0) | 0 → 0 | 0.2 → 0.2 |
| T3.3 | 1 | 5 → 5 | T3.3 N1 (5) | 65.9 → 65.9 | 95.5 → 95.5 |
| T3.4 | 2 | 0.5 → 0.5 | T3.4 N1 (0.9) | 39.2 → 39.2 | 66.4 → 66.4 |
| T3.5 | 2 | 0.9 → 0.9 | T3.5 N1 (1.8) | 35.2 → 35.2 | 64.7 → 64.7 |
| T3.6 | 3 | 0 → 0 | T3.6 N1 (0) | 0.3 → 0.3 | 15.6 → 15.6 |
| T3.7 | 2 | 0.6 → 0.6 | T3.7 N1 (1) | 1.5 → 1.5 | 3.7 → 3.7 |
| T3.8 | 2 | 0 → 0 | T3.8 N1 (0) | 1.4 → 1.4 | 5.2 → 5.2 |
| T4.1 | 1 | 1.2 → 1.2 | T4.1 N1 (1.2) | 58.8 → 58.8 | 76.1 → 76.1 |
| T4.2 | 2 | 0 → 0 | T4.2 N1 (0.1) | 11 → 11 | 43.4 → 43.4 |
| T4.3 | 1 | 0 → 0 | T4.3 N1 (0) | 19.5 → 19.5 | 55.8 → 55.8 |
| T4.4 | 1 | 0 → 0 | T4.4 N1 (0) | 19.8 → 19.8 | 55.5 → 55.5 |
| T4.5 | 2 | 0.6 → 0.6 | T4.5 N2 (1.2) | 2.8 → 2.8 | 24.4 → 24.4 |
| T4.6 | 2 | 0 → 0 | T4.6 N1 (0) | 0.1 → 0.1 | 25.1 → 25.1 |
| T4.7 | 2 | 0 → 0 | T4.7 N1 (0.1) | 14.9 → 14.9 | 23.9 → 23.9 |
| T4.8 | 1 | 0 → 0 | T4.8 N1 (0) | 0.2 → 0.2 | 0.6 → 0.6 |
| T4.9 | 2 | 0 → 0 | T4.9 N1 (0) | 0.6 → 0.6 | 6.2 → 6.2 |
| T5.1 | 1 | 0 → 0 | T5.1 N1 (0) | 23.2 → 23.2 | 55.3 → 55.3 |
| T5.2 | 3 | 1.2 → 1.2 | T5.2 N1 (2.2) | 36 → 36 | 61.4 → 61.4 |
| T5.3 | 3 | 5.7 → 5.7 | T5.3 N1 (13.1) | 62.9 → 62.9 | 84.9 → 84.9 |
| T5.4 | 2 | 1 → 1 | T5.4 N1 (2) | 14.1 → 14.1 | 43.4 → 43.4 |
| T5.5 | 2 | 0.4 → 0.4 | T5.5 N2 (0.8) | 52.2 → 52.2 | 78.2 → 78.2 |
| T5.6 | 3 | 0 → 0 | T5.6 N1 (0) | 20.4 → 20.4 | 39.4 → 39.4 |
| T5.7 | 3 | 4.9 → 4.9 | T5.7 N1 (14.8) | 25 → 25 | 41.6 → 41.6 |
| T5.8 | 4 | 0.6 → 0.6 | T5.8 N1 (2.4) | 4.9 → 4.9 | 14.6 → 14.6 |
| T6.1 | 1 | 0 → 0 | T6.1 N1 (0) | 0 → 0 | 1.5 → 1.5 |
| T6.2 | 2 | 5.6 → 0.6 | T6.2 N2 (1.2) | 38.5 → 33.2 | 73.4 → 68.5 |
| T6.3 | 3 | 0.9 → 0.9 | T6.3 N1 (2.7) | 25.4 → 25.4 | 48.6 → 48.6 |
| T6.4 | 3 | 0 → 0 | T6.4 N1 (0) | 13.6 → 13.6 | 44.4 → 44.4 |
| T6.5 | 2 | 0 → 0 | T6.5 N1 (0) | 15 → 15 | 15.1 → 15.1 |
| T6.6 | 2 | 0 → 0 | T6.6 N1 (0) | 0 → 0 | 0.1 → 0.1 |
| T6.7 | 2 | 0 → 0 | T6.7 N1 (0) | 29.2 → 29.2 | 67 → 67 |
| T6.8 | 3 | 3.3 → 3.3 | T6.8 N1 (7) | 36.8 → 36.8 | 67.9 → 67.9 |
| T6.9 | 4 | 0 → 0 | T6.9 N1 (0) | 4.2 → 4.2 | 15.6 → 15.6 |
| T7.1 | 1 | 0 → 0 | T7.1 N1 (0) | 0 → 0 | 0 → 0 |
| T7.2 | 2 | 0.4 → 0.4 | T7.2 N1 (0.7) | 4.8 → 4.8 | 11.9 → 11.9 |
| T7.3 | 2 | 0 → 0 | T7.3 N1 (0) | 0.4 → 0.4 | 40.6 → 40.6 |
| T7.4 | 2 | 0 → 0 | T7.4 N1 (0) | 20.5 → 20.5 | 33.5 → 33.5 |
| T7.5 | 3 | 0 → 0 | T7.5 N1 (0) | 0 → 0 | 1.2 → 1.2 |
| T7.6 | 3 | 0 → 0 | T7.6 N1 (0) | 0 → 0 | 0.1 → 0.1 |
| T7.7 | 2 | 0 → 0 | T7.7 N1 (0) | 0 → 0 | 0 → 0 |
| T7.8 | 1 | 0 → 0 | T7.8 N1 (0) | 0 → 0 | 0 → 0 |
| T7.9 | 3 | 0 → 0 | T7.9 N1 (0) | 0 → 0 | 0.3 → 0.3 |
| T7.10 | 2 | 0 → 0 | T7.10 N1 (0) | 0 → 0 | 0 → 0 |
| T7.11 | 4 | 0 → 0 | T7.11 N1 (0) | 0 → 0 | 0.7 → 0.7 |
| T8.1 | 2 | 15 → 0 | T8.1 N1 (0) | 33 → 18.9 | 42.3 → 35 |
| T8.2 | 3 | 0 → 0 | T8.2 N1 (0) | 21.1 → 21.1 | 40.6 → 40.6 |
| T8.3 | 2 | 0.8 → 0.8 | T8.3 N2 (1.6) | 10.1 → 10.1 | 31.4 → 31.4 |
| T8.4 | 2 | 0 → 0 | T8.4 N1 (0) | 35.2 → 35.2 | 47.9 → 47.9 |
| T8.5 | 2 | 0 → 0 | T8.5 N1 (0) | 34.5 → 34.5 | 50.8 → 50.8 |
| T8.6 | 2 | 0.2 → 0.2 | T8.6 N1 (0.5) | 4.8 → 4.8 | 11.8 → 11.8 |
| T8.7 | 3 | 0.1 → 0.1 | T8.7 N1 (0.1) | 1.1 → 1.1 | 2.9 → 2.9 |
| T8.8 | 3 | 0.2 → 0.2 | T8.8 N2 (0.6) | 1.2 → 1.2 | 3.4 → 3.4 |
| T8.9 | 2 | 0 → 0 | T8.9 N1 (0) | 0 → 0 | 0 → 0 |
| T8.10 | 3 | 0 → 0 | T8.10 N1 A (0) | 4.3 → 4.3 | 10.9 → 10.9 |
| T9.1 | 2 | 0 → 0 | T9.1 N1 (0) | 1.7 → 1.7 | 12 → 12 |
| T9.2 | 2 | 5 → 0 | T9.2 N1 (0) | 32.3 → 27.2 | 64 → 59 |
| T9.3 | 2 | 5 → 0 | T9.3 N1 (0) | 31.8 → 26.8 | 61.6 → 56.5 |
| T9.4 | 3 | 2.1 → 2.1 | T9.4 N1 (5.4) | 22.8 → 22.8 | 47.5 → 47.5 |
| T9.5 | 2 | 0 → 0 | T9.5 N1 (0) | 72.1 → 72.1 | 87.7 → 87.7 |
| T9.6 | 3 | 0 → 0 | T9.6 N1 (0) | 0.1 → 0.1 | 0.3 → 0.3 |
| T9.7 | 4 | 0 → 0 | T9.7 N1 (0) | 0.1 → 0.1 | 0.4 → 0.4 |
| T9.8 | 3 | 0 → 0 | T9.8 N1 (0) | 0 → 0 | 0.1 → 0.1 |
| T9.9 | 3 | 0 → 0 | T9.9 N1 A (0) | 6.7 → 6.7 | 7.5 → 7.5 |

## 8. Os níveis mudados

Fase 11.2 → Fase 11.3. A matriz completa das 186 unidades está em [MATRIZ.md](MATRIZ.md).

| Etapa | Parte | Nível | Repetição % antes → depois | R1 % | R2 % | R3 % | Sobrep. anterior % | Sobrep. 3 anteriores % | Maior concentração | Criticidade antes → depois |
|---|---|---|---|---|---|---|---|---|---|---|
