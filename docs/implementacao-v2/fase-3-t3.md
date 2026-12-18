# Fase 3 · T3 v2.0 (ativação desligada)

Branch `feat/t3-v2` (a partir da `main` com a T4 integrada, PR #31) · Fonte: `docs/trilha/T3-pauta-e-clave-de-sol/revisao-v2.0/` (ficha, configuração e registro, T3-D01–D13 e T3-P01–P05). `ACTIVE_CONTENT_VERSION.T3` continua `1.0` até sua autorização. Commits locais por pedaço; um push e um PR no fim.

**Esquema canônico (conferido em 18/12/2026):** só a proposta está na `main` (`proposta-esquema-canonico.md`, aprovada conceitualmente); nenhum YAML foi convertido. Os testes da T3 leem o `revisao-v2.0/CONFIGURACAO.yaml` original. Nada foi convertido nem alterado nas especificações.

## Plano em pedaços (aprovado em 18/12/2026)

| Pedaço | Partes e objetivos | Famílias | Novo |
|---|---|---|---|
| 3A ✓ | T3.1–T3.3 (O01–O05) | LS, LI, ES, LM, PS, CP, CT, DR, CI, TR, NM, SG, VZ | CT (teclados como alternativas); pauta sem clave sem som; TR com 4 notas; DR e CI |
| 3B | T3.4–T3.5 (O06–O09) | NM, SP, PN, SN, CP, RG | Ponha na pauta na clave de sol (suplementar só no Dó4; início fora de todas as respostas válidas; nome sem registro aceita todas as posições do nome) |
| 3C | T3.6 (O10–O12) | TK, TG, TA, TC, KP, SK | Teclado de 8 e de 15 brancas, rolagem neutra, referência de registro variada que nunca é alvo |
| 3D | T3.7 (O13–O14) | AM, AF, AX, AR | AF (tela nova); cotas da AX; AR 2–1–1 alternando |
| 3E | T3.8 (O15–O16) e fechamento | revisões herdadas | Origem gravada; migração simulada; Trilha da turma; fotos; conferência integral |

Cada família tem teste do gerador real (400 rodadas por nível), mais API e navegador (Chromium Linux, 3 tamanhos) para o que mudou; a conferência integral fica para o 3E.

## Decisões de 18/12/2026 (aprovação do plano)

| # | Ponto | Decisão |
|---|---|---|
| 1 | C08 em O01–O04 | Gravar como **evidência preparatória** espacial e relacional, separada da leitura de alturas determinadas; esses itens sozinhos não comprovam domínio de leitura. |
| 2 | C02 em SN e SK | Gravar C02 quando a tarefa **de fato** exigir interpretar ou reproduzir o movimento melódico, não pelo formato. Modalidade visual preservada; divergência do O12 com a matriz registrada para harmonizar. Coerente com a T4. |
| 3 | PN | Só C09, como a ficha. A possibilidade de C07 quando o registro for exigido fica registrada para harmonizar; ficha não muda nesta fase. |
| 4 | AF | C08+C02, sem C01. |
| 5 | Exploração guiada (T3-D04) e prática dirigida | Adiadas; cartões atuais mantidos; **T3-D04 continua vigente** e será implementada depois. |
| — | Cuidados | Separar competências do objetivo, possíveis da família e exigidas pelo item; a união das famílias é informação técnica derivada, não definição oficial; nada de acerto automático em todas as competências; preservar modalidades, componentes e origens; AX com a redação da ficha; nenhuma restrição afrouxada em silêncio; condições auditivas da T3 e da T4 separadas; migração simulada sem evidência retroativa. |

### Tabela de competências gravadas (aprovada)

| Objetivo | Família → competências gravadas |
|---|---|
| O01, O02 | LS, LI, ES, LM, PS: C08 (preparatória) |
| O03 | CP, CT: C08+C01 · DR: C08+C02 (preparatória) |
| O04 | CI, CT: C08+C01 · TR: C08+C02 (preparatória) |
| O05 | NM, VZ: C08+C06 · SG: C08 |
| O06 | NM, SP: C08+C06 · PN: C09 |
| O07 | NM: C08+C06 · SN: C08+C06 · PN: C09 |
| O08 | NM: C08+C06 · CP: C08+C01 · PN: C09 |
| O09 | NM: C08+C06 · RG: C08+C07 · PN: C09 |
| O10 | TK, TG, TA: C08+C07 |
| O11 | TK, TC: C08+C07 · KP: C09+C07 |
| O12 | TK, TC: C08+C07 · SK: C08+C07+C02 |
| O13 | AM, AF: C08+C02 |
| O14 | AX: C08+C02 · AR: C08+C01 |
| O15, O16 | o que cada questão grava no objetivo de origem |

**Divergências com a matriz v0.7, para harmonizar nos documentos (sem mudar nada agora):** SK grava C02 no O12 (a matriz cita C02 só em O03/O04 e O13/O14); CP grava C01 no O08 (a matriz cita C01 só em O03/O04 e O13/O14); PN pode vir a gravar C07 no O09.

## Pedaço 3A · T3.1 a T3.3 (feito)

- **Famílias** em `packages/games/src/staff/t3-v2.ts`: LS, LI, ES, LM, PS (O01, O02), CP, CT, DR (O03), CI, TR, CT (O04), NM, SG, VZ (O05).
- **Motor da 2.0** (`v2/rounds.ts`): competências possíveis por família (`possibleCompetencies`; o sorteio recusa a rodada se uma família gravasse fora delas) e evidência preparatória (`preparatory`, `preparatoryOrigins` para as revisões). A T4 não muda.
- **Banco:** coluna `answers.preparatory` (migração só aditiva `20261218200000_answer_preparatory`).
- **Questões novas:** `direction` (DR), `compareSame` (CI), `keyOrder` (CT, com o teclado na questão), `movement` com 4 notas (TR), e `silent` (pauta sem clave). DTO, Swagger e `openapi.json` atualizados.
- **Front:** alternativas com teclado em miniatura (`PianoKeyboard mini`); retorno sem "Ouvir" quando nada soa; textos novos.
- **Testes de navegador:** as funções de rodada de experimentar do `t4.spec.ts` passaram para `e2e/support/trial.ts`, usadas pelos dois.
- **Diferenças da ficha:** `docs/diferencas-T3-v2.md`, seção 3A.

| Teste | Resultado |
|---|---|
| Geradores reais da 2.0, T3.1 a T3.3 (400 rodadas por nível): receita e competências do YAML, gabarito ✓, equilíbrio por família, alcance, sem som na pauta sem clave, pares sem repetir, CT, CI com "Igual" em toda rodada, TR com 3 e 4 notas | 21 de 21 |
| `packages/games` inteiro (a T4 e a 1.0 não mudaram) | 583 de 583 |
| API: rodadas da 2.0 de T3.1 a T3.3 gravando objetivo, família, competências, modalidade e `preparatory`; T3.4 recusada na 2.0 e jogada na 1.0; alunos na 1.0; health (`openapi.json`) | 10 de 10 |
| API: rodadas da 2.0 da T4 e da trilha (regressão) | 20 de 20 |
| Front: testes de unidade, com os textos novos | 195 de 195 |
| Navegador Chromium Linux, 3 tamanhos, 2 repetições: T3.1 a T3.3 da 2.0 inteiras (2 sementes por nível), todas erradas (sem "Ouvir" na T3.1) e a CT | 96 de 96 |
| Navegador Linux, `t4.spec.ts` em 360 px (regressão da extração) | 57 de 57 |
| Tipos (games, web, API), ESLint, Prettier | sem erros |

### Decisões pendentes do 3A

1. **CT no O04:** notas vizinhas (1 posição), escolha minha. Manter ou permitir até 3 posições?
2. **SG:** só "Qual delas é o Sol?". Acrescentar a forma "a segunda linha", que a ficha também permite?
3. **TR:** os 3 distratores saem de todos os outros movimentos. Manter, ou só movimentos que diferem em um passo (mais difícil)?
4. **Gabarito equilibrado família a família** (§7 da T3), diferente da T4. Confirma?
