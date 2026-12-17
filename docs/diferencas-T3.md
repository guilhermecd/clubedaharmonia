# T3 completa: o que mudou e o que ficou diferente do pedido

Ficha: `docs/trilha/T3-pauta-e-clave-de-sol/FICHA.md`. São 8 partes, 18 níveis e no mínimo 27 rodadas (há teste que confere com a ficha).
Fotos: `docs/telas/T3-<parte>-pergunta.png`, `-erro.png` e `-cartao.png`, em 390×844.

## A migração (`20261214150000_t3_full_stage`)

A T3 provisória tinha uma parte só, chamada T3.1. Esse nome agora é de "Linhas e espaços".

| Quem | O que acontece |
| --- | --- |
| Terminou a T3 provisória | Continua com a T3 terminada: as 8 partes ficam concluídas, com a data de antes |
| Estava no meio | Começa na T3.1 nova, nível 1, e vê o cartão de exemplo |
| Tinha rodada aberta | A rodada fecha sem contar; as respostas e o tempo continuam no relatório |
| Rodadas e erros antigos | Passam para a T3.5, que tem o mesmo conteúdo |
| Tarefa da semana com a T3.1 | Continua apontando para a T3.1, que agora é a parte nova |

Um teste roda este mesmo SQL sobre dados antigos. Ele já foi aplicado no banco local, não na homologação.

## As 4 decisões do plano

1. **T3.7, nível 2:** a pergunta é "Qual pauta mostra a nota que você ouviu?", com o aviso "Primeiro toca o Dó central. Depois, a nota.".
2. **T3.5:** metade das perguntas é sobre as notas novas (Dó central e Ré; no nível 2, também o Sol de cima).
3. **T3.6, tecla preta:** não aparece nota cinza, porque a tecla preta ainda não tem nome. Só o aviso e a tecla certa.
4. **Sempre "linha a mais"**, nunca "linha suplementar" nem "linha que sobra".

## Diferente do pedido, ou a decidir

- **Teclas da T3.6 com 44 a 45px de largura**, abaixo dos 48px (a altura é 196px). Oito teclas de 48px não cabem em 390px sem rolar, e o pedido era não rolar.
- **Teclado que rola (T3.6, níveis 2 e 3):** começa numa ponta ou na outra, nunca centrado na nota pedida, para não entregar a resposta. Ainda assim, quando abre na ponta direita, a nota é uma das agudas.
- **T3.7:** as opções se chamam "Opção 1" e "Opção 2". O leitor de tela diz a forma ou o lugar, nunca o nome da nota.
- **Erro em T3.3 a T3.5:** as notas contam desde o Sol e acendem uma a uma. Dó central, Ré e Sol de cima têm frase própria, sem contagem.
- **Nota sozinha** fica perto da clave, à esquerda, como já era.

## Mudou fora da T3

- **Revisão:** um erro de som da T2.8 podia voltar como pergunta de outro jogo. Agora volta no mesmo jogo.
- **Título da tela:** rodada de ouvir mostrava "Relâmpago"; agora mostra "Ouça e responda".
- **Relatório do professor:** as notas da T3.3 à T3.6 e da revisão contam em "onde a turma trava". T3.1, T3.2 e T3.7 não contam, porque não perguntam o nome da nota.
- **Relâmpago avulso** (entrada provisória): sorteia como a T3.5, nível 2.

## Ajustes da revisão (`docs/revisao-T3.md`)

- **T3.7, nível 2:** as duas pautas nunca têm notas com o mesmo nome, e o retorno diz o lugar: "Era o Sol da 2ª linha.".
- **T3.7, nível 1:** o retorno fala da melodia inteira ("Era a pauta que desce."), sem nome de nota. Ficou como estava.
- **Cartão da T3.1:** duas pautas, uma com os números das linhas ao lado e outra com os dos espaços dentro, com 18px ou mais entre as linhas.

## Falta ver com gente

- Os sons da T3.7 e dos cartões não foram ouvidos em celular de verdade.
- As perguntas da T3 para o César e o Renan estão em `docs/roteiro-teste-professores.md`.
