# Trilha 1 — Teoria elementar

- [T1-o-som](T1-o-som/README.md) — v2.0 oficial desde a fase 6 (20/12/2026); V1–V5 e calibração auditiva pendentes.
- [T2-notas-no-teclado](T2-notas-no-teclado/README.md) — v2.0 oficial desde a fase 6 (20/12/2026); V1–V5 pendentes.
- [T3-pauta-e-clave-de-sol](T3-pauta-e-clave-de-sol/README.md) — v2.0 oficial desde a fase 6 (20/12/2026); V1–V5 pendentes.
- [T4-clave-de-fa-e-linhas-suplementares](T4-clave-de-fa-e-linhas-suplementares/README.md) — v2.0 oficial desde a fase 6 (20/12/2026); V1–V5 pendentes.
- [T5-figuras-e-pausas](T5-figuras-e-pausas/README.md) — v2.0 consolidada documentalmente; não implementada nem ativa.
- [T6-compasso-simples](T6-compasso-simples/README.md) — Ficha elaborada; aguardando revisão e validação.

- [T7-tom-e-semitom — revisão v2.0](T7-tom-e-semitom/revisao-v2.0/README.md) — Aprovada documentalmente; [original v1.1](T7-tom-e-semitom/README.md) preservado; validação e implementação pendentes.

- [T8 — Escala maior](T8-escala-maior/README.md) — Especificação pedagógica aprovada; não implementada.
- [T9 — Armaduras de clave](T9-armaduras-de-clave/README.md) — Especificação pedagógica aprovada, inativa; V1–V5 pendentes.
- [T10 — Intervalos](T10-intervalos/README.md) — Especificação pedagógica aprovada pelo proprietário (20/12/2026); não implementada, não ativa; V1–V5 pendentes. [Registro de aprovação](T10-intervalos/APROVACAO-E-INTEGRACAO.md).
- [T11 — Escalas menores](T11-escalas-menores/README.md) — Especificação pedagógica aprovada pelo proprietário (20/12/2026); não implementada, não ativa; V1–V5 pendentes. [Registro de aprovação](T11-escalas-menores/APROVACAO-E-INTEGRACAO.md).

- [T12 — Tríades e cifras](T12-triades-e-cifras/README.md) — Especificação pedagógica candidata, não implementada/ativa; V1–V5 pendentes. [Encerramento da Trilha 1](T12-triades-e-cifras/ENCERRAMENTO-TRILHA-1.md).

T1–T4: a v2.0 foi promovida para a pasta principal de cada etapa na [fase 6](../implementacao-v2/fase-6-ativacao.md); a 1.0 fica no histórico do Git (tag `v1.0-final`). T5: a v2.0 foi consolidada na pasta principal. T6 e T7: as versões aprovadas continuam em `revisao-v2.0/`, e as especificações no diretório pai são preservadas, não substituídas automaticamente.

## Configuração

Cada etapa tem `FICHA.md` para a especificação pedagógica e `CONFIGURACAO.yaml` como fonte canônica dos dados estruturados. O teste `packages/games/src/trail/versions.test.ts` lê o `CONFIGURACAO.yaml` de T1 a T4 (a v2.0, na pasta principal) e confere que o código bate com ele: partes, títulos, níveis, objetivos e rodadas finais. T5, T6 e T7 são especificações ainda não implementadas e entram no teste junto com o código. A [migração](MIGRACAO-TESTES-YAML.md) das fichas antigas foi concluída em 17/12/2026.

[Índice da documentação](../README.md)

Histórico de fechamento T7: próxima etapa então prevista T8 — Escala maior. [Transição T7 v2.0](T7-tom-e-semitom/revisao-v2.0/TRANSICAO-T8.md). Total revisado T1–T7: 60 partes, 129 níveis/objetivos, 133 receitas, D11 196 rodadas e piloto experimental 136 (não ativado). Ver [referencial v3.2](../metodologia/METODOLOGIA-CLUBE-DA-HARMONIA-v3.2.md), [matriz v0.8](../metodologia/MATRIZ-COMPETENCIAS-T1-T7-v0.8.md). Não equivale a implementação ou validação.

## Estado documental T1–T9 (histórico, substituído pelo T1–T10 abaixo)

Totais atuais projetados: 79 partes, 173 níveis, 176 objetivos, 181 receitas, 21 competências, 261 rodadas D11 e 182 no híbrido experimental inativo. Histórico T1–T8: 70 partes, 151 níveis/objetivos, 157 receitas, 20 competências, 229/159 rodadas. Próxima autoria: T10, após revisão de governança; [transição T9–T10](T9-armaduras-de-clave/TRANSICAO-T10.md). [Metodologia v3.4](../metodologia/METODOLOGIA-CLUBE-DA-HARMONIA-v3.4.md), [matriz v0.10](../metodologia/MATRIZ-COMPETENCIAS-T1-T9-v0.10.md). Não implica implementação ou ativação.

## Estado documental T1–T10 (histórico, substituído pelo T1–T11 abaixo)

Totais atuais projetados: 90 partes, 201 níveis, 204 objetivos, 211 receitas, 22 competências, 301 rodadas D11 e 211 no híbrido experimental inativo. Histórico T1–T9: 79 partes, 173 níveis, 176 objetivos, 181 receitas, 21 competências, 261/182 rodadas. [Matriz v0.11](../metodologia/MATRIZ-COMPETENCIAS-T1-T10-v0.11.md). Próxima autoria: T11, com a [transição T10–T11](T10-intervalos/TRANSICAO-T11.md). Não implica implementação ou ativação.

## Estado documental T1–T11

Totais atuais projetados: 100 partes, 224 níveis, 227 objetivos, 236 receitas, 23 competências, 335 rodadas D11 e 235 no híbrido experimental inativo. Histórico T1–T10: 90 partes, 201 níveis, 204 objetivos, 211 receitas, 22 competências, 301/211 rodadas. [Matriz v0.12](../metodologia/MATRIZ-COMPETENCIAS-T1-T11-v0.12.md). Próxima autoria: T12, com a [transição T11–T12](T11-escalas-menores/TRANSICAO-T12.md). Não implica implementação ou ativação.

## Estado documental T1–T12 (proposta de integração)

Totais projetados: 111 partes, 248 níveis, 251 objetivos, 264 receitas, 24 competências (C24 candidata), 371 rodadas D11 e 260 no híbrido experimental inativo. [Matriz v0.13, extensão da v0.12](../metodologia/MATRIZ-COMPETENCIAS-T1-T12-v0.13.md). [Decisões locais](T12-triades-e-cifras/REGISTRO-DE-DECISOES.md) e [encerramento](T12-triades-e-cifras/ENCERRAMENTO-TRILHA-1.md). V1–V5 pendentes; não implica implementação, ativação, certificação ou alteração de etapas anteriores.
 
A T5 v2.0 possui fonte documental consolidada na pasta principal; as duas variantes adicionais de revisão não alteram os totais de níveis ou rodadas. Fase 6 permanece em PR separado na base consultada.
