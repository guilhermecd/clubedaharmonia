# Trilha: o que ficou diferente do pedido

Pedido: `docs/prompt_claude_code_trilha.md` (fora do git), fichas em `docs/trilha/` e telas do canvas
(`Main`, `Trilha`, `Etapa-T2`, `Cartao-T2-3`, `Resultado-passou`, `Resultado-quase`, `Etapa-liberada`).

## Parte A: motor da trilha e telas do aluno

Fotos em `docs/telas/trilha-*.png` (celular 390×844, mais `trilha-etapa-T2-360.png` em 360×800 e
`trilha-mapa-computador.png` em 1280×800). Tiradas com a turma "Relatório de demonstração"
(`pnpm seed:demo` em `apps/api`), jogando de verdade pela API:

| Foto | Aluno | O que mostra |
|---|---|---|
| `trilha-inicio` | Lia | início com o card da Trilha (T2, parte 3 de 8) |
| `trilha-mapa`, `trilha-mapa-computador` | Lia | T1 concluída, T2 atual, T3 fechada, T4 a T12 em breve |
| `trilha-etapa-T2`, `trilha-etapa-T2-360` | Lia | partes feitas, a atual no nível 2 de 3, as fechadas |
| `trilha-cartao-T2-3` | Lia | cartão de exemplo antes da parte |
| `trilha-etapa-T3-aberta-pelo-professor` | Gui | T3 aberta à mão pelo professor |
| `trilha-rodada-T3` | Gui | a rodada da trilha, na mesma casca do Relâmpago |
| `trilha-resultado-passou` | Gui | 9 de 10 no último nível: "Mais uma rodada boa!" |
| `trilha-resultado-quase` | Duda | 6 de 10: "Quase lá!", fica no nível |
| `trilha-etapa-liberada` | Duda | segunda rodada boa: "Você terminou a T3!" |
| `trilha-mapa-T3-concluida` | Duda | o mapa depois de concluir a T3 |

Nenhuma tela rola de lado; o console do navegador ficou sem erros.

### Diferenças

1. **Só a T3.1 dá para jogar.** As partes da T1 e da T2 usam Ache no instrumento e Ouça e responda,
   que chegam nas partes B e C. Elas aparecem na etapa com "Este jogo ainda está sendo feito." e sem
   botão. A T3.1 (ler a nota na clave de sol, 1 nível) é provisória, até a ficha da T3 ser escrita.
2. **T1.1 e T1.6 ficam fora até a parte C** (`assetsReady: false`): dependem dos sons baixados. Por
   isso um aluno novo começa na **T1.2**, e a T1 conta 5 partes, não 7.
3. **O início do aluno mostra só o card da Trilha.** Saíram a lista de turmas e o botão provisório
   "Jogar Relâmpago" da tela do aluno. Os outros 3 cards (Treino livre, Desafio do dia, Revisão)
   chegam na parte D. O botão provisório continua só no painel do professor.
4. **Cartões de exemplo sem a figura.** O texto vem da ficha (T1.2, T2.2, T2.6) ou do canvas (T2.3),
   mas o teclado e o botão "Ouvir exemplo" chegam com os jogos das partes B e C. Parte sem texto de
   cartão começa direto, como combinado. O cartão aparece na primeira vez; depois, só pelo botão
   "Ver o exemplo" no "Quase lá!".
5. **"Esse erro vai para a sua Revisão" não aparece** (parte D, como combinado). Também ficam de fora a
   barra de baixo (Minha turma, Ajustes) e os "4 dias seguidos".
6. **Etiquetas com 16px**, não os 14px do canvas (regra do texto do aluno).
7. **Parte concluída não reabre pela tela da etapa.** Rejogar fica para o Treino livre (parte D).
8. **Etapa liberada sem as duas linhas do canvas:** "7 notas que você já sabe" (não há de onde tirar
   esse número em toda etapa) e a frase do professor. Quando a etapa seguinte ainda não tem ficha
   (T4 em diante), a tela diz "A T4 chega em breve." e só oferece "Voltar ao início".
9. **Etapa aberta pelo professor não muda a "posição atual".** A Duda tem a T3 aberta à mão, mas o card
   do início continua na T1, onde ela está na trilha; a T3 aparece aberta no mapa com "aberta pelo
   professor". Se preferir que o card vá para a etapa aberta à mão mais recente, é uma linha na API.
