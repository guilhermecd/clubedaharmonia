# T10 — Registro de aprovação e integração documental

20/12/2026. Este registro fixa o estado atual da T10. Os demais arquivos da pasta foram integrados **exatamente como aprovados** (pacote `T10-Intervalos-Clube-da-Harmonia.zip`, base `main` `443c2310998d7cdc359195def3d736318d27c6dd`). As menções a "candidata", "não aprovada" e "aguardando revisão do proprietário" nesses arquivos são **históricas**: descrevem o estado em 19/12/2026, antes da decisão abaixo. Nenhum conteúdo pedagógico foi reescrito na integração.

> **Depois deste registro:** a etapa foi implementada em 29/12/2026 (Fase 12, integrada no PR #88): [IMPLEMENTACAO](IMPLEMENTACAO.md). O estado abaixo é o de 20/12/2026.

## 1. Estados distintos

| Estado | Situação da T10 | Observação |
|---|---|---|
| Aprovação pedagógica do proprietário | **Aprovada** (comunicada em 20/12/2026) | Escopo, arquitetura de 11 partes e 28 níveis, 79 famílias, 30 receitas, C22, exceção de `place` em T10.7.N2 e regras locais T10-D01 a T10-D17. |
| Validação empírica (V1–V5) | **Não iniciada** | Nenhum parecer de César e Renan, teste técnico, sessão com alunos, comparação D11 × híbrido ou retenção. A aprovação não declara eficácia nem aptidão para produção. |
| Implementação | **Não iniciada** | Nenhum código, gerador, som, tela ou teste do aplicativo. O `CONFIGURACAO.yaml` é especificação pedagógica, não contrato de dados ativo nem API. |
| Ativação | **Não ativada** | Etapa fora da trilha dos alunos. Híbrido inativo (`hybridActive: false`), CP sem bloqueio (`cpBlocks: false`). |

A autoauditoria ([AUDITORIA](AUDITORIA.md)) e a conferência ([CONFERENCIA](CONFERENCIA.md)) do pacote não são parecer independente; continuam valendo como registro da autoria.

## 2. C22 na matriz geral

A C22 deixa de ser "proposta local" e entra na matriz de competências v0.11 como a 22ª competência, com ID estável. A harmonização segue o modelo da C20 (T8) e da C21 (T9):

- **C22 — Compreensão, construção e percepção de intervalos simples.** Dimensões `a` apresentação e direção (O01–O02), `b` número (O03–O04), `c` distância e independência número/altura (O05–O06), `d` justos, maiores e menores (O07–O11), `e` aumentados, diminutos e enarmonia (O12–O14), `f` construção (O15–O17), `g` inversão (O18–O19), `h` percepção (O20–O24), `i` aplicação em contexto (O25–O26). O27–O28 (revisão) conservam o objetivo de origem, sem crédito automático.
- As dimensões `a`–`i` são subdivisões da C22, **não novos IDs gerais**.
- Evidência só quando a operação é indispensável. A dimensão `h` vale só nos seus cinco níveis de origem e nas revisões. Áudio isolado nunca dá C19 nem C22.e.
- **CP da C22 experimental, sem bloqueio:** dois momentos predefinidos de 46 itens, ≥37 em cada, subamostra auditiva `h` ≥8/10 e cobertura essencial correta ([VALIDACAO-PEDAGOGICA](VALIDACAO-PEDAGOGICA.md)). Dia 30 só com autorização específica.
- **C21 preservada como está:** CP experimental, sem bloqueio, e C21.b com cobertura cruzada insuficiente, sem certificação. A T10 cita a C21 só como complementar (armadura ou acidente local indispensáveis em C22.i) e não muda nenhum critério dela.

## 3. Parâmetros auditivos que dependem de calibração

Os valores abaixo estão na ficha e no YAML como **propostos**. Nenhum foi medido em aparelho. Eles só podem ser fixados depois de V2 (técnica) e V3/V4 (uso), conforme T10-P03, T10-P04, T10-P09 e AU15. Os níveis são **relativos**: não há valor em dB SPL, que exigiria calibração por aparelho.

| Parâmetro | Valor proposto | Onde | O que precisa ser verificado |
|---|---|---|---|
| Duração de cada nota | 500 ms | FICHA §Progressão auditiva; `audio.durationMs` | Se o fim do som não vira pista; igualdade entre alternativas |
| Intervalo entre ataques (melódico e motivo) | 650 ms | `audio.interOnsetMs`; `audio.motif` | Clareza de dois ataques, sobretudo no uníssono repetido |
| Pausa entre estímulos completos | 700 ms | `audio.betweenStimuliMs` | Separação na comparação e na correspondência |
| Envelope final silencioso do harmônico até a duração do melódico | igualar duração total | FICHA | Que a duração do clipe não revele a apresentação |
| Nível percebido do par simultâneo | equalização aproximada, sem saturação | FICHA ("calibrar em V2"); `audio.normalizeGain` | Que volume não indique a classe nem a apresentação |
| Extensão sonora | MIDI 48–79 | `audio.rangeMidi` | Qualidade das amostras de piano nos extremos |
| Faixas de partida (graves, médias, agudas) na classificação isolada | amostragem por faixas dentro da janela | FICHA | Que o registro absoluto não preveja a classe |
| Timbre-base e timbres de transferência | piano; flauta ou xilofone guiados | `audio.piano`; `audio.allowOtherTimbres` | Ataque, estabilidade e duração equivalentes antes de qualquer uso |
| Blocos de dificuldade auditiva (0/5/7/12, 1–4, 8–11, trítono, harmônicos) | ordem de T10.9.N1–N5 | FICHA, tabela do eixo auditivo | Carga e discriminação reais (pergunta 3 a César e Renan) |

Regras que não dependem de calibração continuam normativas: falha ou ausência de reprodução invalida o item, nada é enviado sem ouvir (`noUnheardSubmission`), replay livre e neutro, reconstrução silenciosa até confirmar e nunca grafia classificada só pelo som.

## 4. Exceção de sete `place` em T10.7.N2

Decisão **específica da T10** (T10-D08), aprovada com a etapa: duas famílias `place` (IN46, IN47) somam sete produções gráficas na receita de T10.7.N2 (IN46 ×4, IN47 ×3, mais IN48 ×3 em `spot`), acima dos limites gerais de jogo longo (`longGameLimit` 3, `principalLongLimit` 4). Motivo: competência produtiva de escrever intervalos nos dois sentidos e nas duas claves. Condições: alternar as duas famílias, nunca mais de três iguais seguidas, medir esforço e fadiga em V3 e, se for preciso ajustar, redistribuir sem retirar a escrita. **Não altera o contrato geral dos jogos** nem serve de precedente automático para outras etapas.

## 5. Pendências preservadas

- **V1–V5** ([VALIDACAO-PEDAGOGICA](VALIDACAO-PEDAGOGICA.md)), sem exceção: V1 pareceres de César e Renan (incluindo 2d/1J, 7A, 1A/8d, 4A/5d e compostos informativos); V2 gerador, notação, áudio e acessibilidade; V3 sessões exploratórias (sete produções de T10.7.N2, blocos 8–11 ST); V4 D11 (40) × híbrido (29); V5 retenção e transferência.
- **T10-P02 a T10-P10** do [registro de decisões](REGISTRO-DE-DECISOES.md). A T10-P01 (aprovação do proprietário) fica cumprida por este registro; a T10-P08 (reconciliar índices e matriz) fica cumprida nesta integração, sem nova versão da metodologia, do contrato dos jogos ou do plano de validação.
- **Compatibilidade definitiva com T11 e T12:** as pastas da T11 e da T12 ainda não existem. A [TRANSICAO-T11](TRANSICAO-T11.md) é ponte conceitual e lista de requisitos, não escopo aprovado dessas etapas; qualquer incompatibilidade vira decisão registrada quando elas forem escritas (T10-P06, T10-P07, AU12).
- **D19** continua aberta.

Nenhuma migração, ativação, alteração de código ou merge foi feita nesta integração.
