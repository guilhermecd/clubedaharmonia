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
