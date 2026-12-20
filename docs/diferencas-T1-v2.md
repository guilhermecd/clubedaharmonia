# Diferenças da T1 v2.0 em relação à ficha

Ficha: `docs/trilha/T1-o-som/revisao-v2.0/FICHA.md`. Registro da implementação: `docs/implementacao-v2/fase-5-t1.md`. A versão ativa para os alunos continua a 1.0.

## 5A · base sonora, T1.1 e T1.2 até o nível 4

1. **"Pronto" em toda pergunta de escuta da T1 2.0.** A ficha diz "selecionar uma opção e confirmar". Tocar uma opção a escolhe (azul, nunca cor de resposta) e pode ser trocada; "Pronto" envia. A frase do CC (Relâmpago, sem som) responde com um toque, como o Relâmpago das outras etapas.
2. **No computador**, as teclas 1 a 4 escolhem a opção, mas não enviam; o envio é pelo "Pronto" (a linha "as teclas 1 e 2 também respondem" continua a mesma da 1.0). Enter para enviar fica como ajuste pequeno, se você quiser.
3. **Título do CC:** "Qual frase está certa sobre os sons?" (a ficha descreve a questão sem fixar a frase).
4. **Cartão da T1.2:** a ficha diz "mais agudo que um e mais grave que outro"; ficou "mais grave que um e mais agudo que outro", pela regra do projeto (grave antes de agudo, conferida pelo teste de i18n).
5. **Cartão da T1.1 com dois sons:** uma flauta (Lá4) e um ruído rosa gerado, 1,5 s cada. Nenhum dos dois é perguntado assim nas questões: na avaliação, a flauta toca outras notas e com outra duração, e os ruídos são sorteados entre as três cores. O laboratório (exploração livre) continua pendente (D8/D9).
6. **Som desligado:** antes da rodada, vale o aviso que já existia ("Este jogo precisa de som", com "Ligar o som"). Dentro da rodada, se o som for desligado enquanto toca, aquele som não conta como ouvido, as respostas ficam fechadas e aparece "O som está desligado. Ligue o som para ouvir e responder." com o botão "Ligar o som", que toca os sons de novo. Nada é penalizado.
7. **Tempo igual para os sons (evenTiming):** cada som fica aceso durante o tempo do mais longo da pergunta, e as respostas abrem só depois de todos. Na T1.1 e na T1.2 as durações já são iguais; isso passa a importar na duração (5C).
8. **Níveis em dB relativos:** cada som tem um nível em dB em relação à referência do app (0 dB = referência, sempre ≤ 0). Não há dB SPL: o volume real depende do aparelho. Os ajustes de cada forma de onda (`SYNTH_TRIM_DB`) foram feitos de ouvido e esperam a validação de escuta.
9. **Etiqueta da parte e aviso do modo professor** somem no celular depois da resposta, como em todas as telas (modo compacto, para o retorno caber).

## 5B · T1.2 nível 5 e T1.3

1. **Montagem com sons (ATO, DO):** é a Monte a sequência das outras etapas. Os botões "Ouvir 1, 2, 3" ficam separados dos cartões; tocar um cartão o põe na próxima casa (laranja), e tocar uma casa devolve o cartão. Isso muda o registro da D11 (antes: tocar o cartão toca o som e o seleciona; tocar a casa o coloca). O jeito novo é o mesmo que o aluno já conhece da T2, T3 e T4. O arraste continua para depois.
2. **Cartões "Som 1, Som 2, Som 3":** são iguais no tamanho e na cor. O número é o da ordem em que tocam primeiro, que nunca já está do mais grave ao mais agudo (as 5 ordens restantes se alternam na rodada). Sem número, o aluno não teria como dizer qual cartão é qual na tela nem no retorno.
3. **Setas do DO:** são as setas da T1.3 1.0 (para cima, deitada, para baixo), com as palavras "Sobe", "Repete" e "Desce". A ficha desenha ↗ e ↘ inclinadas; as da 1.0 são verticais. Não troquei, para não mudar a 1.0.
4. **Desenhos do DG, DM e DC:** pontos ligados por linha, todos na mesma escala e começando na mesma altura (no DC, os três desenhos partem do mesmo ponto). Para o leitor de tela, cada desenho é dito movimento a movimento ("Desenho: sobe, repete, desce").
5. **Retorno do DC:** a escolha é ✓ ou ✗ (questão de opção). No ✗, a linha diz quantos movimentos do desenho escolhido batem ("Você acertou 1 de 3 movimentos"), como pede a ficha, mas sem selo ~.
6. **Ordem das opções do DI:** "Mais grave, Igual, Mais agudo" (a ficha diz "mais agudo, igual ou mais grave"; vale a regra do projeto, grave antes de agudo, no enunciado e nos botões).
7. **Título da barra:** numa rodada que mistura Ouça e responda e Monte a sequência (T1.2 nível 5, T1.3 nível 4), a barra de cima mostra o nome do jogo da parte ("Ouça e responda") também nas montagens, como já acontece nas outras etapas com jogos misturados.
8. **T1-O09 (DI×10):** uma família só no nível inteiro, pela exceção da ficha (`varietyException`). O limite de 3 seguidas da mesma família não vale aí; o equilíbrio das três respostas continua valendo.

