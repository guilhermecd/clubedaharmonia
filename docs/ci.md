# CI: como as verificações são escolhidas

Workflow: `.github/workflows/ci.yml`. Scripts: `tools/ci/` (TypeScript que roda direto no Node 24, sem instalar nada, com testes próprios).

## Quando roda

| Evento | O que roda |
|---|---|
| Pull Request (abrir ou atualizar) | Uma execução por atualização. Um push novo cancela a execução anterior do mesmo PR. As verificações dependem dos arquivos mudados (tabela abaixo). |
| Push na `main` (merge) | Suíte completa, a menos que a mudança seja só documentação. YAML pedagógico na `main` também roda tudo. |
| Diária, 3h de Brasília (`0 6 * * *` UTC) | Suíte completa, se a `main` mudou desde a última execução completa **que passou**. Uma execução que falhou não conta, então a noite seguinte tenta de novo. Sem mudança relevante, ela termina em segundos. |
| Manual (Actions → CI → Run workflow) | Suíte completa (`scope: full`) ou uma etapa (`scope: T2`, por exemplo). |

Push em outras branches, sem PR aberto, não roda o CI. Antes cada push com PR aberto rodava duas vezes (push + pull_request).

## Faixas

| Faixa | Quando | Jobs |
|---|---|---|
| `docs` | Só Markdown (em qualquer pasta) e, em `docs/`, os tipos conhecidos de documento: `.md`, tabelas `.csv` (nenhum código lê CSV; um teste de guarda garante, e se isso mudar o CSV sai da lista), imagens (`.png`, `.jpg`, `.gif`, `.webp`, `.svg`), `.pdf` e `.mp3` | `quick`: sem JavaScript, testes do próprio CI, links relativos dos `.md` alterados |
| `yaml` | YAML de `docs/` (com ou sem documentação), **sem nenhum código** | `quick` + `yaml`: estrutura de todos os YAML de `docs/trilha` e os testes que os leem (`packages/games`) |
| `stage` | Só arquivos de uma etapa (gerador v2, testes da etapa), com ou sem documentação, **sem YAML** | `quick` + `verify` completo + navegador só com os specs da etapa, nos 3 tamanhos |
| `full` | Qualquer outra coisa: código compartilhado, front, API, i18n, teoria, lockfile, configuração, o próprio CI, arquivo desconhecido (inclusive um tipo desconhecido dentro de `docs/`), YAML pedagógico junto com código | `quick` + `verify` + navegador completo em 3 partes |
| `skip` | Só na diária, quando nada relevante mudou | nenhum |

**Na dúvida, roda tudo.** O classificador (`tools/ci/src/select.ts`) só reconhece como "de uma etapa" estes arquivos:

- `packages/games/src/*/tN-v2.ts` e o teste dele;
- `apps/web/e2e/tN*.spec.ts`;
- `apps/api/test/tN*.e2e.test.ts` e `migration-tN.e2e.test.ts`.

Todo o resto conta como compartilhado. Isso inclui `staff/t3.ts` (usado pela T4), `trail/*`, `v2/rounds.ts`, `v2/index.ts`, componentes do front, i18n e o apoio dos testes.

Uma etapa sem spec de navegador próprio vai para a suíte completa.

### Travas

A seleção depende de fatos sobre o código. Os testes de `tools/ci/src/select.test.ts` falham se algum deles deixar de valer:

- Um módulo de etapa só é importado pela própria etapa e pelo registro `v2/index.ts`.
- O que o registro reexporta de uma etapa só é usado por arquivos dessa etapa.
- Nenhum código lê arquivos Markdown. Por isso uma mudança só em docs não quebra o app.
- Só os testes de `packages/games` e o gerador dos dados das etapas (`packages/games/scripts/sheets.ts`, conferido por `generated.test.ts` e nunca importado pelo app) leem os YAML de `docs/`. Por isso a faixa `yaml` roda os testes certos: YAML mudado sem `pnpm sheets` falha nela; com o arquivo gerado no mesmo PR, a faixa é `full`.

