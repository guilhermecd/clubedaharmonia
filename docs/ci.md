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
| `docs` | Só Markdown (em qualquer pasta) e arquivos de `docs/` que não são YAML | `quick`: sem JavaScript, testes do próprio CI, links relativos dos `.md` alterados |
| `yaml` | YAML de `docs/` (com ou sem Markdown) | `quick` + `yaml`: estrutura de todos os YAML de `docs/trilha` e os testes que os leem (`packages/games`) |
| `stage` | Só arquivos de uma etapa (gerador v2, testes da etapa), com ou sem docs | `quick` + `verify` completo + navegador só com os specs da etapa, nos 3 tamanhos |
| `full` | Qualquer outra coisa: código compartilhado, front, API, i18n, teoria, lockfile, configuração, o próprio CI, arquivo desconhecido | `quick` + `verify` + navegador completo em 3 partes |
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
- Só os testes de `packages/games` leem os YAML de `docs/`. Por isso a faixa `yaml` roda os testes certos.
- A versão da imagem do Playwright no CI é a mesma de `@playwright/test` no `pnpm-lock.yaml`.

## Jobs

- **`changes`**: escolhe a faixa e escreve o motivo no resumo da execução.
- **`quick`**: verificações que não precisam de instalação.
- **`yaml`**: só na faixa `yaml`.
- **`verify`**: instalação, build, lint, formatação, tipos, testes de unidade e da API (Postgres temporário).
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

- O front usado no navegador é construído com outro endereço da API (`VITE_API_URL=http://localhost:3100`), então não é o mesmo arquivo do `verify`.
- Esperar o `verify` para baixar o build atrasaria as partes. O build leva menos de 1 minuto.

## Tempos

Estimativas antes da mudança. Os tempos medidos ficam no resumo de cada execução, no fim do job `check`.

| Caso | Antes | Estimativa |
|---|---|---|
| PR só de documentação | ~20 min × 2 eventos | ~1 min |
| PR com YAML pedagógico | ~20 min × 2 | ~3 min |
| PR de uma etapa | ~20 min × 2 | ~10–12 min |
| PR com código compartilhado, `main`, diária, manual | ~20 min × 2 (T2: estourou 40 min) | ~13–18 min de relógio |

Em minutos cobrados, a suíte completa custa mais do que um job único: são 3 partes, cada uma com instalação e build próprios. Em troca, sai uma execução por atualização em vez de duas, e as faixas leves custam quase nada.

## Validação (PR da otimização)

| Cenário | Esperado | Medido |
|---|---|---|
| 1. PR só Markdown | `docs`, ~1 min | |
| 2. PR com YAML pedagógico | `yaml` | |
| 3. Só T2 (gerador ou spec) | `stage`, navegador só `t2-v2.spec.ts` | |
| 4. Componente compartilhado | `full` | |
| 5. O próprio CI (este PR) | `full` | |
| 6. Manual completa | `full` | |
| 7. Diária | `skip` ou `full`, conforme a `main` | |
| 8. Teste quebrado de propósito | `check` vermelho | |
| 9. Push novo com execução em andamento | a anterior é cancelada, uma só execução | |
