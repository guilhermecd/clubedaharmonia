# Revisão da parte A (trilha)

Revisei as 13 fotos `docs\telas\trilha-*.png` e o `docs\diferencas-trilha.md`. A parte A está boa: o mapa, a etapa, o cartão e os resultados batem com o canvas. A regra de passagem funciona de ponta a ponta na T3 provisória, e as 11 diferenças estão bem explicadas.

Corrija os 4 pontos abaixo e siga para a **parte B**.

## Corrigir

1. **Botão secundário cheio.** No `Resultado-passou`, no `Resultado-quase` e no `Etapa-liberada`, o segundo botão ("Voltar à etapa", "Voltar ao início") está azul cheio.
   - No Design System e no canvas, o secundário é **contorno**: fundo branco, borda de 2px azul `#14213D`, texto azul.
   - Regra: um botão cheio por tela, o laranja.
   - No `Etapa-liberada`, onde só há "Voltar ao início", ele pode ser o laranja.
2. **Etapa liberada confunde.** Aparece "2 rodadas na T3" e, embaixo, uma fila de 10 ✓, que parecem 10 rodadas.
   - Tire a fila.
   - Ou troque o rótulo para "Última rodada: 10 de 10".
3. **Botão do último nível.** No `Resultado-passou`, quando ainda falta uma rodada boa no último nível, o botão laranja diz "Jogar de novo", que soa como repetir por ter errado.
   - Troque por **"Mais uma rodada"**.
   - "Jogar de novo" fica só no "Quase lá!".
4. **Card da Trilha no Início.** "T2 · Notas no teclado · etapa 2 de 12" quebra no meio de "etapa 2 / de 12".
   - Deixe "T2 · Notas no teclado" na linha de baixo do título.
   - Tire o "etapa 2 de 12": o mapa já mostra isso.

## Respostas às diferenças

- **Item 9: etapa aberta pelo professor.** O card do Início segue esta ordem:
  1. a etapa da **tarefa ativa** (parte E);
  2. senão, a **etapa aberta à mão mais recente** que não foi concluída;
  3. senão, a posição normal na trilha.

  O professor abriu a etapa para o aluno ir lá, então o card deve levar até ela. É a linha na API que você citou.
- **Itens 1, 2, 4, 5, 7 e 8:** de acordo. Sobre o item 1: até a parte C, um aluno novo não tem o que jogar na T1. Tudo bem por agora, já que a parte B e a parte C vêm na sequência.
- **Item 6 (etiquetas com 16px):** certo. A regra do texto do aluno vale mais que o canvas.
- **Item 10:** de acordo. Abrir para quem entrar depois fica com o botão da parte E.
- **Técnico:** de acordo com a migração do `stage_progress` e com a correção da rodada duplicada no `useRound`.

## Próximo passo

Com os 4 pontos corrigidos, siga para a **parte B** do `docs\prompt_claude_code_trilha.md`:
- Ache no instrumento com teclado;
- Relâmpago sem pauta;
- a T2 inteira, menos a T2.7.

Lembre da foto do teclado de 2 oitavas em 390×844.
