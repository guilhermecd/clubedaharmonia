# Diagnóstico: adequação da implementação T1–T4 à revisão pedagógica v2.0

18/12/2026. Primeira fase (diagnóstico): **nenhum código, YAML ou teste foi alterado**. Base: `main` em `c88aa36`.
Lidos: plano de compatibilização, metodologia v3.0, matriz v0.7, contrato dos jogos, registro v3.0, plano de validação, conferência transversal e as pastas `revisao-v2.0` de T1 a T4 (README, registro, conferência, YAML; fichas por amostragem dirigida). Código lido: `packages/games` (trilha, sorteio, geradores, correção), `apps/api` (trilha, rodadas, Prisma), telas do teclado e o E2E da T4.

## 1. Resumo

1. **A arquitetura atual comporta a v2.0 sem reconstrução.** Os IDs de etapas e partes (T1.1…T4.9) se mantêm; T2, T3 e T4 têm a mesma estrutura (partes e níveis). Só a **T1 muda a estrutura** (24 → 22 níveis; níveis de T1.2, T1.4, T1.6 e T1.7 mudam).
2. **A D17 já é o comportamento atual.** `applyRound` acumula rodadas boas, reprovação não apaga e rodada abandonada não chega à regra (confirmado no código e nos testes de `trail.test.ts`). A D11 também já é a regra atual (1 por nível, 2 no último, 3 na revisão). O piloto híbrido cabe como **parâmetro** da mesma função.
3. **A maior mudança é no sorteio, não nas telas.** Hoje o nível sorteia "tipos em partes iguais" (`planTypes`); a v2.0 pede **receitas com cotas exatas por família** (ex.: `AG 4 · AA 4 · AR 2`), equilíbrio do gabarito por número de alternativas e revisões com **origem por item**. É um motor novo ao lado do atual.
4. **Faltam no banco: versão do conteúdo e o modelo de progressão.** Sem eles não dá para cumprir "não misturar versões numa tentativa", migrar a T1 nem comparar D11 × piloto.
5. **O E2E intermitente tem causa confirmada e não é do app:** dois testes da T4.7 cadastram professores com o **mesmo e-mail** quando começam no mesmo milissegundo (409). Detalhes na seção 7.
6. **Aviso de escopo (sinceridade):** adequar as quatro etapas é trabalho grande. A T1 sozinha pede cerca de 40 famílias de pergunta, montagem com cartões sonoros e setas, seleção de duas opções, controle de ganho e envelope, som sustentado sintetizado e o Laboratório, **e depende da validação dos áudios** (T1-P05). Recomendo fazer a T1 por último.

## 2. O que pode ser preservado

| Recurso atual | Onde | Situação na v2.0 |
|---|---|---|
| Motor da trilha: `applyRound`, `openParts`, liberação para a turma, abrir parte para um aluno | `packages/games/src/trail`, `apps/api/src/trail`, `common/open-parts.ts` | Preservar. D11 e D17 já batem; piloto entra como parâmetro |
| Perguntas gravadas com a rodada (`game_sessions.questions`) e correção pela cópia | `games.service.ts` | Preservar: é o que garante "não misturar versões numa tentativa" |
| Correção com ✓/~/✗ (`GradeResult`) e ~ que não conta para 8 | `keyboard/questions.ts` | Preservar; o resultado já fica no JSON da resposta (`answer.result`) |
| Pares com 3/1/0 (2 impossível) | `gradeAnswer` | Já igual ao contrato |
| Jogos: Relâmpago, Ache no instrumento, Ouça e responda, Ache o erro, Pares, Ponha na pauta, Monte a sequência | `packages/games`, `apps/web/src/games` | Todos reaproveitados; nenhum jogo novo na v2.0 (o `fill` é da T5/T6) |
| Pauta VexFlow em duas claves com suplementares; piano Salamander; flauta, violão, violino | web | Reaproveitar; T4 v2 usa o mesmo alcance (Lá3–Dó6 / Dó2–Mi4) |
| Teclado com rolagem, ponto do Dó central e aviso de direção | `PianoKeyboard.tsx`, `FindView.tsx` | Reaproveitar (falta o "minimapa" da T4-P01) |
| Regras de variedade (máx. 3 seguidas, Sim/Não ≤ 2, limite de jogos longos) | `drawing.ts`, `variety.test.ts` | Valem com a mesma forma; passam a ser checadas por família |
| Teste que lê o YAML ativo (`trail.test.ts`) | `packages/games` | Preservar para a v1; criar o equivalente para a v2 |
| Hastes (`stems.ts`, `StemSpotView`) | games/web | Sai da T4.8; **guardar o código** para a T5.2 N3 (D03) |

