# T9 · Implementação (fase 11)

Registro da implementação da T9 (branch `feat/t9-armaduras-de-clave`). A fonte é a [FICHA](FICHA.md) (normativa) e o [CONFIGURACAO.yaml](CONFIGURACAO.yaml) (dados estruturados) desta pasta, na **v1.1** (consolidação documental candidata de 21/12/2026 sobre a base v1.0 aprovada). A implementação segue a v1.1 onde ela só esclarece a v1.0; nada pedagógico foi mudado para caber no código, e o YAML não foi convertido para o esquema `clube-trilha/1`.

| | Situação |
|---|---|
| **Base pedagógica aprovada** | v1.0 ([registro](REGISTRO-DE-DECISOES.md)). P53–P104 continuam sem texto literal recuperado: nenhuma aprovação individual é atribuída a elas aqui |
| **Esclarecimentos operacionais adotados** | os da v1.1 candidata ([registro](REGISTRO-DE-DECISOES.md#consolidação-candidata-v11)): alcance, posição convencional, tonalidade ≠ armadura, prefixo sem crédito, AC60 com som distinto, cortesia não é erro universal, objetivos presentes da AC53 por origem. Nenhum muda objetivo, receita, critério de progressão ou de correção |
| **Decisões técnicas aprovadas** | as 13 da seção [Decisões técnicas](#decisões-técnicas-aprovadas-em-28122026), aprovadas pelo Guilherme em 28/12/2026 ([registro](REGISTRO-DE-DECISOES.md#implementação-decisões-técnicas-aprovadas-em-28122026)); o modo compacto no celular e o crescimento da pauta ficam provisórios até a validação |
| **Propostas pedagógicas candidatas** | nenhuma adotada; ampliação para 3–7 sinais, CP novo, círculo interativo e Laboratório de Escalas continuam sem autorização |
| **Implementação** | completa: tudo o que a v1.1 pede, abaixo; o som da AC40, AC43 e AC44 corrigido na revisão de 28/12/2026 ([abaixo](#revisão-de-28122026-o-som)) |
| **Experimental, inativo** | AC58, modelo híbrido (23 rodadas), CP experimental e recuperação espaçada experimental: só como dado, sem sorteio nem bloqueio |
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

## Decisões técnicas (aprovadas em 28/12/2026)

Propostas nesta fase e aprovadas pelo Guilherme na revisão do PR #81, em 28/12/2026; a 4 condicionada à correção do som (feita, [abaixo](#revisão-de-28122026-o-som)); a 12 e a 13 provisórias até a validação com alunos e em aparelhos reais. Não mudar nem refatorar sem necessidade demonstrável.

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
12. **Telas altas no celular:** com pauta de armadura sobre teclado, banco de cartões ou construção, o celular usa o modo `tight` do `RoundTemplate` (o da T4.7) já antes da resposta: some a etiqueta da etapa e a linha do modo da rodada, nunca texto ou alvo de toque menor. A pauta que só tem a armadura (a ler, não a escrever) é compacta (`Staff compact`). Assim as 22 rodadas cabem em 360×800 sem rolagem. *Provisório até a validação com alunos.*
13. **Crescimento da pauta:** a pauta só ganha altura quando há sinal ou nota fora das cinco linhas (`roomFor` conta os sinais da armadura nos espaços de fora), para nada sair cortado; a pauta de construção de armadura reserva essa altura só quando não há prefixo desenhado (`tall={!question.source}`), porque reservá-la também na conversão passava 30 px da tela em 360×800. *Provisório até a validação em aparelhos reais.*

Também aprovados na mesma revisão: a pauta compartilhada reaproveitada (sem segunda infraestrutura), as regras musicais centralizadas em `packages/theory`, a resolução de acidentes contextuais da T7 reaproveitada, o enunciado que explicita a convenção gráfica (11) e as figurinhas na infraestrutura existente, sem tabela nem serviço novo.

Nenhuma dessas decisões muda objetivo, receita, critério de progressão ou de correção da ficha; são a forma de operacionalizar o que ela pede. **Nenhum ajuste pedagógico candidato foi adotado.** A ampliação para 3–7 sinais, o CP novo, o círculo interativo e o Laboratório de Escalas continuam pendentes de decisão e fora do código.

## Revisão de 28/12/2026: o som

A revisão do PR #81 pediu a correção do som da AC43 e da AC44, a investigação da AC40 e da AC50 e uma auditoria dos caminhos de som da fase. Cada defeito tem teste que falha sem a correção e passa com ela; as alturas são conferidas no que chega ao player, contra a regra da teoria ou contra valores escritos à mão.

**AC43 e AC44 (Ponha na pauta sob armadura): defeito confirmado e corrigido.** O som da nota escrita (tocado ao mover a nota e depois da resposta, certa, parcial ou errada) vinha de `sounding` em `PlaceView.tsx`, que lia só o sinal impresso e ignorava a armadura: sob Sol maior, o Fá4 escrito sem sinal tocava Fá4 (MIDI 65) em vez de Fá♯4 (66); sob Si♭ maior na clave de fá, Si2 tocava 47 em vez de 46. Afetava só as duas famílias com armadura no `place` (a AC45, a linha de notas, não toca som). Agora `sounding` monta a nota escrita e chama `effectivePitches` com a armadura da questão (`keyOfSymbols`) e a nota anterior do compasso (o caso da T7 P4): a regra é a da teoria, sem cópia na tela; o sinal impresso continua separado da alteração efetiva. Exemplos depois da correção: Sol maior, Fá4 → 66; Ré maior na clave de fá, Dó3 → 49; Fá maior, Si4 → 70; Si♭ maior na clave de fá, Mi3 → 51; uma nota que a armadura não altera continua natural. Teste: `TrailRound.test.tsx`, "Ponha na pauta: the pitch sent to the audio after the answer" (16 casos da T9: AC43 e AC44 × Sol, Ré, Fá e Si♭ maior × clave de sol e de fá × letra alterada ou não, metade respondida errada; e T3.6, T4.6 e T7.5 sem mudança). Antes da correção, os 8 casos de letra alterada falhavam ("expected 65 to be 66").

**AC40 (Monte a sequência lida na pauta): defeito confirmado e corrigido.** O banco reutilizável tem um cartão por nome (letra e alteração), na oitava da primeira ocorrência; `rowPitches` tocava a oitava do cartão. Quando a linha tinha o mesmo nome em duas oitavas (as linhas da AC40 andam por grau ou terça, subindo e descendo, e podem passar uma oitava: Sol2 … Sol3), as duas soavam na primeira: em 1.200 sorteios, 10 linhas tocavam errado (por exemplo `43,46,48,52,43` no lugar de `43,46,48,52,55`). Agora `rowPitches`, para uma linha lida na pauta (`keyStaff` ou partitura), toca cada nome na oitava escrita do seu lugar, com a alteração do cartão; banco, correção pela grafia, parcial, ordem e contexto não mudam, e não se usa a reconstrução ascendente da EM25. Testes: `t9-v2.test.ts`, "a row read from the staff (AC40, AC50)" (todas as linhas de T9.6.N2, T9.7.N2 e T9.9.N1 em 300 sementes, contra `effectivePitches`/`scoreSounds`, com casos do mesmo nome em duas oitavas entre elas), e `TrailRound.test.tsx`, "Monte a sequência lida na pauta (AC40)", na tela (antes: `67,70,72,76,67`; depois: `…,79`).

**AC50 (sequência com acidentes locais): sem defeito.** O trecho repete uma só letra num lugar e uma nota vizinha, sem a mesma letra em outra oitava; em 1.600 sorteios, o som bateu sempre com a partitura (mesmo antes da correção). Está no mesmo teste da AC40.

**AC28 e as sequências da T8:** a AC28 (escala a partir da armadura) e os sinais em ordem (AC13, AC20, AC25) não têm pauta a ler; os cartões são sorteados na oitava da escala e tocam como antes. A EM25 continua com a reconstrução ascendente (`spelling`) e seus testes. A EM42 (T8, `readStaff`) usa um cartão por nota, cada um na sua oitava, e não passa pelo caminho alterado.

**Auditoria dos caminhos de som da T9:**

| Caminho | Altura vem de | Situação |
|---|---|---|
| Ouça e responda (AC56, AC57, AC59–AC63): estímulo, âncora, opções, toque certo e errado | sons gravados na questão, montados por `attacksSound`/`passageSound` sobre `resolveBars` (teoria) | já conferido contra a teoria em `t9-v2.test.ts` (registro, armadura, sinal local, barra, ligadura sem reataque, 400/500/600 ms) e na tela (AC59, AC62/AC63) |
| Ache no instrumento (AC06, AC38, AC41, AC47): tecla certa e linha certa depois da resposta | `targets` sorteados por `soundsOfIsolated` (teoria); a tela toca as teclas (MIDI) | sem defeito; teste novo confere `targets` contra a pauta lida com a armadura |
| Monte a sequência (AC13, AC20, AC25, AC28, AC40, AC50): a linha depois da resposta (a do aluno se certa, senão a certa) | `rowPitches` | AC40 corrigida (acima) |
| Ponha na pauta (AC43, AC44) | `sounding` → `effectivePitches` (teoria) | corrigida (acima); AC45 não toca |
| Cartões da T9 | antes números à mão; agora a pauta desenhada lida por `effectivePitches`, e as partituras por `passageSound` | valores iguais aos de antes; teste novo confere cada cartão contra alturas escritas à mão e um ataque por nota (ligadura) |
| Relâmpago, Pares, Ache o erro e construção de armadura da T9 | não tocam som | — |

O único cálculo local de altura que restava na tela (`sounding`) agora chama a teoria; os outros caminhos já recebiam alturas prontas da teoria ou da API. **Limitações:** a auditoria cobre os caminhos que esta fase criou ou mudou; o som real (amostras do piano, volume e atraso em aparelhos) não é testável automaticamente e fica para V3; as etapas T1–T8 não foram auditadas de novo além dos testes que já existiam (a diretriz permanente, em [arquitetura.md](../../arquitetura.md), seção 3, vale daqui para frente).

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
- Front: `catalog.test.tsx` (figurinhas de todas as partes, desenhos distintos, posições da armadura), `to-answer-dto.test.ts` (`steps`, `keySigns`, armadura vazia), `PitchCardExample.test.tsx` (o som de cada cartão da T9 contra alturas escritas à mão; um ataque por nota nos cartões com compassos) e `TrailRound.test.tsx` (as alturas que a tela manda ao player na AC59 conferidas pela teoria, a partir da pauta certa, com a armadura e a oitava; na AC62/AC63 os sons gravados tocados como estão, a nota ligada sem novo ataque; na AC43/AC44 a nota escrita sob a armadura, certa e errada, nas duas claves; na AC40 a linha com o mesmo nome em duas oitavas).
- Navegador (`apps/web/e2e/t9.spec.ts`, celular 412, celular 360×800 e computador): uma rodada toda certa em cada um dos 22 níveis cabendo na tela; construção de armadura sem casas, com mover, reordenar, remover e desfazer; armadura vazia confirmada pelo botão; cartões da T9.7.

## Pendências

Registradas, sem implementação nesta fase:

- **Validação pedagógica V1–V5** ([protocolo](VALIDACAO-PEDAGOGICA.md)): nenhuma feita. As verificações desta fase são técnicas (testes automáticos, telas em 360, 390/412 e 1280 px no navegador de teste, conferência musical do código).
- **C21.b:** a cobertura experimental das convenções continua insuficiente para declarar domínio pelos mínimos agregados (como a ficha registra).
- **Calibração do som** (400/500/600 ms, provisórios) em aparelhos reais, e **legibilidade e usabilidade** das pautas com armadura, acidentes locais e ligaduras em celulares reais (V3).
- **T9.9 B (T9-CS1):** AC13 e AC20 têm uma questão cada e voltam iguais quando a B é refeita, contra o "resolva um novo item" da ficha. Nenhuma alternativa do currículo preserva construção, equilíbrio, objetivos e dificuldade. As duas questões construtivas ficam (decisão do Guilherme, 29/12/2026), e a repetição na variante refeita fica como **exceção pendente de validação pedagógica**: a V2 decide entre aceitá-la e rever o texto da ficha para essas duas origens. Não é fluência nem exceção da guarda de diversidade (que mede a repetição dentro da rodada; aqui é entre rodadas).
- **Construção de armadura com crianças:** tempo e carga cognitiva da Regra P em telas pequenas (V3).
- **Modo compacto no celular** (decisão 12) e **crescimento da pauta** (decisão 13): aprovados provisoriamente; validar com alunos e em aparelhos reais.
- **Gamificação:** as figurinhas da T9 seguem a v1, cuja validação com alunos está pendente ([V1.md](../../metodologia/gamificacao/V1.md)).
- **Abrir a T9 em produção:** acrescentar `T9` a `AUTHORIZED_STAGES` (`packages/games/src/trail/stages.ts`), só com autorização e depois das validações. Reverter a T9 antes disso é tirar a etapa de `STAGES` (volta ao "em breve") e reverter este PR; nenhuma migração a desfazer.
- **Fora desta fase, como manda a ficha e a autorização:** AC58, modelo híbrido, CP experimental, recuperação espaçada experimental, revisão espaçada transversal, relatórios por competência, Treino livre cumulativo (aprovado como melhoria futura, PR próprio), círculo das quintas interativo, armaduras de 3–7 sinais como ampliação formal, Laboratório de Escalas (conceito aprovado, sem implementação autorizada) e T10–T12.

### Dívida técnica: testes do navegador que estouram o tempo sob carga (não impeditiva)

- **O que aconteceu:** na execução local completa do Playwright desta fase (973 testes aprovados), 4 testes estouraram o tempo: `teaching.spec.ts` no celular (412) e no celular de 360, e `staff-drawing.spec.ts` (clave de sol e de fá) no computador. Nenhum é da T9 nem mudou nesta fase além dos casos de armadura acrescentados ao `staff-drawing`.
- **Condições:** a suíte inteira numa máquina Windows, com 4 trabalhadores, o navegador num contêiner Docker limitado a 2 CPUs (`--cpus=2`), cerca de 53 minutos de execução.
- **Na revisão de 28/12/2026**, rodando `t4`, `t7`, `t8` e `t9` (408 testes, 2 trabalhadores, 17 minutos), outros 2 falharam de outro jeito: a conferência de corte (`fits`, em `e2e/support/trial.ts`) achou 20 px (`t7.spec.ts`, T7.3 nível 2) e 27 px (`t9.spec.ts`, construção de armadura) passando da tela no celular de 360. Rodados de novo, sozinhos e depois 8 vezes cada com 2 trabalhadores, passaram todas as 18 vezes: não dependem do sorteio da rodada.
- **Evidência:** rodados sozinhos, os mesmos testes passaram (5 aprovados e 4 pulados por projeto, como previsto); no CI (`full`, navegador em 3 partes), o PR #81 passou inteiro, `check` verde. Falhas parecidas, por tempo e só sob carga local, já apareceram em fases anteriores.
- **Hipóteses (não comprovadas):** para os cortes, `fits` mede uma vez só, sem nova tentativa, e pode medir antes de a fonte da página (Manrope) ou da música (Bravura) terminar de carregar, quando um título quebra em duas linhas; para os tempos esgotados, disputa de CPU entre 4 trabalhadores e 2 CPUs do contêiner (o VexFlow e o carregamento das fontes Bravura pesam nas telas de pauta); o tempo da primeira carga do servidor de pré-visualização; esperas de som em tempo real no `teaching.spec.ts`.
- **O que não se fez, de propósito:** aumentar tempos limite, enfraquecer os testes ou abrir uma fase de otimização do CI. Se reaparecer no CI, investigar primeiro essas hipóteses (esperar `document.fonts.ready` antes de medir; rodar com 2 trabalhadores e medir). Nenhuma correção foi feita, porque nenhuma causa foi demonstrada.