10. **Professor abre a etapa para quem está na turma agora.** Quem entrar depois começa na T1; para ele,
    o professor abre de novo. O botão para isso vem na parte E (a rota já existe:
    `POST /classrooms/{id}/trail/unlock`).
11. **Crédito do piano** também no fim da rodada da trilha e na tela de etapa concluída.

### Técnico, para saber

- `stage_progress` virou uma linha por aluno, turma e parte. A migração apagou `stars` e `best_score`
  (nunca usadas; a tabela estava vazia).
- `game_sessions` guarda `substage` e `level`. A API escolhe o nível; o aparelho só diz a parte.
- No modo de desenvolvimento, o React abria cada rodada duas vezes e gravava uma partida abandonada a
  mais. Corrigido no `useRound`: a rodada abre uma vez só.
- Antes da parte A, a arrumação combinada: átomos `Card` (sem espaçamento), `Heading` e `IconButton`;
  o hook `useRound`, que as rodadas dos próximos jogos vão usar; services de `health` e `users`.

### Depois da revisão da parte A (`docs/revisao-trilha-A.md`)

Os 4 pontos foram corrigidos e as fotos `trilha-*.png` da parte A continuam valendo, com estes ajustes:

1. **Botão secundário de contorno** (fundo branco, borda azul de 2px, texto azul), novo variante
   `secondary` do átomo `Button`. Vale para "Voltar à etapa", "Ver o exemplo" e o "Voltar ao início" do
   fim de rodada provisório. Na etapa concluída, quando "Voltar ao início" é o único botão, ele é laranja.
2. **Etapa concluída sem a fila de 10 marcas.** Fica só "2 rodadas na T3".
3. **"Mais uma rodada"** quando ainda falta rodada boa no último nível. "Jogar de novo" ficou só no
   "Quase lá!".
4. **Card da Trilha:** "T2 · Notas no teclado" embaixo do título, sem "etapa 2 de 12".
5. **Item 9:** o card do início leva à etapa aberta à mão pelo professor mais recente que ainda não foi
   concluída; sem ela, à posição normal. A tarefa ativa entra antes, na parte E. Teste na API.

## Parte B: Ache no instrumento e Relâmpago sem pauta (T2)

A T2 funciona inteira, menos a T2.7 (Ouça e responda, parte C). Fotos em `docs/telas/trilha-B-*.png`,
tiradas jogando de verdade pela API (celular 390×844, mais 360×800 e 1280×800 no teclado de 2 oitavas):

| Foto | O que mostra |
|---|---|
| `trilha-B-T2-1-grupo`, `-acerto` | T2.1: grupo de pretas; no acerto o grupo inteiro acende |
| `trilha-B-T2-2-todos-os-dos`, `-um-toque`, `-parcial` | T2.2 nível 3: 2 oitavas, "Falta 1 tecla", ~ com um Dó só |
| `trilha-B-T2-3-pergunta`, `-acerto`, `-erro`, `-computador` | T2.3 nível 2 com nomes nas teclas; erro numa tecla preta |
| `trilha-B-T2-4-tecla-acesa`, `-acerto` | T2.4: tecla acesa e 4 nomes vizinhos |
| `trilha-B-T2-5-texto`, `-erro` | T2.5: só texto; no erro, o teclado mostra as duas notas |
| `trilha-B-T2-6-duas-oitavas-390`, `-360`, `-computador`, `-acerto-390` | T2.6: o teclado de 2 oitavas pedido na revisão |

Nenhuma tela rola de lado (só o teclado de 2 oitavas, por dentro, no celular); o console ficou sem erros.

### Para você decidir

1. **Duas oitavas no celular: o teclado rola na horizontal.** As teclas brancas ficam com 44px (o token
   `tecla-piano`), a tecla acesa aparece no meio e, embaixo, "Arraste o teclado para os lados.". No
   computador as 14 teclas cabem sem rolar. Fotos `trilha-B-T2-6-duas-oitavas-390.png` e `-360.png`. Na
   T2.2 nível 3 ("todos os Dós") não há tecla acesa: o teclado começa da esquerda e um dos Dós pode estar
   fora da tela até o aluno arrastar. Isso faz parte do exercício ou atrapalha?