## 3. Matriz de diferenças por etapa

Legenda: **=** igual · **≈** adaptar o que existe · **+** novo · **−** sai.

### Transversal (vale para as quatro etapas)

| Tema | Hoje | v2.0 | Tipo |
|---|---|---|---|
| Composição da rodada | Tipos em partes iguais por nível (`planTypes`) | Receita com cota exata por família; equilíbrio por número de alternativas (piso/teto); sem rodada possível → novo sorteio ou registrar impossibilidade, nunca relaxar | + motor de receitas |
| Revisões (T2.8, T3.8, T4.9) | Mistura os primeiros/últimos níveis de algumas partes (`REVIEWS`) | Receita explícita de 10 itens com **objetivo de origem por item**, cobrindo todas as partes | ≈ / + |
| Identificadores | Parte e nível | + objetivo (`T4-O12`), família (`AP`), origem nas revisões, versão do conteúdo | + |
| Registro de cada item | `answers.question/answer/isCorrect`, resultado no JSON | ✓/~/✗, componentes, família, objetivo, origem, versão, ajuda, validade | ≈ (colunas novas) |
| Monte a sequência: parcial | ~ se acertou metade ou mais das posições | ~ se ≥1 componente certo e não todos; a 1ª nota dada não conta; nome certo em oitava errada = ~ nominal | ≈ (só no conteúdo v2) |
| Sequência instrumental (tocar em ordem no teclado) | Não existe (só nomes) | T2 A4, T3 SK, T4 SEQ instrumental | + |
| Progressão | D11 fixa | D11 vigente + piloto híbrido configurável (1 boa por nível; 2 na revisão final) | ≈ |
| Ajuda reveladora | Não existe em T1–T4 | Se existir, vira item guiado e é trocada por equivalente | = (nada a fazer enquanto não houver ajuda) |
| Laboratórios (exploração sem pontuação) | Só o cartão de exemplo | Laboratório dos sons (T1), do teclado (T2), exploração da pauta (T3) | + (proponho adiar) |
| Feedback | Completo | T1–T4 **sem mudança** (CT-P05) | = |
| Indicadores de domínio, retenção 1/3/7/14 | Não existem | Experimentais, sem bloqueio | + (proponho só **gravar os dados** agora) |
| YAML da revisão | — | Cada etapa usa um esquema diferente (T1 `objectives` aninhados; T2 `levelSpecs`; T3/T4 lista de objetivos à parte; T3 usa `staff-placement`) | adaptador por etapa no teste |

### T1 · O som (maior mudança)

