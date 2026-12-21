# T7 — Conferência documental v2.0

Base main af205e855c25bf7bf727c91fd5678565010a697c. Conferência de estrutura realizada nesta revisão: IDs preservados (23 únicos); 58 famílias; 23 níveis, 25 receitas (21 regulares + N1/A/B/C); D11 23+10+2=35; piloto 23+1=24. Receitas regulares preservadas. As quatro receitas novas têm 10 famílias distintas, exatamente um item por parte, dois listen. 

| Receita | Binárias | 4 opções | Ações | Jogos longos totais | Origem |
|---|---:|---:|---:|---:|---|
| N1 | 3 | 4 | 3 | 1 (cotas por jogo, não soma global) | T7.1–10 |
| A | 4 | 4 | 2 | 3 (cotas por jogo, não soma global) | T7.1–10 |
| B | 3 | 2 | 5 | 3 (cotas por jogo, não soma global) | T7.1–10 |
| C | 4 | 3 | 3 | 4 (cotas por jogo, não soma global) | T7.1–10 |

Piso/teto viável aritmeticamente; aridades ímpares exigem alternar excedentes. Cada família ocorre uma vez, logo limite de três seguidas satisfeito. A/B escrita em claves diferentes; B/K7 ligadura e B/Q4 retorno. P4 principal de N3, Pares 3/1/0, D17 acumulativa, ajuda reveladora substituída. Não exigir cobertura completa de microcasos por rodada. As regras de sorteio e gabarito permanecem na ficha. Catálogos K01–K10 e Q01–Q16 e seis figuras foram preservados da versão anterior, cuja [conferência](https://github.com/guilhermecd/clubedaharmonia/blob/891cc4c75d25b4a150fe57fca0e03fc820326df8/docs/trilha/T7-tom-e-semitom/CONFERENCIA.md) registra simulações; não confundir com execução nova do gerador. As 23 condições/erros/competências têm IDs preservados. 

Limites: inspeção estrutural de texto e contagem de famílias, não parsing por biblioteca YAML nem testes automatizados do aplicativo nesta etapa. A viabilidade concreta das combinações semânticas, equilíbrio das formas, áudio, notação, interface, migração e eficácia depende V1–V5. Itens de referência propostos aguardam revisão independente dos professores. Nenhuma alteração de código ou ativação.

Conferência adicional por leitura dos blobs finais: extraídas as 25 receitas do Markdown e YAML, listas de famílias e cotas idênticas na ordem documental, cada soma = 10, nenhum tipo desconhecido, 23 IDs. Identificada e corrigida remissão obsoleta K7 (três casos da revisão antiga); B usa uma questão de ligadura. M4 alterna classes entre formas. Não foi executado parser YAML externo ou gerador.

## Compatibilização documental pós-PR #29

Complemento pós-PR #29: 58 famílias identificadas no YAML e associadas aos objetivos regulares; mapa condicional, sem crédito automático. T4 14 níveis oficiais; divergência técnica TRA e relatório 15 níveis pendentes. Não reexecutados parser externo, gerador, áudio ou testes de aplicativo; V1–V5 pendentes. YAML e objetivos normativos preservados.

## Conferência 21/12/2026

Base 891cc4c75d25b4a150fe57fca0e03fc820326df8. Extração estrutural do formato YAML (não parser completo): 11 partes, 23 níveis/objetivos, 58 famílias únicas, 25 receitas de 10 itens, 35 rodadas D11. Todos IDs usados existem; quatro formas de revisão com 10 famílias, uma por origem e duas escutas. Origem regular corrigida: T1: T7.1.N1, T7.2.N1 → T7.2.N1; T6: T7.2.N2, T7.6.N3 → T7.2.N2. YAML copiado integralmente da revisão aprovada, sem mudança de skills ou receitas. 23 cartões; sete figuras (seis preservadas, uma nova). 13 documentos principais e índice de figuras. Sem família/objetivo novo, piloto 24/240 inativo. Não reexecutados catálogos por gerador, parser completo, suíte, renderização/áudio real nem V1–V5. [Auditoria](AUDITORIA.md).

Conferência adicional da árvore candidata: todos os 69 caminhos relativos de links Markdown reais na pasta T7 resolvem na árvore (14 coincidências de sintaxe de duração musical [sinal](1)/(2) desconsideradas por não serem links). Âncoras e links externos não testados exaustivamente. A subpasta revisao-v2.0 não existe na árvore nova. SHA do blob YAML consolidado ff7b2e881aed4c87d2eb621ffb684377cb887a66, idêntico ao da revisão aprovada na base. A comparação de commits mostrou 34 arquivos afetados antes deste complemento, todos em docs/, inclusive 10 remissões e documento do laboratório; nenhum código ou material protegido. Conferência de estrutura, não resultado de validação humana ou CI.