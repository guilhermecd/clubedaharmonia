# Registro de implementação — adequação T1–T4 à v2.0

Acompanha a execução do [diagnóstico](../diagnostico-adequacao-T1-T4.md), aprovado por Guilherme em 18/12/2026 com as decisões abaixo. Cada fase tem uma branch e um Pull Request. Cada registro traz requisitos pedagógicos, o que foi reaproveitado, alterações, arquivos, testes executados, resultados, divergências, pendências e riscos.

As fichas e os YAML aprovados (desde a fase 6, na pasta principal de cada etapa da T1 à T4: `docs/trilha/<etapa>/`) são a fonte do conteúdo e não são alterados para acomodar limitações técnicas. Inconsistências ou exigências simultaneamente inviáveis ficam registradas aqui e vão para aprovação.

## Decisões de 18/12/2026

| # | Decisão |
|---|---|
| 1 | Migração da T1 pelo mapa do registro T1 v2.0, mesmo com redução de numeração; a mesma política na troca da T4.8 (hastes → Ouça nas duas claves). Sem perda de conteúdo aprovado, progresso ou desbloqueio; histórico preso à versão em que foi produzido; nenhum domínio automático; migração testável, idempotente e recuperável; versões não se misturam numa tentativa. |
| 2 | Modelo de progressão por turma. D11 é o padrão; o híbrido é experimental e só liga com autorização. Cada tentativa grava modelo e versão; trocar o modelo não apaga rodadas boas nem conquistas. |
| 3 | Uma chave por etapa, desligada no início; disponibilidade da etapa separada da versão pedagógica; teste antes de ativar; volta à versão anterior sem perder histórico. |
| 4 | YAML ativos preservados até a ativação; testes próprios leem `revisao-v2.0/CONFIGURACAO.yaml`. |
| 5 | Ordem: E2E → infraestrutura → T4 → T3 → T2 → T1 → validação integrada e migração. Uma branch e um PR por fase; sem merge automático. |
| 6 | Agora: só a infraestrutura de dados (objetivo, competência, família, origem, versão, modelo, resultado ✓/~/✗, guiada/independente, ajuda, momento, intervalos, transferência e retenção). Sem domínio automático nem bloqueio novo. Telas de laboratório, relatórios de competência, revisão espaçada e indicadores ficam para depois. Nada da D18. |
| 7 | A falha original do CI (T4.7 nível 2, phone-360, `fits()` recebeu 25,6 px, repetida no retry) é investigada à parte da colisão de e-mails. |
| 8 | (18/12/2026, após as fases 0 e 1) Padronização dos YAML revisados autorizada, **depois** de aprovada uma proposta de esquema canônico que considere também T5 e T6 (sem implementá-las); originais preservados e equivalência demonstrada; nada pedagógico muda para caber no formato. |
| 9 | Semente fixa autorizada para testes e experimentação, restrita a ambientes e usuários autorizados (`PREVIEW_PARTS`); nunca nas rodadas regulares; teste de regressão do Si5 da T4.7 nível 2 em 360 px. |
| 10 | Sorteador por receitas: exceções aprovadas das fichas valem (inclusive rodadas de família única); alternância das posições excedentes do gabarito entre rodadas, respeitando a semântica das alternativas; testes das receitas não substituem os dos geradores reais. |
| 11 | Migração real de cada versão: antes, simulação, backup, conferência do mapa, teste de idempotência e procedimento de reversão. Nada de ativação nem migração em produção sem autorização. Nenhuma competência, objetivo ou domínio retroativo sem evidência. |
| 12 | Cada PR passa nas verificações obrigatórias da CI antes da integração. Durante o trabalho, só os testes do que mudou. |

## Fases

As diferenças de implementação aprovadas de cada etapa estão em [T1](../diferencas-T1-v2.md), [T2](../diferencas-T2-v2.md), [T3](../diferencas-T3-v2.md), [T4](../diferencas-T4-v2.md) e [ativação](../diferencas-ativacao-v2.md).

| Fase | Branch | Registro | Estado |
|---|---|---|---|
| Diagnóstico | `docs/adequacao-v2-diagnostico` | [diagnóstico](../diagnostico-adequacao-T1-T4.md) | Aprovado |
| 0 · E2E | `fix/e2e-t4` | no histórico do Git | Integrada (PR #26); teste de regressão do Si5 na fase 2 |
| 1 · Infraestrutura | `feat/v2-infra` | [fase-1-infra.md](fase-1-infra.md) | Integrada (PR #27) |
| 2 · T4 v2.0 | `feat/t4-v2` | [fase-2-t4.md](fase-2-t4.md) | Integrada (PR #31); ativação desligada |
| 3 · T3 v2.0 | `feat/t3-v2` | [fase-3-t3.md](fase-3-t3.md) | Integrada (PR #35); ativação desligada |
| 4 · T2 v2.0 | `feat/t2-v2` | [fase-4-t2.md](fase-4-t2.md) e [revisão final](relatorios-fase-4/revisao-final.md) | Integrada (PR #37); ativação desligada |
| 5 · T1 v2.0 | `feat/t1-v2` | [fase-5-t1.md](fase-5-t1.md) | Integrada (PR #43); ativação desligada |
| 6 · Oficialização da v2.0 e remoção da 1.0 | `feat/v2-oficial` | [fase-6-ativacao.md](fase-6-ativacao.md) | Integrada (PR #47); migração dos dados ensaiada só em banco local, não executada em homologação; a reversão fica em `reversao/` |
| 6.2 · Contratos de questões | `refactor/fase-6-2-question-contracts` | [fase-6-2-contratos.md](fase-6-2-contratos.md) | Integrada (PR #52) |
| 7 · T5 Figuras e pausas | `feat/t5-figuras-e-pausas` | [T5/IMPLEMENTACAO.md](../trilha/T5-figuras-e-pausas/IMPLEMENTACAO.md) | Em revisão; T5 só em pré-visualização; migração ensaiada só em banco local; reversão em `reversao/` |