| Aspecto | v1 (código e YAML ativo) | v2.0 | Tipo |
|---|---|---|---|
| Estrutura | 7 partes, 24 níveis, 32 rodadas D11 | 7 partes, **22 níveis**, 30 D11 / 23 piloto | ≈ |
| Níveis por parte | T1.2 6 · T1.4 4 · T1.6 4 · T1.7 2 | T1.2 **5** · T1.4 **3** · T1.6 **3** · T1.7 **3** (revisão final no N3) | ≈ + migração |
| Títulos | Som ou barulho · Subiu ou desceu · Que instrumento é? · O que mudou? | Descobrindo os sons · O caminho do som · Timbre e instrumentos · Desafio dos sons | ≈ i18n |
| Jogos | só `listen` | `listen`, `sequence`, `lightning` | + |
| T1.1 | "Dá para cantar?", "Qual é o barulho?" | Nota definida × sem nota claramente definida (CL/CP/CT) + 2 frases conceituais (CC). **"Barulho" contradiz o núcleo conceitual (CT-D02)** | ≈ texto e banco de sons |
| T1.2 | 4 distâncias + trio + classificação grave/médio/agudo | 4 distâncias (12–19, 7–9, 3–4, 2) + trio com **montagem ATO**; classificação absoluta **sai** | ≈ / − / + |
| T1.3 | Subiu/desceu, contorno, caminho | DV/DG, DM, **DI com "igual"**, DC + **montagem com setas (DO)** | ≈ / + |
| T1.4 | Pares de durações e trio | TC/TL/TR, **TI com igualdade**, **TD desenho**, trio + **montagem TO**; durações em segundos definidas | ≈ / + |
| T1.5 | Forte/fraco, mudança | 12 dB / 6 dB, **igualdade II**, envelope IE | ≈ (controle de ganho) |
| T1.6 | 4 níveis, inclui voz e "mesmo instrumento?" (Sim/Não) | 3 níveis; **BT** (timbre sem nome), BR com referência, BC, BD; voz só complementar | ≈ / + / − |
| T1.7 | O que mudou (X1), 2 níveis | X1; revisão transversal de 10 famílias (O21); **X2 seleção de exatamente duas** + 6 recuperações (O22) | + |
| Exemplos de revisão | — | Laboratório dos sons (não pontua) | + |

### T2 · Notas no teclado (mesma estrutura)

| Aspecto | v1 | v2.0 | Tipo |
|---|---|---|---|
| Estrutura | 8 partes, 18 níveis, 27 D11 | igual; 19 no piloto | = |
| Título T2.7 | A melodia subiu ou desceu? | Ouça e descubra as notas | ≈ i18n |
| Jogos | find, lightning, listen | + `sequence` | + |
| Famílias | grupos, Ache o Dó, toque a nota, que nota é, antes/depois/entre, lacuna, oitavas, todas as ocorrências, melodias | 25 famílias (G1–G3, D1–D3, L1–L3, N1–N3, V1–V5, R1–R3, A1–A5). Novas: contagem (G2, R2), verificação (D3, N2), relação nominal (L2), escolha espacial (L3), operação inversa (N3), montagem nominal (V5), nota final (A2), complemento (A3), **reconstrução auditiva no teclado (A4)**, áudio→teclado (A5) | ≈ / + |
| Recortes | T2.3 (3 níveis) e T2.4 N1–N2 num teclado fixo de 7 brancas começando no Dó4; T2.3 N1–N2 com nomes nas 5 primeiras perguntas | Avaliação em 8 brancas começando em Mi, Fá ou Si, **sem legendas**; 15 brancas começando em Dó/Mi/Fá/Si; todas as ocorrências valem quando o alvo é o nome | ≈ |
| Revisão T2.8 | partes T2.2–T2.5 e T2.7 | Cobre **as sete partes**, inclusive T2.1 e T2.6, com receita de 10 itens | ≈ |

### T3 · Pauta e clave de sol (mesma estrutura)

