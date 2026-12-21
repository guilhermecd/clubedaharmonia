# Fase 6.2 · Consolidação dos contratos de questões

Branch `refactor/fase-6-2-question-contracts`, a partir da `main` com a fase 6.1 (PR #51). Executa a
avaliação "Contratos e DTOs de questões", aprovada por Guilherme em 21/12/2026. Nada pedagógico,
visual ou de mecânica muda; nenhum registro gravado é alterado; nenhuma migração de dados.

## 1. Antes

Uma pergunta tinha **cinco cópias da forma**, mantidas à mão:

| Onde | O quê | Tamanho |
|---|---|---|
| `packages/games` | tipos do domínio (`TrailQuestion`) | fonte |
| `apps/api/src/games/dto/trail-question.dto.ts` | uma classe "achatada" com todos os campos opcionais de todos os tipos | 707 linhas |
| `apps/api/src/games/question-dto.mapper.ts` | domínio → DTO, campo a campo, renomeando (`options` → `choices`/`answers`/`statements`/`staves`, `prompt` → `ask`/`write`, nota aninhada → nota achatada) | 288 linhas |
| `apps/web/src/games/to-question.ts` | DTO → domínio de volta, desfazendo os nomes | 250 linhas, 38 `as`, 25 `??` |
| `apps/web/src/games/TrailRound.test.tsx` | a função `dto()`, cópia do mapper para os testes | ~110 linhas |

Consequências encontradas:

- **O Swagger não descrevia a resposta real.** Como a classe era a soma de todos os tipos, o cliente
  gerado aceitava qualquer combinação, e o front precisava de casts e de padrões para voltar ao
  domínio (`given = 'C'`, `direction = 'up'`, `heard as Sound`, `?? 'treble'` em vários lugares).
- **O sigilo estava dividido.** Cada ramo do mapper escolhia o que omitir; as notas da sequência sem
  pauta (que são a resposta) saíam como `notes: []`, convenção que o front interpretava.
- **Defeito latente:** o `pitchedFrom` do front ignorava o acidente (um sustenido viraria natural).
- **Defeito na Revisão:** um erro numa sequência sem pauta da T2 (V5, A4) aparecia como "Dó" numa
  pauta, porque o front fabricava notas vazias. Corrigido (seção 6).
- **Documentação errada:** o campo `game` da rodada documentava 4 jogos; a T4.5 e a T4.6 mandam
  `pairs` e `place`. Achado pelo teste novo de conformidade (seção 7).
- **Leituras sem validação:** perguntas gravadas eram lidas com `as` em 5 pontos (resposta da
  rodada, Revisão do aluno, Revisão no relatório do professor, contagem da tela inicial, nota do
  relatório semanal).

## 2. Prova de conceito (bloco B)

Testado antes de mudar o código, num módulo descartável (removido): uniões discriminadas do
TypeScript → classes do NestJS → Swagger `oneOf` + `discriminator` com `mapping` → cliente do orval
→ estreitamento no front.

- **Funcionou sem plano B.** O Nest emite `oneOf` com `discriminator`; o orval gera
  `(A | B | C)[]` e, para uma união sem campo discriminante, `type X = A | B`. O estreitamento por
  `kind` e por `'given' in q` funciona.
- **Limite do Nest:** uma classe não pode ser um `oneOf`. As duas uniões aninhadas
  (`SequenceQuestionDto` e `InsidePromptDto`) são escritas no documento depois de gerado
  (`addQuestionUnions`, em `question-unions.ts`), 20 linhas, sem cast.
- **Sentido único:** o tipo gerado é atribuível ao do domínio. O contrário só falha por `readonly`
  (o orval gera listas mutáveis); a checagem usa `DeepMutable` e não há conversão no código.

## 3. Arquitetura (bloco C)

```
packages/games/src/contracts/
  public-question.ts   PublicQuestion (o que o aparelho recebe), SECRET_FIELDS, publicQuestion()
  stored-question.ts   esquemas zod do que fica gravado; readStoredQuestion, parseTrailAnswer...
  contracts.test.ts    tipos zod = domínio; ida e volta de 100 rodadas de cada nível; sigilo
apps/api/src/games/dto/questions/
  parts.dto.ts         peças comuns (PitchDto, KeyboardDto, SoundDto, opções da escuta...)
  prompts.dto.ts       enunciados do Ache no instrumento, estímulos do Nome, enunciados do Ponha
  questions.dto.ts     uma classe por tipo; as três formas da sequência
  question-unions.ts   questionSchema() (oneOf + discriminator), QUESTION_MODELS, addQuestionUnions
  contract.check.ts    cada classe = o tipo público do domínio (falha na compilação)
  contract.spec.ts     o que sai de verdade, sorteio a sorteio, cabe no openapi.json
apps/web/src/api/contract.test.ts   o cliente gerado = PublicQuestion, nos dois sentidos
```

- **Fonte única:** `packages/games`. O tipo público é derivado do interno (`Omit` dos campos
  secretos); a lista de segredos por tipo (`SECRET_FIELDS`) é conferida contra `QUESTION_KINDS`.
- **Interno e público separados:** `TrailQuestion` (com a resposta, só a API) e `PublicQuestion`.
- **União discriminada com partes compostas:** os campos repetidos (nota, teclado, som, cartas)
  são classes de `parts.dto.ts`, reaproveitadas.
- **Sem combinação inválida:** a sequência interna virou união de três formas
  (`StaffSequenceQuestion`, `NamesSequenceQuestion`, `HeardSequenceQuestion`). Antes, "nome dado
  sem sentido" era representável e o público completava com `direction ?? 'up'`; agora não compila.
- **Listas uma vez só:** os valores possíveis (`KEY_ASKS`, `STAFF_ANSWERS`, `LISTEN_PROMPTS`,
  `TRAIL_GAMES`, `LETTERS`...) são `as const` no domínio, usados pelo tipo, pelo zod e pelo Swagger.
  Saíram as cópias locais no DTO (`GAMES` incompleto, `LETTERS` repetido).
- **Mesmos nomes de ponta a ponta:** o que o aparelho recebe tem os nomes do domínio. Mudança de
  contrato (a API e o front vão juntos no mesmo deploy; não há cliente externo): `options` no lugar
  de `choices`/`answers`/`statements`/`staves`, `prompt` no lugar de `ask` (escuta) e de `write`
  (Ponha na pauta), `cards` no lugar de `pairCards`/`names` (sequência), nota no formato
  `{ note: { letter, accidental }, octave }`, opções da escuta com `value`, sequência de ouvido com
  `heard`. Rodadas mistas (Treino livre, Desafio, Revisão) mandam `{ substage, question }`.

### Casts e padrões

| | Antes | Depois |
|---|---|---|
| `as` na conversão domínio ↔ aparelho | 47 (7 DTO, 2 mapper, 38 front) | 2, justificados abaixo |
| `??` escondendo campo ausente na conversão | 27 | 0 |
| `as` ao ler o que está gravado | 5 pontos | 0 (zod) |
| Linhas de conversão | mapper 288 + front 250 + cópia de teste ~110 | mapper 46 + `opened-round.ts` 19 |

Casts que ficaram:

1. `without()` em `public-question.ts`: `rest as Omit<Q, F>` depois de `delete`. O TypeScript não
   estreita um objeto depois de apagar campos; o teste confere que todo segredo saiu e que o resto é
   igual ao sorteado.
2. `STAFF_ANSWERS as readonly [StaffAnswer, ...StaffAnswer[]]` para o `z.enum`, que pede lista não
   vazia; a lista é montada de partes (70 valores) e o teste confere tamanho e unicidade.

O `clefSign ?? 'treble'` que continua nas telas é regra documentada do domínio ("sem clave, sol"),
não um campo escondido.

## 4. Proteção da resposta (bloco D)

- Uma função só, `publicQuestion()`, com `switch` exaustivo: um tipo novo sem ramo não compila. Todo
  caminho de saída passa por ela: rodada da trilha, experimentar (professor), Treino livre, Desafio
  do dia, Revisão (aluno e relatório do professor).
- Teste (`contracts.test.ts`, 100 rodadas de cada nível da T1 à T4): nenhum campo de
  `SECRET_FIELDS` sai; sequência sem pauta não leva `notes` e leva `places` = número de notas; todo
  o resto sai igual ao sorteado (o estímulo nunca é cortado).
- Testes de ponta a ponta já existentes conferem `correctIndex`/`targets`/`answer`/`seed` fora do
  JSON das rodadas da T1 à T4; foram atualizados para os nomes novos, sem afrouxar nenhuma checagem.
- Aceito e mantido como estímulo (o som já entrega a mesma informação): as alturas dos sons, as
  `melodyKeys` e `gapNames` da T2.7 e as notas `written` da T4.8.

## 5. Leitura do que está gravado (bloco E)

`@clube/games/stored` (subcaminho próprio, para o zod não entrar no pacote do front):

| Ponto | Antes | Agora |
|---|---|---|
| Resposta de uma rodada (`GamesService.submitAnswer`) | `as StoredQuestion[]` | `readStoredRound`; se não cabe: log de erro com o motivo e **409** "this round can no longer be answered". Nada é gravado; a rodada fica como estava (rodada abandonada não conta). |
| Revisão do aluno, contagem da tela inicial, Revisão no relatório do professor (`ReviewService.openItems`) | `isCurrentQuestion` + `as` | `readStoredQuestion`: `current` é oferecida; `retired` (jogo ou pergunta da 1.0 que saiu: hastes da T4.8, melodia da T2.7) fica no histórico sem aviso; `invalid` fica no histórico, não é oferecida e gera aviso no log com o id e o motivo. A última resposta também é validada. |
| Nota do relatório semanal ("onde a turma trava") | `as { note?: StoredNote }` | esquema pequeno; nota em formato desconhecido fica fora da contagem, com aviso. |

- **Nenhum registro é alterado ou apagado ao ler** (teste `stored-records.e2e.test.ts`).
- **Compatibilidade histórica:** o leitor aceita o que as versões gravaram (100 rodadas de cada
  nível voltam idênticas). Campo desconhecido é descartado; campo faltando ou valor fora da lista é
  inválido, com o caminho (`0.question.options: ...`).
- **Mecânica descontinuada não volta:** a checagem de aposentada (`isCurrentQuestion`) olhava `ask`
  também nas perguntas de escuta, que gravam em `prompt`. Corrigido: as melodias "subiu ou desceu" da
  T2.7 1.0 agora são reconhecidas como aposentadas.
- A sequência na pauta é lida em modo estrito: um registro com nome dado mas sem sentido e sem
  melodia é inválido, nunca lido como sequência na pauta (o que contaria o nome dado).
- Camadas mantidas: a validação fica no serviço (regra) e no pacote; repositórios só leem. A
  resposta da rodada continua numa transação só.

## 6. Front (bloco F)

- `to-question.ts` apagado. As telas recebem `PublicQuestion` direto do cliente gerado;
  `opened-round.ts` só separa a parte de cada pergunta nas rodadas mistas.
- `SequenceView` escolhe a tela pela forma (`'heard' in q`, `'given' in q`), sem padrões.
- A Revisão de uma sequência sem pauta mostra o nome errado ("Mi", "Você marcou Fá"), não uma nota
  inventada na pauta. É a única mudança visível, e é a correção de um defeito.
- `TrailRound.test.tsx` e os testes das páginas usam o `publicQuestion` real, não cópias.
- O registro de telas (`question-views.tsx`) não mudou: o TypeScript continua apontando o tipo sem tela.

## 7. Verificações automáticas de que domínio, DTO e cliente batem

1. **Compilação da API** (`contract.check.ts`): cada classe do Swagger = o tipo público do domínio.
2. **Teste da API** (`contract.spec.ts`): rodadas reais de todos os níveis (trilha, mistas, Revisão)
   validadas contra o `openapi.json`: nenhum campo fora da documentação, nenhum obrigatório faltando,
   nenhum valor fora da lista, cada sequência numa forma só. Achou o `game` incompleto.
3. **CI** (passo "API contract up to date"): regenera o `openapi.json` e falha se mudar. O
   `generated.ts` não vai para o git; é gerado dele no build.
4. **Compilação do front** (`src/api/contract.test.ts`): o cliente gerado = `PublicQuestion`, nos dois
   sentidos; toda resposta gravada está documentada.
5. **Pacote** (`contracts.test.ts`): o zod infere exatamente os tipos do domínio.

## 8. Alerta do `effect` (bloco G)

- **Alerta:** GHSA-7589-6fvf-x4pw (alto), ReDoS na regex compilada de `Schema.TemplateLiteral`.
  Afeta `effect` ≤ 3.22.0; corrigido na 3.22.1. A 3.22.6 é a última da linha 3 (a 4 é outra linha).
- **Caminho:** `apps/api` → `prisma` 7.10.1 (dependência de produção: o contêiner roda
  `prisma migrate deploy`) → `@prisma/config` 7.10.1, que fixa `effect` em 3.20.0 exato. Também
  `orval` → `@orval/effect` (peer `>=3`). O runtime da API não carrega o `effect`
  (`@prisma/client` não depende de `@prisma/config`) e nenhum código nosso monta `TemplateLiteral`
  com entrada externa: **não explorável** aqui. Nenhuma versão 7.x do Prisma corrige; a 8 está em RC.
- **Aplicado:** `pnpm.overrides` `"effect@<3.22.1": "3.22.6"` no `package.json` da raiz, mesma linha
  3, só onde está vulnerável. Nenhuma outra dependência atualizada.
- **Verificado:** `pnpm install`; `prisma generate`; `prisma validate`; as 15 migrações aplicadas do
  zero num banco descartável (criado e apagado no Postgres local); `pnpm build`; testes da API
  (388); `pnpm audit` sem o alerta alto. Restam 3 avisos do `minimatch` (baixo e moderados) via
  `typedoc` e `typescript-eslint`, ferramentas de desenvolvimento, fora do escopo pedido.
- **Quando tirar o override:** quando o Prisma em uso depender de `effect` ≥ 3.22.1 (conferir com
  `pnpm why effect -r` depois de atualizar o Prisma). Aí apagar a entrada e rodar o `pnpm audit`.

## 9. T5 a T12 (bloco H)

Avaliado sem implementar e sem campos especulativos. O contrato comporta as necessidades previstas
(`docs/auditoria-fase-6-1.md`, seção 6) pelo mesmo caminho de um tipo novo:

| Necessidade | Como entra |
|---|---|
| Ritmo, figuras e pausas, compassos | tipo novo com sua forma; os eventos de som (`SoundDto`) já têm duração e início; a figura é um valor de lista `as const` |
| Armaduras, tons | nova peça em `parts.dto.ts` (armadura) reaproveitada pelos tipos que a usem |
| Intervalos, escalas, tríades e cifras | a nota (`PitchDto`) já carrega o acidente; a cifra vai como letras (`formatChordSymbol` no front) |
| Preencher (lacunas) e respostas construtivas | forma própria na união, com `SECRET_FIELDS`; resposta nova em `TrailAnswer` + `trailAnswerSchema` + `StoredAnswerDto` (o teste do front acusa o que faltar) |
| Evidência de produção | já fica com a resposta gravada (`answers`), fora da pergunta |

Caminho de um tipo novo: `docs/arquitetura.md`, seção 4. As checagens da seção 7 acusam qualquer
peça esquecida.

## 10. Testes

Durante o trabalho, só o que mudava; no fim, tudo uma vez.

| Suíte | Resultado |
|---|---|
| `pnpm lint`, `pnpm format:check`, `pnpm typecheck` | ok |
| `pnpm test` (i18n 3, theory 51, games 763, web 233, API 388: unitários e ponta a ponta, inclusive `transactions.e2e`) | 1.438 passaram, 145 s |
| Playwright (celular 390, celular 360, computador), 4 workers | 649 passaram, 14 pulados (a primeira rodada achou 3 testes do `t4.spec.ts` × 3 tamanhos lendo os nomes antigos; corrigidos, e o apoio dos testes passou a usar `PublicQuestion`, então a compilação acusa o próximo) |

Testes novos: `contracts.test.ts` (151), `contract.spec.ts` (141), `stored-records.e2e.test.ts` (3),
`src/api/contract.test.ts` (tipos), retirada da T2.7 1.0 por `prompt`, Revisão da sequência sem
pauta. Nenhum tempo limite foi aumentado e nenhuma checagem foi afrouxada; os testes que mudaram
trocaram nomes de campo e ganharam estreitamento por tipo no lugar de `as unknown as`.

## 11. Pendências

- **Registros inválidos só no log.** A Revisão e o relatório avisam no log da API; não há painel
  nem contagem. Se aparecerem, decidir caso a caso (nunca apagar automaticamente).
- **`answers.question`** grava a pergunta com a nota achatada para o relatório (formato próprio,
  não é `TrailQuestion`). Funciona e é validada na leitura; unificar exigiria migrar o histórico.
- **Avisos do `minimatch`** em ferramentas de desenvolvimento (seção 8).
- **Validação com o banco de homologação:** os leitores foram testados com 100 rodadas sorteadas de
  cada nível e com registros fabricados; vale rodar uma leitura de conferência nos dados reais de
  homologação (só leitura) antes do deploy, para ver se algum registro antigo cai em `invalid`.
