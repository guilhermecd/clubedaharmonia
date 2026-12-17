# T7 · Registro de conferência de conteúdo

17/12/2026 — Conferência da ficha v1.0. Não é teste com alunos nem certificação de software.

| Verificação | Resultado |
|---|---|
| Quantidades | 11 partes, 23 níveis, 35 rodadas mínimas, 350 questões mínimas. |
| YAML | Interpretado como YAML válido; 23 IDs únicos, 25 receitas, somas e tipos conferidos. |
| Receitas | Todas somam dez itens, com 3–4 famílias; foi encontrada uma ordem possível sem mais de três iguais consecutivos. |
| Posições | Grupos binários pares e grupos de 4 opções têm capacidade de balanceamento de 40%; não prova que todo sorteio real cumpra as cotas. |
| Jogos longos | Cotas ≤3 ou ≤4 quando principal, incluindo escrita e Caminho. |
| Revisão | 4 receitas (N1 + A/B/C), duas questões auditivas em cada uma. |
| Caminhos | 16 percursos conferidos por soma inteira; 3 com repetição de altura. |
| Compassos | 10 exemplos conferidos por simulação de estado e ligadura; duração de cada compasso e alturas efetivas conferidas. |
| Diagramas | 6 PNG originais, referenciados por caminhos relativos; sem reprodução de páginas de livros. |

## Conferência por receita

| Nível/receita | Binárias | 4 opções | Ação | Ouvido | Tipos |
|---|---:|---:|---:|---:|---:|
| T7.1.N1 | 10 | 0 | 0 | 7 | 3 |
| T7.2.N1 | 10 | 0 | 0 | 0 | 3 |
| T7.2.N2 | 6 | 0 | 4 | 0 | 3 |
| T7.3.N1 | 6 | 0 | 4 | 0 | 3 |
| T7.3.N2 | 4 | 4 | 2 | 0 | 3 |
| T7.4.N1 | 0 | 4 | 6 | 0 | 3 |
| T7.4.N2 | 0 | 4 | 6 | 0 | 3 |
| T7.5.N1 | 0 | 7 | 3 | 0 | 3 |
| T7.5.N2 | 0 | 7 | 3 | 0 | 3 |
| T7.5.N3 | 0 | 6 | 4 | 0 | 3 |
| T7.6.N1 | 0 | 7 | 3 | 0 | 3 |
| T7.6.N2 | 0 | 7 | 3 | 0 | 3 |
| T7.6.N3 | 0 | 7 | 3 | 0 | 3 |
| T7.7.N1 | 6 | 0 | 4 | 0 | 3 |
| T7.7.N2 | 0 | 10 | 0 | 0 | 3 |
| T7.8.N1 | 4 | 6 | 0 | 0 | 3 |
| T7.9.N1 | 10 | 0 | 0 | 10 | 3 |
| T7.9.N2 | 10 | 0 | 0 | 10 | 3 |
| T7.9.N3 | 10 | 0 | 0 | 10 | 3 |
| T7.10.N1 | 0 | 3 | 7 | 0 | 3 |
| T7.10.N2 | 0 | 3 | 7 | 0 | 3 |
| T7.11.N1 | 2 | 5 | 3 | 2 | 4 |
| T7.11.N2 A | 2 | 8 | 0 | 2 | 4 |
| T7.11.N2 B | 2 | 6 | 2 | 2 | 4 |
| T7.11.N2 C | 6 | 0 | 4 | 2 | 4 |

## Limitações e próximos testes

- Esta conferência enumera cotas e valida exemplos explícitos. Não foi criado um banco estático de 350 itens, nem implementado ou testado o gerador real. Gabarito único, distratores plausíveis, cobertura dos microcasos e balanceamento devem ser validados a cada sorteio.
- Os diagramas são esquemas originais para explicar a intenção; não são capturas da interface nem partituras produzidas pelo renderizador do app. Verificar notação final (acidentes, posição, oitavas e ligaduras), área de toque em teclas pretas e áudio real.
- Não foram avaliados samples, duração de sessão, reconhecimento auditivo por crianças ou eficácia do método. Confirmar parâmetros de escuta, parcial e D17 com os professores e implementação.
- Nenhuma ficha anterior foi alterada. Não se pressupõe implementação dos jogos de T4–T6. A estrutura foi aprovada; a ficha permanece sujeita à revisão e validação.

## Encerramento documental — nova conferência (17/12/2026)

- Conferência reproduzida sobre a ficha original e a extração para YAML separado: 11 partes, 23 IDs únicos e ordenados, 35 rodadas mínimas, 25 receitas (23 níveis + 2 variantes finais), 58 famílias de questão. Cada receita coincide com as cotas e as modalidades da tabela Markdown; todas as somas, limites de jogos longos, possibilidade de balanceamento e de sequência sem quatro tipos iguais foram verificadas. A revisão tem dois itens de escuta por receita.
- As 16 soluções Q01–Q16 foram verificadas por alturas inteiras, inclusive três com repetição; os 10 casos K01–K10 foram simulados por estado do acidente, oitava, barra e ligadura e conferidos por soma das durações. Os seis PNG originais foram recuperados do pacote aprovado e os caminhos relativos existem; a inspeção visual confirma exemplos conceituais, não garante renderização final.
- Precisão bibliográfica: referências verificadas nas páginas examinadas durante a fundamentação; conferir índice corrigido para MR p. 67–75 = PDF 69–77 no trecho T7, OL-C itens 88–96 e AC p. 61. Os livros não são publicados. A diferença de numeração do Dó central em Guest permanece explicitada.
- Ajustes pontuais: jogo Ache o erro explicitado no resumo de T7.10; cota `place` principal em T7.5 N3 esclarecida; D2 delimitado e gabaritos de altura sem concorrência enarmônica. Não alterados IDs, níveis, receitas, valores YAML nem decisões aprovadas. O diagrama 05 é demonstração e não item avaliado de N2.
- Dependências e cuidados para próximas etapas: [TRANSICAO-T8.md](TRANSICAO-T8.md). Decisões de elaboração: [REGISTRO-DE-DECISOES.md](REGISTRO-DE-DECISOES.md).

**Resultado:** documentação apta à revisão e à autoria da T8, não certificada para produção. Verificação combinatória não substitui gerador real, amostras sonoras, testes no celular e pilotos; não executar testes de código nesta entrega exclusivamente documental. O teste atual da trilha lê apenas YAMLs T1–T4.
