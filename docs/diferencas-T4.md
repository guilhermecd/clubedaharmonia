# T4: o que ficou diferente do pedido

Ficha: `docs/trilha/T4-clave-de-fa-e-linhas-suplementares.md`. A T4 é feita em 4 partes (A a D) e continua "em breve" para alunos e professores até o fim da parte D.

## Como experimentar enquanto está sendo feita

Só no computador de desenvolvimento, com `PREVIEW_PARTS=true` em `apps/api/.env`: entre como professor e abra `/teacher/classrooms/<id da turma>/try/T4.1` (ou T4.2, T4.3, T4.4). Em homologação e produção a opção fica desligada, e a API recusa.

## Parte A: pauta, teoria e Relâmpago

- **Nome da clave de sol entre as opções:** aparece em 3 de cada 4 perguntas da clave de fá, não em todas. Como os nomes ficam em ordem, se ele aparecesse sempre, a resposta certa seria sempre o 3º ou o 4º botão, e a ficha pede no máximo 40% por posição.
- **Duas pautas lado a lado** ficam para a parte C, junto com a T4.5, a primeira tela que usa. A pauta já aceita as duas claves.
- **Retorno em título e frase**, como na T3: "Isso! É o Ré." e "O Ré fica na 3ª linha.".
- **T4.4, erro:** usa a mesma contagem da T4.3 ("Fá, Mi: é o Mi, na 1ª linha suplementar embaixo."), e não só a posição.
- **Textos que faltavam na ficha** (aprovados em 15/12/2026):
  - "Qual é a clave?": "A 3ª linha é o Si na clave de sol. Na clave de fá, seria o Ré." e "Era a clave de fá.";
  - "Em que linha suplementar está a nota?": "A nota está na 1ª linha suplementar em cima da pauta.", "Era a 1ª em cima." e "Conte as linhas pequenas a partir da pauta.";
  - título do cartão da T4.4: "O mesmo Dó central".
- **"Qual é a clave?" só soa depois da correção:** antes disso o aparelho não sabe a oitava, porque ela entregaria a resposta.
- **Relatório e Revisão:** a clave aparece só quando é a de fá ("Ré · 3ª linha · clave de fá"). Os itens antigos continuam sendo de clave de sol, sem mexer neles. No relatório, "linha suplementar de cima" passou a "1ª linha suplementar de cima", porque agora existe a 2ª.
- **Erro pela clave de sol:** a frase diz onde a nota fica ("Seria Ré na clave de sol. Na clave de fá, a 4ª linha é o Fá."), no lugar da frase da ficha, que repetia o título.
- **Título da etapa** no mapa: "Clave de fá e linhas suplementares" (era "Clave de fá"), igual à ficha.
- **Piano:** entraram Dó2, Ré♯2, Fá♯2 e Lá2 do Salamander (CC-BY 3.0), como vêm da fonte.
- **`TrailRound.tsx`** foi dividido em um arquivo por jogo (`FindView`, `ListenView`, `LightningView`), sem mudar o comportamento.

## Parte B: Ache o erro (T4.2, T4.3 e T4.4)

- **T4.8 (hastes) não foi feita:** espera a resposta do César e do Renan.
- **Os 4 nomes escritos também são diferentes**, e o nome certo do cartão errado não aparece em nenhum outro. A ficha pede só 4 notas diferentes, mas dois cartões com o mesmo nome dariam uma pista.
- **Nome da outra clave:** vale também na clave de sol (T4.3): o nome errado pode ser o que a posição teria na clave de fá.
- **Retorno:** o cartão certo fica verde, com o nome errado riscado e o certo ao lado. As 4 notas soam na ordem dos cartões.
- **Textos** (aprovados em 15/12/2026): no acerto, "Isso!" e "Aqui está escrito Ré, mas é o Mi."; no erro, "Era outro cartão." e "Está escrito Ré, mas é o Dó: 2ª linha suplementar em cima.".
- **Depois da resposta, no celular,** a etiqueta da etapa some, como na T3.6, para os cartões e o retorno caberem sem rolar.
- **Nome do jogo no alto, no computador:** muda para "Ache o erro" só nessas perguntas; nas outras continua "Relâmpago".
- **Resultado da rodada:** os erros deste jogo aparecem juntos ("Ache o erro: 2 erros."). Na Revisão e no relatório, o assunto é a nota do cartão errado.

## Parte C: Ponha na pauta (T4.6) e Pares nível 1 (T4.5)

**Esperam o César e o Renan:** a T4.5 nível 2 e a T4.8. As duas pautas lado a lado também, porque só a T4.5 nível 2 usa. Quem tentar abrir a T4.5 no nível 2 recebe "não está pronto" da API.

