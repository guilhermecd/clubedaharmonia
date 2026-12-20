# Fase 5 · T1 v2.0 (ativação desligada) — diagnóstico e plano

Branch `feat/t1-v2`, criada da `main` em `443c231`, depois da integração do PR #37 (T2 v2.0). Fonte: `docs/trilha/T1-o-som/revisao-v2.0/` (ficha, configuração, conferência e registro: T1-D01–D11, T1-P01–P09, REV-01–07). `ACTIVE_CONTENT_VERSION.T1` continua `1.0`. Plano aprovado em 19/12/2026 (seção "Aprovação do plano"), com execução contínua dos blocos 5A–5E; relatórios de bloco em `relatorios-fase-5/`.

## 1. Estado do repositório (19/12/2026)

| Item | Estado |
|---|---|
| Branch | `feat/t1-v2`, criada da `main` atualizada (`443c231`), sem commits próprios; árvore limpa |
| PR #37 (T2 v2.0) | **Integrado** na `main` em 19/12, às 20:27 (`443c231`), depois do PR #36 (`0e3d74f`, T9, só docs). **Mudou em relação ao resumo**, que o dava como aguardando autorização |
| CI do #37 | Conferido pelo Guilherme no GitHub: execução 50552004006, todos os checks aprovados, inclusive os três shards completos |
| Mudanças recentes na `main` | #36: T9 (metodologia v3.4, matriz v0.10, contrato v1.3, plano de validação v1.4, registro v3.4); #37: T2 v2.0 |
| Branches remotas descartáveis | `teste/ci-docs`, `teste/ci-yaml`, `teste/ci-etapa` continuam existindo; PR #41 fechado sem merge (conferido pelo Guilherme) |
| Validação do CI (`docs/ci.md`) | Cenário 4 registrado com a execução 50552004006 do #37 (todos os checks aprovados, três shards; conferido pelo Guilherme), sem tempos nem minutos cobrados, que não foram medidos. Cenários 6 e 7 continuam em branco |
| `ACTIVE_CONTENT_VERSION` | `1.0` para T1, T2, T3 e T4 |
| Arquivos locais fora do Git | `docs/prompt_*.md` (ignorados pelo `.gitignore`) e `docs/trilha/T5-figuras-e-pausas.md`, preservados |

## 2. Diagnóstico da T1 1.0 diante da 2.0

**Estrutura.** A 1.0 (código e YAML ativo) tem 7 partes e 24 níveis: 1, 6, 4, 4, 3, 4 e 2. A 2.0 tem 7 partes e 22 níveis: 1, 5, 4, 3, 3, 3 e 3, com 22 objetivos e 7 competências (C01–C05, C15, C16). Mínimo de rodadas: 30 pela D11 e 23 no piloto (a 1.0 pede 32). `STRUCTURE_V2.T1` e `LEVEL_MAP_V1_TO_V2` (T1.2, T1.4, T1.6) já existem e estão testados desde a fase 1.

**Jogos.** A 1.0 usa só `listen`. A 2.0 usa `listen`, `sequence` (ATO, TO e DO) e `lightning` (CC).

**Conteúdo, parte a parte:**