| Aspecto | v1 | v2.0 | Tipo |
|---|---|---|---|
| Estrutura | 8 partes, 16 níveis, 25 D11 | igual; 17 no piloto | = |
| Jogos | lightning, find, listen | + **Ponha na pauta** (T3.4–T3.6) e Monte a sequência (`staff-placement` = `place`) | ≈ (o jogo já existe na T4) |
| T3.1–T3.2 | linha/espaço, qual linha, mais agudo | + PS, **CT (teclado que conserva a ordem)**, DR, **CI com "igual"**, **TR trajetórias** | + |
| T3.3–T3.5 | nomear, "é o Sol?" | NM, SG, VZ, SP, RG (registro), escrita PN | ≈ / + |
| T3.6 | teclado de 8/12 brancas | TK/TG/TA/TC, **KP (tecla→pauta)**, **SK sequência instrumental**; **15 brancas** nos níveis avançados (C4–C6), âncora não reveladora | ≈ / + |
| T3.7 | Qual pauta é a melodia; nota com Dó de referência | AM/AF (3–4 notas), AX (4–5 notas com repetição), AR (vizinha ou igual); cotas de prefixo e final comuns nos distratores | ≈ |
| Revisão T3.8 | partes T3.3–T3.7 | Cobre as sete partes, com escrita e escuta | ≈ |

### T4 · Clave de fá e linhas suplementares (mesma estrutura, T4.8 trocada)

| Aspecto | v1 | v2.0 | Tipo |
|---|---|---|---|
| Estrutura | 9 partes, 14 níveis, 24 D11 | igual; 15 no piloto | = |
| **T4.8** | **Hastes** (spot + lightning, clave de sol) | **Ouça nas duas claves**: AP (áudio→pauta), **PA (pauta→áudio: alternativas sonoras)**, AR (comparação) | − / + |
| Jogos | sem `listen` | + `listen`; hastes saem | ≈ |
| T4.1–T4.4 | nomear, "qual é a clave?" (até 3), Ache o erro | receitas fixas (ex.: O01 NOM 4 · REF 2 · CLV 2 · VIZ 2); REL (leitura relacional); 5 alvos acima e 5 abaixo nas suplementares | ≈ |
| Ache o erro | rótulo errado = vizinho do certo | 4 nomes verdadeiros distintos, 4 rótulos distintos, **nome certo do cartão errado ausente nos outros** (conferir o gerador atual) | ≈ |
| T4.6 Escreva a nota | limites de jogo longo | **10 escritas** por rodada (4-3-3 e 3-3-4), posição inicial a 2–5 passos e nunca no gabarito, transcrição só nas 5 alturas comuns | ≈ |
| T4.7 Leia e toque | 8 brancas Fá–Fá; 15 brancas com ponto do Dó central; sequência nominal | + **minimapa** do registro; sequências: 1 nominal + 2 **instrumentais**; saltos de 2 só no N2 | ≈ / + |
| Revisão T4.9 | N1: T4.1–T4.5; N2: T4.2–T4.8; sem escuta | Cada nível cobre as **8 partes**, com ≥2 itens de escuta, 1 escrita e 1 leitura instrumental | ≈ |

## 4. Compatibilidade de identificadores, configurações e dados

| Item | Compatível? | Observação |
|---|---|---|
| IDs de etapa e parte (`T1`…`T4.9`) | Sim | Preservados em todas as fichas v2.0 |
| Nível (`stage_progress.level`, `game_sessions.level`) | T2–T4 sim; **T1 não** | Na T1 o mesmo número de nível muda de conteúdo (ex.: T1.4 N3 v1 → N2 v2) |
| `game` das partes | Quase | v2 tem vários jogos por nível; `extraGames` passa a ser derivado das receitas |
| YAML ativo × revisado | **Não** | Esquemas diferentes; o teste atual (`trail.test.ts`) quebraria se o YAML pai fosse trocado. Respeito a restrição: o YAML pai fica como está |
| `review_items.target` | Parcial | Alvos por nível (`listen:L6`, `staff:L2`) mudam de sentido na T1 e onde o conteúdo do nível muda |
| Tarefas (`assignments.substages`) | Sim | Guardam IDs de parte; a estimativa de rodadas muda com a versão e o modelo |
| Liberações (`trail_releases`) | Sim | Por parte; independentes de evidência, como pede a v2.0 |
| Rodadas abertas | Sim | Corrigidas pela cópia gravada; falta só gravar a versão para não aplicar regra v2 em rodada v1 |
| Desafio do dia | Sim, com cuidado | A semente é a data; virar a versão no meio do dia muda o desafio de quem ainda não jogou. Virar à meia-noite |
| Gabaritos | Precisa teste | Pares, Ache o erro e escrita têm bancos finitos: testar exaustivamente (V2) |