### Ponha na pauta
- **"Pronto" só acende depois do primeiro movimento.** A nota nunca começa na resposta certa, então confirmar sem mexer seria sempre erro.
- **Ponto de partida:** de 2 a 5 toques da resposta certa, para não ser óbvio nem cansativo.
- **Até onde a nota vai:** no nível 1, só dentro da pauta; no nível 2, até a 2ª linha suplementar de cada lado.
- **"Escreva esta mesma nota na outra clave"** mostra a nota numa pauta menor, em cima, e a pauta para escrever embaixo. Não é a peça das duas pautas lado a lado.
- **No erro**, as duas notas têm legenda ("a sua" e "a certa"), para não depender só do verde e do cinza.
- **Duas cores novas na paleta:** `--cor-nota-movel` (azul) e `--cor-nota-dada` (cinza). No tema escuro, o azul dos links é laranja e o cinza das notas era azulado. A segunda vale também para a nota tocada da T3.6.
- **Leitor de tela:** diz a posição a cada movimento; no teclado, diz qual branca é o Dó central e qual está acesa.

### Pares
- **Depois da resposta** aparecem sempre os 3 pares certos. Os que o aluno acertou ficam verdes, com ✓ e linha cheia. Nos que ele errou, a nota fica cinza, com ✗, e a linha até o nome certo é tracejada.
- **Metade dos tabuleiros** tem a mesma posição nas duas claves, que é a confusão que a parte ensina.
- **Até 4 tabuleiros por rodada**, como a ficha permite para o jogo principal.
- **Cartão de exemplo da T4.5 em 360×800:** rola 29 px, porque tem duas pautas. "Começar" já aparece inteiro.
- **Na Revisão**, o erro volta como pergunta de uma nota só ("Que nota é esta?"), e não como outro tabuleiro.

### Ajustes da revisão (15/12/2026)
- **Sem teclado nem outra pauta em cima**, a pauta de escrever fica logo abaixo da pergunta, como no Relâmpago. ↑, ↓ e "Pronto" continuam embaixo.
- **Textos aprovados**, com uma troca: "É Mi, mas a nota pedida é mais aguda." (ou "mais grave").
- **O "quase" (~) não conta para os 8 acertos**, igual a "toque todos os Dós". A nota volta na Revisão.

## Entrega 1: T4.5 nível 2 e T4.8 (15/12/2026, aprovada)

Liberadas pelo Guilherme sem esperar o César e o Renan. A T4 continua "Em breve".

### O que está pronto
- **T4.5 nível 2:** Pares da mesma nota nas duas claves, "Qual pauta mostra a mesma nota?" e "A Nota 2 é igual, mais grave ou mais aguda que a Nota 1?", com as duas pautas lado a lado. O trio de notas não se repete na rodada, e as 3 respostas saem em quantidades iguais.
- **T4.8:** Ache o erro das hastes e 3 perguntas de Relâmpago. A 3ª linha nunca aparece. Metade dos erros é de direção e metade é de lado, nunca os dois juntos.
- **Mover as hastes para a T5:** o sorteio está em `packages/games/src/staff/stems.ts` e os textos das respostas em `apps/web/src/game-text/stem-text.ts`. Muda a linha `'T4.8': [STEM_TYPES]`, a ficha e o cartão de exemplo.

### O que ficou diferente da ficha
- **"Ligue as notas iguais"** é o título dos Pares do nível 2. A ficha não dava o texto.
- **Erro nos Pares do nível 2:** "Na clave de fá, o Dó central fica na 1ª linha suplementar em cima." Com as duas claves na frase, o retorno cobria o tabuleiro em 360×800.
- **Erro em "Qual pauta":** "Era a Pauta 2." e "Na Pauta 1, o Si é mais grave." (ou "Na Pauta 1 está o Lá.").
- **Haste errada, depois da resposta:** o cartão mostra a haste certa, com a errada em tracejado ao lado.
- **Erro de lado:** "Haste para cima fica do lado direito." A frase da ficha só serve para o erro de direção.
- **Título do erro em "Para onde vai a haste?":** "Vai para baixo.", seguido da frase da ficha.
- **A curiosidade da 3ª linha** (a haste pode ir para os dois lados) não entrou: a ficha deixa como opção, e a 3ª linha nunca é perguntada.
- **Haste desenhada por nós:** o VexFlow não desenha haste do lado errado.
- **3 respostas lado a lado** em "igual, mais grave ou mais aguda": em duas linhas, o retorno cobria a última em 360×800.

### Defeito antigo corrigido
Enquanto as notas soam uma por uma, as outras deviam ficar mais claras na pauta. Isso não funcionava desde a T3. Agora funciona em todos os jogos com pauta.
