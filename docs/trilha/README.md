# Trilha 1 — Teoria elementar

- [T1-o-som](T1-o-som/README.md) — v2.0 oficial desde a fase 6 (20/12/2026); V1–V5 e calibração auditiva pendentes.
- [T2-notas-no-teclado](T2-notas-no-teclado/README.md) — v2.0 oficial desde a fase 6 (20/12/2026); V1–V5 pendentes.
- [T3-pauta-e-clave-de-sol](T3-pauta-e-clave-de-sol/README.md) — v2.0 oficial desde a fase 6 (20/12/2026); V1–V5 pendentes.
- [T4-clave-de-fa-e-linhas-suplementares](T4-clave-de-fa-e-linhas-suplementares/README.md) — v2.0 oficial desde a fase 6 (20/12/2026); V1–V5 pendentes.
- [T5-figuras-e-pausas](T5-figuras-e-pausas/README.md) — v2.0 implementada: aberta na homologação, fechada em produção (não autorizada); V1–V5 pendentes.
- [T6-compasso-simples](T6-compasso-simples/README.md) — candidata v2.1 implementada: aberta na homologação, fechada em produção (não autorizada); V1–V5 pendentes.

- [T7 — Tom e semitom](T7-tom-e-semitom/README.md) — v2.0 implementada: aberta na homologação, fechada em produção (não autorizada); V1–V5 pendentes.

