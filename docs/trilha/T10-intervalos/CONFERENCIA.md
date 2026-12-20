# T10 — Conferência documental e musical

19/12/2026 · candidata, base main `443c2310998d7cdc359195def3d736318d27c6dd`. Conferência local de documentos e modelo matemático; não é teste do aplicativo nem aprovação humana.

| Verificação executada | Resultado |
|---|---|
| Parsing de CONFIGURACAO.yaml com PyYAML | Válido |
| Partes, níveis, objetivos únicos | 11, 28, 28 |
| Famílias com origem, objetivo e presença na receita de origem | 79/79 |
| Famílias com registro em ITENS-DE-REFERENCIA e EVIDENCIAS-POR-FAMILIA | 79/79 (presença de ID) |
| Receitas de 10 itens, famílias conhecidas e ordenação possível sem quatro repetições consecutivas | 30/30 (26 regulares e 4 de revisão) |
| Revisão N1/A/B/C | 10 partes de origem distintas, duas escutas indispensáveis por receita, origem compatível com cadastro |
| Cotas de place, spot, sequence | Nenhuma acima de quatro, exceto sete place em T10.7.N2, declarada e justificada; medir carga |
| D11 e comparador híbrido | 40 e 29 rodadas boas mínimas; 400 e 290 itens mínimos |
| Objetivos e níveis presentes na ficha e no mapa | 28/28 |
| Modelo de classes (n, ST) com sinais simples e faixa 0–12 | 26 classes |
| Enumeração independente de pares escritos ordenados (não cruzados), por clave | Sol: 50 notas possíveis, 733 pares; Fá: 50 notas possíveis, 738 pares; 26 classes em cada |
| Inversões aritméticas dos pares enumerados | 1471/1471: n+n'=9, ST+ST'=12, J/J, M/m, A/d; não implica que o par invertido caiba na mesma janela |
| CP experimental | 46 itens por momento; 37 integrais, 8/10 da amostra auditiva h, cobertura essencial; não é gate |
| Recursos originais | 6 PNG; inspeção de conjunto e ajuste de posição de clave no diagrama 03 |

## Procedimento reproduzível

Ler as listas de partes, níveis e famílias e verificar unicidade. Resolver todas as referências de família para nível/objetivo; somar cada receita; procurar uma permutação válida sob limite de três famílias iguais consecutivas. As quatro receitas da revisão devem mapear cada item a uma parte regular distinta e ter dois itens com `audioRequired: true`. Contar rodadas pelos campos D11 e híbrido, sem somar as alternativas finais como níveis. Para a enumeração musical, formar cada posição de Lá3–Dó6 (sol) e Dó2–Mi4 (fá), com alterações −1/0/+1 e MIDI 36–84. Comparar todos os pares em ordem não decrescente de posição e MIDI, descartar números fora de 1–8 e classes fora da tabela e de 0–12 ST. Para cada par válido calcular o complemento (9−n, 12−s) e comparar qualidade esperada. Pares ordenados incluem mesma posição/altura; não são quantidade de perguntas distintas, nem prova de alcance de uma inversão concreta ou de todos os contextos. Descendentes são a reversão temporal das mesmas magnitudes; testar separadamente em gerador real.

## Limites

Verificação documental de presença de IDs não demonstra cobertura empírica. Não foram executados testes de código do Clube, parser de notação, motor sonoro, geração aleatória real, validação de todas as alternativas por renderização ou análise estatística. Balanceamento piso/teto depende de aridade concreta, ordem semântica e conjunto elegível; verificar V2, sem flexibilizar silenciosamente. A amostra CP tem cobertura proposta, não certificada. V1–V5 pendentes. O YAML é uma especificação candidata, não conversão aprovada para o esquema de runtime. Antes de integrar, confirmar mudanças em main, revisar contrato com o proprietário e abrir PR exclusivamente documental. Ver [AUDITORIA](AUDITORIA.md) e [VALIDACAO-PEDAGOGICA](VALIDACAO-PEDAGOGICA.md).
