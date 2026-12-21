# Fase 3 · T3 v2.0 (ativação desligada)

Branch `feat/t3-v2` (a partir da `main` com a T4 integrada, PR #31) · Fonte: `docs/trilha/T3-pauta-e-clave-de-sol/revisao-v2.0/` (ficha, configuração e registro, T3-D01–D13 e T3-P01–P05). `ACTIVE_CONTENT_VERSION.T3` continua `1.0` até sua autorização. Commits locais por pedaço; um push e um PR no fim.

**Esquema canônico (conferido em 18/12/2026):** só a proposta está na `main` (`proposta-esquema-canonico.md`, aprovada conceitualmente); nenhum YAML foi convertido. Os testes da T3 leem o `revisao-v2.0/CONFIGURACAO.yaml` original. Nada foi convertido nem alterado nas especificações.

## Plano em pedaços (aprovado em 18/12/2026)

| Pedaço | Partes e objetivos | Famílias | Novo |
|---|---|---|---|
| 3A ✓ | T3.1–T3.3 (O01–O05) | LS, LI, ES, LM, PS, CP, CT, DR, CI, TR, NM, SG, VZ | CT (teclados como alternativas); pauta sem clave sem som; TR com 4 notas; DR e CI |
| 3B ✓ | T3.4–T3.5 (O06–O09) | NM, SP, PN, SN, CP, RG | Ponha na pauta na clave de sol (suplementar só no Dó4; início fora de todas as respostas válidas; nome sem registro aceita todas as posições do nome) |
| 3C ✓ | T3.6 (O10–O12) | TK, TG, TA, TC, KP, SK | Teclado de 8 e de 15 brancas, rolagem neutra, referência de registro variada que nunca é alvo |
| 3D ✓ | T3.7 (O13–O14) | AM, AF, AX, AR | AF (tela nova); cotas da AX; AR 2–1–1 alternando |
| 3E ✓ | T3.8 (O15–O16) e fechamento | revisões herdadas | Origem gravada; migração simulada; Trilha da turma; fotos; conferência integral |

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

### Decisões do 3C, aprovadas em 18/12/2026

1. **SK** mantém C08+C07+C02, como na ficha aprovada. O C02 é evidência **visual** de reproduzir o movimento melódico no instrumento; não vale como prova de percepção auditiva, nem como domínio isolado dessa competência.
2. **Referências:** ficam Dó central, Sol da 2ª linha e Dó do 3º espaço. Não acrescentar o Fá da 5ª linha agora. As referências seguem visíveis, inequívocas e independentes dos alvos.
3. **Escolher e depois "Pronto"** na TK, TG, TA e TC: mantido. A diferença em relação à T4 (onde o toque já responde) fica registrada para uma revisão futura de usabilidade entre etapas. A T4 não muda agora.
4. **KP** mantém as 15 brancas inteiras como figura de referência, desde que nunca peça toque direto em teclas de 22 px. Conferido nas fotos de 390, 360 e 1280: a tecla marcada (laranja) e o ponto da referência ficam legíveis; a KP é só figura, a resposta é na pauta.
5. **Lá4 e Si4 na pauta (C09):** a cobertura na etapa é suficiente. Elas são escritas no PN do O06 (os 7 lugares, Mi4–Ré5), na KP do O11 (Mi4–Fá5 inclui Lá4 e Si4) e nos PN das revisões O15 e O16. Não precisam aparecer no PN do O09 (lá são lidas na NM).
6. **Tecla escolhida** em azul com contorno: aprovada, também nas versões anteriores, sem mudar correção, função nem acessibilidade.
7. Os demais ajustes e resultados do 3C estão aprovados.

## Pedaço 3D · T3.7 Ouça na pauta (feito)

| Objetivo | Receita | Competências gravadas | Modalidade |
|---|---|---|---|
| O13 | 6 AM, 4 AF | AM: C08+C02 · AF: C08+C02 (sem C01, decisão de 18/12) | auditiva |
| O14 | 6 AX, 4 AR | AX: C08+C02 · AR: C08+C01 | auditiva |

Regras próprias da T3 (§6.5), sem importar as melodias da T4.8:

- **Som:** piano, todas as notas com a mesma duração (0,57 s), a mesma força e o mesmo espaçamento (0,6 s), sem notas sobrepostas. Nada de ritmo, acento ou timbre diferente entre as opções, porque as opções nunca soam: só a melodia da pergunta toca.
- **Ouvir até o fim:** as respostas só abrem depois que a melodia tocou inteira uma vez ("Ouça até o fim para responder."). Se o som falha (piano não carregou), aparece "O som não tocou. Toque em Ouvir para tentar de novo." e nada conta como erro; as respostas continuam fechadas até o som tocar. Com o som desligado nas configurações, a melodia "toca" em silêncio no mesmo tempo, como no resto do app.
- **Repetir à vontade:** o botão Ouvir repete a melodia sem custo, antes e depois da resposta.
- **Depois de qualquer resposta** (certa ou errada), a melodia toca de novo e as notas acendem uma a uma na pauta certa (AM/AX/AR) ou na pauta da pergunta (AF). O texto diz as notas ouvidas pelo nome: "Você ouviu Sol, Lá, Sol, Lá."
- **AM** (O13): 3–4 notas de Dó4–Sol5, sempre para a vizinha, nunca a mesma nota seguida. Duas pautas com a mesma primeira nota e o mesmo comprimento, separando na 2ª, 3ª ou 4ª nota (as 5 formas possíveis por rodada, a 6ª alternando por rodada). Depois da separação, cada uma segue seu caminho; nunca as duas iguais.
- **AF** (O13): a primeira nota escrita; a melodia (3–4 notas, vizinhas, sem repetir) só soa. Duas pautas de uma nota: a última ouvida e outra que uma melodia do mesmo comprimento também poderia alcançar, a mais grave à esquerda. Antes da resposta, só a primeira nota aparece; depois, a melodia inteira.
- **AX** (O14): 4–5 notas, vizinhas ou repetidas, **nunca a mesma nota três vezes seguidas** (escolha minha, ver pendências). Por rodada, das 6 AX: separando na 3ª nota e voltando a se encontrar na última; separando na 4ª e voltando a se encontrar; separando na 3ª sem reencontro; duas separando na 2ª; e a 6ª alterna por rodada (separando na 4ª, ou na 2ª com reencontro). Então sempre há pelo menos 3 com prefixo comum de 2 notas ou mais, e pelo menos 2 delas com o mesmo final. A rodada é sorteada de novo se as melodias ouvidas não tiverem ao menos uma repetição e uma volta de direção.
- **AR** (O14): a primeira nota escrita e tocada, a segunda só tocada (vizinha ou a mesma). Três pautas, da mais grave para a mais aguda, cada uma com a primeira nota e uma das três possibilidades. Para responder é preciso ler a pauta (C08) depois de ouvir a relação (C01). A distribuição 2–1–1 entre descer, igual e subir vem do equilíbrio da posição da resposta, com a sobra alternando por rodada.
- **C08 no AR:** gravado porque a resposta é uma pauta, não um texto "mais grave/igual/mais aguda". Sem ler as três pautas, não se escolhe.

**Estratégias sem ouvir** (teste com os geradores reais, 400 rodadas por nível; medido de novo com 1.000):

| Estratégia | Acerto |
|---|---|
| AM: a pauta que termina mais aguda / que se espalha mais / que tem mais voltas | 50% / 49% / 51% |
| AF: a nota mais aguda / a mais perto da primeira / a própria primeira nota | 50% / 50% / 50% |
| AX: a pauta que termina mais aguda / que se espalha mais / que tem mais voltas / a que tem nota repetida | 49% / 49% / 51% / entre 35% e 65% (limite do teste) |
| AR: responder sempre "igual" | 31% (2–1–1) |

O teste falhava no começo para a AF: "a nota mais perto da primeira" acertava 79%, porque uma melodia de passos vizinhos termina mais vezes perto de onde começou. Corrigido: em metade das AF a certa é a mais perto e, na outra metade, a mais longe.

**Viabilidade:** as cotas da AX, o 2–1–1 da AR e a regra de repetição e volta foram sorteados em 1.000 rodadas por nível sem nenhuma falha (menos de 0,5 ms por rodada).

**Tela:**
- Na AM e na AX, as duas pautas ficam uma embaixo da outra, mais compridas (até 324 px), para 5 notas caberem legíveis no celular.
- Depois da resposta, o botão Ouvir de cima sai (a resposta tem o seu) e a etiqueta da etapa some no celular, para o retorno não cobrir nada.
- AF e AR seguem lado a lado.
- Para leitores de tela, cada pauta diz os lugares ("notas na 1ª linha, no 1º espaço…"), nunca os nomes.

| Teste | Resultado |
|---|---|
| Geradores reais, T3.1 a T3.7: receitas, competências, modalidade auditiva, som uniforme, formas da AM, cotas da AX, repetição e volta, AF (só a primeira nota, finais alcançáveis), AR (2–1–1, sobra alternando), estratégias sem ouvir | 61 de 61 |
| `packages/games` inteiro | 623 de 623 |
| API: rodadas da 2.0 até a T3.7 (modalidade auditiva, `mustHear`, `shown`), T3.8 recusada na 2.0; tudo | 170 de 170 |
| Front: testes de unidade (com os textos da T3.7) | 202 de 202 |
| Navegador Chromium Linux, 3 tamanhos: T3.1 a T3.7 inteiras (2 sementes por nível), todas erradas, CT, a escolha da T3.6 e o som que falha (respostas fechadas, nada conta, abre depois de ouvir até o fim) | 135 de 135 |
| Navegador Linux em 360 px, regressão: `t4.spec`, `staff.spec`, `staff-drawing.spec`, `keyboard.spec`, `modes.spec` | 60 de 60 |
| Tipos, ESLint, Prettier | sem erros |

### Decisões do 3D, aprovadas em 18/12/2026

1. **AX:** máximo de duas notas iguais seguidas, como refinamento aprovado do gerador, preservando repetições, voltas e variedade melódica. **Não se aplica automaticamente a outras etapas.**
2. **AR:** alternativas em pautas, gravando C08+C01 na modalidade auditiva (a resposta exige relacionar o que se ouviu com a escrita). Sem C02 automático.
3. **Ouvir até o fim:** o estímulo precisa tocar inteiro uma vez antes da resposta. Depois disso, responder e repetir ficam livres, sem penalidade e sem exigir ouvir até o fim de novo. Falha de áudio não conta como erro nem gasta uma questão válida.
4. **Botões "1", "2", "3"** nas pautas da T3.7 v2, com rótulos acessíveis completos ("Opção 1: notas na 1ª linha, …"). Feito no 3E.
5. **Correção da AF** aprovada. O teste de estratégias sem ouvir fica como regressão automática (`t3-v2.test.ts`).
6. **Leitura dos testes de estratégias:** consideram o número de alternativas e a distribuição esperada de cada família (2 opções: 50%; AR com 3 opções e 2–1–1: até 50% respondendo sempre a sobra). Resultado perto do acaso nas estratégias testadas **não prova** que não exista outra pista.
7. Cobertura de escrita de Lá4 e Si4: resolvida.

**Aprendizado técnico-pedagógico (para futuras atividades de ouvir):** um gerador de melodias por passos vizinhos termina, com mais frequência, perto de onde começou. Qualquer alternativa definida pela distância até a primeira nota vira pista sem escuta. Antes de aprovar uma família auditiva, medir com o gerador real as estratégias "sem ouvir" óbvias (a mais aguda, a mais perto da primeira nota, a própria primeira nota, a de maior extensão, a com mais voltas, a com nota repetida) e equilibrar o que passar do acaso. Na AF, a "mais perto da primeira" acertava 79% antes da correção.

## Pedaço 3E · T3.8 Revisão, migração simulada e conferência final (feito)

| Objetivo | Receita (YAML) | Cobertura T3.1–T3.7 | Auditivas |
|---|---|---|---|
| O15 | LS O01, CP O03, SG O05, NM O06, PN O06, PN O08, RG O09, TK O10, AM O13, AR O14 | 1/1/1/2/2/1/2 | AM, AR |
| O16 | LM O02, TR O04, VZ O05, SN O07, PN O09, RG O09, TK O11, SK O12, AF O13, AX O14 | 1/1/1/1/2/2/2 | AF, AX |

- **Cada questão da revisão** é sorteada pela família da parte de origem, com as mesmas notas, teclados e regras dela (exemplos novos a cada rodada, nada além do que a parte ensinou: teste com mais de mil notas e teclas, todas naturais de Dó4–Sol5).
- **O que cada resposta grava:** o objetivo da revisão (O15/O16), o **objetivo de origem**, as competências que a família grava na parte de origem (iguais, teste), a lista de competências do objetivo de origem, a **modalidade** (AM/AF/AX/AR auditivas) e o **caráter preparatório** do C08 quando a origem é O01–O04 (LS, CP, LM, TR).
- **Ordem das questões:** sorteada, como na T4.9 (limite de 3 da mesma família seguidas). Li "cobre T3.1–T3.7 na ordem com 1/1/1/2/2/1/2" como a quantidade por parte, na ordem das partes; não como ordem das questões na rodada.
- **AX na revisão:** uma só por rodada; a regra de "ao menos uma repetição e uma volta" é da amostra de seis AX do O14 e não se aplica a uma questão isolada.
- **D11, D17 e piloto híbrido:** preservados como estão. A T3.8 segue o D11 da 1.0 (1 rodada boa no nível 1; 3 no último, `finalRoundsToPass`). O piloto híbrido continua só como configuração (`enabledInProduction: false`), sem código que o ative.
- **Migração (só simulada):** `simulateMigration` (o mesmo da T4) e `pnpm migration:simulate T3`, numa transação sempre desfeita. A T3 mantém as oito partes e os níveis, então nada é substituído (diferente da T4.8). Teste com quatro alunos: concluiu tudo na 1.0, em andamento na T3.6 com rodada aberta da 1.0, no começo da T3.4, e só com partes liberadas pela turma. Resultado: 2 partes movidas (em andamento, para o mesmo nível da 2.0, sem rodadas boas da 1.0, com histórico e `run_id`), todas as conclusões mantidas como 1.0, nenhuma parte aberta perdida, nenhuma resposta ou rodada alterada, rodada aberta continua 1.0, nenhuma resposta antiga ganha objetivo da 2.0, uma segunda execução não move nada (idempotência). Volta para a 1.0: as mesmas 2 partes voltam, sem perdas, e a segunda execução não move nada. **Nenhuma migração real foi executada.**
- **Trilha da turma e pré-visualização:** os títulos das partes da T3 são os mesmos nas duas versões, e as telas seguem a versão ativa (1.0). O professor experimenta qualquer parte da 2.0 com `?version=2.0`, só onde `PREVIEW_PARTS` está ligado.

## Conferência final da T3 v2.0 (18/12/2026)

### Estrutura

| Item | Esperado (ficha/YAML) | No código | Como foi conferido |
|---|---|---|---|
| Partes | 8 (T3.1–T3.8) | 8 | teste "every level built has the objective and the recipe of the YAML" |
| Níveis | 16 (2/2/1/2/2/3/2/2) | 16 | idem, e níveis 1.0 = 2.0 em todas as partes (mapa de migração) |
| Objetivos | O01–O16 | O01–O16, na parte e no nível do YAML | idem |
| Receitas | as 16 do YAML | iguais, família por família (e origem por origem na revisão) | idem, lido do `revisao-v2.0/CONFIGURACAO.yaml` |
| Competências por família | tabela aprovada em 18/12 | iguais | teste por objetivo e teste da API |
| Competências possíveis | `families` do YAML | iguais | teste "each family allows what the YAML allows" |

### Implementado

- Geradores das 16 listas de questões (famílias LS, LI, ES, LM, PS, CP, CT, DR, CI, TR, NM, SG, VZ, SP, PN, SN, RG, TK, TG, TA, TC, KP, SK, AM, AF, AX, AR), com competências, modalidade, preparatório e origem gravados por resposta.
- Telas novas ou ampliadas: pauta sem clave e sem som; teclados como alternativas (CT); linha da clave (SG); registro (RG); Ponha na pauta com registro e Dó central; Monte a sequência com cartões reutilizáveis; teclado de 8 e 15 brancas com referência de registro, escolha silenciosa e "Pronto"; KP; SK silenciosa; Ouça na pauta com espera até o fim, aviso de falha de som e repetição com notas acesas.
- API: DTOs e Swagger com os campos novos; rodada de experimentar da 2.0; simulação de migração da T3.
- **Desligado:** `ACTIVE_CONTENT_VERSION.T3 = '1.0'`. A 2.0 só abre com `?version=2.0` e `PREVIEW_PARTS`.

### Testado (automático)

Suíte completa em 18/12/2026, na branch com tudo da T3 v2.0:

| Suíte | Resultado |
|---|---|
| Prettier, ESLint, tipos, build de tudo | sem erros |
| `packages/theory` · `packages/i18n` | 51 de 51 · 3 de 3 |
| `packages/games` (inclui T3 v2.0: 68 testes com geradores reais em 400 rodadas por nível; T3 1.0, T4 v2.0, variedade, mapa de migração) | 630 de 630 |
| Front, testes de unidade | 202 de 202 |
| API, testes de unidade e de rotas (inclui as 16 rodadas da T3 2.0 gravando objetivo, origem, competências, modalidade e preparatório; simulação de migração da T3 e da T4) | 174 de 174 |
| API, ponta a ponta | 146 de 146 |
| Navegador Chromium Linux, celular 390, celular 360 e computador: todas as telas, incluindo T3 1.0, T4 1.0 e 2.0 e T3 2.0 inteira (as 16 rodadas, todas certas e todas erradas, CT, escolha da T3.6, som que falha na T3.7) | 378 passaram, 12 pulados de propósito (testes de um só aparelho) |

**Compatibilidade:** a T3 1.0 continua a versão ativa e passa em todos os testes antigos; a T4 v2.0 (desligada) e a T4 1.0 também. As mudanças de tela compartilhadas (tecla escolhida em azul, `AnswerGrid` com `locked`, `Staff` com `wide`) só mudam o visual pedido e foram testadas nas telas antigas.

### Depende de validação humana (antes da ativação)

- **Professores (César e Renan) e alunos de 8 a 11 anos:** legibilidade das pautas em 360 px (sobretudo AR e KP), clareza das frases de referência ("O ponto marca…"), entendimento de "Pronto" × toque que já responde (T4), espera de "ouvir até o fim" (1,8 a 3 s), memória em melodias de 5 notas, repetição na AX.
- **Áudio:** calibrar ataque e silêncio entre notas (0,6 s/0,57 s são hipótese), volume, audibilidade até Sol5 em celulares; licença do acervo de piano (já usado na 1.0).
- **Pedagogia:** comparação D11 × piloto, transferência para a T4, retenção após 7/14 dias, recuperação opcional (1/3/7/14) — nada disso está implementado; o relatório separa versão, modalidade e origem, mas não calcula domínio experimental.
- **Migração real:** só com sua autorização, com backup e procedimento de volta (`docs/implementacao-v2/README.md`, item 11).

### Divergências documentais (sem mudar nada agora)

1. **SK grava C02 no O12** e **CP grava C01 no O08**: a matriz v0.7/v0.8 só cita C02 e C01 em O03/O04 e O13/O14. Aprovados pela tabela de 18/12; a matriz precisa ser harmonizada.
2. **AF:** o YAML permite C01; a decisão de 18/12 grava só C08+C02.
3. **AR:** o YAML permite C02; grava C08+C01 (decisão 2 do 3D).
4. **Interação diferente da T4:** "Pronto" na T3.6 × toque que responde na T4.7 (revisão de usabilidade entre etapas).
5. A **matriz v0.9** entrou na `main` durante este bloco (PR #33, T8). Ela não detalha a T3 objetivo por objetivo; as divergências 1 a 3 continuam valendo para a harmonização.
6. O YAML v2.0 continua `implementationCompatible: false` e `status: especificacao-pedagogica-aprovada-validacao-pendente`; não foi alterado. Os YAML ativos (1.0) também não.

### Pendências antes da ativação

1. Validação humana acima.
2. Harmonizar a matriz de competências (divergências 1 a 3).
3. Decidir a ativação (`ACTIVE_CONTENT_VERSION.T3 = '2.0'`), junto com a migração real.
4. Revisão de usabilidade "Pronto" × toque direto entre T3 e T4.
