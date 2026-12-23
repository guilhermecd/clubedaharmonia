# Contexto: regras, jogos e formato das fichas

## O app
- **Nome:** Clube da Harmonia (com "Clube", nunca "Club").
- **O que é:** app de jogos curtos de teoria musical, vendido para escolas de música e professores. O aluno joga entre uma aula e outra, e o professor acompanha.
- **Alunos:** de 8 a 15 anos, a maioria de 8 a 11. Frases curtas, poucas opções por pergunta.
- **Onde roda:** navegador, pensado primeiro para o celular em pé.
- **Dono do projeto:** Guilherme. Prefere sinceridade a elogio, e mais jogos e mais variação.
- **Professores consultores:** César e Renan. Quanto menos trabalho para eles, melhor.
- **Como nasce uma etapa:** escreve-se a **ficha** (o conteúdo); depois ela é programada por outra pessoa ou ferramenta. Por isso a ficha precisa ser exata.

## As 4 trilhas
1. Teoria elementar (a atual, T1 a T12)
2. Vocabulário harmônico
3. Harmonia funcional
4. Modalismo

## Situação da Trilha 1 (17/12/2026)

Estado documental atualizado no encerramento da T7; ver [índice canônico](../trilha/README.md).

| Etapa | Assunto | Situação | Partes | Níveis | Rodadas |
|---|---|---|---|---|---|
| T1 | O som | pronta no app | 7 | 24 | 32 |
| T2 | Notas no teclado | pronta no app | 8 | 18 | 27 |
| T3 | Pauta e clave de sol | pronta no app | 8 | 16 | 25 |
| T4 | Clave de fá e linhas suplementares | programada, em teste com os professores | 9 | 14 | 24 |
| T5 | Figuras e pausas | ficha escrita | 8 | 18 | 27 |
| T6 | Compasso simples | ficha escrita; validação pendente | 9 | 17 | 27 |
| T7 | Tom e semitom | ficha escrita e conferida; validação pendente | 11 | 23 | 35 |
| T8 a T12 | veja `2b-plano-T6-a-T12.md` | a escrever | | | |

**Não há limite fixo de rodadas.** Mas os professores acharam a quantidade alta, então cada nível precisa trazer uma novidade que o justifique.

## Estrutura
- Etapa (T4) → partes (T4.1, T4.2…) → níveis → rodadas de 10 perguntas.
- Na tela do aluno, a divisão se chama **"parte"**.
- A última parte de cada etapa é a **Revisão**, que mistura tudo.

## Regras fixas

**Para passar**
- 10 perguntas por rodada, todas do mesmo nível.
- 8 ou mais acertos passam de nível.
- O último nível de cada parte pede 2 rodadas boas; o da revisão final pede 3.
- Conta: rodadas mínimas de uma parte = níveis + 1. Na revisão = níveis + 2.
- O "quase certo" (~) não conta para os 8.

**Variedade dentro da rodada** (veio de uma reclamação: uma parte repetia a mesma pergunta 10 vezes)
- cada rodada mistura 3 ou 4 tipos de pergunta do mesmo assunto;
- o mesmo tipo aparece no máximo 3 vezes seguidas;
- Sim/Não aparece no máximo 2 vezes por rodada;
- nenhuma posição de resposta passa de 40% das certas (nas de 2 opções, meio a meio);
- perguntas longas (Pares, Ache o erro, Monte a sequência, Complete os tempos): no máximo 3 de cada; o jogo principal da parte pode ir a 4;
- partes de introdução têm 1 nível, às vezes 2.

**Nomes das notas e grafia**
- **Dó-Ré-Mi** da T1 à T11. As letras só aparecem na **T12**, com as cifras.
- As claves não são apresentadas como "G" e "F".
- **Notas valem pelo nome:** Lá♯ e Si♭ soam igual, mas são notas diferentes.
- A grafia vem do intervalo: de Dó, a terça menor é Mi♭, nunca Ré♯.
- Graus e intervalos em algarismos arábicos (1, ♭3, 5). Os romanos (I, IV, V) ficam para a Trilha 2.
- As teclas pretas só ganham nome na T7.

