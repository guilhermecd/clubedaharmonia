# Tabela, busca e botão de criar: o que ficou diferente do pedido

Pedido: `docs/prompt_claude_code_tabela_busca.md`. As cinco partes estão aprovadas.

Fotos em `docs/telas/`: `turmas-390`, `-768`, `-1280` e `-1920`; `trilha-turma-390`, `-768`, `-1280` e `-1920`; e, da tela Turmas, `-ordem-nome`, `-copiado`, `-busca`, `-busca-vazia`, `-escuro`, `-celular-copiado`, `-celular-busca-vazia`, `-celular-escuro`, `-celular-360`. As turmas das fotos são inventadas.

## Diferenças

1. **Entre 701 e 1100px, a coluna "Abrir" some.** As seis colunas não cabem num tablet, e a tabela rolaria de lado. O nome e a linha inteira continuam abrindo a turma. É uma opção nova da `DataTable`: `hideOnMedium`.
2. **No celular, o cartão não tem o botão "Abrir".** O cartão inteiro abre a turma e tem uma seta ao lado do nome. Com o botão, cada cartão crescia uns 60px.
3. **"Copiado" aparece acima do botão, por cima da tabela, e não ao lado.** Ao lado, a coluna mudaria de largura por 2 segundos, e no celular de 360px o texto não caberia na linha.
4. **O primeiro clique num cabeçalho** ordena texto de A a Z, e número ou data do maior para o menor, como no canvas. "Teoria 2" vem antes de "Teoria 10".
5. **"Tarefa atual" segue a página da turma** (ajuste pedido na revisão): tarefa vencida há até 7 dias aparece como "T2 venceu em 10/12", em âmbar; depois, "Sem tarefa". A conta é da API (`overdue`), com a mesma regra nas duas telas, e um teste compara as duas.
6. **A API tem um DTO só para a lista** (`ClassroomListItemDto`), com `createdAt`, `studentCount` e `currentAssignment`. A mesma rota serve aos alunos, e para eles os dois últimos vêm `null`: o número de alunos e a tarefa são do professor. `created_at` já existia no banco, então não houve migração. A tarefa de todas as turmas sai em uma consulta só.
7. **O Início (`/teacher`) continua com os cartões**, que antes eram a mesma tela de Turmas. Só o botão "Nova turma" mudou.
8. **O botão de enviar do formulário "Passar tarefa" não virou `CreateButton`.** Ele envia o formulário; o "+" ficou no botão da página da turma, que leva até lá.
9. **Peças a mais, reutilizáveis:** `ButtonLink` (link com cara de botão), `DateText` (dd/mm/aaaa no horário de São Paulo), `SearchEmpty` (busca sem resultado), `CopyIconButton` e `useMediaQuery`. A `Column` ganhou `hideHeader`, para coluna de botões: o título fica só para o leitor de tela.

## Layout fluido (ajuste pedido na revisão)

- Vale para todas as telas do `TeacherTemplate`: o conteúdo começa ao lado do menu e vai até a borda, com margem de 16, 24, 32 e 48px conforme a tela.
- **Limites em caracteres:** parágrafos e formulários em 65 caracteres (`max-w-prose`), a busca em 50 e o "O que o aluno vê" em 45, ao lado do formulário da tarefa.
- **Cartões em quantidade fixa usam `auto-fit`, não `auto-fill`** (os 4 do relatório do aluno, os 2 da semana, a tarefa e o desafio). Com `auto-fill`, numa tela de 1920px sobrariam colunas vazias à direita. A lista de turmas do Início usa `auto-fill`.
- **Tarefa e desafio do dia** ficaram do mesmo tamanho na página da turma; antes a tarefa tinha o dobro.

## Parte 5: alunos, tarefas e rodadas

1. **Tarefas ganhou uma tela** (`/teacher/classrooms/:id/assignments`), porque não existia lista de tarefas. O item "Tarefas" do menu agora leva a ela, e não direto ao formulário, que fica a um clique em "+ Passar tarefa".
2. **Colunas das tarefas:** tarefa, partes, para quem, concluíram, situação, prazo e passada em (padrão). O pedido não dizia quais. Tarefa cancelada não aparece, e cancelar continua só na página da turma.
3. **"Novo PIN" abre uma janela**, que pergunta antes e mostra o PIN. Dentro da linha da tabela não havia lugar, e o PIN não aparece de novo: com ele na tela, clicar fora não fecha.
4. **O nome do aluno leva ao relatório dele**, que antes só abria pela Trilha da turma.
5. **"Última atividade" é a última resposta do aluno na turma**, a mesma conta do relatório da semana. Quem não jogou aparece como "ainda não jogou", no fim da lista.
6. **As rodadas continuam sendo as 10 últimas**, como a API já mandava. A data virou dd/mm/aaaa com a hora, porque há várias rodadas no mesmo dia.
7. **`SearchableTable`** junta a busca e a tabela, e é usada nas quatro listas.

## A ver

- **No celular não dá para mudar a ordem**, porque os cabeçalhos somem nos cartões. Com poucas turmas, a busca resolve; se fizer falta, cabe um "Ordenar por" ao lado da contagem.
- **O subtítulo "da mais nova para a mais antiga"** continua na tela quando o professor ordena por outra coluna.