## 5C · T1.4 (duração) e T1.5 (força)

1. **Som sustentado:** onda triangular gerada no app, com altura, duração, nível (dB relativo) e envelope controlados um a um. Altura de Lá3 a Mi5, diferente a cada pergunta e igual dentro dela; não decai como o piano. O timbre vale para as duas partes; a validação de escuta em aparelhos continua pendente (já registrada para o `SYNTH_TRIM_DB`).
2. **Força em dB relativo, nunca dB SPL:** o som mais forte fica na base (0, −3 ou −6 dB da referência confortável) e o mais fraco 12 dB abaixo (6 na T1-O15). Nada passa da referência. Nenhum valor em dB aparece na tela.
3. **Sem pista de duração na tela (D6):** cada som fica aceso pelo tempo do mais longo da pergunta, também ao repetir um só; as respostas abrem no mesmo instante em qualquer ordem. Há teste de unidade com relógio simulado (`heard-sounds.test.tsx`). Não há animação de progresso no botão.
4. **Barras só depois da resposta:** nas perguntas da T1.4 que não são de desenho, depois de responder aparece "Som 1, Som 2..." com uma barra para cada um ("veja os comprimentos", da ficha). No TO, as barras aparecem embaixo das casas. Antes da resposta, só o TD mostra barras, porque elas são as próprias opções (a ficha permite).
5. **Desenho do TD:** duas barras horizontais, a primeira ouvida em cima, saindo de uma linha comum (a "mesma origem"), na mesma escala nas duas opções. Para o leitor de tela: "Barras: curta, longa".
6. **Ordem das opções:** cada pergunta segue a ordem do próprio enunciado. TI: "Durou menos, Igual, Durou mais". II: "Mais fraco, Igual, Mais forte". IR: "Mais forte, Mais fraco". IE: "Ficou mais forte, Ficou mais fraco, Continuou igual".
7. **IE estável:** o som que "continua igual" fica no nível da base (o ponto mais forte das rampas), nunca acima dela.
8. **T1-O16 (IE×10):** uma família só no nível, pela exceção da ficha, como na T1-O09.
9. **Cartões da T1.4 e da T1.5:** o texto é o da ficha. Os botões tocam o som sustentado: na T1.4, um curto e um longo (0,45 e 2,2 s, durações que nenhuma pergunta usa); na T1.5, mais forte, mais fraco (12 dB), um que cresce e um que diminui. O Laboratório continua pendente.

## 5D · T1.6 (timbre)

1. **Região comum:** de Dó4 a Dó5. É onde as quatro amostras (piano, flauta, violão e violino) tocam sem esticar muito a nota gravada. Todas as melodias usam o mesmo ritmo (notas de 0,5 s, uma a cada 0,6 s) e o nível de referência. A sustentação depois da nota (o piano soa mais tempo que a flauta) é parte do timbre de cada amostra, como a ficha admite ("diferenças de ataque podem integrar timbre").
2. **Bancos de melodias (D10):**
   - ensino: 5 melodias de 3 notas, usadas no O17 e no O18;
   - transferência: 6 melodias de 3 a 5 notas, só no O19.

   Um teste garante que os dois bancos não se cruzam. O cartão toca uma nota só (Sol4) nos quatro instrumentos, sem usar nenhum dos dois bancos.
3. **BR:** a referência toca uma melodia, e os dois sons comparados tocam outra, a mesma nos dois. A resposta nunca é "a mesma gravação" (erro a observar da ficha), e entre os dois não há pista de altura nem de ritmo. No O17, só piano e flauta; no O19, as quatro fontes e o banco de transferência. Na tela, a Referência fica numa linha própria, acima de "Ouvir 1" e "Ouvir 2"; as respostas são "Som 1" e "Som 2".
4. **BD:** os três sons tocam a mesma melodia nas mesmas notas. Os dois da mesma fonte são, por isso, a mesma amostra. Assim só o timbre muda; a ficha fala em "duas amostras da mesma fonte", e uma segunda gravação de cada instrumento não existe no app.
5. **BT:** ondas geradas no app, nunca nomeadas. Os pares são liso contra brilhante (senoidal ou triangular contra quadrada ou dente de serra), com a mesma altura, duração e nível. O ajuste de intensidade percebida (`SYNTH_TRIM_DB`) continua pendente de validação de escuta.
6. **B4:** as quatro opções ficam sempre na ordem da ficha (piano, flauta, violão, violino). Cada rodada do O18 tem as quatro fontes como resposta pelo menos uma vez; os outros três instrumentos aparecem como distratores.
7. **Retornos:** os da ficha, com adaptações:
   - B4 e BD do O18: "Ouça novamente e compare os sons." A ficha diz "compare com a referência", mas essas perguntas não têm referência.
   - BT: nunca diz o nome de uma fonte.
   - O19: "Mesmo com outro trecho, é o violão."
8. **BC:** "Qual dos dois sons foi feito pelo violão?" (com "pelo" ou "pela", conforme o instrumento).
9. **Sem voz** na avaliação (D9 da fase); a voz da T1.6 1.0 não muda.
