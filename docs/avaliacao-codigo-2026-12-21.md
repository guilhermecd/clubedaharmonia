# Avaliação do código (21/12/2026)

Feita depois da Fase 6 (v2.0 oficial da T1 à T4, PR #47 na `main`, merge `ee9af09`).

## Estado da branch

- Branch local `chore/remove-v1-listen`, criada a partir da `main` atualizada. **Não foi enviada nem tem PR.**
  - `c38920a`: as perguntas de escuta da 1.0 da T2.7 (`melodyDirection`, `whichMelody`) saíram do tipo, do DTO, do `openapi.json`, dos textos e da tela. Erros antigos delas ficam no histórico e nunca voltam à Revisão nem às listas do professor (`isCurrentQuestion`, teste em `packages/games/src/keyboard/retired.test.ts`).
  - `6a1770e`: "Esqueceu o PIN?" passou de 14px para 16px. A tela é de aluno, e a regra pede 16px no mínimo.
- A tela que convidaria quem concluiu as hastes na 1.0 a jogar a nova T4.8 foi **descartada** ("nada da 1.0 no app"). Registro em `docs/implementacao-v2/fase-6-ativacao.md`.
- **Testes desta branch:**
  - `packages/games`: 611 de 612 passaram, mais os 2 novos em `retired.test.ts`. A falha é antiga e acontece também na `main`, veja o item 6.
  - Front: 98 testes de `src/game-text` e `src/games` passaram.
  - API: os 16 testes de `modes`, `teaching` e `settings` passaram.
  - Tipos e ESLint: sem erros.
- **Migração dos dados em homologação:** a simulação depois do merge mostrou "0 part(s) would move" e "nothing would be lost". Uma rodada com som e o cartão da T4.8 foram conferidos pelo Guilherme.

## O que segue os princípios

| Princípio | Situação |
|---|---|
| Atomic Design | 22 átomos, ~40 moléculas, ~50 organismos, 4 templates, 29 páginas; índice por camada |
| Regras de negócio na API | O front não sorteia nem corrige: `drawTrailRound` só aparece nos testes. A API é acessada só pelo cliente gerado (orval) |
| Swagger e DTO | 38 rotas em 12 controllers, todas com resposta documentada e DTO. Nenhum controller acessa o Prisma |
| Cores | Nenhum código de cor solto no front: só os nomes por função de `cores.css` |
| Textos | Nenhum texto em português escrito direto no código; tudo em `packages/i18n` |
| Ícones | Nenhum emoji |
| Texto do aluno ≥ 16px | Corrigido o único caso (`StudentAccessForm`). Os demais textos de 14px são do painel do professor (`TodayCard`, `AssignmentCard`, `ClassTrailTable`, `WeeklyReport`, `StudentReportPage`, modo professor no `RoundTemplate` e em `TrialRoundResult`) |
| Responsivo | O layout fica nos templates. O Playwright confere em phone (390), phone-360 e desktop que nada rola nem corta: 647 testes |

## Pontos a melhorar

Nenhum deles quebra o app. Recomendação: fazer aos poucos, sempre que mexer nos arquivos.

1. **`apps/web/src/games/` está fora das camadas do Atomic.**
   - As telas de jogo (`ListenView`, `FindView`, `SequenceView`…) são organismos na prática: montam o `RoundTemplate`.
   - Opções: mover para `components/organisms/games/`, ou registrar a exceção no `apps/web/README.md` como pasta de funcionalidade.
   - Prioridade alta, risco baixo: só muda imports.
2. **Páginas montadas direto com átomos e moléculas.**
   - 20 das 29 páginas (`pages/*Page.tsx`) importam átomos e moléculas.
   - No Atomic estrito, a página junta templates e organismos, e os pedaços repetidos viram organismos.
   - Prioridade média.
3. **Arquivos grandes.**
   - `apps/api/src/games/games.service.ts` (725 linhas) mistura correção, montagem do DTO da pergunta (`questionDto`) e gravação. Tirar o montador do DTO para um arquivo próprio (por exemplo, `games/question-dto.mapper.ts`) é o maior ganho com o menor risco.
   - `teaching.service.ts` (512) e `trail.service.ts` (496): separar por assunto (relatório do aluno, tarefas, liberação de partes).
   - Front: `ListenView.tsx` (425) e `LightningView.tsx` (374). Extrair pedaços como o bloco das respostas e o teclado da melodia.
4. **Não há camada separada de acesso a dados.**
   - O `CLAUDE.md` pede controller, service e acesso a dados.
   - Hoje os serviços chamam o Prisma direto: `trail` 20 chamadas, `games` 14, `teaching` 12, `modes` 8, `classrooms` 7.
   - O Prisma faz o papel dessa camada, o que é comum no NestJS. Criar repositórios só vale a pena se for preciso testar os serviços sem banco.
   - Decidir antes de mexer.
5. **O relógio do som tem uma entrada só para testes dentro do app.**
   - É o `window.__clubeSoundTime`, em `apps/web/src/audio/sound-clock.ts`. Ele só encurta as esperas, e as respostas continuam esperando o som acabar.
   - Quem mexer nas ferramentas do navegador consegue encurtar as esperas no próprio aparelho, o mesmo nível de qualquer regra que só existe na tela.
   - Aceitável; registrado.
6. **Teste lento perto do limite.**
   - `packages/games/src/keyboard/t2-v2.test.ts:959` ("the sound: 0.45 s a note…") sorteia 300 rodadas e leva de 5,2 a 6 s nesta máquina, contra o limite de 5 s. Falha aqui também na `main`; no CI vem passando.
   - Melhor reduzir as rodadas sorteadas ou reaproveitar as já sorteadas no arquivo do que aumentar o tempo limite.

## Pendências que continuam (não são de código)

- V1–V5 com o César, o Renan e alunos, inclusive o novo texto do cartão da T4.8.
- Calibração do som em aparelhos reais.
- Registradas para depois: Enter para enviar no computador; laboratório dos sons, recuperação guiada e substituição de questões (D8, D9); cenários 6 e 7 do CI (`docs/ci.md`).
