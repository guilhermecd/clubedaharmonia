# Trilha da turma em tabela: o que ficou diferente do pedido

Pedido: `docs/prompt_claude_code_trilha_tabela.md`, mais a mudança do menu pedida junto. Fotos: `docs/telas/trilha-tabela-larga.png`, `trilha-tabela-celular.png` e `trilha-tabela-escuro.png`.

## Menu

1. **A Trilha da turma é aberta dentro da turma**, pelo botão "Trilha da turma". Nela e em Experimentar, o item marcado no menu é Turmas.
2. **"Trilhas", no menu, é só consulta** (`/teacher/trails`): as 4 trilhas, com etapas, partes, jogo, níveis e mínimo de rodadas. Não libera, não mostra alunos e não cria trilhas.

## Tela

1. **A barra de ações e a seção "Ver alunos" ainda não existiam** (eram da Parte 2 do menu). Saiu o que havia no lugar delas: o botão "Abrir uma etapa para a turma" e a lista de partes embaixo da tabela. "Ver alunos" foi criada, fechada, com a tabela de alunos de antes.
2. **"3 liberadas" conta só etapas inteiras**, as que têm a caixinha marcada. Etapa com traço não entra na conta.
3. **Várias etapas podem ficar abertas.** O `?stage=` guarda a última, que é a que volta aberta depois de experimentar.
4. **"Fazendo" é quem já começou uma rodada** e não concluiu, o mesmo critério da tarefa.
5. **No celular, os números ficam só na barra.** Quem usa leitor de tela ouve "5 concluíram, 1 fazendo, 0 não começaram".
6. **A caixinha é desenhada pelo app.** No tema escuro, o traço do navegador ficava branco sobre branco.
7. **Desfazer mostra "Pronto, voltou como estava."**

## Regras

1. **A liberação fica na turma** (tabela `trail_releases`, migração `20261215100000_trail_releases`). O que já foi jogado numa parte fechada fica guardado.
2. **O que já tinha sido aberto do jeito antigo continua aberto**, aluno por aluno. As caixinhas começam vazias, e fechar por elas não tranca essas partes.
3. **A T1.1 está sempre aberta para todos**, mesmo com a caixinha vazia: é o começo da trilha.
4. **O Início do aluno leva à última etapa liberada** que ele não terminou, como já era. Das liberadas no mesmo clique, vale a primeira.
5. **Desfazer um fechamento em até 1 minuto mantém a data da liberação**, para não mudar a etapa em que os alunos estão.
6. **"Abrir próxima", em "Ver alunos", vale só para aquele aluno** e continua valendo se a parte for fechada para a turma.
7. **Passar tarefa com "Abrir a etapa" continua abrindo aluno por aluno**, e não marca a caixinha.
8. **Treino livre e Desafio do dia** também passam a usar o que está liberado para a turma.
