# Fase 2 · T4 v2.0 (ativação desligada)

Branch `feat/t4-v2` · Fonte: `docs/trilha/T4-clave-de-fa-e-linhas-suplementares/revisao-v2.0/` (ficha, configuração e registro, T4-D01–D14 e T4-P01–P06). `ACTIVE_CONTENT_VERSION.T4` continua `1.0` até sua autorização.

## Feito até aqui

| Item | Decisão | Testes |
|---|---|---|
| Semente fixa na rodada de experimentar: campo `seed` opcional, aceito só com `PREVIEW_PARTS` (403 fora); o aluno não tem o campo (400) | 9 | API: 1 de 1 |
| Regressão do Si5 da T4.7 nível 2 em 360 px, com a semente 76 | 9 | Chromium Linux, phone e phone-360, 3 repetições: 6 de 6. **Sem a correção da fase 0 o teste falha com 25,609375**, o valor do CI |
| Posições excedentes do gabarito alternam entre rodadas (`balancedPositions(..., round)`); com opções de ordem fixa, o gerador escolhe o conteúdo certo, nunca reordena | 10 | receitas: 21 de 21 |

## Pedaço 2A · T4.1 a T4.4 (feito)

- **Sorteio por versão:** a API sorteia pela versão ativa da etapa; a rodada da 2.0 grava objetivo, família, origem e competências em cada resposta. O professor experimenta a 2.0 (`contentVersion` na rodada de experimentar, `?version=2.0` na tela), só com `PREVIEW_PARTS`.
- **Motor da 2.0:** `packages/games/src/v2/` (receita, posições do gabarito equilibradas entre famílias e alternadas por rodada, sem repetir resposta mais de 3 vezes nem nota mais de 2).
- **Famílias:** NOM, REF, CLV, VIZ, REL, SEQ-N, ERR e SUP (`packages/games/src/staff/t4-v2.ts`), com os níveis O01 a O05.
- **Perguntas novas:** VIZ ("Qual nota fica logo acima desta?"), REL ("Como a melodia andou?"), SUP com linhas e espaços ("Onde está a nota, fora da pauta?"); sequência com notas repetidas e ~ a partir de um acerto.
- **Diferenças da ficha:** `docs/diferencas-T4-v2.md`.

| Teste | Resultado |
|---|---|
| Geradores reais da 2.0 (400 rodadas por nível: receita, alcance, gabarito ✓, equilíbrio, regras de cada família, 5 em cima e 5 embaixo, alternância do SUP) | 12 de 12 |
| `packages/games` (trilha, teclado, pauta; a v1 não mudou) | 215 de 215 |
| API: rodada da 2.0 por nível, evidência gravada, nível não construído, rota sem `PREVIEW_PARTS` | 7 de 7 |
| Textos novos e tela de rodada do front | 44 de 44 |
| Navegador Linux, phone, phone-360 e desktop: rodadas inteiras da 2.0 (2 sementes por nível) | 30 de 30 |
| Navegador Linux: rodadas da 2.0 com todas as respostas erradas | 12 de 12 |
| Tipos, ESLint, Prettier, `openapi.json` | sem erros |

## Pedaço 2B · T4.5 e T4.6 (feito)

- **Famílias:** PAR-N, NOM nas duas claves, PAR-H, EQ, CMP-H (T4.5); PN, KP, PV, PNR, TRA (T4.6). Níveis O06 a O09, com as exceções aprovadas (4 Pares; 10 escritas).
- **Peça nova:** mapa do teclado (`KeyboardMinimap`) no teclado → pauta quando o pedaço não tem o Dó central; a API leva `minimap` no `KeyboardViewDto`.
- **Textos:** espaço fora da pauta nos Pares ("o 1º espaço em cima"); recuperação da transcrição ("a posição muda, mas a altura é a mesma").
- **Diferenças da ficha:** `docs/diferencas-T4-v2.md`, seção 2B.

