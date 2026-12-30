# T8 · Implementação (fase 10)

Registro da implementação da T8 (branch `feat/t8-escala-maior`). A fonte é a [FICHA](FICHA.md) e o [CONFIGURACAO.yaml](CONFIGURACAO.yaml) desta pasta, na **v1.1** (consolidação de 21/12/2026, aprovada para implementação em 27/12/2026), que preserva as 52 decisões aprovadas da v1.0 (18/12/2026). Nada pedagógico foi mudado para caber no código.

| | Situação |
|---|---|
| **Aprovação documental** | v1.0 aprovada (52 decisões); v1.1 aprovada para implementação em 27/12/2026, com T8-R02, R03 e R05 aprovadas e as decisões técnicas abaixo aprovadas ([registro](REGISTRO-DE-DECISOES.md#aprovações-de-27122026-fase-10-pr-80)) |
| **Implementação** | completa nesta fase: tudo o que a v1.1 pede, abaixo |
| **Disponibilidade** | aberta na homologação e no desenvolvimento (`STAGE_AVAILABILITY=implemented`); não autorizada para produção, ambiente ainda não publicado (`AUTHORIZED_STAGES` vazia desde 30/12/2026) |
| **Validação pedagógica** | V1–V5 pendentes ([protocolo](VALIDACAO-PEDAGOGICA.md)); nenhum especialista nem aluno avaliou a T8 |

## O que existe

| Parte | Níveis (objetivos do YAML) | Mecânicas |
|---|---|---|
| T8.1 Descobrindo a escala maior | T8.1.N1 ordem de Dó maior nas duas direções; T8.1.N2 ordenar com a tônica repetida | Relâmpago, Monte a sequência, Ache o erro |
| T8.2 A estrutura da escala maior | N1 distâncias vizinhas de Dó maior; N2 padrão maior e semitons; N3 Dó maior por deslocamentos | Relâmpago, Ache no instrumento (`pitch_path`), Monte a sequência, Ache o erro |
| T8.3 Graus e tônica | N1 notas e graus; N2 tônica, nome da escala e oitava | Relâmpago, Pares |
| T8.4 Construindo escalas com sustenidos | N1 Sol maior; N2 Ré maior | Relâmpago, Ache no instrumento, Monte a sequência, Ache o erro |
| T8.5 Construindo escalas com bemóis | N1 Fá maior; N2 Si♭ maior | Relâmpago, Ache no instrumento, Monte a sequência, Ache o erro |
| T8.6 Escalas descendentes | N1 ordem e padrão descendo; N2 construir da tônica de cima | Relâmpago, Monte a sequência, Ache no instrumento |
| T8.7 A escala maior na pauta | N1 ler nas duas claves; N2 escrever com o sinal; N3 achar e corrigir | Relâmpago, Ponha na pauta, Ache o erro, Ache no instrumento, Monte a sequência |
| T8.8 Reconhecendo a escala maior pelo ouvido | N1 contraste com referência; N2 som e desenho; N3 classificação sem modelo | Ouça e responda |
| T8.9 A escala maior na música | N1 pertencer à escala; N2 completar melodias com condições | Relâmpago, Ache o erro, Ache no instrumento, Monte a sequência |
| T8.10 Revisão integrada | N1 (3 rodadas boas; receitas A, B e C em rodízio) | todas |

**10 partes, 22 níveis e 22 objetivos, 61 famílias, 24 receitas** (21 regulares e A, B, C da revisão), **7 mecânicas** (Relâmpago, Ache no instrumento, Ouça e responda, Pares, Ache o erro, Ponha na pauta, Monte a sequência) e a variante `pitch_path`, **22 cartões**, as figurinhas e a competência **C20** com as seis dimensões (a estrutura; b construção; c graus e tônica; d representação; e percepção; f aplicação). No D11 são **33 rodadas boas no mínimo**: 12 níveis intermediários × 1, 9 últimos níveis × 2, revisão × 3. O modelo híbrido (23 rodadas) fica só como dado, inativo. As cinco escalas são Dó, Sol, Ré, Fá e Si♭ maior.

### Famílias no código

Todas em `packages/games/src/scale/`. A tabela `T8_FAMILIES` fica em `t8-v2.ts`; as receitas, os objetivos, as competências por objetivo e as origens da revisão vêm do YAML (`trail/generated/t8.ts`, gerado por `pnpm sheets`).

| Famílias | Tipo de pergunta (`kind`) | Arquivo |
|---|---|---|
| EM01, EM02, EM03, EM06, EM29, EM32 | `pitch` (ordem, direção, nota que falta, quebra da ordem) | `t8-order.ts` |
| EM04, EM05, EM31, EM35 | `scaleSequence` (escala inteira ou trecho com nomes) | `t8-order.ts` |
| EM07, EM08, EM10, EM12, EM13, EM17, EM30, EM36 | `pitch` (tom ou semitom, padrão, semitons, passo errado, próxima nota) | `t8-structure.ts` |
| EM09, EM14 | `find` com prompt `move` e `path` (os da T7) | `t8-structure.ts` |
| EM11 | `scaleSequence` com banco de T e ST (T8-R02, aprovada) | `t8-structure.ts` |
| EM15, EM16, EM27, EM34 | `find` com prompt `scalePath` (escala inteira no teclado) | `t8-structure.ts` |
| EM18, EM19, EM21–EM23 | `pitch` (grau de uma nota, nota de um grau, tônica, nome da escala, tônica na oitava) | `t8-degrees.ts` |
| EM20 | `notePairs` com graus à esquerda | `t8-degrees.ts` |
| EM24, EM28 | `pitch` (nome que completa o grau, trecho que quebra a escala) | `t8-build.ts` |
| EM25 | `scaleSequence` com banco de nomes e sinais (T8-R03, aprovada) | `t8-build.ts` |
| EM26, EM33 | `find` com prompt `path` e a escala como contexto | `t8-build.ts` |
| EM37, EM38, EM41, EM43–EM45 | `pitch` (nota escrita, grau escrito, lacuna, trecho errado, grafia errada, nota marcada) | `t8-staff.ts` |
| EM39 | `find` com prompt `staff` (o da T3/T7) | `t8-staff.ts` |
| EM40, EM46 | `place` com `signs` (escrever o grau; corrigir a nota escrita) | `t8-staff.ts` |
| EM42 | `scaleSequence` com pauta (ler e montar os nomes) | `t8-staff.ts` |
| EM47–EM55 | `listen` (prompts `t8*`) | `t8-listen.ts` |
| EM56–EM59 | `pitch` (pertence, fora, melodia na escala, próxima nota válida) | `t8-music.ts` |
| EM60 | `find` com prompt `inScale` (qualquer nota da escala no trecho) | `t8-music.ts` |
| EM61 | `scaleSequence` `melody` (correção por condições) | `t8-music.ts` |

Teoria em `packages/theory/src/major-scale.ts`: os passos (`MAJOR_STEPS_UP` T–T–ST–T–T–T–ST e `MAJOR_STEPS_DOWN` ST–T–T–T–ST–T–T), a escala soletrada a partir de qualquer tônica (`majorScaleNotes`, `majorScale` com oitava e direção), os passos de uma sequência (`stepsOf`), se uma sequência é escala maior (`isMajorRun`: sete nomes-base distintos e em ordem antes de repetir a tônica, mais os passos), grau de uma nota e nota de um grau (`majorDegreeOf`, `majorDegreeNote`) e pertencimento pela grafia (`belongsToMajor`: Fá♯ é de Ré maior, Sol♭ não). A grafia vem do intervalo, como manda a regra do projeto; a altura só serve ao som e às distâncias.

### `pitch_path` (Caminho das notas) na escala inteira

A variante da T7 (`find` com prompt `path`) foi estendida, sem mecânica nova:

- **`scalePath`** (EM15, EM16, EM27, EM34): "Construa Sol maior subindo a partir da tecla acesa". Os passos **não** aparecem (são a resposta). A partida é fixa: a última tecla acesa (no EM15 as teclas de um começo já construído ficam acesas antes dela). Até 7 deslocamentos, cada destino é a partida do seguinte; sobe ou desce. "Apagar" tira a última tecla; "Pronto" só com todas.
- **Correção:** a mesma da T7 (`gradePitchPath`, `pathStepsRight`), passo a passo a partir da tecla tocada antes. ✓ só a escala inteira a partir da partida dada; ~ pelo menos metade dos passos; ✗ o resto. **Um caminho deslocado** (os mesmos passos a partir de outra tecla) erra o primeiro passo e nunca é ✓; teste na API e no navegador.
- **Teclado:** 8 a 15 teclas brancas (`windowAround`), sempre com todos os alvos e margem; o começo e o fim nunca são a ponta do teclado (a ponta denunciaria o alvo). No celular em pé, 11 ou mais teclas rolam de lado e o app pede para virar o celular, como já fazia a T2.6; deitado, cabem sem arrastar. As teclas são botões: o foco do teclado do computador também as alcança.
- **Altura, não grafia:** a tecla prova a altura, nunca o nome. A grafia é avaliada nas famílias de nomes e de pauta (EM24, EM25, EM40, EM41, EM44–EM46).

### Monte a sequência da T8 (`scaleSequence`)

Um tipo de pergunta só para os oito formatos (EM04, EM05, EM11, EM25, EM31, EM35, EM42, EM61): casas em fila, algumas dadas e fixas (a tônica, o começo e o fim de uma melodia), as outras preenchidas de um banco. Uma casa vale pelo que está nela (o nome pela grafia, o passo pelo tamanho), nunca por qual cartão: dois cartões com o mesmo nome são a mesma resposta. As casas dadas não contam. ✓ todas as casas móveis; ~ pelo menos teto(m/2); ✗ o resto (regra local da ficha).

- **Bancos sem pista:** no EM25 o banco é sempre o mesmo, os 7 nomes × sem sinal, ♯ e ♭ (21), reutilizável: nada diz quantos sinais a escala tem. A tela pede o sinal e depois o nome. Nos outros, os cartões a mais são nomes de verdade da vizinhança (mesma letra com outro sinal, ou a outra grafia da mesma tecla), nunca um cartão óbvio.
- **Melodias (EM61):** cada casa móvel é certa quando o nome é da escala e vai na direção pedida a partir da nota anterior (dada ou escolhida); a chegada à nota final é a condição global, à parte. **Toda melodia que cumpre as condições é ✓**, não só a gravada (`melodyPlacesRight`, `melodyArrives`); o retorno mostra uma resposta certa como exemplo ("Há outras"). Teste na API e no navegador com outra melodia válida.
- **Tela** (`ScaleSequenceView`): o `useSequenceBoard` da T2–T7 ganhou casas dadas em qualquer posição, quebra em linhas de 4 (8 casas num celular de 360 px) e marcação por condição; nenhum tabuleiro novo.

### Som (T8.8)

Piano, 400 ms por nota, um ataque a cada 500 ms, 600 ms entre estímulos, todas as notas na mesma intensidade (`levelDb` 0), ouvir de novo livre. São os parâmetros **provisórios** da ficha (`t8-common.ts`: `T8_NOTE_SECONDS`, `T8_ATTACK_SECONDS`, `T8_BETWEEN_SECONDS`), testados só no computador; a calibração em celulares reais é da V3.

- **Distratores** (`oneChanged`): oito ataques, os mesmos extremos, a mesma direção estrita, uma nota interna movida um semitom; nunca nota repetida, inversão de direção ou duplicata sonora. A tônica e o registro variam entre itens (Fá3 a Sol4), não dentro de um bloco comparativo.
- **Contraste com referência** (EM47–EM49), **correspondência** som → desenho (EM50 passos, EM51 teclado, EM52 pauta; com a tônica ouvida antes quando a altura exata importa) e **classificação** sem modelo (EM53, EM54 um percurso; EM55 a escolha entre três, registrada como seleção, não como classificação isolada) são famílias separadas.
- **EM50 só com T e ST:** o diagrama mostra os passos que o aluno conhece. Os percursos com um passo de três semitons (que só têm nome nos intervalos, T10) não aparecem como desenho; ficam nas perguntas que não os desenham (decisão técnica T8-I05, abaixo).
- **Ouvir até o fim:** `mustHear` e `soundRequired` em todas, com o relógio do som (`soundMs`). Falha técnica pede para ouvir de novo e não vira erro; ouvir depois de responder não é evidência auditiva. Nenhuma pergunta pede ouvido absoluto nem o lugar exato da nota mudada, e o texto nunca associa a escala a sentimentos ("alegre").

### Tela

- **`PitchView`** (da T7) desenha os novos estímulos: nomes em fila (`run`, com casa vazia tracejada), passos (`steps`, um tom com o dobro da largura do semitom, `StepsDiagram`) e notas numa pauta com sinal (`staffRun`, com casa vazia e nota marcada).
- **`FindView`**: `scalePath` e `inScale`. **`PlaceView`/`StaffWriter`**: a tônica escrita como nota fixa (rótulo "tônica") e, no EM46, a nota começa no lugar e com o sinal errados; trocar só o sinal também é resposta. **`NotePairsView`**: graus à esquerda e a escala acima. **`ListenOption`**: passos e teclado desenhados.
- **Textos** em `apps/web/src/game-text/scale-text.ts` e `packages/i18n` (`scale`, `listen.questions.t8*`, `pitch.cards.T8_*`, `trail.*.T8`).
- **Cartões** (`PitchCardExample`): um por nível (22), com texto curto e exemplo resolvido de `CARTOES-PEDAGOGICOS.md`, o desenho (teclas ou pauta) e, na maioria, o exemplo para ouvir.
- **Objetivos para o aluno:** "Nesta etapa você vai treinar" (4 itens) e "Nesta parte você vai treinar" (10 frases), ligados aos 22 objetivos do YAML em `goals.ts`, conferidos por `goals.test.ts`.

### Figurinhas

No catálogo declarativo (`apps/web/src/components/atoms/stickers/catalog.ts`), silhueta circular (a T7 é o escudo), cores `--cor-figurinha-t8-*` que já existiam (verde-água), glifos Bravura. Bronze por parte, prata pela etapa, lidas do progresso como nas outras etapas; nenhuma tabela, serviço ou regra nova; ouro e diamante não são concedidos.

| | Desenho |
|---|---|
| Prata (T8) | Dó maior na pauta com clave de sol, do Dó ao Dó, as duas tônicas em destaque |
| T8.1 | Oito notas subindo em degraus, as tônicas em destaque, seta para cima |
| T8.2 | Uma escada com os passos da escala maior: os degraus de tom têm o dobro da altura dos de semitom, e os semitons (3–4 e 7–8) em destaque |
| T8.3 | O grau 1 num círculo: a tônica |
| T8.4 | Sol maior no alto da pauta: Fá♯ (destaque) e Sol |
| T8.5 | Fá maior: Lá e Si♭ (destaque) |
| T8.6 | Oito notas descendo em degraus, seta para baixo |
| T8.7 | As duas claves: Fá♯ na 5ª linha da clave de sol e Si♭ na 2ª linha da clave de fá |
| T8.8 | Onda sonora sobre a escada dos passos |
| T8.9 | Uma melodia de Fá maior na pauta: Lá, Sol, Si♭, Fá |
| T8.10 | Revisão: o símbolo da etapa sob três brilhos (o padrão das outras revisões) |

## Decisões de implementação

1. **Um tipo de pergunta novo** no contrato único (`packages/games/src/contracts/`): `scaleSequence`, com DTO, Swagger, cliente gerado, leitura validada (zod) e projeção pública (`answer` é secreto). O resto reaproveita o que existia: `pitch` com 27 perguntas novas, 5 opções novas (`run`, `steps`, `degree`, `semitones`, `scale`) e 3 estímulos novos (`run`, `steps`, `staffRun`); `find` com 2 prompts novos (`scalePath`, `inScale`) e a escala como contexto do `path`; `place` com 2 prompts novos (`scaleDegree`, `fixWritten`) e o sinal certo secreto (`targetSign`); `notePairs` com graus; `listen` com 9 prompts `t8*` e as opções `steps` e `keys`. Nenhuma mecânica nova.
2. **Escrita de um grau (EM40, EM46):** ✓ lugar e sinal; ~ um dos dois (o lugar certo com o sinal errado, ou o mesmo som com outro nome); ✗ nenhum. Escrever ♮ numa nota natural sem alteração em vigor é sinal de precaução, nunca erro ("não inventar penalidade por sinal de precaução").
3. **Origem da questão** (`originOf` na família): a revisão grava o nível de origem de cada questão; no rodízio C, o EM25 grava a origem T8.4 ou T8.5 conforme a escala sorteada (Sol/Ré ou Fá/Si♭), como pede o T8-R05. O motor (`v2/rounds.ts`) ganhou esse gancho e o número da rodada no `prepare` (rodízio das escalas na T8.6.N2 e na revisão).
4. **Cotas especiais da ficha:** T8.4.N2 e T8.5.N2 retomam dois itens da escala anterior do mesmo tipo (Sol em Ré, Fá em Si♭; T8-R04); o EM24 cobre os sinais da escala (Si♭ maior: graus 4 e 8; o grau 8 é mostrado como grau 1, a tônica na oitava); T8.6.N2 passa as cinco escalas em descida, duas questões cada, em rodízio; T8.7 divide a pauta 5/5 entre as claves e confere o sinal e o ♮ em cada uma; T8.3 mostra as escalas prontas com tônicas variadas (T8-R06).
5. **Evidência só com a dimensão central da família** (`EVIDENCIAS-POR-FAMILIA.md`): C20.a–f conforme o objetivo de origem. As complementares condicionais (C17/C18/C19, C08/C09, C01/C02/C06/C07 "somente se exigidas") não são gravadas, como na T6 (F5) e na T7 (T7-I02): o app não sabe, questão por questão, se a condição foi exigida.
6. **Modalidade** pela primeira palavra da tabela de evidências (visual, auditiva, construtiva; "visual/conceitual" → visual, "construtiva/conceitual" → construtiva). Usa os valores de `evidence_modality` que já existiam: **nenhuma migração**.
7. **Treino livre por nível alcançado:** o Treino livre por etapa sorteia cada parte no nível alcançado, e o sorteio já descartava as partes sem perguntas do jogo nesse nível; quando nenhuma sobrava, a API respondia 500 (a T8.1 nível 1 não tem Monte a sequência, só o nível 2). Agora a lista de jogos mostra o jogo como "ainda não aberto" nesse caso (`levelHasGame`) e a rodada responde 409. As perguntas sorteadas não mudam. Vale para todas as etapas: 25 combinações de parte e jogo da T1 à T7 têm o jogo só em alguns níveis (T1.2, T6.8 e T7.5, por exemplo) e deixam de responder 500; o teste da T6 passou a esperar isso.
8. **Limites da resposta:** `order` aceita até 7 casas e valores até 20 (o banco de 21 nomes e sinais do EM25).
9. **Disponibilidade por ambiente** ([arquitetura](../../arquitetura.md)): a T8 está construída (`STAGES`). Na homologação e no desenvolvimento funciona em todos os fluxos (trilha, liberação pelo professor, tarefas, relatórios, Treino livre por etapa e por parte, Revisão dos erros, Desafio do dia, experimentação, rodada interrompida, álbum). Em produção não está em `AUTHORIZED_STAGES` e aparece como "em breve". Sem flag própria.

### Os três pontos em que a v1.1 muda a v1.0 (aprovados em 27/12/2026)

Implementados como na v1.1 e apresentados no PR como candidatos; o proprietário os aprovou em 27/12/2026 ([registro](REGISTRO-DE-DECISOES.md#aprovações-de-27122026-fase-10-pr-80)). Os três mantêm objetivo, ID e cota. A última coluna fica como registro de como era a v1.0.

| Proposta | v1.0 | v1.1 (implementada e aprovada) | Como seria na v1.0 |
|---|---|---|---|
| **T8-R02 (EM11)** | Relâmpago: "completar distância ausente" | Monte a sequência: uma fórmula inteira (7 casas) e duas com 1–3 lacunas por receita, banco de T e ST | EM11 vira `pitch` com o estímulo `steps` (uma casa vazia) e as opções T e ST, que já existem; e o YAML volta a `lightning` |
| **T8-R03 (EM25)** | "completar segmento nominal" | uma escala inteira (7 casas móveis) e um segmento por receita regular; segmento na revisão C | `EM25(scaleOf, true)` (só segmento) em todas as receitas |
| **T8-R05 (revisão)** | origens só por parte | origens por nível; C mantém Sol/Ré e Fá/Si♭ com origem por escala | nenhuma mudança de comportamento: só o que é gravado |

As demais (T8-R01, R04, R06, R08, R09) são esclarecimentos, seguidos como escritos; T8-R07 (Laboratório) continua inativa; T8-R10 são as pendências abaixo. As decisões técnicas T8-I01 a I05 e as decisões 1 a 9 acima também foram aprovadas em 27/12/2026; o teclado com rolagem lateral, só provisoriamente, até a V3.

### Decisões técnicas desta fase (T8-I)

- **T8-I01:** um só tipo `scaleSequence` para os oito formatos de Monte a sequência, em vez de estender o `sequence` da T2–T4 (nomes sem oitava, casa por cartão) ou o `pathSequence` da T7 (cartões distintos, uma casa por passo). Os dois teriam de ganhar casas dadas no meio, banco reutilizável de passos, grafia e correção por condição.
- **T8-I02:** `scalePath` é um prompt do `find`, como o `path` da T7 (T7-I03): o YAML declara `pitch_path` como variante do Ache no instrumento.
- **T8-I03:** a tecla de uma nota preta nunca é dita por nome no retorno do EM60 (a escala decide entre Fá♯ e Sol♭); as teclas verdes mostram todas as respostas certas.
- **T8-I04:** `outsideOf` (nota fora da escala) usa a mesma letra com outro sinal e recusa as que soam como uma nota da escala: uma nota "fora" nunca é a outra grafia de uma nota de dentro, para a pergunta não depender só da grafia quando pede pertencimento.
- **T8-I06 (correção de 27/12/2026): o som da EM25 no registro.** O banco de nomes e sinais (21 cartões, reutilizável) guarda todos os nomes na oitava 4, o que serve para escolher e corrigir pela grafia; mas o retorno tocava a altura dos cartões, e Sol maior soava Sol4 Lá4 Si4 **Dó4 Ré4 Mi4 Fá♯4 Sol4** (salto para baixo depois do Si; em 1.018 de 1.600 EM25 sorteadas). Agora `rowPitches` (`packages/games/src/scale/questions.ts`) põe cada nome no registro a partir da nota dada, na direção da linha, por `nextInRegister` (`packages/theory/src/staff.ts`, pela letra: depois de Si4 subindo, Dó é Dó5), e a tela toca isso: Sol4 Lá4 Si4 Dó5 Ré5 Mi5 Fá♯5 Sol5. O banco, a grafia e a correção não mudam. As outras famílias de `scaleSequence` (EM04, EM05, EM31, EM35, EM42, EM61) já tocavam certo: os seus cartões trazem a oitava real, e um teste confere que continuam iguais.
- **T8-I05:** EM50 sorteia só percursos não maiores cujos passos são T ou ST (3º ou 7º grau um semitom abaixo, 4º um semitom acima). A ficha pede distratores com "uma altura interna ±1 ST quando válido"; num diagrama de passos, um passo de três semitons não tem nome antes da T10. EM47–EM49 e EM53–EM55, que não mostram os passos, usam todos os percursos válidos.

## Banco de dados

Nenhuma migração. A T8 usa as tabelas e os valores de `evidence_modality` que já existiam. O sinal do EM40/EM46 vai no JSON da resposta, como na T7. Nenhum dado de homologação ou produção foi tocado.

## Testes

- `packages/theory` (`major-scale.test.ts`): as cinco escalas com a grafia certa (Ré maior com Fá♯ e Dó♯, nunca Sol♭ e Ré♭; Si♭ maior com Si♭ e Mi♭), as fórmulas subindo e descendo, graus e tônica, registro e oitava, pertencimento pela grafia (enarmonia não pertence), sequências maiores e não maiores.
- `packages/games` (`t8-v2.test.ts`, lido contra o YAML): 10 partes, 22 níveis, objetivos, competências, 24 receitas e cotas, 61 famílias, jogos, variante `pitch_path`, origens da revisão (A, B e C por escala); centenas de rodadas por nível (10 perguntas, variedade, sem duplicata, sem questão impossível); correção integral e parcial de cada mecanismo; caminho deslocado nunca ✓; melodias certas por condição; cobertura das escalas e das claves; sons (400/500 ms, mesma intensidade, oito ataques, mesmos extremos, um passo mudado, sem duplicata); projeção pública sem resposta. `goals.test.ts` cobre os objetivos da T8; `variety.test.ts` e `versions.test.ts` continuam verdes.
- API (`t8.e2e.test.ts`): produção fechada; na homologação, a progressão da T8.1 (7 acertos repete, 8 sobe, a rodada boa conta, a parte fecha e abre a T8.2), figurinha e Revisão dos erros; rodada interrompida da T8.4 que volta igual; liberação, abertura para um aluno, tarefa das 10 partes e relatório; Treino livre (jogos do nível alcançado; Monte a sequência fechado até o nível que o tem) e Desafio do dia; experimentação de todos os níveis sem resposta no contrato; evidência dos 22 níveis (objetivo, origem, competência, modalidade e componentes); EM40 com outro sinal fica em ~.
- Som do Monte a sequência (27/12/2026): `staff.test.ts` (`nextInRegister`, inclusive Si♯ e Dó♭); `t8-v2.test.ts` confere as alturas de `rowPitches` nas cinco escalas inteiras (2 2 1 2 2 2 1), em todo trecho de quatro (os que passam da oitava inclusive), na descida (1 2 2 2 1 2 2), em toda EM25 sorteada (com a correção pela grafia preservada) e nas outras famílias, sem mudança; `TrailRound.test.tsx` confere as alturas enviadas ao `playSound` depois de montar a EM25 na tela, certa e sem sinais (que toca a escala certa). Os dois testes de tela falham com o código antigo.
- Navegador (`apps/web/e2e/t8.spec.ts`, celular 412, celular 360×800 e computador): uma rodada toda certa em cada um dos 22 níveis cabendo na tela; outra melodia válida no EM61 é ✓; EM25 sem sinal não é ✓; escala no teclado a partir de outra tecla não é ✓; cartões da T8.4 sem rolagem lateral.

## Pendências

- **Validação pedagógica V1–V5** ([protocolo](VALIDACAO-PEDAGOGICA.md)): nenhuma etapa feita. Nenhum especialista nem aluno avaliou a T8.
- **Calibração do som** (400/500/600 ms, provisórios) em celulares reais (V3).
- **Carga cognitiva e duração** das construções integrais (EM11, EM25, EM04, EM16/27/34) com alunos (V3; T8-R10).
- **T8.1 N2 depois da T8-FC1** (Fase 11.3): a rodada passou de 3 construções integrais para 1 (com 4 segmentos e 5 perguntas de ordem). Medir com alunos (V3) a duração e a dificuldade da rodada nova, comparadas com a anterior, antes de considerar a receita validada.
- **T8.10 B depois da T8-CS1:** a EM05 (completar 1 a 3 notas) ocupa o lugar da EM04 (montar a escala inteira). Mesma origem, competência e modalidade; o item é menor. Conferir na V3 se a variante B continua com a dificuldade esperada para a revisão.
- **Teclado longo no celular em pé:** de 9 a 15 teclas, conforme a largura, o teclado rola de lado (o app pede para virar o celular). Aprovado provisoriamente; a usabilidade em celulares reais e com crianças é da V3.
- **Verificações já feitas são técnicas:** testes automáticos, telas em 360, 390/412 e 1280 px no navegador de teste e conferência musical do código. Nenhuma substitui V1–V5.
- **Autorizar a T8 para produção:** acrescentar `T8` a `AUTHORIZED_STAGES` (`packages/games/src/trail/stages.ts`), só com autorização e depois das validações. Reverter a T8 inteira antes disso é tirar a etapa de `STAGES` (volta ao "em breve") e reverter este PR; nenhuma migração a desfazer.
- **Treino livre cumulativo (melhoria transversal aprovada, não implementada):** a etapa por jogo sorteia só no nível alcançado de cada parte; deve passar a incluir os níveis anteriores e, na parte concluída, todos. Comportamento anterior à T8, mantido neste PR. Registro e o que avaliar: [arquitetura](../../arquitetura.md#parte-concluída-encerrada-na-trilha-aberta-para-treino).
- **Transversais que seguem abertas:** revisão espaçada, relatórios por competência, validação da gamificação com alunos, Laboratório de Escalas.
- **Fora desta fase, como manda a ficha:** modelo híbrido, CP experimental, recuperação espaçada, tônica perceptiva e 7→1 guiados, tetracordes e o Laboratório de Escalas (T8-R07), que continua sem autorização de implementação.