**Faltam no banco** (todas aditivas, com padrão que mantém os dados atuais):
- `game_sessions.content_version` (padrão `'1.0'`) e `game_sessions.progression_model`;
- `stage_progress.content_version`;
- `answers.family`, `answers.objective_id`, `answers.origin_objective_id` (o resultado ✓/~/✗ já está no JSON; proponho também uma coluna `result` para os relatórios);
- `classrooms.progression_model` (`d11` padrão | `pilot`) — ver decisão 2;
- tabela de histórico de progresso por versão (cópia da linha v1 antes de migrar), para reverter.

## 5. Riscos de migração

| # | Risco | Gravidade | Como tratar |
|---|---|---|---|
| R1 | **T1: o mesmo nível muda de conteúdo.** Aluno no N3 da T1.4 v1 cairia no N3 v2 (que é o antigo N4), pulando conteúdo; N6 da T1.2 e N4 da T1.6 deixam de existir (hoje o código só faz `min(nível, total)`) | Alta | Tabela de correspondência explícita v1→v2 por parte (registro T1), script idempotente com prévia e reversão |
| R2 | **T1.7: o N2 deixa de ser o último.** `good_rounds` guardado no N2 v1 perde o sentido | Média | Zerar `good_rounds` quando o nível deixa de ser o último; nunca tirar conclusão |
| R3 | **T4.8 Hastes → Ouça nas duas claves** (T4-P06): quem concluiu T4.8 v1 não tem evidência auditiva | Média | Mantém conclusão e T4.9 abertos; oferece a nova T4.8 como recuperação, sem bloqueio; histórico das hastes guardado, sem aprovar T5.2 N3 |
| R4 | Rodada aberta antes da troca e terminada depois | Baixa | Gravar a versão na sessão; aplicar a regra da versão da sessão |
| R5 | Erros da Revisão com alvos por nível que mudaram | Média | Arquivar (apagar logicamente) os itens da T1 e da T4.8 cujo alvo não existe na v2 |
| R6 | Piloto e D11 convivendo: uma turma muda de modelo no meio | Média | Gravar o modelo em cada sessão; mudar o modelo não mexe em progresso já feito |
| R7 | Estimativa do professor e relatórios usam o total de rodadas | Baixa | Calcular pela versão e pelo modelo da turma |
| R8 | Desafio do dia muda no dia da troca | Baixa | Ativar à meia-noite (horário de São Paulo) |
| R9 | Dados de alunos reais | Alta | Migração testada antes em dados sintéticos (`clube_test`) e em homologação; produção só com sua autorização |

## 6. Divergências que já existem hoje (independentes da v2.0)

- T1.1 fala em "barulho"; a metodologia v3.0 pede evitar som × barulho como categoria absoluta.
- A T1.2 N6 classifica registro absoluto (grave/médio/agudo), retirado na v2.0.
- T2.3 e parte da T2.4 usam sempre o mesmo teclado começando no Dó (a posição vira pista) e mostram nomes nas primeiras perguntas.
- T4.8 ensina hastes, que a D03 levou para a T5.2 N3.
- As revisões T2.8, T3.8 e T4.9 não cobrem todas as partes (T2.1, T2.6, T3.1, T3.2, T4.6–T4.8 em parte) e a T4.9 não tem escuta.
- Monte a sequência dá ~ por metade das posições, e não por componente.

Nenhuma delas é erro de harmonia (grafia, cifra); são de conteúdo pedagógico.

