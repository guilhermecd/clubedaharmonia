# Laboratório musical: especificação

Contexto: Clube da Harmonia. O Laboratório é um lugar livre para o aluno e o professor explorarem teclado, escalas, intervalos e acordes, sem pergunta, sem nota e sem progresso. O protótipo foi aprovado pelo Guilherme em 01/01/2027.

**Estado (01/01/2027):** versão oficial, no repositório desde a entrega 1, já com as decisões tomadas na avaliação do código ([o que mudou](#decisões-da-avaliação-01012027)). O estado de cada entrega fica no `CLAUDE.md`.

- **Protótipo clicável:** https://claude.ai/artifact/387GEWqcMntpt393qgxsj1
- **Código do protótipo:** [prototipo-laboratorio.html](prototipo-laboratorio.html). É a referência das regras e dos textos, **não é código para copiar**: as cores estão soltas e a teoria está escrita dentro da tela.
- **Base conferida:** `main` em `4174081` (30/12/2026).

Antes de começar, leia `CLAUDE.md`, `docs/arquitetura.md` e `docs/metodologia/LABORATORIO-DE-ESCALAS.md`. São cinco entregas, uma por PR, nesta ordem: 1, 2A, 2B, 3 e 4. O fluxo está na seção 5.

**Este documento é a fonte oficial.** Onde ele e o protótipo diferem, vale o documento:

| No protótipo | Vale o documento |
|---|---|
| Cadeados para o aluno da T8 e da T12 | Tudo aberto |
| "3ª inversão" com a 6ª no baixo | "6ª no baixo" |
| "1ª inversão" com a 4ª ou a 2ª no baixo | "4ª no baixo", "2ª no baixo" |
| Ré♭ menor melódica como grafia usual | Grafia menos usual: indica Dó♯ |
| Oitava do acorde por distância até a pauta | Por número de linhas suplementares (entrega 1) |
| Cálculo e textos dentro da tela | `packages/theory` e `packages/i18n` |

---

## 1. O que muda e o que não muda

| Item | Resposta |
|---|---|
| Banco de dados | **Sem migração.** `users.instrument` (`keyboard` ou `guitar`) já existe e hoje nenhuma tela usa |
| Rotas da API | **Nenhuma nova.** Na entrega 4, `PATCH` das configurações (`me/settings`) passa a aceitar `instrument` |
| Rotas do site | **Uma nova:** `/lab/:tab`, para aluno e professor, como `/settings` |
| Publicação | **Uma variável de build**, desligada por padrão e ligada no desenvolvimento e na homologação (entrega 2A) |
| Sons | Entregas 1 a 3: piano que já existe, mais 4 notas agudas. Entrega 4: violão de nylon, 11 notas |
| Progresso, relatórios, Revisão, Desafio | **Nada.** O Laboratório não grava nem conta nada |

**Por que o cálculo fica no navegador:** não há correção nem pontuação. As regras ficam em `packages/theory`, com testes, e a tela só as usa. Registre isso em `docs/arquitetura.md`, porque a regra geral do projeto é calcular na API.

---

## 2. Decisões já tomadas

1. **Tudo aberto para todos os usuários, desde a T1.** As telas "Aluno na T8" e "Aluno na T12" do protótipo, com cadeados, **não serão feitas**. Esta decisão (Guilherme, 01/01/2027) substitui o catálogo por etapa do documento de 18/12/2026.
2. **Abre na aba Teclado.** As outras abas são Escalas, Intervalos e Acordes, nessa ordem.
3. **Graus em romano** embaixo da pauta, acima do nome das notas, só na aba Escalas do Laboratório; **nas teclas, em arábico.** O romano indica só a posição na escala, sem ♭: a 3ª nota da escala menor é III, e não ♭III como na análise harmônica. Escolha do César e do Renan, registrada em 02/01/2027. A regra do projeto (arábico para escalas) continua valendo na trilha.
4. **Dobrado sustenido escrito `×`** no nome da nota (Fá×), porque "Fá♯♯" não cabe embaixo da pauta. Dobrado bemol continua `♭♭`. Vale só no Laboratório.
5. **Notas em Dó-Ré-Mi; cifra em letras.**
6. **Diminuto: duas convenções, as duas corretas.** Na teoria tradicional, a tríade 1 ♭3 ♭5 se chama "tríade diminuta", e muitos livros a cifram como C° ou Cdim. Na música popular brasileira, "Dó diminuto" e C° costumam indicar o acorde de quatro notas, 1 ♭3 ♭5 ♭♭7. O Laboratório usa C° para o de quatro notas e Cm(♭5) para a tríade, e explica isso na tela. **A T12 fica como está.** Não altere os textos dela. Ela diz "Lá diminuto" para a tríade; a diferença é pendência para o César e o Renan.
7. **Limpar** em todas as abas, no mesmo lugar (topo das opções, à direita). Limpa só a aba aberta e fica desabilitado quando não há o que limpar.
8. **Cifra e nomes com funções próprias.** O Laboratório não muda nem usa `formatChordSymbol`, `pitchName` (que perde o sinal dobrado), `arrivalOf` nem `isIntervalClass`, das quais a trilha depende.
9. **Motivo de uma opção indisponível é um código tipado**, nunca uma frase. As palavras ficam em `packages/i18n`.
10. **Produção:** nada abre sozinho. Sem a variável de build, não há cartão, item de menu nem rota.

### Decisões da entrega 2A (01/01/2027)

- **Barra de abas só na 2B:** com uma aba só, não há o que trocar.
- **Teclado limitado a 512px no computador** (64px por tecla), como nas etapas.
- **Em 360px, as teclas brancas têm 40px, sem rolagem lateral.**
- **`/lab` sem aba abre o Teclado.** Sem a variável, `/lab` é um endereço desconhecido, como qualquer `/lab/...`.
- As opções de `Staff` e `PianoKeyboard` que só a 2B e a 3 usam ficam nas peças, com teste, e não aparecem na tela da 2A.

### Decisões da entrega 2B (02/01/2027)

- **Nove teclas brancas em 360px cabem sem rolagem**, com grau e nome com sinal em 16px. A tecla fica com 35,5px, e o nome mais largo das escalas, Sol×, tem 33px. Um teste percorre as 165 escalas de grafia usual e todos os intervalos.
- **Intervalos com 10 teclas brancas ou mais** usam teclas de 44px e rolagem lateral no celular. Com "Uma a uma", o teclado acompanha a nota que soa.
- **Sinais com a mesma largura em todo aparelho:** a Manrope não tem ♯, ♭ nem ♮, e a fonte de cada sistema os desenha com 7 a 16px. As abas Escalas e Intervalos usam uma fonte pequena só com esses sinais, tirados da Bravura (`apps/web/src/assets/fonts`). A trilha não a usa.
- **Bequadro no uníssono aumentado:** saindo de nota com bemol (Ré♭ até Ré), a segunda nota leva ♮, pela mesma regra da aba Teclado (`writtenInOneBar`). São 7 casos, um por nome de nota.
- **Uma função só para os graus** (`degreeText`): romano na pauta, número na tecla.
- **Trocar de aba e voltar mantém a comparação do modo**, com "Voltar para Ré dórico". Qualquer outra escolha na aba desfaz a comparação.
- **T+ST fica uma linha abaixo de T e ST**, porque não cabe entre dois nomes em 360px. O espaço dessa linha fica sempre reservado, para a tela não pular.
- **Os sete botões de nome têm uns 40px de largura em 360px** (48px de altura): sete botões de 48px não cabem na linha.

### Computador em 1280×800 (02/01/2027)

Vale a partir de 1024px de largura; celular e tablet em pé não mudam.

- **Os botões de ouvir ficam na linha das abas**, à direita, sobre a coluna das opções, com aparência de botão. As abas ficam sobre a coluna do resultado.
- **Em 1280×800, título, abas, resultado, pauta, teclado e botões de ouvir aparecem sem rolar**, nas abas que já existem, para aluno e professor. Um teste confere, inclusive na 15ª e nos modos.
- **Para caber:** teclado com 160px de altura e pauta das escalas com até 460px de largura. Os modos ficam em 4 colunas, e a explicação, com "Comparar com Dó maior", vem antes de "Mostrar os nomes nas teclas".
- **A ordem de foco segue a da tela:** no computador, abas, ouvir, teclado e opções; no celular, abas, teclado, ouvir e opções.

### Decisões da avaliação (01/01/2027)

O que foi acrescentado ou corrigido nesta especificação antes da entrega 1:

- harmônica e melódica seguem sempre a menor natural;
- quatro regras que só estavam no protótipo: cifra dos suspensos sem 7ª, `add` só na primeira tensão, oitava do acorde, 4ª inversão também com ♭9 e ♯9;
- intervalo que exige três sinais fica indisponível;
- três diferenças de cifra em relação a `formatChordSymbol`, e não uma;
- entrega 2 dividida em 2A e 2B, com a trava de produção na 2A;
- romano na pauta e arábico nas teclas; teclas como exceção aos 48px; largura das abas; duas notas na mesma tecla; espaço da pauta por opção nova;
- violão com tipo só do áudio, fora do contrato das perguntas.

---

## 3. Organização do código

Valem os princípios de `CLAUDE.md` e de `docs/arquitetura.md` (SOLID, DRY, KISS, YAGNI, Atomic Design). Aqui fica só o que é específico do Laboratório.

| Responsabilidade | Onde | Não faz |
|---|---|---|
| Regras musicais: notas, graus, combinações, cifra, inversão, escala equivalente | `packages/theory` | não devolve frase em português |
| Estado da exploração: o que está escolhido em cada aba | `apps/web/src/lab/`, em funções puras | não conhece som nem desenho |
| Apresentação | uma tela por aba em `apps/web/src/lab/`; peças comuns em `components/` | não calcula música |
| Textos e nomes por extenso | `packages/i18n`, com a montagem das frases em `game-text/` | |
| Som | `apps/web/src/audio/` que já existe | nenhum player novo |

- **Uma tela por aba**, com a moldura comum (resultado, teclado, botões de ouvir, Limpar) escrita uma vez só. Nenhum arquivo único com as quatro abas, como no protótipo.
- **Listas viram dados:** escalas, bases, tensões, intervalos e prontos são tabelas tipadas. Escala ou acorde novo é uma linha na tabela, sem `if` novo na tela.
- **Tipagem rigorosa:** sem `any` nem conversão forçada. Use uniões discriminadas para o estado, de modo que uma combinação indisponível não possa ser representada depois de normalizada.
- **Antes de criar um tipo ou componente, procure o que existe.** O plano de cada entrega traz a lista do que será reaproveitado, ampliado e criado, com o motivo de cada criação.
- **Nenhuma biblioteca nova.**
- **Não prepare o que não foi pedido:** nada de interface genérica para instrumento, braço de violão ou gravação.
- Mudança em `Staff`, `PianoKeyboard` ou `audio/` é só por opção nova com o comportamento atual como padrão. As etapas T1 a T12 continuam iguais.

---

## 4. Áudio e testes, em todas as entregas

**Áudio:** siga a seção 3 de `docs/arquitetura.md` (PR #95). Todo som passa por `playSound`, `playKey` ou `playTap`, e a tela usa `useSoundLifecycle`.

| O que testar | Como |
|---|---|
| Alturas enviadas ao player | contra referência independente: tabelas escritas à mão e `tonal`, que já está em `packages/theory`. Nunca contra o próprio código que monta o som |
| Mudança rápida de opção, troca de aba, tocar de novo, sair durante o carregamento | nada do som anterior continua, e nada que carregava começa depois |
| Limites | nota mais grave e mais aguda de cada aba, acidentes dobrados, acorde de 8 notas, cada baixo possível |
| Baixo | em toda combinação disponível, a nota escolhida é **a mais grave de todas as que soam** |
| Nenhum registro | usar as quatro abas não cria sessão, progresso, pontuação, revisão nem evidência |
| Tela | 360×800, 390×844 e 1280×800, claro e escuro, sem rolagem horizontal da página |
| Acessibilidade | tudo por teclado, nome acessível em cada botão (o `×` é lido "dobrado sustenido"), opção marcada não só pela cor |
| Recursos | abrir o Laboratório não baixa som de violão para quem usa Piano; depois de 50 reproduções, nenhum som ou temporizador fica vivo |

---

## 5. Fluxo de trabalho

**Antes de cada entrega:** sincronize a `main` com a `origin/main`, confirme que o PR anterior foi integrado e mostre o plano.

**Em cada PR:**
- código, testes e documentação juntos, com o CI verde;
- autoavaliação crítica na descrição: qualidade, duplicações, regressões, aderência à arquitetura, decisões que você tomou sozinho, limitações e pendências;
- fotos das telas anexadas ao PR, fora do git.

**Não faça** merge, deploy manual, migração nem autorização para produção.

**Documentação,** seguindo a política do `CLAUDE.md` (um lugar para cada informação):
- **Entrega 1:** este documento entra como `docs/laboratorio/ESPECIFICACAO.md`, com link em `docs/README.md`. Atualize `LABORATORIO-DE-ESCALAS.md`: ele passa a apontar para a especificação e registra que três pontos foram substituídos em 01/01/2027: catálogo por etapa, lista reduzida de tônicas e adiamento dos acidentes dobrados. Preserve o resto, como as ideias da T7, da T8 e da T9. Registre a decisão no registro geral, com a liberação gradual das fichas da T9 e da T12, também substituída. O conteúdo das fichas não muda.
- **Todas:** uma seção curta em `docs/arquitetura.md` com os módulos e as responsabilidades, e o estado da entrega no `CLAUDE.md`.
- **Entrega 4:** retire o protótipo do repositório. Ele fica no histórico do Git.

---

## Entrega 1. Regras em `packages/theory`

Nada de tela. Reaproveite `scales.ts` (já tem os 7 modos), `minor-scale.ts`, `written-interval.ts`, `intervals.ts` e `staff.ts`.

### Falta hoje

| Assunto | O que existe | O que falta |
|---|---|---|
| Acordes | 14 tipos em `CHORD_TYPES` | acorde por partes: base + 6ª ou 7ª + tensões + baixo |
| Cifra | sufixos dos 14 tipos | cifra com tensões e baixo |
| Nome do acorde | só tríades | as partes do nome de qualquer acorde montado; as palavras ficam no `i18n` |
| Intervalos | 1ª a 8ª | compostos, da 9ª à 15ª, sem alterar `SIMPLE_CLASSES` (a T10 depende dela) |
| Escalas | grafia certa | saber se a grafia é menos usual e, se for, qual a equivalente |

### Acordes: o que pode combinar
- **Bases:** maior, menor, diminuta (1 ♭3 ♭5), aumentada (1 3 ♯5), 4ª suspensa (1 4 5), 2ª suspensa (1 2 5).
- **Uma só entre:** 6, 7, 7M. O ♭♭7 só existe no acorde diminuto.
- **Tensões:** ♭9, 9, ♯9, 11, ♯11, ♭13, 13.

**As restrições abaixo são escolhas do Laboratório V1, não proibições da teoria.** Elas evitam nota repetida, ou com o mesmo som de outra, para quem está começando. Algumas aparecem em cifras de verdade, como Cm6(♭5), que tem o mesmo som de C°. Escreva isso no comentário da tabela e nunca diga ao aluno que a combinação é "errada".

| Indisponível na V1 | Motivo |
|---|---|
| 6 com base diminuta | soa como o ♭♭7 |
| 9 com 2ª suspensa | mesma nota |
| ♯9 com base menor ou diminuta | soa como a ♭3 |
| 11 com 4ª suspensa | mesma nota |
| ♯11 com base diminuta | soa como a ♭5 |
| ♭13 com base aumentada | soa como a ♯5 |
| 13 com 6 ou com ♭♭7 | mesma nota, ou mesmo som |

- Uma tensão natural e as alteradas dela se substituem (11 tira ♯11). Exceção: ♭9 e ♯9 podem ficar juntas.
- Nota que exigiria três sustenidos ou três bemóis: também fica indisponível na V1.
- Quando a escolha nova não combina com a anterior, vale a ordem: base, depois 6ª ou 7ª, depois tensões. Escolher a 6 tira a 13.

### Cifra e nome

| Montado em Dó | Cifra | Nome |
|---|---|---|
| maior | C | Dó maior |
| menor | Cm | Dó menor |
| base diminuta | Cm(♭5) | Dó menor com 5ª diminuta |
| base diminuta + 7 | Cm7(♭5) | Dó meio-diminuto |
| base diminuta + ♭♭7 | C° | Dó diminuto |
| aumentada | C(♯5) | Dó com 5ª aumentada |
| 4ª suspensa + 7 | C7(4) | Dó com 4ª e 7ª |
| maior + 7M | C7M | Dó com 7ª maior |
| menor + 7M | Cm(7M) | Dó menor com 7ª maior |
| maior + 9, sem 7ª | C(add9) | Dó com 9ª |
| maior + 7 + ♭9 + ♭13 | C7(♭9,♭13) | Dó com 7ª, 9ª menor e 13ª menor |
| maior + 7M + 9, baixo na 3ª | C7M(9)/E | Dó com 7ª maior e 9ª |
| 4ª suspensa, sem 7ª | C4 | Dó com 4ª |
| 2ª suspensa, sem 7ª | C2 | Dó com 2ª |
| maior + 9 + 13, sem 7ª | C(add9,13) | Dó com 9ª e 13ª |
| maior + 6 + 9 | C6(9) | Dó com 6ª e 9ª |

O `add` aparece só na primeira tensão, e só quando não há 6ª nem 7ª.

**Não mude `formatChordSymbol`**, que é dos jogos. A função do Laboratório é outra, e as duas diferem em três cifras:

| Acorde em Dó | `formatChordSymbol` | Laboratório |
|---|---|---|
| tríade diminuta | C° | Cm(♭5), como na T12 |
| tríade aumentada | C+ | C(♯5), como na T12 |
| diminuto, de quatro notas | C°7 | C° |

### Baixo e inversão
- O baixo é sempre uma nota do acorde e **é a nota mais grave de todas as que soam**.
- As notas da primeira oitava giram com a inversão; as tensões ficam em cima. Uma tensão no baixo desce para baixo da fundamental.
- **Oitava:** a que usa menos linhas suplementares na clave de sol, entre a original (fundamental em Dó4 a Si4), a de baixo e a de cima. A linha do Dó4 não conta; sem isso, a própria tríade de Dó iria para Dó5. No empate, fica a oitava original; se ela não estiver entre as empatadas, a de baixo (caso que não acontece em nenhum acorde da V1). Com essa regra, os acordes vão de Si2 a Sol6.
- **Número de inversão só quando não há dúvida.** Nos outros casos, diga qual componente está no baixo.

| No baixo | Como aparece |
|---|---|
| fundamental | fundamental |
| 3ª | 1ª inversão |
| 5ª | 2ª inversão |
| 7ª | 3ª inversão |
| 9ª, ♭9 ou ♯9, com 7ª no acorde | 4ª inversão (9ª no baixo) |
| 6ª | 6ª no baixo |
| 4ª ou 2ª, nos suspensos | 4ª no baixo, 2ª no baixo |
| outra tensão, ou 9ª sem 7ª (a 6ª não conta como 7ª) | 9ª no baixo, 11ª no baixo, 13ª no baixo |

A 6ª fica sem número porque C6/A tem as mesmas notas de Am7 na posição fundamental.

### Grafia das escalas
Escala com acidente dobrado **não é errada**. O código e os textos usam "grafia menos usual".

- Maior, menor natural e modos: menos usual quando alguma nota tem acidente dobrado.
- Menor harmônica e melódica: **seguem sempre a menor natural** da mesma tônica. Assim, Sol♯, Ré♯ e Lá♯ menor harmônica são usuais, como na prática, e Ré♭ menor melódica é menos usual: subindo não tem dobrado, mas descendo tem Si♭♭. Ela indica Dó♯.
- A de grafia menos usual devolve as notas dobradas (na melódica, também as da descida) e a tônica equivalente: Ré♯ maior → Mi♭ maior.
- Modo devolve os graus característicos e a escala maior com as mesmas notas: Ré dórico → 6º grau, Dó maior.

| Modo | Graus característicos |
|---|---|
| Dórico | 6 |
| Frígio | 2 |
| Lídio | 4 |
| Mixolídio | 7 |
| Lócrio | 2 e 5 |
| Jônio e eólio | nenhum |

### Intervalos
- Os 42 vão da 1ª à 15ª, sempre para cima. O que exige três sinais na nota de chegada fica indisponível: são 33 dos 882 casos.
- `written-interval.ts`, da T10, não muda. As 26 classes de `SIMPLE_CLASSES` têm os mesmos semitons nas duas tabelas, com teste.

### Testes
- Todas as combinações válidas nas 21 fundamentais: grafia e quantidade de semitons.
- **Cifra canônica e determinística:** a mesma estrutura selecionada dá sempre a mesma cifra. Estruturas diferentes podem ter as mesmas notas, como C6 e Am7, e isso está certo.
- O baixo escolhido é a nota mais grave em todas as combinações.
- Os 14 tipos de `CHORD_TYPES` com as mesmas notas nas duas formas.
- Os 7 modos em todas as tônicas usuais, com as mesmas notas da escala maior indicada.
- Os 42 intervalos nas 21 notas de partida.
- As escalas subindo e descendo, com a menor melódica descendo como a natural.
- A oitava do acorde, incluindo o empate.
- As tabelas acima, linha por linha.

---

## Entrega 2. Tela, Teclado, Escalas e Intervalos

São dois PRs:
- **2A:** rota e moldura, trava de produção, aba Teclado, ampliações de `Staff` e `PianoKeyboard` e as 4 notas agudas do piano.
- **2B:** barra de abas, Escalas e Intervalos.

**Trava de produção (2A):** variável de build do site, desligada por padrão e ligada no desenvolvimento e na homologação. É a `VITE_LAB_ENABLED`, e só o valor `true` liga. Onde ela é definida: [`docs/arquitetura.md`](../arquitetura.md), seção 2.

### Onde fica
- Rota `/lab/:tab`, com `keyboard`, `scales`, `intervals` e `chords`. Aba desconhecida leva a `keyboard`. Só aparecem as abas já entregues; a de Acordes vem na entrega 3. `/lab` abre o Teclado. A barra de abas entrou na 2B.
- **Aluno:** cartão "Laboratório musical" no Início, em "Outros caminhos", com `PathCard`.
- **Professor:** item "Laboratório" no menu (`teacher-nav.ts`), útil para projetar na aula.
- Trocar de aba não apaga o que foi montado nas outras. Recarregar a página pode apagar: não grave nada.

### Peças
- **Use as que existem:** `PianoKeyboard` (com a rolagem dele), `Staff`, `SegmentedControl`, `playSound`, `useSoundLifecycle`.
- **Amplie, sem quebrar as etapas:**
  - `Staff`: 8 notas em linha, com grau e nome embaixo, e acordes de até 8 notas juntas;
  - `Staff`, por opção nova: espaço para mais linhas suplementares (Dó7 pede 5; hoje cabem 2);
  - `PianoKeyboard`: número do grau na tecla e contorno na nota característica.
- **Abas:** largura conforme o texto, legíveis em 360px, sem diminuir a letra. É a opção `fitText` do `SegmentedControl`.
- **Novas:** seletor de nota (7 nomes + ♯ ♮ ♭) e botão de opção com segunda linha.
- Sair da aba ou da tela para o som na hora.

### Teclado
Marca até 6 teclas. Opções: teclas pretas com ♯ ou ♭; "Comece de um jeito" (Juntinhas, Um acorde, Espalhadas); ouvir juntas ou uma a uma.

- Teclado de Dó4 a Dó5. A 7ª tecla só toca.
- **Bequadro na pauta:** com Ré♭ e Ré marcados, o Ré leva ♮, porque o sinal vale até o fim do compasso.
- Com mais de três notas juntas, cada uma soa mais baixo, para o conjunto não distorcer.
- Tecla preta não mostra nome: em 360px ela tem uns 23px, e "Dó♯" em 16px não cabe. O nome aparece na pauta e para leitor de tela.

### Escalas
- **Maior e menores** (4) e **Modos gregos** (7).
- Tons e semitons entre as notas: T, ST e T+ST.
- A menor melódica desce como a natural.
- Grafia menos usual: o botão fica com aparência apagada, mas **responde ao toque**, explica o motivo e oferece "Ver Mi♭ maior". Não use `disabled`.
- Modo: texto com a nota característica e botão "Comparar com Dó maior", que depois vira "Voltar para Ré dórico".

### Intervalos
- Três grupos: **Principais** (14), **Aum. e dim.** (15) e **Compostos** (15). A 4A e a 5d aparecem nos dois primeiros.
- **Cada botão mostra a nota de chegada embaixo** e muda com a nota de partida.
- **Duas notas na mesma tecla** (uníssono e 2ª diminuta): a tecla mostra os dois números, e a pauta e o texto mostram os dois nomes.
- Tocar no intervalo não toca o som; quem toca são os botões de ouvir.

### Sons
O piano do app vai até Dó6, e uma 15ª pode chegar a Dó7. Ré♯6, Fá♯6, Lá6 e Dó7 do Salamander entraram na 2A **só para o Laboratório**, pela opção `highPiano` de `playSound` e `playTap`. A trilha continua com o piano até Dó6: teclados da T9 à T11 chegam a Mi6, e com os arquivos novos essas teclas mudariam de timbre. A opção só liga no som que passa de Dó6.

---

## Entrega 3. Acordes

Quatro passos: **Base**, **Tensões**, **Baixo** e **Prontos**.

- **Base:** Maior, Menor, Tríade diminuta, Aumentado, Diminuto, Meio-diminuto, 4ª suspensa, 2ª suspensa.
- **Tensões:** 6, 7, 7M e as sete tensões, mais "Tirar".
- **Baixo:** cada nota do acorde com o que ela faz ("Mi, 1ª inversão"), conforme a tabela da entrega 1.
- **Prontos:** C7M, C7, Cm7, Cm7(♭5), C°, C6, C7(4), C7M(9), C7(♭9,♭13), na fundamental escolhida.
- **Número em cada passo** com a quantidade marcada. O Baixo só conta fora da fundamental; Prontos não tem número.
- Opção que não combina fica desabilitada.
- Os textos de explicação estão no protótipo (`hintOf`). Leve para `packages/i18n`.
- **Ouvir no celular os acordes com baixo perto de Si2** antes de abrir o PR: o alto-falante pequeno pode não reproduzir bem essa região.
- **Graus longos na tecla preta** (♯11, ♭13): conferir em 360px, onde ela tem uns 23px.

---

## Entrega 4. Som de violão

**A escolha fica em Configurações e é salva no banco, por usuário** (decisão do Guilherme, 01/01/2027).

- Em `SettingsForm`, um campo novo: **"Instrumento do Laboratório"**, com **Piano** e **Violão**. Vale para aluno e professor.
- O nome diz "do Laboratório" porque a escolha **não muda o som da trilha**: lá, cada atividade tem o som definido na ficha.
- Salve em `users.instrument`, que já existe: `keyboard` é Piano, `guitar` é Violão, vazio vale Piano. **Sem migração.**
- Inclua `instrument` no `UpdateSettingsDto`, com Swagger, cliente gerado e teste de ponta a ponta. Cada usuário só altera o próprio.
- Siga o mesmo caminho de Aparência e Som: salvo na conta e no `localStorage`, e acompanha o usuário em outro aparelho.
- Vale para as quatro abas do Laboratório.

### Sons

- **Arquivos:** pasta `samples/guitar-nylon` de `nbrosowsky/tonejs-instruments` (CC-BY 3.0, autor já creditado no app). 11 notas: B2, D3, F♯3, A3, C♯4, E4, G♯4, B4, D5, F♯5, A5.
- **Não troque a pasta `guitar/`**, usada na T1.6: aquele som já foi aprovado.
- **Tipo só do áudio:** o violão de nylon não entra em `INSTRUMENTS` (`packages/games`), que faz parte do contrato das perguntas e da API.
- Mesmo tratamento dos outros: mono, curto, volume igualado ao piano. Atualize `CREDITS.md` e a tela de créditos.
- **Carregue só quando o aluno escolher Violão.**
- **Muda só o timbre.** A tecla de Dó4 toca Dó4 nos dois instrumentos, e o som bate com o teclado e a pauta da tela. A oitava de transposição do violão fica para quando existir o braço.
- O Laboratório vai de Si2 a Dó7, e o violão de nylon real chega perto de Si5. Acima disso o som é esticado e pode ficar artificial. **Não resolva por conta própria:** mande o áudio e o Guilherme decide.
- `playTap` hoje toca só piano: receba o instrumento por parâmetro, com piano como padrão.

**Antes do PR, envie 3 áudios para o Guilherme ouvir:** escala de Dó maior, acorde C7M e o intervalo de 15ª a partir de Si4.

---

## Depois (não implementar agora)

Cada item precisa de protótipo aprovado antes.

1. **Braço do violão no lugar do teclado**, em Teclado, Escalas e Intervalos. Dá para calcular: afinação mais casa, com a oitava de transposição do violão. A dificuldade é de tela, porque a mesma nota aparece em várias cordas.
2. **Acordes no braço, com posições tocáveis.** Não sai da conta: o empilhamento do teclado muitas vezes não cabe na mão. Precisa de uma base de posições revisada, começando pelos acordes mais usados, com aviso quando não houver posição.
3. **Outros sons** (flauta e violino). Servem para escala e intervalo nota a nota, não para acordes.
4. **Salvar o que montou** ou mandar para a turma. Aí sim precisa de tabela nova e rotas.
5. **Criar melodias** de até 12 notas, previsto nos laboratórios da T8 e da T9.

---

## Critérios para aceitar cada entrega
- `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test` e `pnpm test:e2e` passando.
- Nenhum texto do aluno abaixo de 16px e área de toque de 48px ou mais. As teclas do piano são a única exceção (em 360px, as brancas têm 40px e as pretas, menos).
- Textos em `packages/i18n`; cores pelos nomes de `cores.css`.
- Nenhuma etapa da trilha alterada.
- As verificações da seção 4 que se aplicam à entrega.
- A partir da 2A, o Laboratório abre na homologação. Abrir em produção é decisão expressa do Guilherme.
