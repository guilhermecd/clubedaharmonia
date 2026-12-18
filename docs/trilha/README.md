# Trilha 1 — Teoria elementar

- [T1-o-som](T1-o-som/README.md) — Implementada, conforme documentação; validação pedagógica a confirmar.
- [T2-notas-no-teclado](T2-notas-no-teclado/README.md) — Implementada, conforme documentação; validação pedagógica a confirmar.
- [T3-pauta-e-clave-de-sol](T3-pauta-e-clave-de-sol/README.md) — Implementada, conforme documentação; validação pedagógica a confirmar.
- [T4-clave-de-fa-e-linhas-suplementares](T4-clave-de-fa-e-linhas-suplementares/README.md) — Implementada/em teste, conforme contexto do projeto.
- [T5-figuras-e-pausas](T5-figuras-e-pausas/README.md) — Ficha elaborada; aguardando validação.
- [T6-compasso-simples](T6-compasso-simples/README.md) — Ficha elaborada; aguardando revisão e validação.

- [T7-tom-e-semitom](T7-tom-e-semitom/README.md) — Estrutura aprovada; ficha elaborada e conferida; aguardando validação pedagógica e técnica.

T8–T12: previstas no [plano](../planejamento/2b-plano-T6-a-T12.md); pastas serão criadas quando houver conteúdo.

## Configuração

Cada etapa tem `FICHA.md` para a especificação pedagógica e `CONFIGURACAO.yaml` como fonte canônica dos dados estruturados. O teste `packages/games/src/trail/trail.test.ts` lê o `CONFIGURACAO.yaml` de T1 a T4 e confere que o código bate com ele. T5, T6 e T7 são especificações ainda não implementadas e entram no teste junto com o código. A [migração](MIGRACAO-TESTES-YAML.md) das fichas antigas foi concluída em 17/12/2026.

[Índice da documentação](../README.md)

Próxima etapa de autoria: **T8 — Escala maior**. Ver [transição a partir da T7](T7-tom-e-semitom/TRANSICAO-T8.md). Total documental T1–T7: 60 partes, 130 níveis, 197 rodadas mínimas. Não equivale a implementação ou validação.