## Jobs

- **`changes`**: escolhe a faixa e escreve o motivo no resumo da execução.
- **`quick`**: verificações que não precisam de instalação.
- **`yaml`**: só na faixa `yaml`.
- **`verify`**: instalação, build, `openapi.json` em dia (regenerado e comparado), lint, formatação, tipos, testes de unidade e da API (Postgres temporário).
- **`e2e (1/3)`, `(2/3)`, `(3/3)`**: Playwright na própria máquina do GitHub, com o Chromium da versão do lockfile.
  - Cada parte corresponde a um tamanho de tela (phone, phone-360, desktop), porque o Playwright divide a lista de testes em ordem, projeto por projeto. Assim os testes de escuta, mais lentos, ficam repartidos igualmente.
  - A parte 1 confere que as três partes juntas são exatamente a suíte escolhida, cada teste uma vez.
  - Antes do primeiro teste, `apps/web/e2e/support/global-setup.ts` confere que a API dos testes usa o banco (`/health` com `database: ok`). Se não usar, a execução para com um erro só, em vez de centenas de testes reprovados.
  - **Por que não no container oficial do Playwright** (tentado e desfeito): dentro de um container, o banco fica no endereço `postgres`, não em `localhost`. A API exige conexão criptografada com qualquer banco fora de `localhost` (`apps/api/src/prisma/connection.ts`, de propósito, por causa do Supabase), e o Postgres temporário não tem SSL. O resultado foi o erro P1011 (`TlsConnectionError`) e 381 testes reprovados. `sslmode=disable` no endereço não resolve, porque essa regra apaga o `sslmode` do endereço. Afrouxar a regra só para testes mexeria numa proteção de segurança, então o navegador voltou para a máquina do GitHub, como era antes.
- **`check`**: o resultado. Roda sempre e só passa se todos os jobs que a faixa exige passaram.
  - Falha, cancelamento ou pulo indevido de um job exigido fazem o `check` falhar.
  - No fim, escreve no resumo o tempo de cada job e os minutos cobrados (cada job é arredondado para cima, em minutos inteiros).

O nome **`check`** é o mesmo do job único antigo. Se a proteção da `main` exige o check `check`, ela continua valendo sem mudança. Os outros jobs não devem ser marcados como obrigatórios: eles são pulados nas faixas leves, e o `check` já responde por eles.

### Builds

`verify` e as partes do navegador rodam ao mesmo tempo, e cada uma faz o próprio build.

Compartilhar o build entre elas não foi feito, por dois motivos:

- O front usado no navegador é construído com outro endereço da API (`VITE_API_URL=http://localhost:3100`), com o atalho do som (`VITE_TEST_SOUND_CLOCK`) e com o Laboratório (`VITE_LAB_ENABLED`), então não é o mesmo arquivo do `verify`. O do `verify` sai sem essas variáveis, e dois passos conferem que ele não tem nem o atalho nem a tela do Laboratório.
- Esperar o `verify` para baixar o build atrasaria as partes. O build leva menos de 1 minuto.

## Tempos

### Medido: suíte completa (PR #38, commit `def6a88`, [execução 50504434914](https://github.com/guilhermecd/clubedaharmonia/actions/runs/50504434914))

| Job | Tempo | Minutos cobrados |
|---|---|---|
| `changes` | 7s | 1 |
| `quick` | 9s | 1 |
| `verify` | 4min38s | 5 |
| `e2e (1/3)` phone | 9min55s (125 passaram, 5 pulados) | 10 |
| `e2e (2/3)` phone-360 | 10min (125 passaram, 5 pulados) | 10 |
| `e2e (3/3)` desktop | 9min42s (128 passaram, 2 pulados) | 10 |
| `check` | 9s | 1 |
| **Total** | **10min38s de relógio** | **38** (37 + `check`) |

Navegador: 390 testes, 378 passaram, 12 pulados, 0 falhas.

**Os 12 pulados são os condicionais por tamanho de tela, todos previstos:**

