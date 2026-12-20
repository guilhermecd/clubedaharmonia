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
