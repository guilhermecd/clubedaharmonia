# Auditoria de repetitividade das questões

Diagnóstico de 28/12/2026 sobre quanto as rodadas da T1 à T9 repetem questões, dentro de uma rodada e entre rodadas seguidas, e o que a Fase 11.1 mudou. A regra permanente que saiu dela está em [docs/arquitetura.md](../../arquitetura.md#diversidade-das-questões-diretriz-permanente-fase-111).

| Documento | O que é |
|---|---|
| [RELATORIO.md](RELATORIO.md) | o diagnóstico (antes da Fase 11.1): arquitetura do sorteio, definições R1 a R6, metodologia, resultados e as 12 respostas |
| [PLANO-TECNICO.md](PLANO-TECNICO.md) | as frentes A (dentro da rodada), B (entre rodadas) e C (receitas), com o protótipo, riscos e benefícios |
| [DECISOES-PEDAGOGICAS.md](DECISOES-PEDAGOGICAS.md) | as receitas que precisam de decisão pedagógica (Frente C), uma a uma, com as propostas simuladas |
| [COMPARATIVO-FASE-11-1.md](COMPARATIVO-FASE-11-1.md) | antes e depois da Frente A, por parte e por nível |
| [MATRIZ.md](MATRIZ.md) | a matriz completa das 186 unidades, depois da Fase 11.1 |
| [EXEMPLOS.md](EXEMPLOS.md) | rodadas reais sucessivas do diagnóstico, com as repetições marcadas |

**Situação:** Frente A implementada na Fase 11.1. Frentes B e C esperam aprovação.

## Reproduzir

Os scripts usam os geradores reais do repositório (código-fonte, não `dist`) e escrevem em `dados/`, que fica fora do git (cerca de 55 MB). Node 24 e Python 3 com `openpyxl` (só para a planilha).

```bash
cd docs/auditorias/repetitividade/scripts
node run.ts recipes.ts            # receitas de cada nível -> dados/receitas.csv
node run.ts simulate.ts 100 10    # 1.000 rodadas por unidade: matriz, famílias, conteúdos, exemplos
node run.ts probe-want.ts         # famílias em que o lugar da resposta decide o estímulo
node run.ts control.ts            # controle de diversidade de hoje e chaves por índice
node run.ts t8.ts 100 200         # T8 em detalhe e jornada da etapa
node run.ts journey.ts            # jornadas de 4 perfis de aluno pela progressão oficial
node run.ts bench.ts ../dados/bench.csv 100 10   # tempo, tentativas e sorteios por rodada
node run.ts probe-t6.ts           # T6.2 N2 e T6.8 N1: posições e repetições por família
node run.ts proto.ts 30 8 T       # protótipo das políticas do plano técnico (só no código de 4de5236)
python potential.py               # pisos teóricos por tamanho das famílias
python build_report.py            # MATRIZ.md, planilha-auditoria.xlsx e relatorio-visual.html
python examples.py                # EXEMPLOS.md
```

Para comparar duas versões do código (como no comparativo), rode os scripts com a versão antiga (por exemplo, num `git worktree` de `4de5236`), copie `dados/` para `dados/antes/`, rode de novo na versão nova e `python compare.py`.

O protótipo (`proto.ts`) não é código do produto: copia funções privadas do motor de antes da Fase 11.1 e confere a cópia contra o motor real antes de medir, por isso só roda na versão `4de5236`.

As assinaturas da auditoria (`scripts/lib/signatures.ts`: K1 exata, K2 sem a ordem, K3 musical) são uma régua própria, separada da do produto (`packages/games/src/v2/signature.ts`), para medir o motor sem depender dele. Limitações e casos que pedem leitura humana: RELATORIO.md, seções 4.4 e 15.
