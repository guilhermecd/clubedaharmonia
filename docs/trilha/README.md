# Trilha 1 — Teoria elementar

- [T1-o-som](T1-o-som/README.md) — Implementada, conforme documentação; validação pedagógica a confirmar.
- [T2-notas-no-teclado](T2-notas-no-teclado/README.md) — Implementada, conforme documentação; validação pedagógica a confirmar.
- [T3-pauta-e-clave-de-sol](T3-pauta-e-clave-de-sol/README.md) — Implementada, conforme documentação; validação pedagógica a confirmar.
- [T4-clave-de-fa-e-linhas-suplementares](T4-clave-de-fa-e-linhas-suplementares/README.md) — Implementada/em teste, conforme contexto do projeto.
- [T5-figuras-e-pausas](T5-figuras-e-pausas/README.md) — Ficha elaborada; aguardando validação.
- [T6-compasso-simples](T6-compasso-simples/README.md) — Ficha elaborada; aguardando revisão e validação.

- [T7-tom-e-semitom — revisão v2.0](T7-tom-e-semitom/revisao-v2.0/README.md) — Aprovada documentalmente; [original v1.1](T7-tom-e-semitom/README.md) preservado; validação e implementação pendentes.

- [T8 — Escala maior](T8-escala-maior/README.md) — Especificação pedagógica aprovada; não implementada.
- [T9 — Armaduras de clave](T9-armaduras-de-clave/README.md) — Especificação pedagógica aprovada, inativa; V1–V5 pendentes.

T10–T12: previstas no [plano](../planejamento/2b-plano-T6-a-T12.md); pastas serão criadas quando houver conteúdo.

As versões pedagógicas aprovadas T1–T6 estão em `revisao-v2.0/` de cada etapa; as especificações no diretório pai são preservadas, não substituídas automaticamente.

## Configuração

Cada etapa tem `FICHA.md` para a especificação pedagógica e `CONFIGURACAO.yaml` como fonte canônica dos dados estruturados. O teste `packages/games/src/trail/trail.test.ts` lê o `CONFIGURACAO.yaml` de T1 a T4 e confere que o código bate com ele. T5, T6 e T7 são especificações ainda não implementadas e entram no teste junto com o código. A [migração](MIGRACAO-TESTES-YAML.md) das fichas antigas foi concluída em 17/12/2026.

[Índice da documentação](../README.md)

Histórico de fechamento T7: próxima etapa então prevista T8 — Escala maior. [Transição T7 v2.0](T7-tom-e-semitom/revisao-v2.0/TRANSICAO-T8.md). Total revisado T1–T7: 60 partes, 129 níveis/objetivos, 133 receitas, D11 196 rodadas e piloto experimental 136 (não ativado). Ver [referencial v3.2](../metodologia/METODOLOGIA-CLUBE-DA-HARMONIA-v3.2.md), [matriz v0.8](../metodologia/MATRIZ-COMPETENCIAS-T1-T7-v0.8.md). Não equivale a implementação ou validação.

## Estado documental T1–T9

Totais atuais projetados: 79 partes, 173 níveis, 176 objetivos, 181 receitas, 21 competências, 261 rodadas D11 e 182 no híbrido experimental inativo. Histórico T1–T8: 70 partes, 151 níveis/objetivos, 157 receitas, 20 competências, 229/159 rodadas. Próxima autoria: T10, após revisão de governança; [transição T9–T10](T9-armaduras-de-clave/TRANSICAO-T10.md). [Metodologia v3.4](../metodologia/METODOLOGIA-CLUBE-DA-HARMONIA-v3.4.md), [matriz v0.10](../metodologia/MATRIZ-COMPETENCIAS-T1-T9-v0.10.md). Não implica implementação ou ativação.