## 7. E2E intermitente: T4 · Leia e toque, nível 2, phone-360

**Reprodução.** `playwright test e2e/t4.spec.ts --project=phone-360 -g "Leia e toque, level 2"`:
- com 4 workers e 8 repetições: **2 falhas em 16**, as duas com `POST /auth/teachers/register: 409`;
- com 1 worker e 15 repetições: **30 de 30 passaram**.

**Causa.** Em `apps/web/e2e/t4.spec.ts:38` o e-mail do professor é `t4-${part}-${projeto}-${Date.now()}`. Há **três testes da T4.7 no mesmo projeto** (nível 1, nível 2 e "Dó central"), que rodam em paralelo (`fullyParallel`). Se dois cadastram no mesmo milissegundo, o e-mail se repete e a API responde 409 (correto). Os outros arquivos já evitam isso com `info.testId` no e-mail (`settings`, `classrooms`, `teacher-menu`); o da T4 não.

**Correção proposta** (só no teste, sem afrouxar verificação): incluir `info.testId` e `info.repeatEachIndex`/`info.retry` no e-mail.

**Duas fragilidades suspeitas, não reproduzidas** (registro para acompanhar depois da correção):
1. Depois de "Continuar", o teste mede o teclado sem esperar a pergunta seguinte aparecer; pode ler o teclado já respondido (que encolhe e mostra o Dó central). Esperar a barra "Pergunta N de 10" resolveria.
2. Em 360 px, o aviso "O Dó central está mais para a esquerda. Arraste o teclado." quebra em duas linhas e o "O pontinho marca o Dó central." cabe em uma: a altura da tela depende da pergunta sorteada. Nas 30 rodadas seriais coube sempre, mas é a primeira coisa a olhar se `fits` falhar.

## 8. Decisões que preciso de você

1. **Migração da T1** (R1): sigo a correspondência do registro T1 (ex.: T1.4 N2 v1 → N1 v2; N3 → N2; N4 → N3; T1.6 N2/N3 → N2, N4 → N3; T1.2 N6 → N5), mesmo quando o número do nível diminui? Recomendo que sim: o aluno não perde nenhum conteúdo já aprovado, só o número muda.
2. **Modelo híbrido**: configurável **por turma** (recomendo: mais simples e sem alunos da mesma sala com regras diferentes) ou por aluno (o V4 fala em alocação equilibrada, que pode pedir isso)?
3. **Ativação**: cada etapa v2 fica atrás de uma chave no código, como o `T4_OPEN` (desligada; o professor experimenta em homologação com `PREVIEW_PARTS`), e liga para todos quando você autorizar. Concorda?
4. **YAML**: até a ativação, o teste novo lê `revisao-v2.0/CONFIGURACAO.yaml` com um adaptador por etapa e o YAML pai fica intacto. Na ativação, o que acontece com o YAML pai fica para decidir junto.
5. **Ordem das etapas** (seção 9). Recomendo T4 → T3 → T2 → T1.
6. **Laboratórios, indicadores de domínio e retenção espaçada**: proponho gravar os dados agora e deixar as telas para depois da adequação.

## 9. Plano de implementação (aguarda aprovação)

Uma branch e um PR por fase, sem merge automático. Cada fase termina com testes verdes, fotos pedidas e `docs/diferencas-<assunto>.md`.

**Fase 0 · E2E** (pequena). Branch `fix/e2e-t4-email`. Arquivo: `apps/web/e2e/t4.spec.ts`. Teste: repetir os três testes da T4.7 em paralelo no phone-360.

