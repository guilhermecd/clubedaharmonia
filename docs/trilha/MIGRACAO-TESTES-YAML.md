# Migração dos testes para CONFIGURACAO.yaml

> **Concluída em 17/12/2026.** O teste lê os novos YAML, as referências foram atualizadas e as quatro fichas legadas de T1 a T4 foram removidas. O texto abaixo é o registro histórico do procedimento.

## Objetivo

Cada pasta de etapa contém FICHA.md (conteúdo pedagógico) e CONFIGURACAO.yaml (dados estruturados). Os arquivos de configuração T1–T6 foram extraídos dos blocos originais sem alteração de valores ou comentários. Não há mudança no código neste PR de documentação.

## Alteração local após integrar o PR #15

Arquivo: `packages/games/src/trail/trail.test.ts`.

Substituir somente a leitura do bloco Markdown pela leitura direta do YAML, conservando o tipo de retorno existente e todas as verificações:

```diff
-/** The "Configuração sugerida" YAML block of a sheet in docs/trilha. */
+/** The structured configuration of a stage in docs/trilha. */
 function sheetConfig(file: string) {
   const path = fileURLToPath(new URL(`../../../../docs/trilha/${file}`, import.meta.url));
-  const block = /```yaml\n([\s\S]*?)```/.exec(readFileSync(path, 'utf8'));
-  if (!block) throw new Error(`no yaml block in ${file}`);
-  return parse(block[1]!) as {
+  return parse(readFileSync(path, 'utf8')) as {
```

No `it.each` de `describe('trail sheets as data', ...)`, substituir os quatro caminhos:

```ts
    ['T1-o-som/CONFIGURACAO.yaml', T1, 24, 32],
    ['T2-notas-no-teclado/CONFIGURACAO.yaml', T2, 18, 27],
    ['T3-pauta-e-clave-de-sol/CONFIGURACAO.yaml', T3, 16, 25],
    ['T4-clave-de-fa-e-linhas-suplementares/CONFIGURACAO.yaml', T4, 14, 24],
```

Os imports `readFileSync`, `fileURLToPath` e `parse` já existem. Não adicionar T5/T6 a essa tabela enquanto a implementação dessas etapas não existir. Não alterar os valores esperados, tipos ou demais asserções.

## Executar a partir da raiz

```sh
pnpm --filter @clube/games test src/trail/trail.test.ts
pnpm --filter @clube/games test
pnpm --filter @clube/games typecheck
```

Opcional: `pnpm test` para toda a workspace.

## Encerrar a transição

1. Confirmar que os testes passaram usando os novos YAML.
2. Buscar referências antigas (código, comentários e Markdown): `git grep -n -E 'T[1-4]-(o-som|notas-no-teclado|pauta-e-clave-de-sol|clave-de-fa-e-linhas-suplementares)\.md'`.
3. Atualizar os caminhos atuais para FICHA.md ou CONFIGURACAO.yaml, conforme a finalidade; preservar registros históricos ou anotar seu caráter histórico.
4. Remover as quatro fichas legadas soltas em docs/trilha/ somente depois de confirmar que não há dependência ativa. Atualizar índices locais e esta política de transição.
5. Executar novamente os testes; revisar o diff e publicar em PR técnico separado.

Não remover as pastas nem suas novas fichas. Não manter dois YAML editáveis. Alterações pedagógicas exigem aprovação, independente da migração de caminho. Nenhum teste do aplicativo foi executado na publicação documental.
