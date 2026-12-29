# Auditoria de repetitividade das questões

Diagnóstico de 28/12/2026 sobre quanto as rodadas da T1 à T9 repetem questões, dentro de uma rodada e entre rodadas seguidas, e o que as Fases 11.1 e 11.2 mudaram. A regra permanente que saiu dela está em [docs/arquitetura.md](../../arquitetura.md#diversidade-das-questões-diretriz-permanente-fases-111-e-112).

| Documento | O que é |
|---|---|
| [RELATORIO.md](RELATORIO.md) | o diagnóstico (antes da Fase 11.1): arquitetura do sorteio, definições R1 a R6, metodologia, resultados e as 12 respostas |
| [PLANO-TECNICO.md](PLANO-TECNICO.md) | as frentes A (dentro da rodada), B (entre rodadas) e C (receitas), com o protótipo, riscos e benefícios |
| [DECISOES-PEDAGOGICAS.md](DECISOES-PEDAGOGICAS.md) | as receitas que precisam de decisão pedagógica (Frente C), uma a uma, com as propostas simuladas |
| [COMPARATIVO-FASE-11-1.md](COMPARATIVO-FASE-11-1.md) | antes e depois da Frente A, por parte e por nível |
| [COMPARATIVO-FASE-11-2.md](COMPARATIVO-FASE-11-2.md) | antes e depois da Frente B (memória das 3 últimas rodadas), por parte e por nível |
| [COMPARATIVO-FASE-11-3.md](COMPARATIVO-FASE-11-3.md) | antes e depois da Frente C (cotas de 5 níveis), por parte e por nível |
| [COMPARATIVO-MOTOR-GLOBAL.md](COMPARATIVO-MOTOR-GLOBAL.md) | revisão da arquitetura do motor: rodada inteira, guarda permanente, causas das repetições restantes, protótipo × definitivo |
| [MATRIZ.md](MATRIZ.md) | a matriz completa das 186 unidades, com a memória da Fase 11.2, as cotas da Fase 11.3 e a rodada inteira |
| [EXEMPLOS.md](EXEMPLOS.md) | rodadas reais sucessivas do diagnóstico, com as repetições marcadas |

**Situação:** Frente A integrada na Fase 11.1 (PR #82) e Frente B na Fase 11.2 (PR #83), ambas encerradas. Frente C decidida e integrada na Fase 11.3 (PR #84) e encerrada; as correções de consistência da T6.8, T8.10 B e T9.9 B foram integradas no PR #85. A rodada inteira e a guarda permanente de diversidade, evolução do motor compartilhado, estão em revisão ([comparativo](COMPARATIVO-MOTOR-GLOBAL.md)).

## Reproduzir

Os scripts usam os geradores reais do repositório (código-fonte, não `dist`) e escrevem em `dados/`, que fica fora do git (cerca de 55 MB). Node 24 e Python 3 com `openpyxl` (só para a planilha).

```bash
cd docs/auditorias/repetitividade/scripts
node run.ts recipes.ts            # receitas de cada nível -> dados/receitas.csv
OUT=../dados/sem-memoria MEMORY=0 node run.ts simulate.ts 100 10   # 1.000 rodadas por unidade, cada execução na sua pasta
OUT=../dados/com-memoria MEMORY=3 node run.ts simulate.ts 100 10   # cada rodada com as 3 anteriores, como a API
node run.ts probe-want.ts         # famílias em que o lugar da resposta decide o estímulo
node run.ts control.ts            # controle de diversidade de hoje e chaves por índice
node run.ts t8.ts 100 200         # T8 em detalhe e jornada da etapa
node run.ts journey.ts            # jornadas de 4 perfis de aluno pela progressão oficial
MEMORY=3 node run.ts bench.ts ../dados/com-memoria/bench.csv 100 10   # tempo, tentativas e sorteios por rodada
node run.ts hash-rounds.ts 30     # impressão digital das rodadas sem histórico (compara duas versões)
MEMORY=3 node run.ts causes.ts ../dados/x/unidades.csv ../dados/x/familias.csv 100 10   # causa de cada repetição restante (universo, posição, colapso, amostragem)
node run.ts identity.ts ../dados/x/identidade.csv 100 10   # impressão digital de cada rodada, com histórico; depois: identity.ts compare ANTES.csv DEPOIS.csv
node run.ts proposals.ts 100 10 > ../dados/frente-c/propostas.csv   # propostas de cota pelo motor atual (só a spec copiada muda)
node run.ts probe-t6.ts           # T6.2 N2 e T6.8 N1: posições e repetições por família
node run.ts proto.ts 30 8 T       # protótipo das políticas do plano técnico (só no código de 4de5236)
python potential.py               # pisos teóricos por tamanho das famílias
python build_report.py com-memoria   # MATRIZ.md, planilha-auditoria.xlsx e relatorio-visual.html (os dois últimos fora do git)
python compare.py sem-memoria com-memoria   # antes e depois entre duas pastas
python examples.py                # EXEMPLOS.md
```

O `build_report.py` também lê, na pasta indicada, as saídas de `recipes.ts`, `probe-want.ts`, `control.ts`, `journey.ts`, `t8.ts` e `potential.py`, que gravam em `dados/` (não dependem da memória): copie-as para a pasta antes.

Para comparar duas versões do código, rode os scripts em cada uma (por exemplo, num `git worktree` da versão antiga) com `OUT` em pastas diferentes e `python compare.py PASTA_ANTES PASTA_DEPOIS`. Cada simulação grava na sua pasta, e a comparação confere que as duas têm as mesmas unidades; com filtro de parte, o `simulate.ts` grava arquivos com o filtro no nome, que não entram na comparação.

O protótipo (`proto.ts`) não é código do produto: copia funções privadas do motor de antes da Fase 11.1 e confere a cópia contra o motor real antes de medir, por isso só roda na versão `4de5236`.

As assinaturas da auditoria (`scripts/lib/signatures.ts`: K1 exata, K2 sem a ordem, K3 musical) são uma régua própria, separada da do produto (`packages/games/src/v2/signature.ts`), para medir o motor sem depender dele. Limitações e casos que pedem leitura humana: RELATORIO.md, seções 4.4 e 15.