**Fase 1 · Base comum, sem mudar nada que o aluno vê.**
- Versão de conteúdo e registro de evidência: `apps/api/prisma/schema.prisma` + migração aditiva; `games.service.ts`, `trail.service.ts` (gravar versão, família, objetivo, origem; aplicar a regra da versão da sessão).
- Motor de receitas: `packages/games/src/drawing.ts` (novo `planRecipe` ao lado de `planTypes`), `keyboard/rounds.ts` (escolher pelo tipo de nível), `types.ts` (famílias, objetivos, versão).
- Modelo de progressão: `trail/progress.ts` e `stages.ts` (`applyRound` recebe as regras: D11 ou piloto), `classrooms` (DTO, serviço, Swagger), tela da turma (escolha do modelo, se aprovado).
- Migração: função de correspondência v1→v2 por parte, script idempotente com prévia (`apps/api/src/scripts/`), histórico para reverter.
- Testes: unitários de `planRecipe` (cotas exatas, ≤3 seguidas, Sim/Não ≤2, equilíbrio piso/teto, erro em vez de relaxar), de `applyRound` nos dois modelos (D17: reprovação não apaga; abandono não conta; T1 com 30/23 rodadas), da migração (idempotente, reversível, sem perda) e E2E da API para cada regra de acesso nova.

**Fase 2 · T4 v2** (corrige a D03 numa etapa já aberta; quase todos os jogos já existem).
- `packages/games/src/staff/t4.ts`, `trail/t4.ts`, `listen/` (PA com alternativas sonoras; AP/AR nas duas claves), `keyboard/questions.ts` (sequência instrumental e parcial por componente), `packages/i18n` (título "Ouça nas duas claves", cartões, enunciados), `apps/web/src/games/SequenceView.tsx`, `ListenView.tsx`, `FindView.tsx`/`PianoKeyboard.tsx` (minimapa).
- Migração específica da T4.8 (T4-P06).
- Testes: `t4.test.ts` (gabaritos exaustivos de Pares e Ache o erro; posições iniciais da escrita), `variety.test.ts` por receita, YAML v2 × código, `t4.e2e.test.ts` (API), `t4.spec.ts` (Playwright em 360, 390 e computador).

**Fase 3 · T3 v2.** `staff/t3.ts`, `trail/t3.ts`, Ponha na pauta na clave de sol, teclado de 15 brancas, CT/CI/TR, escuta 3–5 notas, revisão com origem. Testes no mesmo molde.

**Fase 4 · T2 v2.** `keyboard/t2.ts`, `listen/draw.ts` (T2.7), recortes Mi/Fá/Si, famílias novas, reconstrução auditiva no teclado (A4) e T2.8 cobrindo as sete partes.

**Fase 5 · T1 v2** (depois da validação dos sons). `listen/draw.ts`, `listen/questions.ts`, montagem com cartões sonoros e setas, seleção de duas (X2), ganho e envelope, som sustentado, títulos, migração de níveis.

**Fora desta adequação:** T5 e T6, propostas da D18, Laboratórios (a confirmar), painel de indicadores de domínio e recuperação espaçada.

## 10. Testes necessários (resumo)

| Nível | O quê |
|---|---|
| Unitário (`packages/games`) | Receitas por nível (1.000 rodadas, cotas exatas); equilíbrio do gabarito; gabaritos exaustivos em bancos finitos (Pares, Ache o erro, escrita, X2); parcial por componente; YAML v2 × código; `applyRound` D11 × piloto; correspondência de níveis |
| API (Supertest, `clube_test`) | Versão gravada na sessão; rodada v1 terminada depois da troca; migração T1 e T4.8 (concluída, em curso, não iniciada); liberação docente preservada; modelo da turma; estimativas |
| Navegador (Playwright) | Cada parte nova em 360, 390 e computador: cabe na tela, responde e mostra o resultado; sequência instrumental; alternativas sonoras |
| Regressão | Suíte atual inteira verde; T1–T4 v1 seguem funcionando enquanto a chave da v2 estiver desligada |
| Manual (fora do CI) | Áudio em aparelhos reais (Dó2–Dó6, ganho, envelope), revisão de César e Renan (V1), crianças (V3) |