| Parte | 1.0 (código atual) | 2.0 | Aproveitável |
|---|---|---|---|
| T1.1 | "Dá para cantar?" (Sim/Não), barulho × musical; piano, xilofone e 7 ruídos (inclui mar, catraca, caixa e bumbo) | O01: CL, CP, CT (com ou sem nota definida) + CC (frase certa, `lightning`). Sem Sim/Não; só exemplos inequívocos; mar, catraca, tambor e bumbo fora da avaliação; classe sem correlação com duração ou volume | Esqueleto de CP e CT; o banco de estímulos precisa ser refeito |
| T1.2 | N1–N4 por distância (N1 com 12–14 semitons), N5 com três sons, N6 por região (grave, médio ou agudo, retirada) | O02–O05: AG, AA, AR (N1 com **12–19** semitons; ~0,65 s); O06: ATG, ATA, ATM (mediana) + **ATO** (ordenar 3 cartões sonoros) | `lowOrHigh` e `ofThree` com ajustes; ATO é novo |
| T1.3 | Subiu/desceu (texto, setas, linha); N4 com 2 ou 3 desenhos | O07 DV+DG; O08 DG+**DM** (3 sons monotônicos); O09 **DI** (subiu, igual ou desceu); O10 **DC** (3 trajetórias, distrator que coincide no 1º movimento, com repetição) + **DO** (montar setas reutilizáveis ↗ → ↘) | `upOrDown`; DC e DO são novos |
| T1.4 | Piano (decai) com 0,5/2, 0,6/1,8 e 0,75/1,5 s; N4 com três sons | O11 TC/TL/TR com 5 pares; O12 **TI** (com igual) + **TD** (barras); O13 TTM/TTX/**TTI** + **TO** (ordenar). **Som sustentado gerado**, nunca piano em decaimento | Esqueleto de `shortOrLong`; o som é novo |
| T1.5 | Volume linear (0,12/1 e 0,3/0,75); N3 com o piano repetido 6 vezes, crescendo | O14 IF/IW/IR (**12 dB**); O15 **II** (6 dB ou igual) + IF/IW; O16 **IE** (rampa de 12 dB em ~2 s: cresce, diminui ou **estável**) sobre som sustentado | Esqueleto de `loudOrSoft`; ganho em dB e rampa são novos |
| T1.6 | N1–N4: piano, flauta, violão, violino e voz; "Mesmo instrumento?" (Sim/Não) | O17 B2 + **BR** (referência + 2) + **BT** (timbre sem nome); O18 B4 + BC + **BD**; O19 B4 + BR com **banco reservado para transferência**. Voz fora da avaliação | `instruments`, `tuneOn` e as amostras |
| T1.7 | O que mudou? (4 rótulos), N1 e N2 | O20 X1 (3/3/2/2); O21 revisão de 10 famílias com origem; O22 **X2** (escolher exatamente 2 de 3) + 6 recuperações; 2 boas no piloto, 3 pela D11 | `whatChanged` como base do X1 |

**Regras gerais que a 1.0 não cumpre:** cartão com áudio antes de cada parte (hoje só a T1.2 tem); ouvir até o fim antes de responder (`mustHear`, que a T1 1.0 não usa); falha de áudio sem penalidade; registro por item (objetivo, origem, família, competência, modalidade, componentes); gabarito equilibrado por quantidade de opções; nenhuma pista visual de duração.

## 3. O que reaproveitar das fases 2 a 4

| Peça | Onde | Uso na T1 |
|---|---|---|
| Motor por receitas (`LevelSpec`, `Family`, `drawLevel`, `fillBalanced`, `allowLongRuns`, `check`, `originCompetencies`) | `packages/games/src/v2/rounds.ts` | As 22 receitas. Exceções de família única: O09, O16 e O20 (`allowLongRuns`) |
| Registro por item (objetivo, família, origem, competências, modalidade, componentes) | API `games.service.ts`, tabela `answers` | Competência única por família (YAML); origem no O21 e no O22; componentes no ATO, TO, DO e X2 |
| Versionamento, pré-visualização docente (`?version=2.0`), experimentar | `versions.ts`, `trial-rounds`, `e2e/support/trial.ts` | Igual às outras etapas |
| Migração simulada (`planMigration`, `simulateMigration`, `pnpm migration:simulate`) e mapa da T1 | `trail/migration.ts`, `api/src/trail/version-migration.ts` | Já preparada para a redução de numeração; falta só o caso real da T1 no banco (seção 10) |
| Escuta integral antes de responder e falha de áudio sem penalidade | `ListenView` (`mustHear`, `failedSounds`) | Todas as famílias auditivas |
| Replay depois da resposta (`replayAfterAnswer`) | `ListenView` | Reescuta com a resposta indicada, conforme a ficha |
| Cartões reutilizáveis, `partialFromOne`, componentes | `SequenceQuestion`, `SequenceBoard` | Ideia para o DO; os cartões hoje são nomes de nota, então precisam de outra variante |
| Testes de estratégias sem escuta nos geradores reais | relatório final da fase 4 | Mesma tabela para as 39 famílias |
| Verificação de volume | `VolumeCheck` | Já tem "Não estou ouvindo" com dica; ajustar o texto à ficha |

**Não transferir:** faixa Dó4–Si5 e 0,45 s da T2; condições auditivas e durações da T3; gabarito família a família da T3; competências preparatórias; regra AX; início do PN.

## 4. Novos geradores, componentes e alterações

**`packages/games`**
- `listen/t1-v2.ts`: as 39 famílias (CL, CP, CT, CC, AG, AA, AR, ATG, ATA, ATM, ATO, DV, DG, DM, DI, DC, DO, TC, TL, TR, TI, TD, TTM, TTX, TTI, TO, IF, IW, IR, II, IE, B2, B4, BR, BD, BT, BC, X1, X2), as 22 `LevelSpec` e uma tabela de competências conferida contra o YAML.
- Modelo de som (`SoundEvent`), com campos opcionais que mantêm a 1.0 igual:
  - `synth`: som sustentado gerado, para duração, intensidade e integração;
  - `gainDb`: ganho relativo em dB, sempre ≤ 0, abaixo do teto confortável;
  - `ramp`: rampa de envelope (`toDb`), para o IE;
  - ruído sintetizado (CL) e timbres sintetizados (BT).
- Novas opções de resposta: `bars` (desenho de durações, TD) e `contour` com trechos horizontais (DC e DG com repetição).
- Novas perguntas:
  - ordenar cartões sonoros (ATO, TO): 3 cartões iguais na tela, ✓ 3, ~ 1, ✗ 0;
  - montar setas (DO): 2 ou 3 casas, setas reutilizáveis, componentes x/n;
  - seleção de exatamente duas (X2): ~ com uma certa; ✗ impossível e nunca forçado;
  - frase certa (CC): `lightning` com duas frases.

**API:** novas formas de resposta (ordem de cartões, setas, conjunto de duas) com validação e recusa (400); DTOs e Swagger; `componentsOf` para ATO, TO, DO e X2; gabarito nunca no payload.

**Web:**
- `ListenView`: 3 sons em BR (Referência, Som 1, Som 2); X2 com "Pronto"; desenhos de barras e de caminho com repetição.
- Novos tabuleiros: cartões sonoros e setas, por toque, sem arraste obrigatório.
- Indicador de "tocando" com duração fixa (seção 6).
- 7 cartões com áudio (`PartCardExample`); títulos da 2.0 só na pré-visualização.
- Textos no `packages/i18n`: cerca de 40 enunciados, os retornos ✓/✗ da ficha e o banco de frases do CC.

**Web Audio (`sounds.ts`):** sintetizador sustentado (ataque e soltura curtos), gerador de ruído, ganho em dB por evento e rampa. Hoje o `Sampler` só recebe uma velocidade linear.

## 5. Divergências documentais

1. **Versões novas (metodologia v3.4, matriz v0.10, contrato v1.3):** só acrescentam a T9 e os totais; nada muda para a T1 nem para a T2 já implementada. Continuam valendo D11, D17 acumulativa, 10 itens, 8 integrais e ~ sem pontuar.
2. O README da `revisao-v2.0` aponta para a matriz v0.2 e a metodologia v2.0 (históricas); as vigentes são v0.10 e v3.4, sem mudança nas linhas C01–C05, C15 e C16.
3. A ficha 2.0 ainda diz que "o bloco abaixo e o arquivo `T1-o-som-v2.0.yaml` são idênticos": o bloco virou link (nota editorial do README).
4. **CC e evidência:** a matriz diz "sem fundir CC com escuta", e o motor só conhece as modalidades `visual` e `auditory` (decisão D3).
5. **Acessibilidade:** a ficha T1 pede alvos ≥48 px; na T2 ficou pendente a questão 44 × 40 px. Na T1 os botões de som e de resposta já cabem em 48 px.
6. **Laboratório dos sons** e **1–3 atividades guiadas depois de rodada fraca:** a ficha os prevê, mas a decisão 6 de 18/12 adia laboratórios e recuperação guiada (como na T2). Fica só o cartão de cada parte.
7. **Ajuda reveladora → item substituído:** T1-P03 e o contrato pedem substituição; o mecanismo continua pendente e transversal (decisão 8 da fase 4).
8. Os títulos da 2.0 mudam (T1.1 "Descobrindo os sons", T1.3 "O caminho do som", T1.6 "Timbre e instrumentos", T1.7 "Desafio dos sons") e aparecem só na pré-visualização até a ativação.
9. **Parâmetros:** a ficha declara como não calibrados os 12/6 dB, as durações, os 0,65 s e as faixas de semitons. Implemento os valores da ficha como estão, sem calibrar.
10. A 1.0 dizia "camadas de intensidade do piano", mas o app tem uma camada só. A 2.0 resolve isso com som sustentado e ganho em dB.

## 6. Riscos

**Técnicos**
- **Pista visual de duração:** o botão "Som n" fica aceso enquanto o som toca. Nas famílias TC–TO, a duração do destaque revela a resposta sem ouvir, e os cartões do TO têm o mesmo problema. Proposta: destaque de duração fixa (a do som mais longo da questão) em todas as famílias de duração.
- **Som desligado nas Configurações:** `playSound` respeita o tempo em silêncio, e o `mustHear` libera as respostas. Na T1, toda resposta é evidência auditiva, então isso permite responder sem ouvir. O mesmo vale para a T2 e a T3 2.0 (pendência transversal nova). Proposta: na T1 2.0, com o som desligado, a rodada não libera respostas e pede para ligar o som; registrar a questão para a T2 e a T3.
- **Payload:** os eventos de som (ganho, duração, altura) vão para o aparelho, que precisa tocá-los, e um aluno com as ferramentas do navegador consegue ler a resposta. Isso já é assim na 1.0. Fica registrado como limitação aceita, porque o gabarito em si (`correctIndex`) nunca é enviado.
- **Amostras:** flauta (Dó4–Mi5) e violão (Dó4–Dó5) cobrem uma região comum estreita. Melodias de timbre em Mi4–Si4 cabem, mas o O19 ("novos registros") fica limitado.
- **Sintetizador:** ataque e soltura iguais nos três parâmetros e ganho sem estourar no celular. Sem calibração real, a percepção de 6 dB e 2 semitons em alto-falante de celular é incerta (O05 é obrigatório no piloto).
- **Volume do código:** cerca de 39 famílias, 4 tipos de resposta novos e 2 tabuleiros novos. É a maior fase até aqui.

**Pedagógicos**
- **CL:** palmas e chocalho são curtos e irregulares; uma nota de piano é longa. Se a classe correlacionar com duração ou ritmo, o aluno acerta pela duração. Proposta: assinatura temporal igual nas duas classes (mesma duração total e mesmo número de ataques).
- **BT:** "configuração tímbrica" sem nome de fonte, com altura, duração e intensidade iguais. Com amostras, os "dois iguais" seriam o mesmo arquivo. Proposta: timbres sintetizados (por exemplo, suave × brilhante), a validar.
- **X1, timbre:** piano decai e flauta sustenta, e a diferença de envelope pode virar pista de duração. Proposta: X1 e X2 sobre o som sustentado; no X1, o timbre troca entre fontes sustentadas (flauta, violino ou sintetizado).
- **Banco de frases do CC:** são textos novos do Clube. A ficha dá só dois exemplos.
- **Migração (T1.2 N6 → N5, T1.4 N2 → N1):** o aluno volta a um nível parecido com um que já passou. É a redução aprovada, mas pode frustrar; registro na simulação.

## 7. Decisões para aprovar

| # | Decisão | Proposta |
|---|---|---|
| D1 | Som sustentado | Sintetizador gerado no próprio app (Tone.js), um timbre neutro único para duração, intensidade, X1 e X2; parâmetros internos registrados como provisórios |
| D2 | Estímulos de CL/CP/CT | Com nota: piano, xilofone, flauta, violino e tom sintetizado. Sem nota: palmas, chocalho, reco-reco e ruído sintetizado. Mar, catraca, caixa e bumbo fora da avaliação. Mesma duração total, mesmo número de ataques e mesmo nível nas duas classes |
| D3 | Modalidade do CC | Gravar C15 com uma modalidade nova, `conceptual`, que nunca conta como escuta. Alternativa: `visual` |
| D4 | BT | Timbres sintetizados contrastantes (mesma altura, duração e nível) |
| D5 | Banco do CC | Escrevo 8 a 10 pares de frases originais no bloco 5A e trago para aprovação antes de fechar o bloco |
| D6 | Destaque do som | Destaque de duração fixa nas famílias de duração (e nos cartões do TO) |
| D7 | Som desligado | Na T1 2.0, as respostas não abrem com o som desligado (aviso para ligar). Para a T2 e a T3 2.0, só registro como pendência |
| D8 | Laboratório e recuperação guiada | Adiados, como na T2 (decisão 6 de 18/12); na 2.0, um cartão com áudio e uma frase por parte |
| D9 | Substituição de itens | Continua pendente; nenhum item inválido grava evidência |
| D10 | Banco de transferência (O19) | Melodias originais separadas em ensino/avaliação e transferência, nunca usadas no cartão, no O17 nem no O18 |
| D11 | Arrastar | Montagens por toque (escolher cartão, depois a casa); arraste opcional fica para depois |

## 8. Blocos

| Bloco | Partes e objetivos | Famílias | Novo |
|---|---|---|---|
| 5A | Base sonora + T1.1 (O01) + T1.2 N1–N4 (O02–O05) | CL, CP, CT, CC, AG, AA, AR | `SoundEvent` (sintetizador, dB, ruído), banco do CL, CC no Relâmpago, `t1-v2.ts`, tabela de competências, modalidade do CC, cartões T1.1–T1.2 |
| 5B | T1.2 N5 + T1.3 (O06–O10) | ATG, ATA, ATM, ATO, DV, DG, DM, DI, DC, DO | Cartões sonoros para ordenar; setas reutilizáveis; caminho com repetição; componentes |
| 5C | T1.4 + T1.5 (O11–O16) | TC, TL, TR, TI, TD, TTM, TTX, TTI, TO, IF, IW, IR, II, IE | Duração com som sustentado; barras (TD); destaque fixo; ganho em dB; rampa (IE) |
| 5D | T1.6 (O17–O19) | B2, B4, BR, BD, BT, BC | Referência + 2 sons; timbres sintetizados (BT); banco de transferência; sem voz |
| 5E | T1.7 (O20–O22) e fechamento | X1, X2, revisões O21 e O22 | Seleção de duas; origens; migração simulada da T1; Trilha da turma; estratégias sem escuta; fotos; conferência final |

Commits locais por bloco (código, depois docs e fotos), relatório e aprovação ao fim de cada um. Um push e um PR no fim da fase.

## 9. Testes

**Por bloco** (só o que mudou):
- Geradores reais, 400 rodadas por nível:
  - receita, famílias, jogos e competência contra o `revisao-v2.0/CONFIGURACAO.yaml`;
  - gabarito pela representação sonora (altura, duração, ganho, envelope, fonte);
  - faixa Sol3–Dó6 e distâncias de cada nível;
  - equilíbrio piso/teto por quantidade de opções, com excedentes alternando por rodada;
  - no máximo 3 seguidas, com as exceções O09, O16 e O20;
  - montagens ≤3 (O10: 4) e nenhum item repetido.
- Específicos:
  - classe do CL sem correlação com duração ou ganho;
  - DC com distrator que coincide no 1º movimento;
  - TI e II com 2 de cada relação;
  - X1 3/3/2/2 e X2 2/1/1, alternando entre rodadas;
  - O21 e O22 com a origem certa;
  - O19 sem melodia do banco de ensino.
- Estratégias sem escuta (2.000 sementes por nível): posição, "sempre Som 2", pistas dos desenhos (DC, TD), comprimento das opções, destaque do botão.
- API: rodadas da 2.0, formas de resposta novas, recusa de resposta inválida (400), gabarito fora do payload, registro por item, a parte seguinte recusada na 2.0 e jogada na 1.0.
- Web (unidade): tabuleiros novos, X2 e destaque fixo.
- Navegador, Chromium Linux, 390, 360 e computador: rodadas inteiras, todas erradas, som que falha e som desligado.
- Testes do `packages/i18n` sempre que mudar texto.

**Regressão final:** `pnpm build`, `pnpm test` (theory, i18n, games, web, API e migração), Playwright completo nos 3 tamanhos (T1 1.0 ativa, T2/T3/T4 1.0 e 2.0, professor, pré-visualização), lint, Prettier e tipos. A T1 1.0 continua igual: os campos novos de som são opcionais, e os testes antigos da `listen` e da T1 precisam passar sem mudança.

## 10. Migração simulada

- **Mapa** (registro T1 v2.0, decisão 1 de 18/12), já em `LEVEL_MAP_V1_TO_V2`:
  - T1.2: 1, 2, 3, 4, 5, 5;
  - T1.4: 1, 1, 2, 3;
  - T1.6: 1, 2, 2, 3;
  - T1.1, T1.3, T1.5 e T1.7 com os mesmos números (a T1.7 ganha o N3).
- **Regras** (`migrateProgress`):
  - parte concluída continua concluída, presa à 1.0, sem evidência da 2.0;
  - parte em andamento vai para o nível do mapa, com rodadas boas zeradas (versões não se misturam);
  - a cópia da 1.0 fica no histórico (`stage_progress_history`), e a volta à 1.0 a restaura;
  - nenhuma parte substituída na T1.
- **No bloco 5E:** `pnpm migration:simulate T1` no banco local, com alunos semeados em cada nível da 1.0 (inclusive T1.2 N6, T1.4 N2, T1.6 N4 e T1.7 N2 com rodadas boas). Conferir:
  - partes abertas e concluídas iguais antes e depois;
  - nada perdido;
  - 2ª execução sem mudança (idempotência);
  - volta à 1.0 com o nível e as rodadas originais (reversão).
- **Histórico:** respostas e rodadas antigas ficam com `content_version = '1.0'` e sem objetivo. Nenhuma recebe competência retroativa.
- Nada de migração real nem ativação sem autorização (decisão 11 de 18/12).

## Pendências transversais (registradas, fora desta fase)

- Validação com o César, o Renan e alunos.
- Calibração auditiva (obrigatória: 2 semitons, 6 dB, durações, timbres em aparelhos reais).
- Harmonização da matriz.
- Esquema canônico YAML.
- Substituição de itens inválidos e rodada inconclusiva.
- Usabilidade (Pronto × toque direto; 44 × 40 px).
- Identificação transversal de competências preparatórias.
- Laboratório completo (teclado e sons) e recuperação guiada.
- Ativação e migração real com backup e reversão.
- **Nova:** som desligado libera respostas auditivas na T2 e na T3 2.0.
- **Nova (5E):** posição do gabarito previsível por rodada nas famílias com um item só. O motor (`fillBalanced`, comum à T2, T3 e T4) dá a posição que sobra a cada rodada em ordem fixa. Numa família com um item só na rodada (revisões O21 e O22), a posição desse item segue a ordem 0, 1, 2… de uma rodada para a seguinte. Ao longo das rodadas o equilíbrio é exato. O teste de estratégias com rodadas seguidas passou; o efeito existe, mas só aparece de uma rodada para a outra, e o aluno teria de perceber a sequência de uma família entre dez perguntas embaralhadas. Não mexi no motor comum, que as etapas já aprovadas usam.
- **Nova (5E):** contagem de níveis por versão na API do aluno (`applyRound`, `trail.service`). A pré-visualização já conta os níveis da 2.0 (`levelsInVersion`); a rodada do aluno ainda usa os da 1.0, o que está certo enquanto a T1 joga a 1.0, mas precisa mudar junto com a ativação.

## Aprovação do plano (19/12/2026)

Plano, blocos 5A–5E e decisões D1–D9 aprovados por Guilherme, com estas orientações:

1. Na geração sonora, frequência, duração, amplitude e envelope são controlados de forma independente.
2. Níveis relativos em dB (ganho em relação à referência) não são medições de pressão sonora; nenhum valor em dB SPL aparece sem calibração.
3. Nas avaliações de duração, nenhuma pista visual ou temporal: destaque dos botões, momento de liberação das respostas, animações e indicadores de reprodução.
4. Nas avaliações de altura definida (CL, CP, CT), duração, intensidade e quantidade de eventos controladas; sem estímulos musicalmente ambíguos.
5. Nas de timbre, altura, duração e intensidade percebida controladas.
6. A C15 conceitual (CC) não produz evidência de escuta.
7. Os pares de frases do CC são escritos com autonomia, registrados e conferidos conceitual e didaticamente (sem aprovação individual).
8. Nas questões que exigem escuta, som desligado ou falha de reprodução nunca produz evidência auditiva; orientação clara, sem penalidade.
9. O som desligado na T2 e na T3 2.0 fica como pendência transversal; esta fase não corrige essas etapas.
10. Laboratório, recuperação guiada e substituição de questões continuam pendentes.

**D10 e D11, resolvidas como decisões técnicas internas compatíveis com a ficha:**

- **D10 (banco de transferência do O19).** A ficha pede "banco reservado para transferência" e "estímulos de transferência reservados e não apresentados no cartão". Implementação: as melodias originais da T1.6 ficam em dois bancos fixos no código, ensino (cartão, O17, O18) e transferência (só O19 e as recuperações de B4 que vêm do O19); um teste garante que os bancos não se cruzam. Não muda conteúdo: só separa o que a ficha já manda separar.
- **D11 (montagem por toque).** A ficha pede "alternativa de seleção por toque para ordenação, sem exigir arraste" e "toque ou arraste opcional". Implementação: tocar um cartão sonoro toca o som e o seleciona; tocar uma casa o coloca ali; tocar um cartão já colocado o devolve. Arraste fica para depois (opcional na ficha). Não muda conteúdo.

## Pendência transversal nova

- **Som desligado na T2 e na T3 2.0:** com o som desligado nas Configurações, `playSound` cumpre o tempo em silêncio e o `mustHear` libera as respostas, que são gravadas como evidência auditiva. Corrigido só na T1 2.0 (decisão 8); T2 e T3 ficam como estão até autorização.

  Precisão encontrada no 5A: antes de abrir uma rodada de escuta (trilha, experimentação, Treino, Desafio e Revisão), o aviso "Este jogo precisa de som" já impede começar com o som desligado. O buraco é desligar o som **durante** a rodada, ou uma questão de escuta misturada numa rodada que não é de escuta (revisões da T2.8 e da T3.8). Na T1 2.0, `soundRequired` fecha esse buraco.

## Registro do 5A

- Frases do CC, conferência conceitual e didática: `relatorios-fase-5/5A.md`. Os ids enviados à tela são neutros (`par.a`/`par.b`); a certa fica só no pacote de jogos.
- Diferenças em relação à ficha: `docs/diferencas-T1-v2.md`.

## Registro do 5E

- T1.7: X1, X2 e as revisões O21 e O22; migração simulada; estratégias sem escuta. Relatório em `relatorios-fase-5/5E.md`; diferenças em `docs/diferencas-T1-v2.md`.

## Conferência final (20/12/2026)

Na `feat/t1-v2`, depois do 5E, no computador local (Windows, Node 24, Postgres no Docker). O navegador rodou no Chromium local, não no Chromium Linux do CI.

| Verificação | Resultado |
|---|---|
| `pnpm build` | sem erros |
| `pnpm typecheck` | sem erros |
| `pnpm lint` | sem erros |
| `pnpm format:check` | sem erros |
| `pnpm test`: `packages/games` | 755 de 755 (16 arquivos) |
| `pnpm test`: `packages/theory` | 51 de 51 |
| `pnpm test`: `packages/i18n` | 3 de 3 |
| `pnpm test`: `tools/ci` | 29 de 29 |
| `pnpm test`: API (unidade e rotas) | 232 de 232 |
| `pnpm test`: front (unidade) | 232 de 232 |
| `pnpm test:e2e`: rotas da API (`clube_test`) | 204 de 204 (20 arquivos) |
| `pnpm test:e2e`: navegador (phone 390, phone-360, desktop) | 652 aprovados, 14 pulados (os testes de tamanho de tela de sempre), 0 falhas, 21 min |
| Migração simulada (`pnpm migration:simulate T1`, banco de desenvolvimento) | 16 linhas, 7 movidas, nada perdido, 0 na segunda execução |

A primeira execução do `pnpm test` teve três falhas, todas corrigidas antes desta tabela (commit `10e8ff6`):
- a regra do CI sobre o uso de `STATEMENT_PAIRS` fora da T1;
- dois testes da T2 e da T3 que esperavam a T1 sem 2.0.

## Pendências reais ao fim da fase

1. **Validação de escuta em aparelhos** (nada medido):
   - níveis das amostras e das ondas (`SYNTH_TRIM_DB`);
   - contraste dos pares do BT;
   - 12 dB do X2 e 6 dB da intensidade;
   - durações mínimas.

   Os níveis são relativos ao som de referência, em dB de ganho, nunca em dB SPL.
2. **Validação pedagógica com o César, o Renan e alunos**, incluindo as frases originais do CC (5A).
3. **Ativação (fora desta fase):**
   - contagem de níveis da 2.0 em `applyRound` e no `trail.service`;
   - Trilha da turma com a 2.0;
   - migração real com backup e reversão.

   Hoje, só a pré-visualização conta os níveis da 2.0.
4. **Posição previsível por rodada** nas famílias com um item só (motor comum, `fillBalanced`). Registrada acima e não corrigida, para não mudar as etapas aprovadas.
5. **Som desligado na T2 e na T3 2.0** (pendência transversal; corrigido só na T1 2.0).
6. **Para depois:** laboratório dos sons, recuperação guiada e substituição de questões (D8 e D9).
7. **Enter para enviar** a escolha no computador (hoje, toque ou clique em Pronto).
8. **CI:** cenários 6 e 7 de `docs/ci.md` em branco. O cenário 4 foi registrado sem tempos.

