# Fase 2 · T4 v2.0 (ativação desligada)

Branch `feat/t4-v2` · Fonte: `docs/trilha/T4-clave-de-fa-e-linhas-suplementares/revisao-v2.0/` (ficha, configuração e registro, T4-D01–D14 e T4-P01–P06). `ACTIVE_CONTENT_VERSION.T4` continua `1.0` até sua autorização.

## Feito até aqui

| Item | Decisão | Testes |
|---|---|---|
| Semente fixa na rodada de experimentar: campo `seed` opcional, aceito só com `PREVIEW_PARTS` (403 fora); o aluno não tem o campo (400) | 9 | API: 1 de 1 |
| Regressão do Si5 da T4.7 nível 2 em 360 px, com a semente 76 | 9 | Chromium Linux, phone e phone-360, 3 repetições: 6 de 6. **Sem a correção da fase 0 o teste falha com 25,609375**, o valor do CI |
| Posições excedentes do gabarito alternam entre rodadas (`balancedPositions(..., round)`); com opções de ordem fixa, o gerador escolhe o conteúdo certo, nunca reordena | 10 | receitas: 21 de 21 |

## Plano da T4 em pedaços (um commit testado por pedaço; um PR no fim)

| Pedaço | Conteúdo | Telas novas |
|---|---|---|
| 2A | Sorteio por versão (a API sorteia pela versão ativa; o professor experimenta a 2.0 com `PREVIEW_PARTS`); T4.1–T4.4: NOM, REF, CLV (pauta sem clave), VIZ, REL, SEQ-N, ERR, SUP com as regras de gabarito da §5 | pauta sem clave; opções de posição (SUP) |
| 2B | T4.5 (PAR-N, PAR-H, EQ, CMP-H) e T4.6 (PN, KP com janelas de 8 brancas, PV, PNR, TRA) | ajustes nas telas existentes |
| 2C | T4.7 (LOC, CMP-I, SEQ nominal e instrumental, recortes da P01, minimapa do Dó central, parcial por componente) | minimapa; sequência no teclado |
| 2D | T4.8 Ouça nas duas claves (AP, PA, AR) | áudio → pauta e pauta → áudio |
| 2E | T4.9 (O13 e O14, cobertura 1–2–1–1–1–1–1–2 e 1–1–1–1–2–1–1–2, origem gravada), Trilha da turma, fotos, diferenças, script de migração da T4.8 (só simulado; sem rodar em produção) | — |

Cada família ganha teste do gerador real (não só da receita), como pede a decisão 10.
