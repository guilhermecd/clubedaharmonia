# Fase 4 · T2 v2.0 (ativação desligada)

Branch `feat/t2-v2`, criada a partir da `main` **depois** da integração do PR #35 (T3 v2.0) · Fonte: `docs/trilha/T2-notas-no-teclado/revisao-v2.0/` (ficha, configuração, conferência e registro: T2-D01–D12, T2-P01–P05). `ACTIVE_CONTENT_VERSION.T2` continua `1.0`. Fichas e configurações oficiais não mudam sem autorização específica. Commits locais por bloco; relatório e aprovação ao fim de cada bloco; um push e um PR no fim da fase. Sem merge, ativação ou migração real sem autorização.

Documentos transversais vigentes na conferência (18/12/2026): metodologia v3.3, matriz v0.9, contrato v1.2, plano de validação v1.3, registro geral v3.3, plano de compatibilização; Laboratório de Escalas (PR #34, conceitual, fora do escopo).

## Diagnóstico (resumo)

A estrutura da 1.0 e da 2.0 é a mesma (8 partes, 18 níveis, mesmos códigos; `STRUCTURE_V2.T2` já confere). O conteúdo muda: T2.3 sem nomes nas teclas e recortes Mi/Fá/Si (a 1.0 usa uma oitava fixa e nomes nas questões 1–5); T2.4 com opções por nível e N3 com origem; T2.5 com V5 (montagem sem pauta); T2.6 com R1 "próximo", R2 em visão geral e R3 de seleção livre com "Pronto" (a 1.0 fixa o número de toques, o que revela a resposta, e dá ~ mesmo com tecla errada); T2.7 inteiramente nova (A1–A5).

Reaproveitado: motor `v2/rounds.ts`, `KeyboardView` (`lit`, `reference`, `confirm`, minimapa, 15 brancas a partir da ponta esquerda), `keyChoice`, `name`, prompt `octave`, `SequenceQuestion` (`reusableCards`, `partialFromOne`, `components`), `ListenQuestion` (`startLetter`, `melodyKeys`, `mustHear`, `replayAfterAnswer`), experimentar com `?version=2.0`, `planMigration`/`simulateMigration`, `e2e/support/trial.ts`. **Não** transferidos: regra AX, condições auditivas e durações da T3, início do PN, gabarito família a família.

## Plano em blocos (aprovado em 18/12/2026)

| Bloco | Partes e objetivos | Famílias | Novo |
|---|---|---|---|
| 4A | T2.1–T2.2 (O01–O02) | G1, G2, G3, D1, D2, D3 | `keyboard/t2-v2.ts`; recortes de 8 brancas Dó3–Si5; exceção específica do alvo fixo do O02; G3 com 1ª/2ª e 2ª/3ª pretas; tecla preta nas tarefas de nota natural (✗ com a mensagem da ficha); tabela de competências |
| 4B | T2.3–T2.4 (O03–O08) | L1, L2, L3, N1, N2, N3 | opções por nível; N3 com origem O03/O04/O05; todas as ocorrências válidas pelo nome |
| 4C | T2.5 (O09–O11) | V1–V5 | direção explícita; V5 só com texto, distrator, primeira casa fixa fora da pontuação |
| 4D | T2.6 (O12–O13) | R1, R2, R3 | 15 brancas; R1 "próximo" (7 brancas); R2 em visão geral sem toque; R3 com seleção múltipla e "Pronto" |
| 4E | T2.7 (O14–O16) | A1–A5 | áudio da T2; ouvir até o fim; A4 com banco e primeira nota fixa; A5 com teclas candidatas; testes de acerto sem ouvir |
| 4F | T2.8 (O17–O18) e fechamento | revisões herdadas | origem gravada; migração simulada; Trilha da turma; cartões; fotos; conferência final |

## Decisões de 18/12/2026 (aprovação do plano)

### 1. Competências gravadas

| Objetivo | Família → competências gravadas | Modalidade |
|---|---|---|
| O01 | G1, G2, G3: C06 (**preparatória**: orientação espacial, não conhecimento dos nomes) | visual |
| O02 | D1, D2, D3: C06 | visual |
| O03–O05 | L1, L2, L3: C06 | visual |
| O06–O08 | N1, N2: C06 · N3: C06 com origem O03/O04/O05 | visual |
| O09–O11 | V1–V5: C06 | visual |
| O12–O13 | R1, R2, R3: C07; C06 complementar só quando o conhecimento nominal é efetivamente exigido (a definir item a item no 4D e levar para aprovação) | visual |
| O14–O16 | A1–A4: C02+C06 · A5: C02+C06 (ficha) | auditiva |
| O17–O18 | competências, modalidade e condições da origem | da origem |

- Nenhum C01 automático. Não atribuir competência só por ser possível na família; acerto não é domínio automático.
- **R2 isolada não demonstra domínio de C07** (contagem é evidência complementar).
- **A5 e C07:** a seleção exige altura exata; registrado como questão de harmonização da matriz (v0.9 dá C07 só a O12/O13). Grava C02+C06 até lá.
- **G1–G3 preparatórias:** documentar a natureza preparatória. A representação técnica será avaliada no 4A **sem** reutilizar indevidamente o `preparatory` da T3, que qualifica só o C08 (decisão 5 do 3A). Proposta a apresentar no relatório do 4A.
- **Origem da conferência:** o YAML da T2 não tem tabela de competências possíveis por família. Os testes separam o que é conferido contra o YAML (partes, níveis, objetivos, receitas, famílias, jogos, origens das revisões, competência do nível) do que é conferido contra esta tabela aprovada.

### 2. Faixa auditiva

Estímulos auditivos em **Dó4–Si5**, provisório e condicionado à validação. Tarefas instrumentais mantêm Dó3–Si5.

### 3. Duração

Cerca de **0,45 s por nota e 0,10 s de intervalo** (ficha T2): hipótese de calibração, não valor homologado. Ataques distinguíveis nas repetições.

### 4. Escuta

O estímulo toca inteiro uma vez antes de liberar a resposta; depois, replay e resposta livres, sem penalidade. Falha de áudio não conta como erro nem como questão válida. Alternativas e escolhas silenciosas na reconstrução até a confirmação.

### 5. Interação

Toque direto nas tarefas simples (uma tecla); confirmação ("Pronto") nas seleções múltiplas (R3), montagens (V5, A4) e na A5. Seleção preservada durante a rolagem; rolar nunca vale como resposta. **Diferença de interação entre T2, T3 (T3.6 com "Pronto") e T4 registrada para validação futura de usabilidade.**

### 6. Laboratório do teclado

Implementação completa **adiada**; a função pedagógica continua vigente (não revogada). Os cartões guiados dão as referências visuais, sem criar níveis ou rodadas obrigatórias:

- T2.3: Dó/Ré/Mi em relação ao grupo de duas pretas; Fá/Sol/Lá/Si em relação ao grupo de três; os nomes saem antes das questões avaliativas;
- T2.6: a repetição dos nomes em registros diferentes.

Também adiadas: as atividades guiadas direcionadas após dificuldade (1–3 itens). Uma arquitetura transversal de laboratórios (teclado, escalas — PR #34) pode ser estudada depois, fora desta fase.

### 7. Migração

Códigos das partes e conclusões da 1.0 mantidos, inclusive da T2.7 (não é parte substituída). **Nenhuma conclusão antiga vale como evidência das habilidades novas** (reconstrução melódica e demais). Registrada a possibilidade de oferecer depois as atividades novas como recuperação opcional, sem apagar conclusões nem criar bloqueio. Preservar histórico, desbloqueios, tentativas abertas e versões; testar idempotência e reversão. Só migração simulada.

### 8. Substituição de itens

Mecanismo automático de substituição de itens revelados ou inválidos **adiado**. Garantia: nenhum item revelado ou inválido conta como evidência independente válida; sem substituto, a rodada fica inconclusiva, sem penalidade. **Limitação técnica a registrar antes da ativação.**

### 9. Plano e testes

- Blocos 4A–4F, testes por bloco e suíte completa no fim.
- Exceção do alvo fixo do O02 **específica** do nível, sem enfraquecer as regras gerais do motor.
- T2.7: estratégias de acerto sem escuta medidas com os geradores reais, incluindo pistas das alternativas, do recorte do teclado e da posição inicial.
- Nenhuma cota, condição ou gabarito relaxado em silêncio; impossibilidades registradas e levadas para aprovação.

## Testes previstos

Por bloco: geradores reais (400 rodadas por nível: receita e família contra o YAML, competências contra a tabela aprovada, gabarito pela representação musical, equilíbrio, recortes sem grupo de pretas cortado, alvo existente, cobertura dos nomes); API (rodadas da 2.0, parte seguinte recusada na 2.0 e jogada na 1.0); front (unidade); navegador Chromium Linux em 390, 360 e computador (rodadas inteiras, todas erradas, o que for novo) e regressão do que for compartilhado (`FindView`, `SequenceBoard`, `ListenView`: T2/T3/T4 1.0 e T3/T4 2.0).

Específicos: O02 sorteável (4A); ocorrências múltiplas e alvo sem posição fixa na tela (4B); Si–Dó nas duas direções (4C); seleção fora da área visível, rolagem sem resposta, R3 todas erradas e ~ (4D); acerto sem ouvir e falha de som (4E); migração simulada idempotente e reversível (4F).

Final: theory, i18n, games, web, API, API ponta a ponta, Playwright, lint, formatação, tipos e build; a T2 1.0 continua ativa e passando nos testes antigos.

## Pendências transversais (registradas, fora desta fase)

Validação com César, Renan e alunos; calibração e audibilidade do áudio; harmonização da matriz (inclusive A5/C07); divergências documentais da T3/T4; "Pronto" × toque direto entre etapas; esquema canônico YAML; ativação das versões revisadas; migração real com backup e reversão; substituição automática de itens; laboratório do teclado e recuperação guiada.

## Divergências documentais identificadas no diagnóstico

1. A pasta `revisao-v2.0` da T2 aponta para matriz v0.3, metodologia v2.1 e registro v2.1; a ficha diz "D17 pendente" e o YAML `nao_especificada_D17`, mas a v3.3 dá a D17 como resolvida (acumulativa). O código já acumula.
2. O YAML não tem competências possíveis por família (só uma por nível).
3. Matriz v0.9: C06 em O14–O16 "conforme item"; YAML: só C02; ficha: C02 primária, C06 tradução nominal, C01 fundamento.
4. A5: ficha C02+C06, mas a tarefa exige altura exata (C07; matriz só em O12/O13).
5. Parâmetros de áudio da T2 diferentes dos da T3 (esperado: etapas separadas).
6. "Ouvir até o fim" não está na ficha T2; adotado pela decisão 4 de 18/12/2026, coerente com o contrato v1.2.
7. T2.7 muda de conteúdo inteiro mantendo o código da parte (decisão 7).