- [T8 — Escala maior](T8-escala-maior/README.md) — v1.1 aprovada para implementação e implementada (Fase 10; T8-R02, R03 e R05 aprovadas em 27/12/2026): aberta na homologação, sem autorização para produção; V1–V5 pendentes. [Implementação](T8-escala-maior/IMPLEMENTACAO.md).
- [T9 — Armaduras de clave](T9-armaduras-de-clave/README.md) — base v1.0 aprovada, consolidação v1.1 candidata, implementada (Fase 11): aberta na homologação, sem autorização para produção; V1–V5 pendentes. [Implementação](T9-armaduras-de-clave/IMPLEMENTACAO.md).
- [T10 — Intervalos](T10-intervalos/README.md) — especificação aprovada pelo proprietário (20/12/2026) e implementada (Fase 12, em revisão): aberta na homologação, sem autorização para produção; V1–V5 pendentes. [Implementação](T10-intervalos/IMPLEMENTACAO.md); [registro de aprovação](T10-intervalos/APROVACAO-E-INTEGRACAO.md).
- [T11 — Escalas menores](T11-escalas-menores/README.md) — especificação aprovada pelo proprietário (20/12/2026) e implementada (Fase 13, aprovada no PR #90): aberta na homologação, sem autorização para produção; V1–V5 pendentes. [Implementação](T11-escalas-menores/IMPLEMENTACAO.md); [registro de aprovação](T11-escalas-menores/APROVACAO-E-INTEGRACAO.md).

- [T12 — Tríades e cifras](T12-triades-e-cifras/README.md) — especificação v2.1 autorizada e implementada (Fase 14, decisões aprovadas em 30/12/2026, PR #93): aberta na homologação, sem autorização para produção; V1–V5 pendentes. [Implementação](T12-triades-e-cifras/IMPLEMENTACAO.md). [Encerramento da Trilha 1](T12-triades-e-cifras/ENCERRAMENTO-TRILHA-1.md).

T1–T4 têm v2.0 oficial na pasta principal; T5–T7 também usam a pasta principal para a especificação documental vigente, com estados de implementação distintos. Histórico no Git.

## Configuração

Cada etapa tem `FICHA.md` para a especificação pedagógica e `CONFIGURACAO.yaml` como fonte canônica dos dados estruturados. Da T1 à T12, o código não repete esses dados: `pnpm sheets` gera `packages/games/src/trail/generated/tN.ts` a partir do YAML, e `generated.test.ts` falha se o arquivo estiver desatualizado. **Mudou o YAML, rode `pnpm sheets` e envie os dois juntos.** Veja [Etapas plug and play](../arquitetura.md#etapas-plug-and-play-diretriz-permanente-29122026). A [migração](MIGRACAO-TESTES-YAML.md) das fichas antigas foi concluída em 17/12/2026.

**Objetivos para o aluno** ("Nesta etapa você vai treinar", "Nesta parte você vai treinar"): os textos ficam em `packages/i18n` (`trail.goals`) e os objetivos oficiais que cada texto resume, em `packages/games/src/trail/goals.ts` (`GOAL_SOURCES`). O teste `goals.test.ts` confere que toda etapa construída tem de 2 a 4 itens, toda parte jogável tem a sua frase e todo ID citado existe no `CONFIGURACAO.yaml` da etapa (nunca no Markdown: mudança só em documentação não roda os testes do app). Etapa nova traz os seus textos no PR que a constrói.

[Índice da documentação](../README.md)

Histórico de fechamento T7: próxima etapa então prevista T8 — Escala maior. [Transição T7 v2.0](T7-tom-e-semitom/TRANSICAO-T8.md). Total revisado T1–T7: 60 partes, 129 níveis/objetivos, 133 receitas, D11 196 rodadas e piloto experimental 136 (não ativado). Ver referencial v3.2, matriz v0.8. Não equivale a implementação ou validação.

## Estado documental T1–T9 (histórico, substituído pelo T1–T10 abaixo)

Totais atuais projetados: 79 partes, 173 níveis, 176 objetivos, 181 receitas, 21 competências, 261 rodadas D11 e 182 no híbrido experimental inativo. Histórico T1–T8: 70 partes, 151 níveis/objetivos, 157 receitas, 20 competências, 229/159 rodadas. Próxima autoria: T10, após revisão de governança; [transição T9–T10](T9-armaduras-de-clave/TRANSICAO-T10.md). [Metodologia v3.4](../metodologia/METODOLOGIA-CLUBE-DA-HARMONIA-v3.4.md), matriz v0.10. Não implica implementação ou ativação.

## Estado documental T1–T10 (histórico, substituído pelo T1–T11 abaixo)

Totais atuais projetados: 90 partes, 201 níveis, 204 objetivos, 211 receitas, 22 competências, 301 rodadas D11 e 211 no híbrido experimental inativo. Histórico T1–T9: 79 partes, 173 níveis, 176 objetivos, 181 receitas, 21 competências, 261/182 rodadas. Matriz v0.11. Próxima autoria: T11, com a [transição T10–T11](T10-intervalos/TRANSICAO-T11.md). Não implica implementação ou ativação.

## Estado documental T1–T11

Totais históricos desta integração T1–T11: 100 partes, 224 níveis, 227 objetivos, 236 receitas, 23 competências, 335 rodadas D11 e 235 no híbrido experimental inativo. Histórico T1–T10: 90 partes, 201 níveis, 204 objetivos, 211 receitas, 22 competências, 301/211 rodadas. [Matriz v0.12](../metodologia/MATRIZ-COMPETENCIAS-T1-T11-v0.12.md). Próxima autoria: T12, com a [transição T11–T12](T11-escalas-menores/TRANSICAO-T12.md). Não implica implementação ou ativação.

## Estado documental T1–T12 (histórico da candidata v1.0, substituído pela recontagem abaixo)

Totais históricos da candidata T12 v1.0 (contagem de receitas então divergente): 111 partes, 248 níveis, 251 objetivos, 264 receitas, 24 competências (C24 candidata), 371 rodadas D11 e 260 no híbrido experimental inativo. [Matriz v0.13, extensão da v0.12](../metodologia/MATRIZ-COMPETENCIAS-T1-T12-v0.13.md). [Decisões locais](T12-triades-e-cifras/REGISTRO-DE-DECISOES.md) e [encerramento](T12-triades-e-cifras/ENCERRAMENTO-TRILHA-1.md). V1–V5 pendentes; não implica implementação, ativação, certificação ou alteração de etapas anteriores.
 
A T5 v2.0 possui fonte documental consolidada na pasta principal; as duas variantes adicionais de revisão não alteram os totais de níveis ou rodadas.


T6 candidata v2.1 propõe +3 níveis/objetivos/receitas/rodadas D11 e híbrido em relação à v2.0. Não atualizar totais oficiais antes de aprovação. Implementada na fase 8 ([registro](T6-compasso-simples/IMPLEMENTACAO.md)), o que não equivale a aprovação. [T6](T6-compasso-simples/README.md).

## Recontagem de referência — 29/12/2026, confirmada na T12 v2.1 implementada

| Etapa | Partes | Níveis | Objetivos | Famílias declaradas/usadas | Receitas | D11 | Híbrido |
|---|---:|---:|---:|---:|---:|---:|---:|
| T1 | 7 | 22 | 22 | 39/39 | 22 | 30 | 23 |
| T2 | 8 | 18 | 18 | 25/25 | 18 | 27 | 19 |
| T3 | 8 | 16 | 16 | 27/27 | 16 | 25 | 17 |
| T4 | 9 | 14 | 14 | 23/23 | 14 | 24 | 15 |
| T5 | 8 | 19 | 19 | 34/34 | 21 | 28 | 20 |
| T6 | 9 | 20 | 20 | 46/46 | 22 | 30 | 21 |
| T7 | 11 | 23 | 23 | 58/58 | 25 | 35 | 24 |
| T8 | 10 | 22 | 22 | 61/61 | 24 | 33 | 23 |
| T9 | 9 | 22 | 25 | 63/62 | 24 | 32 | 23 |
| T10 | 11 | 28 | 28 | 79/79 | 30 | 40 | 29 |
| T11 | 10 | 23 | 23 | 48/48 | 25 | 34 | 24 |
| T12 v2.1 | 11 | 25 | 25 | 73/73 | 27 | 37 | 26 |
| Projeção | 111 | 252 | 255 | 576/575 | 268 | 375 | 264 |

Base 6b316f5: projeções geradas de CONFIGURACAO.yaml em packages/games/src/trail/generated/t1.ts a t11.ts, confrontadas com YAML. T9 25 objetivos, 22 níveis, AC58 declarada sem receita. Receita = composição regular ou variante A/B/C distinta por configuração, não rodadas. T6 candidata v2.1 implementada em homologação soma +3 níveis/objetivos/receitas/rodadas sobre contagem histórica; T5 conta duas variantes de revisão adicionais. Base histórica 236 + 26 = 262 receitas, não 264 do índice; origem exata de 264 não demonstrada. Atual 241 + 27 = 268. Contagem não aprova T6 nem altera etapas anteriores. C01–C24 oficiais: 24 competências. Híbrido inativo.

**Implementação, aprovação, validação e produção** são coisas diferentes: veja a [situação consolidada da Trilha 1](T12-triades-e-cifras/ENCERRAMENTO-TRILHA-1.md#situação-consolidada-30122026).

[Especificação T12](T12-triades-e-cifras/FICHA.md) e [encerramento](T12-triades-e-cifras/ENCERRAMENTO-TRILHA-1.md). Quadros anteriores históricos, não totais da base atual. Nenhuma alteração de YAML T1–11.

Revisão documental T12 2.1 (30/12/2026, base main `42b85ae`, PR #91 integrado): O25 passa a T12.7.N3 e O15 a T12.7.N4; exposição de variantes nos cartões T12.3–6, avaliação a partir de N3. Todos os totais do quadro permanecem inalterados. Nenhuma alteração de outras etapas ou ativação.