| Teste | Pulado em | Motivo |
|---|---|---|
| `classrooms`: tabela na tela larga | phone, phone-360 | celular mostra cartões |
| `classrooms`: margens por largura | phone, phone-360 | um projeto basta; ele percorre as larguras |
| `staff-drawing`: nenhuma pauta corta clave ou nota (sol e fá) | phone, phone-360 | o tamanho de cada pauta está nos casos, não na tela |
| `teacher-menu`: menu lateral | phone, phone-360 | o menu lateral é de tela larga |
| `classrooms`: cartões no celular | desktop | tela larga mostra tabela |
| `teacher-menu`: gaveta | desktop | a gaveta é de celular |

Por projeto: 5 + 5 + 2 = 12, exatamente o que a execução mostrou.

### Comparação com as estimativas

| Caso | Antes | Estimativa | Medido |
|---|---|---|---|
| Suíte completa, sem a T2 | ~20 min de relógio; ~40 min cobrados por push no PR (2 eventos) | ~13–18 min de relógio | **10min38s de relógio; 38 min cobrados, 1 evento** |
| PR só de documentação | ~20 min × 2 | ~1 min | **49s–1min03s de relógio; 3 min cobrados** (2 + `check`), 1 evento |
| PR com YAML pedagógico | ~20 min × 2 | ~3 min | **1min54s de relógio; 5 min cobrados** (4 + `check`), 1 evento |
| PR de uma etapa (T4) | ~20 min × 2 | ~10–12 min | **4min54s–5min45s de relógio; 21 min cobrados** (20 + `check`), 1 evento |

- O relógio caiu pela metade. Os minutos cobrados por atualização de PR ficaram quase iguais (38 contra ~40): as 3 partes repetem instalação, navegador e build, e isso consome o que se ganhou ao tirar o evento duplicado. A economia em minutos vem das faixas leves.
- Com a T2 v2 (~200 testes a mais, os de escuta mais lentos), cada parte deve ir a uns 15–17 min. Antes, o job único passava de 40 min e era cancelado.
- O custo da preparação repetida (instalação, Chromium, build) em cada parte ainda não foi separado; está nos tempos por passo de cada parte.

### Fase 6: de 33 min de volta para perto de 10 (PR #47)

