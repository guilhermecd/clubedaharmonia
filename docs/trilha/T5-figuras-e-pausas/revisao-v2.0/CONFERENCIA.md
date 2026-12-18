# T5 — Conferência v2.0 · 18/12/2026

Verificação documental e simbólica, não teste do aplicativo.

| Verificação | Resultado |
|---|---|
| Estrutura | 8 partes, 19 objetivos, 19 níveis, 28 D11 / 20 piloto |
| Receitas | 19 × 10, soma conferida; ordenação abstrata com máximo 3 da mesma família seguida existe em todas |
| Configuração | Serialização JSON compatível com YAML 1.2, parse JSON conferido; parser/testes do aplicativo não executados |
| O12 | 9 pedidos, 10 multiconjuntos, 27 soluções ordenadas |
| O13 | 5 pedidos, 44 soluções ordenadas |
| O14 | 5 pedidos, 223 soluções ordenadas com exatamente uma pausa |
| Pares O08/O09 | 4 / 20 tabuleiros por enumeração de três durações, grupos de 2 ou 4 |
| Pares O10/O11 | 4 / 10 trios de 4/5 valores; 2 / 3 incluem semibreve+ mínima |
| Pares correção | permutação bijetiva de três: 3/1/0 corretos; 2 impossível |
| Linha O15 | 5 padrões M/S em 4 tempos |
| Linha O16 | 29 padrões M/S/B; 24 têm B |
| Linha O17 | 53 padrões com zero ou mais pausas internas, 20 com exatamente uma: 4 de 3 cartões, 16 de 4 |
| Revisões | 10 itens cada; 1/2/2/1/1/1/2 e 1/2/1/1/1/2/2; 3 auditivos, 1 haste, 1 figura |

## Método

Enumeração exaustiva de produtos de peças para cada quantidade e soma em unidades inteiras; O14 multiplica cada sequência válida de valores pelo número de posições possíveis para a única pausa. Recursão por duração restante para os bancos rítmicos. M=2, S=1, B=1 (dois eventos de meio tempo), R=1. Para Pares, selecionar três durações distintas com grupo homogêneo de 2 ou 4 figuras menores. Busca de ordenações das cotas por família, não de alvos concretos. Não comprova simultaneidade de todas as condições de sorteio, qualidade acústica ou compreensão. 

## Validações pendentes

| Área | Aceite proposto |
|---|---|
| Professores/alunos | César e Renan, faixa 8–11 prioritária: distinguir pulso/ataques, interpretar frações, aplicar hastes, pausas, equivalências, construção e percepção |
| Áudio | Medir e ouvir ataques, sustentação, liberação, silêncio, relógio, conforto, replay, diferenciação de subdivisões |
| Renderização | Cinco figuras e pausas, terceira linha válida, colchetes/barras, cinco linhas para pausas parecidas, tema claro/escuro, ampliação |
| Gerador | Validar cotas simultâneas, gabaritos únicos/equivalentes, balanceamento, ausência de pistas, catálogos e rejeição de alternativas inválidas |
| Interface | Controles, correção, sem soma reveladora, leitores de tela, acessibilidade e liberação docente |
| Carga e progressão | Comparar 28 D11 e 20 piloto, fadiga O11 e fill, tempo efetivo, desempenho e retenção |
| Feedback | Comparar completo e enxuto, replay, abandono e aprendizagem |
| Migração | Histórico por versão, T4.8 v1, T5.2 N3, tentativas e desbloqueios, sem aprovação automática |
| Retenção/transferência | Recuperação 1/3/7/14 e preparação para T6, sem bloqueio |
| Licenciamento | Conferir bibliotecas, fontes e áudio nas versões de implementação |

Não houve teste real do aplicativo, gerador, renderizador, áudio ou migração, consulta nova aos livros nem validação humana. T6 permanece intacta.