2. **Tecla preta numa pergunta de nota é erro**, com a frase da ficha, como o prompt pede. A ficha
   ("O que precisa existir no código") sugeria deixar as pretas sem toque nas partes de nome. Segui o
   prompt.
3. **O nome da nota na pergunta não está em laranja escuro** ("Toque o **Sol**", #A65605 no canvas): não
   há cor por função para isso em `cores.css`. Se quiser, crio `--cor-destaque-texto` no `paleta.py`.

### Diferenças

4. **T2.5 no erro:** a ficha pede a roda das 7 notas e o teclado por 2 segundos. Ficou o teclado (uma
   oitava e o Dó de cima, com nomes), com a nota dada acesa e a resposta com ✓, enquanto o painel de
   retorno estiver aberto. A roda ficou de fora. Aparece também no acerto.
5. **T2.4 não toca a tecla sozinha** quando a pergunta aparece (o navegador bloqueia som antes de um
   toque, e na 1ª pergunta ainda não houve toque). O som vem no "Ouvir" do retorno, e toda tecla tocada
   soa.
6. **"Toque todos os Dós":** a resposta vai no 2º toque, sem botão "Pronto". ✓ com os dois, ~ com um, ✗
   com nenhum. O teclado de 2 oitavas começa numa tecla diferente a cada pergunta (de Dó3 a Si3), para o
   aluno procurar os grupos e não decorar posições; sempre há 2 Dós.
7. **T2.1 nível 2 também pede "à direita"** do grupo (Mi e Si), além de "à esquerda" (Dó e Fá). O nome
   da tecla não aparece, porque só vem na T2.2.
8. **T2.2 nível 1 pede sempre o Dó** (é o assunto da parte), então "a mesma nota no máximo 2 vezes" não
   vale ali. Na revisão (T2.8), o Dó nunca vem 3 vezes seguidas.
9. **T2.8 mistura T2.2 a T2.5**, sem a T2.7 até a parte C. Nível 1 usa os níveis 1 e 2 de cada parte;
   nível 2, os últimos.
10. **Etiqueta da rodada sem o nível** ("Trilha · T2 · Toque a nota", o canvas tem "· nível 2"). O nível
    aparece na tela da etapa e no resultado.
11. **Som das teclas graves:** as gravações do piano vão de Dó4 a Fá♯5. As teclas de Dó3 a Si3 (T2.2) são
    esticadas a partir do Dó4 e soam um pouco artificiais. Proposta: na parte C, junto com os sons novos,
    guardar também Dó3 e Fá♯3 do Salamander.
12. **Lista de erros no resultado,** para o teclado: "Era o grupo de 2. Você respondeu o grupo de 3.",
    "Era Mi. Você respondeu uma tecla preta.", "Era Dó. Você respondeu só um Dó."
13. **Relatório do professor:** "Onde a turma trava" continua só com as notas lidas na pauta (T3). As
    respostas da T2 contam nos acertos.

### Técnico, para saber

- `packages/theory`: lista circular Dó…Si (`nextLetter`, `previousLetter`) e o teclado como mapa de
  teclas (`keyboard`, grupos de pretas). Conferidos contra o Tonal.js, só nos testes.
- `packages/games`: cada parte da T2 sorteia pela semente (`drawTrailRound(parte, nível, semente)`) e
  `gradeAnswer` corrige. A API manda a pergunta sem a resposta e corrige cada toque; a resposta do
  teclado são as teclas tocadas (números MIDI, só como lugar no instrumento).
- `POST /games/sessions/{id}/answers` aceita `keys` (teclado) ou `optionIndex` (opções) e devolve
  `result` (`correct`, `partial`, `wrong`) e `correctKeys`. A resposta com formato errado dá 400.
- Front: molécula `PianoKeyboard` e a rodada `TrailRound`, que mistura pauta, tecla acesa, texto e
  teclado na mesma casca (a T2.8 usa as duas formas na mesma rodada).

### Depois da revisão da parte B (`docs/revisao-trilha-B.md`)

1. **No retorno, o teclado encolhe para caber inteiro** (as 14 teclas, sem rolar), com as duas teclas
   marcadas: `trilha-B-T2-6-acerto-390.png`. Durante a pergunta, continua com 44px e rolagem.
2. **"Todos os Dós" em 1 oitava e o Dó de cima** (8 teclas brancas, de Dó4 a Dó5), em todo tamanho de
   tela. O início deslocado ficou só no nível 2. A ficha já estava atualizada.
3. **O Dó que faltou aparece** no retorno parcial, com contorno verde e ✓ pequeno:
   `trilha-B-T2-2-parcial.png`.
4. **A T2.4 toca a tecla acesa sozinha** quando a pergunta aparece, a partir do primeiro toque na
   página (na prática, da 2ª pergunta).
5. **Nome da nota pedida em laranja escuro:** cor nova `--cor-destaque-texto` (#A65605, 5,3:1 no branco;
   no tema escuro, o laranja 300, 8,8:1), criada no `paleta.py`. Usada em "Toque o **Lá**", "Toque todos
   os **Dós**" e "Toque outro **Dó**": `trilha-B-T2-3-pergunta.png`.

## Parte C: Ouça e responda e sons

Fotos em `docs/telas/trilha-C-*.png` (390×844; T1.7 também em 360×800 e T1.2 em 1280×800), tiradas jogando pela API. Nenhuma tela rola de lado e o console não mostrou erros. Turma de teste: código no `seed:demo`, aluno Caio com a T1.2, T1.3, T1.7 e T2.7 abertas.

**O que entrou:**
- Ouça e responda em T1.1 a T1.7 e T2.7 (e nas perguntas de ouvido da T2.8). Os sons tocam sozinhos uma vez, com meio segundo entre eles, e cada um toca de novo no botão "Som 1 / Som 2 / Som 3" (ou no botão redondo quando é um som só).
- Respostas em texto, em figura + nome (instrumentos, T1.6) e em desenho de linha (T1.3, nível 4).
- Teste de volume ("Você está ouvindo?") antes da primeira rodada com som no aparelho; "Não ouvi" sugere aumentar o volume ou usar fone.
- T2.7: melodias por grau conjunto, de 3 a 5 notas, só teclas brancas, entre Dó4 e Dó5. No erro, aparece o teclado e a melodia toca de novo com as teclas acendendo.
- Cartão da T1.2 com dois botões de exemplo: "Grave" (Sol3) e "Agudo" (Dó6).
- Sons novos em `apps/web/public/audio/` (~1,5 MB): piano de Dó3 a Dó6, flauta, violino, violão, xilofone, voz e 7 barulhos, todos curtos, mono e no mesmo volume do piano. Créditos no README, em `apps/web/public/audio/CREDITS.md` (com o aviso MIT da voz) e no app (início e fim de rodada).
- T1.1 ligada (`assetsReady: true`).

**Diferenças e decisões:**
1. **T1.6 continua desligada.** Os 3 exemplos de voz estão em `docs/telas/T1-6-voz-3-exemplos.mp3` (9 s). Se a voz for aprovada, basta trocar `assetsReady` para `true` em `packages/games/src/trail/t1.ts`. Se não, a T1.6 fica com 4 instrumentos sem voz.
2. **A voz canta uma oitava abaixo** (Mi3 a Si3), porque as gravações do vocobox são de um cantor homem nessa região. As melodias dos outros instrumentos ficam entre Mi4 e Si4.
3. **Forte e fraco são só volume.** As gravações têm uma camada de força; o timbre não muda.
4. **T1.5 nível 3 (crescendo/diminuendo):** 6 notas repetidas de piano em 2 s, com o volume subindo ou descendo.
5. **"Ouvir" no retorno** toca de novo todos os sons da pergunta (na T2.7, com as teclas).
6. **Na API, os campos se chamam `ask` e `answers`**, porque `prompt` e `options` já eram usados pelas outras perguntas.
7. **O som vai inteiro para o aparelho** (notas, durações, volumes). Quem souber ler a rede consegue descobrir a resposta, como já acontece com a nota na pauta. Para a idade do público, achei aceitável.
8. **Os sons tocam sozinhos só depois do primeiro toque** na página (regra do navegador). Como o aluno sempre toca em "Jogar" ou em "Sim, estou ouvindo" antes, na prática tocam sempre.
9. **Respostas longas** ("Grave ou agudo", "Curto ou longo") usam letra menor (20px) e podem quebrar em duas linhas, para caber em 360px.
10. **O teste de volume aparece uma vez por aparelho** (guardado no navegador), não uma vez por aluno.

## Depois da revisão da parte C

1. Os botões de ouvir agora dizem **"Ouvir 1 / Ouvir 2 / Ouvir 3"**, com o ícone de som. As respostas continuam "Som 1 / Som 2 / Som 3". A foto `trilha-C-T1-2-dois-sons.png` é de antes da troca; as fotos da parte D já mostram o texto novo.

## Parte D: Treino livre, Desafio do dia e Revisão dos erros

Fotos em `docs/telas/trilha-D-*.png` (390×844 com página inteira; início e Treino livre também em 360×800; Revisão em 1280×800), tiradas jogando pela API. Nada rola de lado e o console não mostrou erros.

**O que entrou:**
- **Início do aluno** com "N dias seguidos", o card do Desafio do dia em cima e, em "Outros caminhos", Trilha, Treino livre e Revisão (com o número de erros).
- **Treino livre:** escolhe uma etapa já aberta (as fechadas aparecem com cadeado) e um jogo. Os jogos que a etapa não tem aparecem desabilitados com "Não tem na T2"; os que ela tem mas o aluno ainda não abriu, com "Abra na trilha uma parte com este jogo". "Monte a sequência" e "Contra o relógio" ficam desabilitados. São 10 perguntas sorteadas entre as partes abertas daquele jogo, cada uma no nível em que o aluno está (a parte concluída usa o último nível). Não conta para a trilha.
- **Desafio do dia:** as mesmas 10 perguntas para a turma inteira no dia (semente = turma + data de São Paulo), de uma etapa que toda a turma já abriu, no nível 1. Uma tentativa por dia (o banco garante). Depois de jogar, o card do início mostra só o resultado do próprio aluno. Mostra "N colegas já jogaram hoje". Sem ranking e sem botão de WhatsApp. Não conta para a trilha.
- **Revisão dos erros:** todo erro (trilha, treino ou desafio) vira um item por assunto (etapa + parte + alvo, por exemplo o Lá da T2.3). Erro repetido no mesmo assunto não duplica: soma "(2 vezes)". O item sai da lista com **2 acertos feitos na Revisão**. A tela mostra até 5 itens, "e mais N", 2 bolinhas por item e "Revisar os N" (até 10 por rodada).
- **Resultado** do Treino, do Desafio e da Revisão: "Mandou bem! / Bom treino! / Continue treinando!", acertos, tempo (no desafio), dias seguidos e colegas (no desafio), e "Para revisar" com "Vai para a sua Revisão".
- **Dias seguidos:** dias com pelo menos uma rodada completa, no fuso de São Paulo. Hoje ainda sem rodada não quebra a sequência (conta a partir de ontem).

**Banco (migração `20261214130000_review_items_and_mixed_rounds`):**
- `game_sessions.questions` (JSON): as perguntas do Treino, do Desafio e da Revisão, com as respostas e a parte de cada uma. Fica só no servidor; a correção é feita a partir dele. A trilha continua corrigindo pela semente.
- Tabela nova **`review_items`**: um erro por aluno, turma, parte e assunto (`target`, por exemplo `find:note:A`). Guarda a última pergunta errada (para perguntar de novo), a última resposta errada, quantas vezes errou (`misses`), os acertos na Revisão (`hits`) e quando saiu da lista (`resolved_at`). Some junto com o aluno (LGPD).

**Rotas novas (Swagger, só aluno):** `GET /practice`, `POST /practice/rounds`, `GET /daily-challenge`, `POST /daily-challenge/rounds`, `GET /review`, `POST /review/rounds`, `GET /students/me/summary`. Testes de ponta a ponta cobrem professor (403), sem login (401) e aluno respondendo a rodada de outro (403).

**Diferenças e decisões:**
1. **Treino livre usa as partes abertas, não só as concluídas.** "As partes já feitas" deixaria a T1 de um aluno novo sem treino. A parte em andamento entra no nível em que o aluno está.
2. **Desafio do dia no nível 1** da parte escolhida, para todos conseguirem. A parte vem da etapa mais adiantada que toda a turma já abriu (aluno que nunca jogou conta como tendo a T1). O primeiro aluno a abrir o desafio fixa a parte do dia, para ela não mudar se alguém avançar durante o dia.
3. **Abrir o desafio gasta a tentativa**, mesmo saindo antes do fim ("Você saiu antes do fim hoje"). É a regra de 1 tentativa por dia do banco.
4. **Erro numa pergunta já resolvida** traz o assunto de volta à lista, com os acertos zerados. Errar na Revisão um item ainda na lista não zera os acertos que ele já tinha.
5. **A Revisão mostra a resposta certa na lista** ("Ré", "Dó"). É o assunto a treinar; a rodada pergunta de novo a mesma questão.
6. **"Colegas jogaram hoje"** conta só quem terminou o desafio.
7. **A barra de baixo (Início, Minha turma, Ajustes) e o card da Tarefa** continuam fora: a Tarefa é da parte E.
8. **Resultado sem botão de WhatsApp**, como pedido; o texto para colar fica para depois.
9. **Teste de volume** também antes de Treino e Desafio de Ouça e responda, e da Revisão quando a lista tem pergunta de som.

## T1.6 ligada

O Guilherme aprovou a voz em 14/12/2026. A T1.6 passou para `assetsReady: true`: aparece na trilha, conta para terminar a T1 e pode ser aberta pelo professor. Fotos da T1.6 nos níveis 1 e 4 (pergunta, acerto e erro) em `docs/telas/trilha-C-T1-6-nivel-*.png`.

## Depois da revisão da parte D

**Revisão de perguntas de ouvido.** Para o Ouça e responda (T1 inteira e T2.7), o assunto do erro é **a parte no nível** (`listen:L3`), não a resposta: "Som 2" muda a cada sorteio e perguntar a mesma questão ensinaria a decorar. Na T1.6, o assunto é o **par trocado** (`listen:L4:pair:piano:voice`). Na rodada de Revisão, esses itens ganham uma **pergunta nova sorteada** da mesma parte e nível (na T1.6, de preferência com os dois instrumentos do par entre as opções). Perguntas de nota (teclado, pauta, antes e depois) continuam como estavam: a nota é o assunto e a pergunta se repete.
- Na lista: etiqueta "T1 · sons próximos" (etapa e nome curto do nível), a parte em destaque ("Grave e agudo") e "Errou 4 vezes". Na T1.6: "T1 · Que instrumento é?" e "Flauta e Piano". Os nomes curtos dos níveis saíram das fichas e estão em `packages/i18n` (`modes.review.levels`); um nível sem nome aparece como "nível 3".
- Errar de novo na Revisão soma no mesmo item e **mantém a origem** (trilha, treino ou desafio).
- Erros de som gravados antes desta mudança (com o alvo antigo) continuam na lista como antes até saírem; no banco local de demonstração eles foram refeitos.

**Etiqueta mostra a parte.** O item do desafio agora diz "T1 · …" e, embaixo, "no Desafio do dia" (ou "no Treino livre"), em 16px cinza. Erros da trilha não têm essa linha.

**"Para revisar" agrupado.** No resultado (Treino, Desafio, Revisão e trilha): "Subiu ou desceu: 4 erros." para perguntas de som (o nome da parte), e "Era Ré. Você respondeu Dó. (2 vezes)" para notas repetidas.

**"Contra o relógio"** virou um interruptor separado, abaixo da lista de jogos, desligado e desabilitado, com "Só aparece depois que você passa a etapa".

**Créditos dos sons.** Um link "Créditos dos sons" no fim de cada rodada e nas telas de início (a de entrada e a do aluno) abre `/credits`, com o texto completo. README e `CREDITS.md` continuam iguais.

**Tempo do desafio.** O "0:05" da foto veio do teste automático, que responde em décimos de segundo. O tempo é calculado pela API, do início da rodada até a 10ª resposta, com o relógio do servidor; numa rodada de verdade de som passa de 1 minuto.

**Teste no celular.** O app e a API aceitam conexões da rede local (só fora de produção), o app descobre a API no mesmo computador e o botão de copiar funciona sem https. Instruções no README ("Teste no celular"). Turma limpa com `pnpm seed:pilot`.

Fotos novas: `trilha-D-revisao*.png`, `trilha-D-desafio-resultado.png`, `trilha-D-treino-livre*.png`, `trilha-D-creditos.png` e `teste-rede-inicio-ana.png` (aberta pelo endereço da rede, 192.168.x.x).

## Parte E: telas do professor

Fotos: `docs/telas/trilha-E-*.png` (computador 1280×800, celular 390×844 e 360×800).

**Banco:** `assignments` ganhou `substages`, `all_students` e `opens_stage`. Tabela nova `assignments_has_users`: os alunos de uma tarefa que não é para a turma toda.

**Rotas novas (Swagger, só o professor da turma ou a escola dele), em `/classrooms/{id}`:** `GET assignments/draft`, `POST assignments`, `GET assignments/current`, `GET trail`, `GET students/{id}/report`, `GET today`. Testes de ponta a ponta cobrem outro professor (404), aluno (403), sem login (401) e aluno de outra turma (404). `GET /trail` do aluno devolve também a tarefa.

**Diferenças e decisões:**
1. **Só tarefa da trilha.** O canvas tem também "Treino de um assunto"; o prompt não pede, e ficou fora. Só aparecem as etapas que já estão no app (T1 a T3).
2. **Não dá para editar uma tarefa** (cancelar dá, veja abaixo). Uma tarefa nova toma o lugar da anterior no painel e no início do aluno. O painel mostra a última até 7 dias depois do prazo; o aluno, até o dia do prazo.
3. **"As que faltam marcadas":** só fica desmarcada a parte que **todos** os alunos concluíram.
4. **"Abrir a etapa para quem ainda não chegou nela"** abre a primeira parte **marcada** (se a tarefa começa na T2.3, abre a T2.3). Vale para quem está na turma na hora; quem entra depois vê a tarefa, mas a etapa não abre sozinha.
5. **Mudança na regra da trilha:** ao concluir uma parte aberta no meio da etapa, abre a **seguinte** (T2.3 → T2.4), e as puladas vêm no fim. Antes o aluno voltaria para a T2.1. Para quem segue a ordem normal, nada muda. A etapa continua só terminando com todas as partes.
6. **O cartão da Trilha leva à etapa da tarefa** quando ela está aberta para o aluno, antes de qualquer etapa aberta à mão.
7. **Estimativa:** mínimo de rodadas pelas fichas (uma por nível, mais as do último) e de 1,5 a 2 minutos por rodada. A T2.3 à T2.8 dá cerca de 22 rodadas, como no canvas.
8. **"Em andamento"** é quem concluiu alguma parte da tarefa ou jogou uma delas depois que a tarefa foi passada.
9. **Trilha da turma:** a etapa atual fica azul, com o código da parte, quando foi o professor que abriu. Há um estado a mais na legenda, "Aberta, mas o aluno está em outra". T4 a T12 aparecem apagadas: ainda não estão no app.
10. **"Abrir próxima"** abre a primeira parte fechada **depois** de onde o aluno está; se não houver, a primeira que ficou para trás.
11. **Resultado das rodadas:** "Passou" é 8 ou mais numa rodada da trilha; "Repetir", menos de 8. Treino, desafio e Revisão aparecem como "Treino".
12. **"O que mais erra"** vem da lista de Revisão (os 3 assuntos com mais erros), então some quando o aluno acerta 2 vezes lá.
13. **"Copiar código" deixou de ser laranja,** porque o laranja da tela agora é "Passar tarefa".
14. **Sem o menu do canvas** (Turmas, Tarefas, Trilha, Relatórios): as telas abrem pela turma.
15. **"Prof. Ana pediu até sexta",** sem "A/O", porque o app não sabe o gênero do professor.
16. **`pnpm test:e2e` roda um pacote por vez:** os dois geravam o cliente do Prisma ao mesmo tempo e podiam colidir.

## Depois da revisão da parte E

**Cancelar tarefa.** Link discreto no card "Tarefa da semana", com confirmação no próprio card. Rota nova: `DELETE /classrooms/{id}/assignments/{assignmentId}` (só o professor da turma ou a escola; testada). As partes que a tarefa abriu continuam abertas e as rodadas continuam valendo. Se havia uma tarefa anterior ainda no prazo, ela volta a aparecer, e também pode ser cancelada.

**"Prof." sem repetir.** Se o nome já começa com Prof., Profa., Professor ou Professora, o app não acrescenta "Prof.". O professor de demonstração agora se chama **Ana** (`pnpm seed:demo` e `pnpm seed:pilot`).

Fotos: `trilha-E-cancelar-tarefa-*.png`, e as outras da parte E refeitas.