A [execução 50703934071](https://github.com/guilhermecd/clubedaharmonia/actions/runs/50703934071) (`1b17a61`) levou 33min43s: cada parte do navegador, 30,1 min para 221 testes (eram 125 na medição acima).

**Causa:** as rodadas inteiras da 2.0 esperam cada som tocar até o fim antes de abrir as respostas, em tempo real. Só a T1 2.0 levava 13,1 min por parte (20 s a 1 min por rodada), e a T2 2.0, 6,5 min. Os testes a mais vieram das fases 1 a 5 (T1 a T4 2.0), não da remoção da 1.0. Retries não pesaram: as 9 falhas eram testes escritos para a 1.0.

**Correção:** o relógio do som (`apps/web/src/audio/sound-clock.ts`). Ele mede as esperas do som: até o fim de cada som, entre dois sons e antes de tocar de novo. No app é sempre tempo real. Nos testes de rodada inteira (`fastSounds` em `e2e/support/trial.ts`), cada espera fica 20 vezes menor. As respostas continuam fechadas até o som acabar, e o áudio continua tocando de verdade. Os testes da própria escuta continuam em tempo real (`tryRound(..., { realTime: true })`):
- T1.2 com "Pronto";
- som desligado;
- som que não toca, na T2.7 e na T3.7;
- Configurações.

Nenhum timeout aumentado, nenhum teste tirado.

**Medido aqui** (phone-360, 1 worker, como uma parte do CI): **216 passaram, 0 falharam, 9,5 min**.

| Arquivo | Antes (CI) | Depois (local) |
|---|---|---|
| `t1-v2.spec.ts` | 13,1 min | 1,9 min |
| `t2-v2.spec.ts` | 6,5 min | 2,3 min |
| `t3-v2.spec.ts` | não medido à parte | 2,0 min |
| `t4.spec.ts` | não medido à parte | 2,1 min |

Esperado no CI: uns 12 a 13 min de relógio por execução completa. Fica um pouco acima dos 10min38s porque a suíte tem quase o dobro de testes (as rodadas da T1 à T4 2.0).

## Validação (PR da otimização)

| Cenário | Esperado | Medido |
|---|---|---|
| 1. PR só Markdown | `docs`, ~1 min | `docs` (PR #39, [668ede1](https://github.com/guilhermecd/clubedaharmonia/actions/runs/50543272312) e [c9bbc4b](https://github.com/guilhermecd/clubedaharmonia/actions/runs/50543394223)): 49s e 1min03s, 3 min cobrados; `changes`, `quick` e `check` passaram; `verify`, `yaml` e `e2e` pulados. Validado. |
| 2. PR com YAML pedagógico | `yaml` | `yaml` (PR #40, `ea0fe1d`, [execução](https://github.com/guilhermecd/clubedaharmonia/actions/runs/50543675139)): uma linha em branco no YAML da T1, dados lidos idênticos. 1min54s, 5 min cobrados; `changes` 7s, `quick` 8s, `yaml` 1min19s (646 testes de `packages/games` em 14 arquivos, incluindo os 16 de estrutura dos YAML), `check` 6s; `verify` e `e2e` pulados. Validado. |
| 3. Só uma etapa (feito com a T4, que já está na base) | `stage`, navegador só o spec da etapa | `stage` T4 (PR #41, `90ede52`, [execução](https://github.com/guilhermecd/clubedaharmonia/actions/runs/50547854603)): só `e2e/t4.spec.ts`, 58 testes por parte (phone, phone-360, desktop); `verify` passou. 4min54s, 21 min cobrados. Validado. |
| 4. Componente compartilhado | `full` | `full` no PR #37 (T2 v2.0, código compartilhado), [execução 50552004006](https://github.com/guilhermecd/clubedaharmonia/actions/runs/50552004006): todos os checks aprovados, inclusive os três shards completos (conferido pelo Guilherme em 19/12/2026). Tempo e minutos cobrados não registrados |
| 5. O próprio CI (este PR) | `full` | `full`, 10min38s, 38 min cobrados, `check` verde |
| 6. Manual completa | `full` | |
| 7. Diária | `skip` ou `full`, conforme a `main` | |
| 8. Teste quebrado de propósito | `check` vermelho | Mesmo PR e execução: um teste novo que falha de propósito; cada parte com 57 aprovados, 0 pulados e 1 falha; total 171 aprovados e 3 falhas, todas as intencionais; `check` vermelho. Validado. |
| 9. Push novo com execução em andamento | a anterior é cancelada, uma só execução | Inconclusivo no PR #39: dois pushes com 6s de intervalo (`d2abfdd`, `c9bbc4b`); o `d2abfdd` não gerou execução nenhuma (nem cancelada), só o `c9bbc4b`. Nenhuma execução duplicada. No PR #41, um push 21s depois de a execução do `7ef760d` terminar também não provou nada. Nova tentativa no PR #41: `75866c2` (19:33:05) e `f6d469d` (19:34:08), 63s de intervalo. A [execução do `75866c2`](https://github.com/guilhermecd/clubedaharmonia/actions/runs/50548422172) foi **cancelada** em 1min39s (7 min cobrados, 8 com o `check`): `changes` e `quick` passaram, `verify` e as 3 partes cancelados, `yaml` pulado, `check` com **failure**. O `f6d469d` gerou uma única [execução nova](https://github.com/guilhermecd/clubedaharmonia/actions/runs/50548531241), que terminou em 5min45s (21 min cobrados): `stage` T4, `verify` aprovado, cada parte com 57 aprovados, 0 pulados e 1 falha de propósito, `check` vermelho. Nenhuma aprovação indevida, nenhuma duplicada. Validado. |
