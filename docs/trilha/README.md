# Trilha 1 — Teoria elementar

- [T1-o-som](T1-o-som/README.md) — Implementada, conforme documentação; validação pedagógica a confirmar.
- [T2-notas-no-teclado](T2-notas-no-teclado/README.md) — Implementada, conforme documentação; validação pedagógica a confirmar.
- [T3-pauta-e-clave-de-sol](T3-pauta-e-clave-de-sol/README.md) — Implementada, conforme documentação; validação pedagógica a confirmar.
- [T4-clave-de-fa-e-linhas-suplementares](T4-clave-de-fa-e-linhas-suplementares/README.md) — Implementada/em teste, conforme contexto do projeto.
- [T5-figuras-e-pausas](T5-figuras-e-pausas/README.md) — Ficha elaborada; aguardando validação.
- [T6-compasso-simples](T6-compasso-simples/README.md) — Ficha elaborada; aguardando revisão e validação.

T7–T12: previstas no [plano](../planejamento/2b-plano-T6-a-T12.md); pastas serão criadas quando houver conteúdo.

## Configuração e compatibilidade temporária T1–T4

Cada etapa tem `FICHA.md` para a especificação pedagógica e `CONFIGURACAO.yaml` como fonte canônica dos dados estruturados. Os blocos YAML originais de T1–T6 foram extraídos sem alteração de valores, comentários ou identificadores. Os testes em `packages/games/src/trail/trail.test.ts` ainda leem as fichas Markdown legadas de T1–T4 diretamente em `docs/trilha/`; elas foram preservadas sem alteração para a transição. Não manter duas configurações independentes: após migrar os testes e as referências, remover as quatro fichas legadas. Até lá, evitar mudanças de configuração ou garantir equivalência com o YAML legado. Consulte o [guia de migração técnica](MIGRACAO-TESTES-YAML.md). T5/T6 são especificações ainda não incluídas no teste de correspondência com a implementação.

[Índice da documentação](../README.md)
