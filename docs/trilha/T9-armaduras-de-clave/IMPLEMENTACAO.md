# T9 · Implementação (fase 11)

Registro da implementação da T9 (branch `feat/t9-armaduras-de-clave`). A fonte é a [FICHA](FICHA.md) (normativa) e o [CONFIGURACAO.yaml](CONFIGURACAO.yaml) (dados estruturados) desta pasta, na **v1.1** (consolidação documental candidata de 21/12/2026 sobre a base v1.0 aprovada). A implementação segue a v1.1 onde ela só esclarece a v1.0; nada pedagógico foi mudado para caber no código, e o YAML não foi convertido para o esquema `clube-trilha/1`.

| | Situação |
|---|---|
| **Aprovação documental** | v1.0 aprovada; v1.1 candidata ([registro](REGISTRO-DE-DECISOES.md#consolidação-candidata-v11)). P53–P104 continuam sem texto literal recuperado: nenhuma aprovação individual é atribuída a elas aqui |
| **Implementação** | completa nesta fase: tudo o que a v1.1 pede, abaixo |
| **Disponibilidade** | aberta na homologação e no desenvolvimento (`STAGE_AVAILABILITY=implemented`); fechada em produção (`AUTHORIZED_STAGES` continua T1–T4, sem mudança) |
| **Validação pedagógica** | V1–V5 pendentes ([protocolo](VALIDACAO-PEDAGOGICA.md)); nenhum especialista nem aluno avaliou a T9 |

## O que existe

| Parte | Níveis (objetivos presentes no YAML) | Mecânicas |
|---|---|---|
| T9.1 Função e alcance | N1 O01 O02; N2 O02 O03 | Relâmpago, Pares, Ache no instrumento, Ache o erro |
| T9.2 Sustenidos | N1 O02 O03 O04 (CC01); N2 O04 O05 | Relâmpago, Pares, Monte a sequência, Ache no instrumento, Ache o erro |
| T9.3 Bemóis | N1 O02 O03 O06 (CC01); N2 O06 O07 | idem |
| T9.4 Armaduras e escalas maiores | N1 O08; N2 O09 O10 (P312); N3 O08–O10 | Relâmpago, Pares, Monte a sequência, Ache o erro |
| T9.5 Construção nas duas claves | N1 O11 O12; N2 O11–O13 | Ponha na pauta (construção e conversão de armadura) |
| T9.6 Leitura e realização | N1 O14; N2 O14 O15; N3 O14–O16 | Relâmpago, Monte a sequência, Ponha na pauta, Ache no instrumento, Ache o erro |
| T9.7 Acidentes locais | N1 O17; N2 O18; N3 O19; N4 O18–O20 | Relâmpago, Monte a sequência, Ache no instrumento, Ache o erro |
| T9.8 Percepção auditiva | N1 O21; N2 O22; N3 O22 O23 | Ouça e responda |
| T9.9 Revisão e transferência | N1 O24 O25 (3 rodadas boas; receitas A, B e C em rodízio) | todas menos Pares |

**9 partes, 22 níveis, 25 objetivos (O01–O25), 63 famílias documentadas e 62 nas receitas** (AC58 experimental, nunca sorteada), **24 receitas** (21 regulares e A, B, C da revisão), **7 mecânicas** (Relâmpago, Pares, Monte a sequência, Ponha na pauta, Ache no instrumento, Ache o erro, Ouça e responda), **22 cartões**, a competência **C21** com as seis dimensões (a função e alcance; b convenções; c armadura e escala; d produção e conversão; e interpretação; f percepção) e as **10 figurinhas** (9 de bronze e a prata da etapa). No D11 são **32 rodadas boas no mínimo**: 13 níveis intermediários × 1, 8 últimos níveis × 2, revisão × 3. O modelo híbrido (23 rodadas) e o CP experimental ficam só como dado, inativos e sem bloqueio. As cinco escalas são Dó, Sol (Fá♯), Ré (Fá♯ Dó♯), Fá (Si♭) e Si♭ maior (Si♭ Mi♭); Lá e Mi♭ maior só aparecem como referência na teoria, fora das receitas. A ordem completa dos sinais é informativa; só os dois primeiros de cada tipo são avaliados.

### Onde está no código

| Assunto | Onde |
|---|---|
| Armaduras, posições, alturas | `packages/theory/src/key-signature.ts` (testes em `key-signature.test.ts`) |
| Famílias e receitas | `packages/games/src/keysig/` (`t9-function`, `t9-signs`, `t9-scales`, `t9-build`, `t9-read`, `t9-local`, `t9-listen`, `t9-v2.ts`); etapa e partes em `trail/t9.ts` |
| Contrato das perguntas | `keysig/questions.ts` (`keySignature`, `keyPairs`, `KeyStaff`) e os tipos estendidos de `pitch`, `find`, `place`, `scaleSequence`, `listen`; `contracts/public-question.ts` e `stored-question.ts` |
| API | DTOs em `apps/api/src/games/dto/questions/keysig.dto.ts` e nos DTOs estendidos (conferidos contra o contrato em `contract.check`), Swagger e `openapi.json`; `apps/api/test/t9.e2e.test.ts` |
| Telas | `apps/web/src/games/KeySignatureView.tsx`, `KeyPairsView.tsx`; extensões em `PitchView`, `FindView`, `PlaceView`, `ScaleSequenceView`, `ListenView`; pauta em `components/molecules/key-drawing.ts`, `KeyStaffView.tsx`, `Staff.tsx`, `staff-drawing.ts`, `meter-drawing.ts`; textos em `game-text/keysig-text.ts` e `packages/i18n` (`keysig`) |
| Figurinhas | `apps/web/src/components/atoms/stickers/catalog.ts` (entrada `T9`) |

## Arquitetura musical

Uma representação só, em `packages/theory`, usada pela API (sorteio, correção, som) e pelo front (desenho):

- **Armadura** (`KeySignature`): a lista dos nomes alterados (`Note[]`), na ordem em que se escrevem. `keySignatureOf(tônica)` a deriva da própria escala maior da T8 (os graus alterados), não de uma tabela decorada; `keyAlteration(armadura, letra)` dá −1/0/+1 para o nome-base, em **toda oitava**. A armadura vazia é a lista vazia. A fórmula de compasso não a toca.
- **Posição gráfica separada do significado** (`KeySignSymbol = { sign, step }`, passo 0 = 1ª linha, 8 = 5ª linha, −1 e 9 os espaços de fora): `keySymbols(armadura, clave)` põe os sinais nas posições convencionais do YAML (`posicoes_convencionais`: sol Fá♯ 5ª linha, Dó♯ 3º espaço, Si♭ 3ª linha, Mi♭ 4º espaço; fá Fá♯ 4ª linha, Dó♯ 2º espaço, Si♭ 2ª linha, Mi♭ 3º espaço); `keyOfSymbols(sinais, clave)` lê os nomes de volta pela clave. Por isso copiar as posições de uma clave para a outra dá outros nomes (✗ na conversão), e `isConventionalSymbol` separa "o nome certo noutro lugar" (convenção não seguida) de "outro nome".
- **Altura com armadura e acidente local** (`resolveBars`, `effectivePitches`): o sinal impresso é **absoluto** (♮, ♯, ♭; nunca relativo à armadura), vale para a mesma altura escrita (letra e oitava) até outro sinal ou a barra, não passa para outra oitava, a pausa não apaga nada, e a barra volta tudo à armadura. Continuação ligada guarda a altura do ataque, não soa de novo e não semeia o estado do compasso seguinte; um ataque novo depois dela segue a regra normal. A função da T7 (`effectivePitches` em `accidentals.ts`) saiu de lá e virou o caso da armadura vazia: uma regra só, sem cópia.
- **Escrita mínima** (`minimalSign`): o sinal que precisa ser escrito sob a armadura (nenhum quando ela já dá a altura). Sinal de cortesia nunca é erro por si; só é ✗ quando a pergunta pede explicitamente a escrita sem repetir a armadura (AC43–AC45, como manda a ficha) e o enunciado diz isso.
- **Alcance** (`WRITTEN_RANGE`, `SOUND_RANGE`, `playableInT9`): sol Lá3–Dó6, fá Dó2–Mi4, som MIDI 36–84; o sorteio recusa os extremos (K12).
- **Desenho:** a armadura é desenhada à mão a partir dos passos gravados (glifos Bravura), entre a clave e a fórmula de compasso, no mesmo `Staff`/VexFlow das outras etapas (sem segunda infraestrutura de pauta). Assim uma armadura fora da convenção (Ache o erro) aparece exatamente como foi gerada. A leitura de tela descreve os sinais pelo lugar ("sustenido na 5ª linha"), nunca pelo nome, para não entregar a resposta.

Os testes de `key-signature.test.ts` cobrem o exemplo obrigatório da fase (Sol maior: Fá4 soa Fá♯4; Fá♮4 soa Fá4; outro Fá4 no compasso continua natural; Fá5 continua Fá♯5; depois da barra Fá4 volta a Fá♯4; a ligadura leva o Fá natural pela barra sem mudar o ataque novo), K01–K14 da ficha, CT-K01–K13, TR-A/B/C, substituição por ♯ e ♭, extremos, pausas, ligaduras e alcance.

## Decisões de implementação (sem aprovação específica; reversíveis)

1. **Dois tipos de pergunta novos** no contrato único: `keySignature` (construir, completar e converter armaduras, AC31–AC36) e `keyPairs` (Pares com armaduras desenhadas, AC03, AC11, AC18, AC27). Nenhum tipo existente tinha uma resposta "conjunto ordenado de sinais em posições" nem cartões que são pautas; estendê-los teria posto campos opcionais de outra mecânica em tipos já gravados. O resto estende o que existia: `pitch` (estímulo `keyStaff`/`keyPair`, opções `key` e `marks`, e `correctSet` secreto para a AC05), `find` (prompt `keyStaff`, linha de teclas), `place` (armadura no cabeçalho; linha de notas da AC45 com resposta `steps`), `scaleSequence` (estímulos `keyStaff` e `score`), `listen` (prompts `t9*`, opções `keyStaff` e `keySignature`) e `meter`/`score` (armadura no cabeçalho). Todos com DTO, Swagger, cliente gerado, leitura validada (zod) e projeção pública sem resposta.
2. **Construção de armadura (Regra P):** pauta vazia, botões ♯ e ♭ (o sinal entra na linha do meio), ↑↓ movem por linha e espaço, ←→ reordenam, ✕ remove, Desfazer volta um passo, "Sem sinais" confirma a armadura vazia (só aparece habilitado quando nada foi escrito) e "Pronto" envia. Nada mostra a quantidade nem a ordem dos sinais (sem casas vazias). O prefixo da AC32/AC34 aparece desenhado e não conta; faltar o único sinal móvel é ✗. Parcial só nos casos da ficha (nome certo com o outro sinal, nome certo fora do lugar convencional, conjunto certo em outra ordem ou lugar); sinal a mais ou vazio errado é ✗.
3. **AC05 (todas as notas afetadas):** seleção múltipla com "Pronto", sem parcial (a ficha: "seleção de ocorrências exatas, sem parcial novo"). O número de notas certas não aparece; a tela escolhe a seleção múltipla pelo `ask`, não pela resposta.
4. **AC43–AC45 (escrita sob a armadura):** só a posição na pauta (a armadura já dá a alteração); o enunciado diz que não é para repetir os sinais da armadura. AC44 exige a altura exata; AC45 escreve uma linha de notas (cada uma com ↑↓ e "Pôr a nota", Desfazer, Pronto) e segue o parcial de sequências da ficha (≥ metade das casas móveis).
5. **AC41 por alturas exatas:** a linha de teclas é conferida tecla a tecla (`gradeOrdered`), nunca pelos passos relativos do Caminho das notas.
6. **AC60 e as opções auditivas:** as alternativas são escolhidas só entre armaduras que soam diferente no trecho tocado (`distinctKeys`); se o trecho não tem Dó, Sol e Ré maior nunca aparecem juntas como alternativas excludentes. O sorteio recusa o item quando não acha três que soem diferente.
7. **Evidência por questão:** cada questão grava o objetivo da sua família (`T9-O14`), nunca todos os do nível; a competência é a dimensão da família (C21.a–f). `LevelSpec.objective` continua sendo o nível (cartões e "Nesta parte você vai treinar"). A AC53 grava O18 (`intracompasso`) ou O19 (`alcance`) conforme a operação sorteada, decidida antes da resposta; nunca as duas. A recuperação da CC01 grava O02/O03 de origem; a revisão grava O24 (itens 1–9) ou O25 (o item integrador) com o objetivo de origem. Sem nova coluna nem migração: os campos são os que a T8 já gravava (`originOf`).
8. **Cotas da ficha:** CC01 em T9.2.N1 e T9.3.N1 (cinco novas e cinco AC05/AC06 de recuperação, só com uma armadura de um sinal do tipo da parte); P312 em T9.4.N2 (sete individuais cobrindo as cinco escalas com dois reforços distintos; três de pares, cada uma com três escalas distintas, cobrindo juntas as cinco; alternância prospectiva por rodada); AC53 em T9.7.N2 (três intracompasso: duas persistências e uma substituição) e T9.7.N3 (duas de alcance); revisão B com TR-B (alcance entre registros, O19 de origem e O25 integrador); A e C sem AC53.
9. **Som:** ataques isolados de 400 ms a cada 500 ms (600 ms entre estímulos), mesma intensidade, no registro escrito; trechos métricos pela partitura (`passageSound`), com a ligadura somando a duração sem novo ataque. O teste confere as alturas e os eventos que chegam ao player, não só os nomes (lição da EM25).
10. **Objetivos da etapa para o aluno:** quatro itens ("Nesta etapa você vai treinar"), cada um ligado aos níveis de onde vem (`GOAL_SOURCES`); um por parte ("Nesta parte você vai treinar").
11. **Texto do Ache o erro de convenção:** quando a armadura está com o nome certo fora do lugar ou da ordem, o enunciado diz "do jeito que aprendemos (ordem e lugar dos sinais)": avalia a convenção ensinada, não declara a variante um erro musical universal.
12. **Telas altas no celular:** com pauta de armadura sobre teclado, banco de cartões ou construção, o celular usa o modo `tight` do `RoundTemplate` (o da T4.7) já antes da resposta: some a etiqueta da etapa e a linha do modo da rodada, nunca texto ou alvo de toque menor. A pauta que só tem a armadura (a ler, não a escrever) é compacta (`Staff compact`). Assim as 22 rodadas cabem em 360×800 sem rolagem.

Nenhuma dessas decisões muda objetivo, receita, critério de progressão ou de correção da ficha; são a forma de operacionalizar o que ela pede. **Nenhum ajuste pedagógico candidato foi adotado.** A ampliação para 3–7 sinais, o CP novo, o círculo interativo e o Laboratório de Escalas continuam pendentes de decisão e fora do código.

## Figurinhas

Silhueta `scallop` (a da T1; a vizinha T8 usa `circle`), cores `--cor-figurinha-t9-*` já geradas por `identidade-visual/fonte/paleta.py`. Todas as armaduras desenhadas usam as posições convencionais, e um teste confere essas posições contra `keySymbols` da teoria.

| Figurinha | Desenho |
|---|---|
| Prata (T9) | Clave de sol com a armadura de Ré maior: Fá♯ na 5ª linha e Dó♯ no 3º espaço |
| T9.1 Função e alcance | Armadura de Sol maior e dois Fá sem sinal, em oitavas diferentes (a armadura vale para os dois) |
| T9.2 Sustenidos | Fá♯ e Dó♯ na clave de sol |
| T9.3 Bemóis | Si♭ e Mi♭ na clave de fá (2ª linha e 3º espaço) |
| T9.4 Armaduras e escalas maiores | Armadura de Sol maior sobre o teclado com a tecla de Fá♯ acesa |
| T9.5 Construção nas duas claves | O mesmo Fá♯ na 5ª linha da clave de sol e na 4ª da clave de fá |
| T9.6 Leitura e realização | Si sem sinal sob a armadura de Fá maior, e a tecla preta de Si♭ acesa |
| T9.7 Acidentes locais | Armadura de Sol maior, Fá♮, barra, e o Fá seguinte de novo sustenido |
| T9.8 Percepção auditiva | Onda sonora sobre uma pauta com a armadura de Sol maior |
| T9.9 Revisão e transferência | O símbolo da etapa sob três brilhos (padrão das revisões) |

Concessão derivada do progresso (`stage_progress.completedAt`), como nas outras etapas: sem tabela, sem serviço de recompensa, sem ouro nem diamante.

## Banco de dados

Nenhuma migração. A T9 usa as tabelas e os valores de `evidence_modality` existentes; as respostas novas (`keySigns`, `steps`, `optionIndexes` na AC05) vão no JSON da resposta. Nenhum dado de homologação ou produção foi tocado.

## Testes

- `packages/theory` (`key-signature.test.ts`): as cinco armaduras derivadas das escalas, as ordens, a armadura vazia, as posições nas duas claves, a ida e volta posição ↔ nome, a conversão por cópia que falha, o alcance em todas as oitavas, o exemplo obrigatório da fase, K01–K14, CT-K01–K13, TR-A/B/C, substituição, pausas, barra, ligaduras, escrita mínima e limites de alcance.
- `packages/games` (`keysig/t9-v2.test.ts`, lido contra o YAML): 9 partes, 22 níveis, versão 1.1 não ativa; receitas de 10 questões; 63 famílias, 62 sorteadas e AC58 nunca; objetivo, dimensão e jogo de cada família; 32 rodadas boas; revisão A/B/C com AC53 só na B; evidência pelo objetivo da família; CC01; AC53 por variante; P312; rodadas sem duplicata, sem resposta repetida mais de três vezes, com a mesma semente iguais e novas na repetição; toda resposta certa cabe e é ✓, a tela nunca recebe a resposta; nomes com sons distintos; AC48 sempre com sinal; AC05 sem parcial; Regra P (construir, vazio, completar, converter por cópia = ✗); som enviado ao player (400/500 ms, registro, sinal local, barra, ligadura sem reataque, âncora e opções que soam diferente em AC59–AC61, toque certo e errado em AC62–AC63); itens canônicos. `goals.test.ts`, `variety.test.ts` e `versions.test.ts` seguem verdes.
- API (`apps/api/test/t9.e2e.test.ts`): produção fechada; na homologação, rodadas de todos os níveis respondidas certas pelo contrato, sem resposta na projeção pública; `health.e2e.test.ts` confere as 39 rotas do Swagger.
- Front: `catalog.test.tsx` (figurinhas de todas as partes, desenhos distintos, posições da armadura), `to-answer-dto.test.ts` (`steps`, `keySigns`, armadura vazia) e `TrailRound.test.tsx` (as alturas que a tela manda ao player na AC59 conferidas pela teoria, a partir da pauta certa, com a armadura e a oitava; na AC62/AC63 os sons gravados tocados como estão, a nota ligada sem novo ataque).
- Navegador (`apps/web/e2e/t9.spec.ts`, celular 412, celular 360×800 e computador): uma rodada toda certa em cada um dos 22 níveis cabendo na tela; construção de armadura sem casas, com mover, reordenar, remover e desfazer; armadura vazia confirmada pelo botão; cartões da T9.7.

## Pendências

- **Validação pedagógica V1–V5** ([protocolo](VALIDACAO-PEDAGOGICA.md)): nenhuma feita. As verificações desta fase são técnicas (testes automáticos, telas em 360, 390/412 e 1280 px no navegador de teste, conferência musical do código).
- **C21.b:** a cobertura experimental das convenções continua insuficiente para declarar domínio pelos mínimos agregados (como a ficha registra).
- **Calibração do som** (400/500/600 ms, provisórios) e **legibilidade** das pautas com armadura, acidentes locais e ligaduras em celulares reais (V3).
- **Construção de armadura com crianças:** tempo e carga da Regra P em telas pequenas (V3).
- **Abrir a T9 em produção:** acrescentar `T9` a `AUTHORIZED_STAGES` (`packages/games/src/trail/stages.ts`), só com autorização e depois das validações. Reverter a T9 antes disso é tirar a etapa de `STAGES` (volta ao "em breve") e reverter este PR; nenhuma migração a desfazer.
- **Fora desta fase, como manda a ficha e a autorização:** AC58, modelo híbrido, CP experimental, recuperação espaçada, revisão espaçada transversal, relatórios por competência, Treino livre cumulativo (PR próprio), círculo das quintas interativo, armaduras de 3–7 sinais, Laboratório de Escalas e T10–T12.
