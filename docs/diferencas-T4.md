# T4: o que ficou diferente do pedido

Ficha: `docs/trilha/T4-clave-de-fa-e-linhas-suplementares.md`. A T4 é feita em 4 partes (A a D) e continua "em breve" para alunos e professores até o fim da parte D.

## Como experimentar enquanto está sendo feita

Só no computador de desenvolvimento, com `PREVIEW_PARTS=true` em `apps/api/.env`: entre como professor e abra `/teacher/classrooms/<id da turma>/try/T4.1` (ou T4.2, T4.3, T4.4). Em homologação e produção a opção fica desligada, e a API recusa.

## Parte A: pauta, teoria e Relâmpago

- **Nome da clave de sol entre as opções:** aparece em 3 de cada 4 perguntas da clave de fá, não em todas. Como os nomes ficam em ordem, se ele aparecesse sempre, a resposta certa seria sempre o 3º ou o 4º botão, e a ficha pede no máximo 40% por posição.
- **Ache o erro** (T4.2, T4.3 e T4.4) entra na parte B. Até lá, a T4.2 tem só 2 tipos de pergunta.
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
