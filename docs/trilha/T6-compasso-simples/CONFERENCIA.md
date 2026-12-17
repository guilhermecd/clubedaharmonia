# T6 · Registro de conferência de conteúdo

17/12/2026 — Conferência desta entrega, antes de implementação. Não é teste com alunos, nem certificação de software.

## Resultado da conferência

| Verificação | Resultado |
| --- | --- |
| Quantidades | 9 partes, 17 níveis, 27 rodadas mínimas, 270 questões mínimas. |
| Fórmula de rodadas | Cada parte regular = níveis + 1; revisão = níveis + 2. |
| YAML | Interpretado como YAML válido; somas e número de objetivos por parte conferidos. |
| Receitas | 19 receitas verificadas: uma por nível, exceto o último nível, com três receitas. Todas somam dez questões e têm três ou quatro tipos. |
| Variedade | Foi construída uma ordem possível de tipos para cada receita, sem mais de três iguais consecutivos. Cotas de perguntas longas respeitadas. |
| Posição de alternativas | As quantidades de questões de 2, 3 e 4 opções permitem o balanceamento exigido (2 opções meio a meio, demais no máximo 40% por posição, por grupo de quantidade de opções). |
| Monte o compasso | 34 pedidos de montagem conferidos por enumeração das combinações de durações e restrições de tipo, com pelo menos uma solução para cada. Todos os exemplos de solução da ficha batem. |
| Respostas equivalentes | 45 combinações sem considerar permutações, distribuídas nos 34 pedidos; todas as ordens que cumprem os critérios explícitos são aceitas. Não há pedido resolvido só com figuras de semínima. |
| Escopo | Nenhuma soma livre de semicolcheias, pausa de semibreve ou colcheia pontuada nas atividades obrigatórias. |
| Estrutura | A última seção é “A confirmar com o César e o Renan”. |

## Conferência por parte

| Parte | Níveis | Rodadas | Objetivos | Receitas |
| --- | ---: | ---: | ---: | ---: |
| T6.1 | 1 | 2 | 1 | 1 |
| T6.2 | 2 | 3 | 2 | 2 |
| T6.3 | 2 | 3 | 2 | 2 |
| T6.4 | 3 | 4 | 3 | 3 |
| T6.5 | 1 | 2 | 1 | 1 |
| T6.6 | 2 | 3 | 2 | 2 |
| T6.7 | 2 | 3 | 2 | 2 |
| T6.8 | 2 | 3 | 2 | 2 |
| T6.9 | 2 | 4 | 2 | 4 |
| **Total** | **17** | **27** | **17** | **19** |

## Catálogo de montagem: número de combinações válidas sem considerar ordem

| Família | Pedidos | Combinações por pedido (na ordem do ID) | Total de combinações |
| --- | ---: | --- | ---: |
| I — inteiros | 8 | 1, 1, 1, 1, 1, 1, 1, 1 | 8 |
| H — meios tempos | 9 | 1, 1, 1, 1, 1, 1, 1, 2, 1 | 10 |
| R — pausas | 9 | 2, 1, 2, 3, 2, 2, 2, 2, 2 | 18 |
| P — ponto | 8 | 1, 1, 1, 1, 1, 1, 2, 1 | 9 |
| **Total** | **34** | | **45** |

A enumeração considera a soma em unidades inteiras de semicolcheia, quantidade de figuras, pausas e pontuadas, prefixo fixo e capacidade. Não considera qualidade gráfica de cada permutação, conforme o escopo da ficha. A correção admite todas as permutações aritmeticamente válidas, sem avaliar regras completas de grafia nesta etapa.

## O que ainda precisa de verificação

- A possibilidade combinatória de balancear posições não prova que toda combinação concreta de estímulos e distratores respeitará o limite. A implementação deve validar cada sorteio, especialmente quando opções têm ordem semântica fixa. As famílias de perguntas e exemplos estão descritos; não foi produzido um banco estático com 270 questões nem implementado o gerador.
- A validade conceitual das respostas foi revisada na especificação; não se renderizaram todas as partituras possíveis. Testar posicionamento de barras, pontos, ligaduras, colcheias agrupadas e pausas, e excluir automaticamente estímulos ambíguos.
- A percepção de acento secundário em 4/4, duração de rodada e clareza de ataques precisam ser verificadas em áudio real, nos alto-falantes e fones usados pelos alunos. Os 12 pulsos e os ganhos relativos são parâmetros iniciais, não resultados de teste.
- A T5 ainda aguarda validação; o motor Complete os tempos ainda não está implementado segundo o contexto. Testar a compatibilidade da variante Monte o compasso.
- Os professores precisam validar a adequação à idade, as convenções complementares e o comportamento de passagem; objetivos e indicadores não demonstram, por si só, eficácia pedagógica.

A conferência acima foi realizada sobre o texto e o bloco YAML da ficha entregue. Não houve produção de código-fonte do aplicativo.

## Nota de organização documental — 17/12/2026

O bloco YAML conferido nesta entrega foi posteriormente extraído sem alteração para [CONFIGURACAO.yaml](CONFIGURACAO.yaml). A conferência acima registra a verificação original, não uma nova execução de testes do aplicativo. A migração técnica está descrita no [guia](../MIGRACAO-TESTES-YAML.md).
