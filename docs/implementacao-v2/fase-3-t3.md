# Fase 3 · T3 v2.0 (ativação desligada)

Branch `feat/t3-v2` (a partir da `main` com a T4 integrada, PR #31) · Fonte: `docs/trilha/T3-pauta-e-clave-de-sol/revisao-v2.0/` (ficha, configuração e registro, T3-D01–D13 e T3-P01–P05). `ACTIVE_CONTENT_VERSION.T3` continua `1.0` até sua autorização. Commits locais por pedaço; um push e um PR no fim.

**Esquema canônico (conferido em 18/12/2026):** só a proposta está na `main` (`proposta-esquema-canonico.md`, aprovada conceitualmente); nenhum YAML foi convertido. Os testes da T3 leem o `revisao-v2.0/CONFIGURACAO.yaml` original. Nada foi convertido nem alterado nas especificações.

## Plano em pedaços (aprovado em 18/12/2026)

| Pedaço | Partes e objetivos | Famílias | Novo |
|---|---|---|---|
| 3A ✓ | T3.1–T3.3 (O01–O05) | LS, LI, ES, LM, PS, CP, CT, DR, CI, TR, NM, SG, VZ | CT (teclados como alternativas); pauta sem clave sem som; TR com 4 notas; DR e CI |
| 3B | T3.4–T3.5 (O06–O09) | NM, SP, PN, SN, CP, RG | Ponha na pauta na clave de sol (suplementar só no Dó4; início fora de todas as respostas válidas; nome sem registro aceita todas as posições do nome) |
| 3C | T3.6 (O10–O12) | TK, TG, TA, TC, KP, SK | Teclado de 8 e de 15 brancas, rolagem neutra, referência de registro variada que nunca é alvo |
| 3D | T3.7 (O13–O14) | AM, AF, AX, AR | AF (tela nova); cotas da AX; AR 2–1–1 alternando |
| 3E | T3.8 (O15–O16) e fechamento | revisões herdadas | Origem gravada; migração simulada; Trilha da turma; fotos; conferência integral |

Cada família tem teste do gerador real (400 rodadas por nível), mais API e navegador (Chromium Linux, 3 tamanhos) para o que mudou; a conferência integral fica para o 3E.

## Decisões de 18/12/2026 (aprovação do plano)

| # | Ponto | Decisão |
|---|---|---|
| 1 | C08 em O01–O04 | Gravar como **evidência preparatória** espacial e relacional, separada da leitura de alturas determinadas; esses itens sozinhos não comprovam domínio de leitura. |
| 2 | C02 em SN e SK | Gravar C02 quando a tarefa **de fato** exigir interpretar ou reproduzir o movimento melódico, não pelo formato. Modalidade visual preservada; divergência do O12 com a matriz registrada para harmonizar. Coerente com a T4. |
| 3 | PN | Só C09, como a ficha. A possibilidade de C07 quando o registro for exigido fica registrada para harmonizar; ficha não muda nesta fase. |
| 4 | AF | C08+C02, sem C01. |
| 5 | Exploração guiada (T3-D04) e prática dirigida | Adiadas; cartões atuais mantidos; **T3-D04 continua vigente** e será implementada depois. |
| — | Cuidados | Separar competências do objetivo, possíveis da família e exigidas pelo item; a união das famílias é informação técnica derivada, não definição oficial; nada de acerto automático em todas as competências; preservar modalidades, componentes e origens; AX com a redação da ficha; nenhuma restrição afrouxada em silêncio; condições auditivas da T3 e da T4 separadas; migração simulada sem evidência retroativa. |

### Tabela de competências gravadas (aprovada)

| Objetivo | Família → competências gravadas |
|---|---|
| O01, O02 | LS, LI, ES, LM, PS: C08 (preparatória) |
| O03 | CP, CT: C08+C01 · DR: C08+C02 (preparatória) |
| O04 | CI, CT: C08+C01 · TR: C08+C02 (preparatória) |
| O05 | NM, VZ: C08+C06 · SG: C08 |
| O06 | NM, SP: C08+C06 · PN: C09 |
| O07 | NM: C08+C06 · SN: C08+C06 · PN: C09 |
| O08 | NM: C08+C06 · CP: C08+C01 · PN: C09 |
| O09 | NM: C08+C06 · RG: C08+C07 · PN: C09 |
| O10 | TK, TG, TA: C08+C07 |
| O11 | TK, TC: C08+C07 · KP: C09+C07 |
| O12 | TK, TC: C08+C07 · SK: C08+C07+C02 |
| O13 | AM, AF: C08+C02 |
| O14 | AX: C08+C02 · AR: C08+C01 |
| O15, O16 | o que cada questão grava no objetivo de origem |

**Divergências com a matriz v0.7, para harmonizar nos documentos (sem mudar nada agora):** SK grava C02 no O12 (a matriz cita C02 só em O03/O04 e O13/O14); CP grava C01 no O08 (a matriz cita C01 só em O03/O04 e O13/O14); PN pode vir a gravar C07 no O09.

## Pedaço 3A · T3.1 a T3.3 (feito)

- **Famílias** em `packages/games/src/staff/t3-v2.ts`: LS, LI, ES, LM, PS (O01, O02), CP, CT, DR (O03), CI, TR, CT (O04), NM, SG, VZ (O05).
- **Motor da 2.0** (`v2/rounds.ts`): competências possíveis por família (`possibleCompetencies`; o sorteio recusa a rodada se uma família gravasse fora delas) e evidência preparatória (`preparatory`, `preparatoryOrigins` para as revisões). A T4 não muda.
- **Banco:** coluna `answers.preparatory` (migração só aditiva `20261218200000_answer_preparatory`).
- **Questões novas:** `direction` (DR), `compareSame` (CI), `keyOrder` (CT, com o teclado na questão), `movement` com 4 notas (TR), e `silent` (pauta sem clave). DTO, Swagger e `openapi.json` atualizados.
- **Front:** alternativas com teclado em miniatura (`PianoKeyboard mini`); retorno sem "Ouvir" quando nada soa; textos novos.
- **Testes de navegador:** as funções de rodada de experimentar do `t4.spec.ts` passaram para `e2e/support/trial.ts`, usadas pelos dois.
- **Diferenças da ficha:** `docs/diferencas-T3-v2.md`, seção 3A.

| Teste | Resultado |
|---|---|
| Geradores reais da 2.0, T3.1 a T3.3 (400 rodadas por nível): receita e competências do YAML, gabarito ✓, equilíbrio por família, alcance, sem som na pauta sem clave, pares sem repetir, CT, CI com "Igual" em toda rodada, TR com 3 e 4 notas | 21 de 21 |
| `packages/games` inteiro (a T4 e a 1.0 não mudaram) | 583 de 583 |
| API: rodadas da 2.0 de T3.1 a T3.3 gravando objetivo, família, competências, modalidade e `preparatory`; T3.4 recusada na 2.0 e jogada na 1.0; alunos na 1.0; health (`openapi.json`) | 10 de 10 |
| API: rodadas da 2.0 da T4 e da trilha (regressão) | 20 de 20 |
| Front: testes de unidade, com os textos novos | 195 de 195 |
| Navegador Chromium Linux, 3 tamanhos, 2 repetições: T3.1 a T3.3 da 2.0 inteiras (2 sementes por nível), todas erradas (sem "Ouvir" na T3.1) e a CT | 96 de 96 |
| Navegador Linux, `t4.spec.ts` em 360 px (regressão da extração) | 57 de 57 |
| Tipos (games, web, API), ESLint, Prettier | sem erros |

### Decisões do 3A, aprovadas em 18/12/2026

1. **CT no O04:** mantém notas vizinhas (distância 1), em contraste com as distâncias amplas do O03.
2. **SG:** entra a forma "a segunda linha como referência da clave de sol". As duas formas se equilibram ao longo das rodadas, com a sobra alternando (feito no 3B).
3. **TR:** distratores próximos e distintos misturados. Pelo menos um difere da trajetória em exatamente um movimento; os outros não precisam. Alternativas distintas, válidas e sem pista indevida (feito no 3B).
4. **Gabarito:** segue a ficha da T3, "por conjunto de opções compatível". O equilíbrio família a família vale quando coincide com esses conjuntos; diferença máxima de um quando viável, alternando a sobra.
5. **`answers.preparatory`** aprovado, com ressalva: a marca qualifica **só o C08** do item. Não invalida as outras competências que o mesmo item avalia; C01/C02 visuais no O03/O04 são aplicações legítimas, sem provar percepção auditiva. Registrado no comentário do código (`LevelSpec.preparatory`) e aqui.
6. Aprovados também: separação de competências, nada soa na pauta sem clave, ajustes de retorno, YAML original preservado.

## Pedaço 3B · T3.4 e T3.5 (feito)

**Ajustes do 3A:**
- **SG:** "Em que linha a clave de sol marca o Sol?" (pauta com a clave e sem notas; alternativas a 2ª linha e outra linha). Com 3 SG por rodada, uma forma aparece 2 vezes e a outra 1, e a que tem 2 troca de rodada para rodada. Depois da resposta, o Sol aparece na 2ª linha e soa.
- **TR:** um distrator a um movimento da resposta em toda questão; os outros dois saem de todos os demais movimentos (em parte das questões, algum difere em 2 ou 3).

**Famílias novas** (`t3-v2.ts`): NM (4 nomes distintos em ordem da escala), SP, PN, SN, CP do O08, RG.

| Objetivo | Receita | Competências gravadas | Alcance |
|---|---|---|---|
| O06 | 6 NM, 2 SP, 2 PN | NM, SP: C08+C06 · PN: C09 | Mi4–Ré5 |
| O07 | 6 NM, 2 SN, 2 PN | NM, SN: C08+C06 · PN: C09 | Mi4–Fá5 |
| O08 | 5 NM, 2 CP, 3 PN | NM: C08+C06 · CP: C08+C01 · PN: C09 | Dó4–Sol4 |
| O09 | 5 NM, 2 RG, 3 PN | NM: C08+C06 · RG: C08+C07 · PN: C09 | Dó4–Sol5 |

- **Ponha na pauta (regra da T3, não a da T4):** a nota começa em qualquer posição do alcance que **não** seja resposta, vindo de cima e de baixo em partes iguais quando há espaço; os botões andam uma posição e param nos limites do alcance do objetivo, então a única linha suplementar possível é a do Dó central. Nada soa enquanto a nota se move; a nota certa soa depois do "Pronto". Nome sozinho ("Ponha o Mi"): toda posição com esse nome é ✓. Com referência de registro ("Ponha o Mi mais agudo", "Ponha o Dó central"): só a posição exata é ✓; o mesmo nome em outra oitava é ~ (não conta para os 8), como já fazia a correção da T4.
  - O06: 2 nomes sozinhos (Mi4–Ré5 tem cada nome uma vez, então um só lugar certo).
  - O07: 1 nome que a pauta tem duas vezes (Mi ou Fá: os dois lugares valem) e 1 com registro ("o Fá mais agudo").
  - O08: o Dó central e 2 nomes de Ré4 a Sol4.
  - O09: um nome que a pauta tem duas vezes, um com registro e o Dó central.
- **SN:** 3 ou 4 notas de Mi4–Fá5, vizinhas, repetidas ou a uma terça, nunca todas iguais; das 2 SN da rodada, uma repete nota e a outra não. O banco tem os 7 nomes e cada um pode ser usado de novo (campo `reusableCards`, `reusable` no DTO). Ordem exata; ✓ todos certos, ~ algum certo, ✗ nenhum. Cada resposta grava `components` = `{ right, total }`. Nada soa ao tocar os nomes; depois do "Pronto", a sequência certa soa com as notas acesas.
- **SN sem C02:** pedir os nomes em ordem não exige interpretar movimento (decisão 2 de 18/12/2026), então grava C08+C06.
- **CP no O08:** pares dentro de Dó4–Sol4, de 1 a 4 posições (sem a distância mínima do O03). Grava C01, que a matriz v0.7 não dá ao O08: divergência já registrada acima; o teste da API aceita só essa.
- **RG:** "Qual delas é o Mi mais agudo?" (ou mais grave): duas notas de mesmo nome a uma oitava, em Dó4–Sol5; as duas perguntas em partes iguais.

| Teste | Resultado |
|---|---|
| Geradores reais da 2.0, T3.1 a T3.5 (400 rodadas por nível): receitas, competências, gabarito, equilíbrio, alcance, SG nas duas formas, TR com distrator próximo, PN (início nunca certo, de cima e de baixo, alvos múltiplos e exatos, ~ em outra oitava), SN (banco reutilizável, repetição), RG | 40 de 40 |
| `packages/games` inteiro (T4 e 1.0 sem mudança) | 602 de 602 |
| API: rodadas da 2.0 da T3.1 à T3.5, SN gravando `components`, T3.6 recusada na 2.0; T4 e trilha | 30 de 30 |
| Front: testes de unidade com os textos novos | 198 de 198 |
| Navegador Chromium Linux, 3 tamanhos: T3.1 a T3.5 da 2.0 inteiras (2 sementes por nível), todas erradas, CT. Na 1ª passada, "todas erradas" da T3.5 N1 falhou nos 3 tamanhos por erro do teste (a resposta errada caía na posição inicial, onde o "Pronto" espera a nota se mover); corrigido o teste e repetidos os 27 "todas erradas" | 84 de 84 |
| Navegador Linux, `t4.spec.ts` em 360 px (regressão do `SequenceBoard` e do `giveAnswer`) | 57 de 57 |
| Tipos, ESLint, Prettier | sem erros |

### Decisões do 3B, aprovadas em 18/12/2026

1. **O06, PN:** só o nome; nesse alcance cada nome tem um lugar só.
2. **Formas de PN aprovadas** (O07: nome com dois lugares + registro; O08: Dó central + 2 nomes; O09: nome com dois lugares + registro + Dó central). Variar os alvos entre rodadas, sem associações fixas, cobrindo o alcance.
3. **SN:** movimentos de até uma terça (vizinhas, pequenos saltos e repetições); uma sequência com repetição e outra sem, por rodada; 3 e 4 notas, direções e contornos variados; sem nome formal de intervalo.
4. **NM:** 4 nomes distintos dentre os ensinados, misturando próximos e mais distantes; não só 4 nomes seguidos, nem padrões que deixem deduzir a resposta sem ler a pauta. O05 continua com Fá, Sol, Lá, Si.
5. **SN com C08+C06** aprovado para a SN atual. Não é exclusão geral do C02 em sequências nominais: ele depende da habilidade que o item exige.
6. **Início do PN:** equilibrar começar acima e abaixo, sem simetria impossível nos extremos; nenhuma resposta válida como início.
7. **C01 visual na CP do O08**, conforme a ficha; divergência com a matriz mantida para harmonizar depois.
8. Aprovados os ajustes do 3A, a correção parcial, as repetições e a falta de som antes da confirmação.

**Ajustes feitos (entram no commit do 3C):**
- **NM** (O06 a O09): o nome certo, pelo menos um vizinho dele e pelo menos um mais distante, mostrados na ordem da escala dando a volta (ex.: Sol, Lá, Si, Ré), com a resposta em qualquer posição. Teste: em 400 rodadas, menos de um terço das NM têm 4 nomes seguidos.
- **Início do PN:** cada início é classificado pelo lugar certo mais próximo (abaixo dele: vem de cima; acima: vem de baixo). Se o alcance tem os dois, a rodada equilibra; num extremo (Dó central, o mais grave), usa o lado que existe sem gastar a vez do outro.
- **Cobertura dos alvos do PN** (teste): O06 os 7 lugares; O07 Mi4, Fá4, Mi5, Fá5; O08 Dó4 a Sol4; O09 os nomes que a pauta tem duas vezes e o Dó central. Lá4 e Si4 aparecem na pauta uma vez só no O09, então lá não viram PN (são lidos na NM).
- **SN** (teste): 3 e 4 notas, repetição, vizinhas e terças, mais de 20 contornos diferentes.

## Pedaço 3C · T3.6 Leia e toque (feito)

| Objetivo | Receita | Competências gravadas | Notas pedidas | Teclado |
|---|---|---|---|---|
| O10 | 6 TK, 2 TG, 2 TA | C08+C07 | Mi4–Dó5 | 8 brancas, Dó4–Dó5 |
| O11 | 4 TK, 3 TC, 3 KP | TK, TC: C08+C07 · KP: C09+C07 | Mi4–Fá5 | 15 brancas, Dó4–Dó6 |
| O12 | 5 TK, 2 TC, 3 SK | TK, TC: C08+C07 · SK: C08+C07+C02 | Dó4–Sol5 | 15 brancas, Dó4–Dó6 |

- **Teclas a mais** (Dó4 e Ré4 no O10; acima de Fá5 ou Sol5 no O11 e O12) podem ser tocadas, mas nunca são pedidas.
- **Referência de registro:** uma tecla com um ponto e a frase "O ponto marca o Dó central", "o Sol da 2ª linha" ou "o Dó do 3º espaço". A referência varia de questão a questão e nunca é a tecla pedida, nem uma das duas notas de TG/TA/TC, nem uma nota da SK. Se a melodia da SK usa as três, sorteia outra melodia. Para a mesma nota pedida aparecem referências diferentes (teste), então não existe regra fixa do tipo "Dó, exceto quando o alvo é Dó". Quando o ponto fica fora da tela, a frase diz para que lado arrastar.
- **Rolagem:** o teclado de 15 brancas começa sempre na ponta esquerda (Dó4), qualquer que seja a resposta. No 1.0, ele ia para a ponta onde estava a nota. As 8 brancas do O10 cabem sem rolar.
- **Escolha sem som:** na TK, TG, TA e TC, tocar uma tecla só a escolhe (azul com contorno, sem som). Outra tecla troca a escolha, e o "Pronto" envia. Depois disso, a tecla certa soa. Na SK, as teclas tocadas não soam; "Apagar" tira a última, uma tecla pode vir de novo (também em seguida) e, depois do "Pronto", a melodia certa soa com as notas acesas.
- **Correção:** a tecla exata vale ✓; o mesmo nome em outra oitava vale ~; outra tecla ou tecla preta vale ✗. Na TG/TA/TC, as duas notas têm nomes diferentes, então tocar a outra nota é sempre ✗, nunca ~. Na SK, cada posição é corrigida na sua ordem: todas exatas ✓; algum nome certo (mesmo em outra oitava) ~; nenhum ✗. A resposta grava `components` = `{ right, named, total }`.
- **TC:** "a mais grave" e "a mais aguda" em turnos. Com 3 TC (O11), uma forma aparece 2 vezes e a outra 1, alternando de rodada para rodada; com 2 TC (O12), uma de cada.
- **KP:** a tecla acesa (laranja) nas 15 brancas, como figura inteira; escrever a nota exata em Mi4–Fá5. O início segue a regra do PN. Nada soa enquanto a nota se move; o mesmo nome em outra oitava é ~.
- **SK:** 3 ou 4 notas de Dó4–Sol5, vizinhas, repetidas ou a uma terça, nunca todas iguais. Com 3 SK por rodada, comprimentos e repetição ficam 2–1 cada, com a sobra alternando por rodada e sorteados de forma independente (as quatro combinações aparecem).
- **C02 na SK:** mantive a tabela aprovada (C08+C07+C02). Tocar a melodia em ordem, nas alturas exatas, reproduz o movimento dela no instrumento. É a divergência com a matriz já registrada; o teste da API aceita só ela.
- **Tecla escolhida:** o estilo de tecla escolhida (ainda sem correção) passou de cinza-claro para azul com contorno, igual às casas preenchidas do Monte a sequência. A mudança vale também para os toques de "todos os Dós" da 1.0 e para a SEQ da T4.

| Teste | Resultado |
|---|---|
| Geradores reais da 2.0, T3.1 a T3.6 (400 rodadas por nível), com os ajustes do 3B (NM, início e alvos do PN, SN) e a T3.6: receitas, competências, teclados, referência nunca pedida e variada, correção exata/oitava/outra, TG/TA/TC, KP, SK | 53 de 53 |
| `packages/games` inteiro | 615 de 615 |
| API: rodadas da 2.0 da T3.1 à T3.6, SK gravando `components`, T3.7 recusada na 2.0; T4, trilha e health | 37 de 37 |
| Front: testes de unidade | 198 de 198 |
| Navegador Chromium Linux, 3 tamanhos: T3.1 a T3.6 inteiras (2 sementes por nível), todas erradas, CT, e a escolha da T3.6 (trocar antes do "Pronto", rolagem na ponta esquerda, um ponto só) | 114 de 114 |
| Navegador Linux em 360 px, regressão: `t4.spec`, `keyboard.spec`, `staff.spec` | 59 de 59 |
| Tipos, ESLint, Prettier | sem erros |

### Decisões pendentes do 3C

1. **C02 na SK** (tabela aprovada): manter? Pela ressalva da decisão 5 do 3B, tirar o C02 seria o caminho se você entender que tocar as notas em ordem não exige interpretar o movimento.
2. **Referências:** Dó central, Sol da 2ª linha e Dó do 3º espaço. O Fá da 5ª linha ficou de fora porque, no celular, ele começa fora da tela. Acrescentar?
3. **Escolher e depois "Pronto"** na TK/TG/TA/TC (para nada soar antes da confirmação), diferente da T4, em que o toque já responde. Manter?
4. **KP** mostra as 15 brancas inteiras como figura (cerca de 22 px por tecla em 360 px). Fica legível nas fotos; outra opção seria um trecho menor com o mapa do teclado, como na T4.
