# Partidas e relatório do professor: o que ficou diferente do pedido

Comparação com `docs/prompt_claude_code_partidas.md` (13/12/2026). Branch `partidas`.

## Fotos

Em `docs/telas/`:
- `painel-computador.png` (1280×800, página inteira);
- `painel-celular.png` (390×844);
- `painel-celular-tabela-rolada.png` (390×844, com a tabela rolada até a direita);
- `painel-celular-360.png` (360×800);
- `painel-vazio-computador.png` e `painel-vazio-celular.png`: turma em que ninguém jogou.

Em nenhum dos tamanhos a página rola de lado. No celular, só a tabela rola, dentro da própria caixa.

**Turma de teste:** "Relatório de demonstração", do professor demo. São 6 alunos inventados, todos com PIN 1234:
- **Lia:** 4 dias;
- **Teo:** 6 dias;
- **Duda:** 2 dias, com uma rodada abandonada;
- **Gui:** 2 dias, com uma rodada abandonada;
- **Nina:** jogou só na semana passada;
- **Caio:** nunca jogou.

Para refazer a turma: `pnpm seed:demo` em `apps/api`. O script só roda com banco local. O código da turma muda a cada vez.

## Diferenças de propósito

1. **A rodada também não envia a semente.** O pedido tirava só o `correctIndex`. Mas, com a semente e o `packages/games`, o aparelho conseguiria recalcular todas as respostas. A semente agora fica só no banco.
2. **Respostas em ordem:** a API só aceita a resposta da próxima pergunta. Responder de novo a mesma pergunta, pular uma pergunta ou responder numa rodada já fechada dá **409**. Responder na rodada de outra pessoa dá **403**, e uma rodada que não existe dá **404**.
3. **A turma da partida vem do login.** O token do aluno passou a levar a turma do código usado para entrar (`classrooms_id` na partida). Tokens antigos, sem turma, usam a única turma ativa do aluno. Se ele tiver mais de uma, a API pede um novo login (403).
4. **A semana de uma partida é a do início dela.** Uma rodada começada domingo às 23h59 e terminada segunda conta na semana de domingo. "Dias na semana" usa o dia de cada resposta.
5. **A lista antiga de alunos continua abaixo do relatório,** com o novo título **"Alunos e PINs"**, porque é nela que fica o botão "Novo PIN". A tabela do relatório se chama "Alunos nesta semana". No canvas, havia uma lista só.
6. **"Dias na semana" mostra também o número escrito** ("4 dias") ao lado das bolinhas, para o status nunca depender só da cor.
7. **Página mais larga na turma:** 1152px, um pouco menos que os 1200px do canvas. As outras telas do professor continuam com 896px.
8. **No celular, a coluna "Apelido" fica fixa** enquanto a tabela rola de lado.
9. **"Onde a turma trava" deixa de fora as notas com 0% de erro,** mesmo que tenham 5 respostas ou mais.
10. **Desempates:**
    - em "Mais erra", vence quem tem mais erros, depois a maior taxa de erro, depois a nota mais grave;
    - em "Onde a turma trava", vence a maior taxa de erro, depois o número de erros.
11. **Aluno sem partidas:** "Última vez" mostra "ainda não jogou", e "Acertos" e "Mais erra" mostram "—".
12. **O tempo médio é arredondado para minutos inteiros.** Uma semana com 20 segundos de estudo aparece como "0 min".

## Escondido, como pedido

- Os cartões "Tarefa da semana" e "Desafio do dia".
- A coluna "Tarefa T3".
- O botão "Passar tarefa".
- A troca de etapa, a sequência de dias e a exportação.

## Para saber

- **A partida do professor é gravada e marcada como teste** (`is_teacher_trial`), sem turma. Ela nunca entra em relatório.
- **O que se grava por resposta:**
  - a pergunta (a nota, as opções e a certa);
  - a opção escolhida, se acertou e o tempo em milissegundos.

  Não se grava IP, aparelho nem localização.
- **A resposta da API, medida no computador local:** de 7 a 25 ms por resposta (mediana de 8 ms, em 10 respostas), bem abaixo dos 300 ms pedidos.
- **Os testes de navegador continuam passando (18),** depois de um ajuste: o teste agora espera a API conferir a resposta antes de clicar em "Sair".