| Teste | Resultado |
|---|---|
| Geradores reais da 2.0, T4.1 a T4.6 (400 rodadas por nível) | 19 de 19 |
| `packages/games`, pauta e 2.0 | 137 de 137 |
| API: rodadas da 2.0 de T4.1 a T4.6, evidência e competências gravadas; T4.7 ainda recusada | 11 de 11 |
| `health` (openapi.json atualizado) | 3 de 3 |
| Textos e tela de rodada do front | 63 de 63, mais 2 novos (Pares fora da pauta, transcrição) |
| Navegador Linux, 3 tamanhos: T4.5 e T4.6 da 2.0 inteiras (2 sementes por nível) e todas erradas | 36 de 36 |
| Tipos (games, web, API), ESLint, Prettier | sem erros |

## Decisões de 18/12 sobre o 2B (feito)

- Competências separadas: as do objetivo (`objectiveCompetencies`) e as evidenciadas pela questão (`competencies`, gravadas). Com "conforme item", só a sem condição até a aprovação da tabela em `docs/diferencas-T4-v2.md`.
- EQ nas duas direções, a excedente alternando por rodada. CMP-H sem padrão ligado à clave (teste).

## Pedaço 2C · T4.7 (feito)

- **Famílias:** LOC, CMP-I, SEQ (1 nominal e 2 no teclado por rodada). Níveis O10 e O11.
- **Correção da 2.0:** tecla exata ✓, mesmo nome em outra oitava ~ (`octaveIsPartial`).
- **Questão nova:** `keySequence` (Monte a sequência no teclado), com tela própria (`KeySequenceView`), Apagar e Pronto; a API a mostra e corrige.
- **Diferenças:** `docs/diferencas-T4-v2.md`, seção 2C.

| Teste | Resultado |
|---|---|
| Geradores reais da 2.0, T4.1 a T4.7 (400 rodadas por nível), competências e EQ | 32 de 32 |
| `packages/games`: pauta, 2.0, teclado, modos | 211 de 211 |
| API: rodadas da 2.0 de T4.1 a T4.7 (T4.8 ainda recusada), health | 16 de 16 |
| Textos e tela de rodada do front | 68 de 68 |
| Navegador Linux, 3 tamanhos: T4.5 e T4.7 da 2.0 inteiras e todas erradas, mais fotos | 54 de 54 |
| Tipos (games, web, API), ESLint, Prettier | sem erros |

## Decisões de 18/12 sobre o 2C (feito)

- Tabela de competências aplicada por família (`withEvidence`); CLV, SUP e PV só com a competência sem condição.
- Modalidade gravada em cada resposta (`answers.modality`), contagens da SEQ no teclado em `components`.
- CMP-I com notas vizinhas.

## Pedaço 2D · T4.8 (feito)

- **Famílias:** AP, PA, AR, todas de ouvido. Nível O12.
- **Escuta com pauta em qualquer clave** (opções e pauta da questão), resposta "Igual".
- **Diferenças:** `docs/diferencas-T4-v2.md`, seção 2D.

| Teste | Resultado |
|---|---|
| Geradores da 2.0, T4.1 a T4.8, competências da tabela, CMP-I vizinha, AP/PA/AR | 43 de 43 |
| `packages/games`: pauta, 2.0, escuta, teclado, modos | 234 de 234 |
| API: rodadas da 2.0 de T4.1 a T4.8 (modalidade, competências, `components`; T4.9 ainda recusada), health | 14 + 3 |
| Front: textos, telas de rodada e páginas | 125 de 125 |
| Navegador Linux, 3 tamanhos: T4.8 da 2.0 inteira e toda errada, mais fotos | 27 de 27 |
| Tipos (games, web, API), ESLint, Prettier | sem erros |

## Decisões de 18/12 sobre o 2D (feito)

- AP e PA gravam C08+C02, AR grava C01; C07 fora da AP (duas claves sozinhas não pedem registro).
- Alcances aprovados; audibilidade dos graves a validar em celular.
- Variedade e ausência de pistas conferidas em 1.000 rodadas (tabela em `docs/diferencas-T4-v2.md`).

