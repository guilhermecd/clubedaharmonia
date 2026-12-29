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

- [T12 — Tríades e cifras](T12-triades-e-cifras/README.md) — Especificação pedagógica candidata, não implementada/ativa; V1–V5 pendentes. [Encerramento da Trilha 1](T12-triades-e-cifras/ENCERRAMENTO-TRILHA-1.md).

T1–T4 têm v2.0 oficial na pasta principal; T5–T7 também usam a pasta principal para a especificação documental vigente, com estados de implementação distintos. Histórico no Git.

## Configuração

Cada etapa tem `FICHA.md` para a especificação pedagógica e `CONFIGURACAO.yaml` como fonte canônica dos dados estruturados. Da T1 à T11, o código não repete esses dados: `pnpm sheets` gera `packages/games/src/trail/generated/tN.ts` a partir do YAML, e `generated.test.ts` falha se o arquivo estiver desatualizado. **Mudou o YAML, rode `pnpm sheets` e envie os dois juntos.** Veja [Etapas plug and play](../arquitetura.md#etapas-plug-and-play-diretriz-permanente-29122026). A [migração](MIGRACAO-TESTES-YAML.md) das fichas antigas foi concluída em 17/12/2026.

**Objetivos para o aluno** ("Nesta etapa você vai treinar", "Nesta parte você vai treinar"): os textos ficam em `packages/i18n` (`trail.goals`) e os objetivos oficiais que cada texto resume, em `packages/games/src/trail/goals.ts` (`GOAL_SOURCES`). O teste `goals.test.ts` confere que toda etapa construída tem de 2 a 4 itens, toda parte jogável tem a sua frase e todo ID citado existe no `CONFIGURACAO.yaml` da etapa (nunca no Markdown: mudança só em documentação não roda os testes do app). Etapa nova traz os seus textos no PR que a constrói.

[Índice da documentação](../README.md)

Histórico de fechamento T7: próxima etapa então prevista T8 — Escala maior. [Transição T7 v2.0](T7-tom-e-semitom/TRANSICAO-T8.md). Total revisado T1–T7: 60 partes, 129 níveis/objetivos, 133 receitas, D11 196 rodadas e piloto experimental 136 (não ativado). Ver referencial v3.2, matriz v0.8. Não equivale a implementação ou validação.

## Estado documental T1–T9 (histórico, substituído pelo T1–T10 abaixo)

Totais atuais projetados: 79 partes, 173 níveis, 176 objetivos, 181 receitas, 21 competências, 261 rodadas D11 e 182 no híbrido experimental inativo. Histórico T1–T8: 70 partes, 151 níveis/objetivos, 157 receitas, 20 competências, 229/159 rodadas. Próxima autoria: T10, após revisão de governança; [transição T9–T10](T9-armaduras-de-clave/TRANSICAO-T10.md). [Metodologia v3.4](../metodologia/METODOLOGIA-CLUBE-DA-HARMONIA-v3.4.md), matriz v0.10. Não implica implementação ou ativação.

## Estado documental T1–T10 (histórico, substituído pelo T1–T11 abaixo)

Totais atuais projetados: 90 partes, 201 níveis, 204 objetivos, 211 receitas, 22 competências, 301 rodadas D11 e 211 no híbrido experimental inativo. Histórico T1–T9: 79 partes, 173 níveis, 176 objetivos, 181 receitas, 21 competências, 261/182 rodadas. Matriz v0.11. Próxima autoria: T11, com a [transição T10–T11](T10-intervalos/TRANSICAO-T11.md). Não implica implementação ou ativação.

## Estado documental T1–T11

Totais atuais projetados: 100 partes, 224 níveis, 227 objetivos, 236 receitas, 23 competências, 335 rodadas D11 e 235 no híbrido experimental inativo. Histórico T1–T10: 90 partes, 201 níveis, 204 objetivos, 211 receitas, 22 competências, 301/211 rodadas. [Matriz v0.12](../metodologia/MATRIZ-COMPETENCIAS-T1-T11-v0.12.md). Próxima autoria: T12, com a [transição T11–T12](T11-escalas-menores/TRANSICAO-T12.md). Não implica implementação ou ativação.

## Estado documental T1–T12 (proposta de integração)

Totais projetados: 111 partes, 248 níveis, 251 objetivos, 264 receitas, 24 competências (C24 candidata), 371 rodadas D11 e 260 no híbrido experimental inativo. [Matriz v0.13, extensão da v0.12](../metodologia/MATRIZ-COMPETENCIAS-T1-T12-v0.13.md). [Decisões locais](T12-triades-e-cifras/REGISTRO-DE-DECISOES.md) e [encerramento](T12-triades-e-cifras/ENCERRAMENTO-TRILHA-1.md). V1–V5 pendentes; não implica implementação, ativação, certificação ou alteração de etapas anteriores.
 
A T5 v2.0 possui fonte documental consolidada na pasta principal; as duas variantes adicionais de revisão não alteram os totais de níveis ou rodadas.


T6 candidata v2.1 propõe +3 níveis/objetivos/receitas/rodadas D11 e híbrido em relação à v2.0. Não atualizar totais oficiais antes de aprovação. Implementada na fase 8 ([registro](T6-compasso-simples/IMPLEMENTACAO.md)), o que não equivale a aprovação. [T6](T6-compasso-simples/README.md).