**Palavras**
- Nunca "alto" e "baixo" para altura: a criança confunde com volume. Use agudo e grave.
- Nada de nomes em inglês.
- Uma ordem só por tela: título, explicação e botões citam as coisas na mesma ordem.

**Teclado**
- 8 teclas brancas, com o celular em pé, começando só em Mi, Fá ou Si, para não cortar os grupos de pretas.
- Pode haver teclado de 15 brancas que rola.
- Nomes nas teclas só em níveis iniciais.

**Pauta**
- Clave de sol e de fá, com até 2 linhas suplementares de cada lado.

**Som**
- Toda nota mostrada soa depois da resposta.
- Cada etapa tem treino de ouvido: o César considera a percepção obrigatória.
- Nada de gravações de músicas: o app gera os trechos.

**Visual**
- Texto de 16px ou mais e botões de 48px ou mais. Isso limita quanto cabe na tela.
- **Erro em vermelho** (decisão de 23/12/2026; antes, sem vermelho). Acerto em verde, quase certo em âmbar. Os símbolos ✓ ✗ ~ aparecem sempre.
- Depois de cada resposta, uma explicação de uma linha, no acerto e no erro.

**Fora da 1ª versão:** tocar ou bater ritmo no tempo, cantar, aulas gravadas.

## Jogos que existem (reaproveite antes de inventar)

| Jogo | Como funciona | Usado em |
|---|---|---|
| **Relâmpago** | Uma pauta, figura ou texto e 2 a 4 botões de resposta | T1 a T5 |
| **Ache no instrumento** | Tocar a tecla certa no teclado | T2, T3, T4 |
| **Ouça e responda** | O app toca 1 a 3 sons e o aluno escolhe. Respostas em texto, setas, desenho ou pautas pequenas | T1, T2, T3, T5 |
| **Ache o erro** | 4 cartões, um está errado | T4, T5 |
| **Pares** | Ligar 3 pares em duas colunas | T4, T5 |
| **Ponha na pauta** | Mover a nota com ↑ ↓ e confirmar | T4 |
| **Monte a sequência** | Pôr 3 ou 4 cartões em ordem, com 1 a mais | T4, T5 |
| **Complete os tempos** | Encher um número de tempos com uma quantidade dada de figuras e pausas. Só na ficha da T5, ainda não programado | T5 |

**Sons disponíveis:** piano, flauta, violino, violão, xilofone, voz, palmas, reco-reco, chocalho, mar, catraca, tambor e bumbo. A T5 acrescenta um clique do pulso e um som contínuo. Flauta e violino somem perto de 2 segundos.

## Formato da ficha
Siga a T5. A ficha tem, nesta ordem:
1. introdução curta: o que o aluno aprende e o que fica para depois;
2. números: partes, níveis, jogos e rodadas mínimas;
3. **Resumo para programar** (tabela);
4. Regras da etapa;
5. **Tipos de pergunta em cada rodada** (tabela) e limites;
6. Jogo novo, se houver;
7. Partes em detalhe: cartão de exemplo, estímulo, níveis e frases de acerto e de erro;
8. Antes de começar a etapa: ligação com as anteriores e palavras novas;
9. O que precisa existir no código: o que se reaproveita, o que é novo, sons, teoria e sorteio;
10. Configuração estruturada em arquivo separado `CONFIGURACAO.yaml`. Nomes dos jogos no YAML: `lightning` (Relâmpago), `find` (Ache no instrumento), `listen` (Ouça e responda), `spot` (Ache o erro), `pairs` (Pares), `place` (Ponha na pauta), `sequence` (Monte a sequência), `fill` (Complete os tempos), `mixed` (Revisão);
11. Referências, com a sigla na frente do livro;
12. A confirmar com o César e o Renan.

## Livros e plataformas
- Dos livros só se tira a ordem e os assuntos. **Nunca se copia texto nem exercício.** Siglas em `2c-mapa-dos-livros.md`.
- **Musicca:** concorrente; os termos proíbem copiar. Só inspiração.