## Pedaço 2E · T4.9 e migração simulada (feito)

- **Revisões** O13 e O14 com a cobertura da ficha; cada questão grava revisão, origem, competências da família e modalidade.
- **Migração da T4.8 só simulada:** `planMigration` (pacote de jogos) e `simulateMigration` / `pnpm migration:simulate T4` (API), numa transação sempre desfeita.
- **Título e som** das partes pela versão ativa da etapa.

## Conferência integral da T4 (18/12/2026)

| Teste | Resultado |
|---|---|
| `pnpm format:check`, `pnpm lint` (arquivos mudados), `pnpm typecheck` | sem erros |
| `pnpm test`: theory 51, i18n 3, games 562, web 191, API 152 (inclui as rodadas da 2.0 de T4.1 a T4.9 gravando objetivo, origem, competências e modalidade, e a simulação da migração) | 959 de 959 |
| Navegador Linux, 3 tamanhos: `t4`, `staff`, `keyboard`, `modes`, `teaching` (T4 inteira em 1.0 e 2.0, rodadas certas e todas erradas sem cortar a tela) | 183 de 183 |

Todos os níveis da 2.0 da T4 (14 objetivos, 15 níveis) estão construídos e **desligados para alunos** (`ACTIVE_CONTENT_VERSION.T4 = '1.0'`). Só o professor experimenta, com `PREVIEW_PARTS=true` e `?version=2.0`.

### Pendências antes de ativar a 2.0 da T4

1. **Audibilidade** dos graves (Sol2–Dó3) em celulares reais.
2. **Treino livre, Desafio do dia e Revisão dos erros** ainda sorteiam a 1.0 (inclusive as hastes da T4.8). Decidir o que cada um usa depois da ativação.
3. **Tipo de jogo da T4.8** nas listas da API (`game: 'spot'` da 1.0): muda para escuta junto com a ativação.
4. **"Nova T4.8 oferecida"** a quem concluiu as hastes: a simulação marca; a tela que convidaria foi descartada em 21/12/2026 (a conclusão antiga continua valendo).
5. **Migração real:** backup, execução com `run_id`, reversão e autorização; nada roda em produção sem ela.
6. **Conversão do YAML para o esquema canônico** (aguarda o PR `docs/esquema-canonico`).
7. **Divergência ficha × matriz** em TRA (C08 em O09) a harmonizar nos documentos.
8. **Validação com os professores** (César e Renan) do conteúdo da 2.0.

## Plano da T4 em pedaços (um commit testado por pedaço; um PR no fim)

| Pedaço | Conteúdo | Telas novas |
|---|---|---|
| 2A ✓ | Sorteio por versão (a API sorteia pela versão ativa; o professor experimenta a 2.0 com `PREVIEW_PARTS`); T4.1–T4.4: NOM, REF, CLV (pauta sem clave), VIZ, REL, SEQ-N, ERR, SUP com as regras de gabarito da §5 | pauta sem clave; opções de posição (SUP) |
| 2B ✓ | T4.5 (PAR-N, PAR-H, EQ, CMP-H) e T4.6 (PN, KP com janelas de 8 brancas, PV, PNR, TRA) | ajustes nas telas existentes |
| 2C ✓ | T4.7 (LOC, CMP-I, SEQ nominal e instrumental, recortes da P01, minimapa do Dó central, parcial por componente) | minimapa; sequência no teclado |
| 2D ✓ | T4.8 Ouça nas duas claves (AP, PA, AR) | áudio → pauta e pauta → áudio |
| 2E ✓ | T4.9 (O13 e O14, cobertura 1–2–1–1–1–1–1–2 e 1–1–1–1–2–1–1–2, origem gravada), Trilha da turma, fotos, diferenças, script de migração da T4.8 (só simulado; sem rodar em produção) | — |

Cada família ganha teste do gerador real (não só da receita), como pede a decisão 10.
