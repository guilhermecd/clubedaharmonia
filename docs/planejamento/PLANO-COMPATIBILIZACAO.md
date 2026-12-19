# Plano de compatibilização e versionamento — v1.1

CT-D13/P07 aprovadas. Base consultada `e41f1e8401ee95915b83c2fbbc04cc25287c6db2`. Nenhum código ou YAML ativo alterado. O trabalho futuro é especificação de correspondência, não implementação. Antes de ativar revisão, obter autorização e executar V2, preservar regressões e migrar com controle de versões. 

## 1. Fontes e precedência

Main é fonte oficial integrada, revisão aprovada separada em `revisao-v2.0`; YAML ativo do diretório pai continua contrato dos testes atuais. T1–T5 v2.0 integradas pelos PRs #20/#21/#18/#19/#22. T6 v2.0 integrada; T7 v2.0 em revisão documental. Matriz v0.8, metodologia e registro v3.2 têm estado vigente; anteriores históricos preservados. Nenhum documento duplicado deve se tornar nova fonte concorrente; ficha explica, configuração estrutura dados, contrato pedagógico generaliza. 

## 2. Correspondência de jogos

lightning, listen, find, sequence, pairs, spot, place, fill. `staff-placement` da T3 → `place` como alias rastreável; `fill` futuro (T5 duração-alvo explícita, T6 capacidade por fórmula/prefixo); `mixed` orquestrador, laboratório prática guiada. Não presumir que tipo `fill` existe no aplicativo. Conferir [types.ts](https://github.com/guilhermecd/clubedaharmonia/blob/e41f1e8401ee95915b83c2fbbc04cc25287c6db2/packages/games/src/trail/types.ts), [progress.ts](https://github.com/guilhermecd/clubedaharmonia/blob/e41f1e8401ee95915b83c2fbbc04cc25287c6db2/packages/games/src/trail/progress.ts), [stages.ts](https://github.com/guilhermecd/clubedaharmonia/blob/e41f1e8401ee95915b83c2fbbc04cc25287c6db2/packages/games/src/trail/stages.ts) e [trail.test.ts](https://github.com/guilhermecd/clubedaharmonia/blob/e41f1e8401ee95915b83c2fbbc04cc25287c6db2/packages/games/src/trail/trail.test.ts) antes de autorização de implementação; testes referenciam YAML ativo, D17 acumulativo confirmado na leitura anterior, não teste executado.

## 3. Correspondência documental proposta (não contrato ativo)

| Conceito normalizado | Representações existentes / tratamento | Condição |
|---|---|---|
| stageId, partId, levelId | preservar T1–T7 e identificador original, não usar ordinal sozinho | obrigatório |
| contentVersion | version/contentVersion e revisão; conservar versão original | obrigatório |
| objectiveId | T1-O… a T5-O…; T6 IDs textuais existentes, T7 IDs T7.x.Ny e skills preservados, origem explicitada | obrigatório |
| game / family / variant | aliases acima; fill duration/measure; mixed seleção de famílias | obrigatório, variante condicional |
| recipe | cotas por família e origem, aridade e exceções; T6/T7 A/B/C | obrigatório |
| rules | alcance, gabaritos, equivalência, parcial (partialCountsAsCorrect/partialCountsAsPass), não pontuar ~ | obrigatório |
| progression | roundsOnLastLevel/finalReviewRounds, piloto separado, acumuladas | obrigatório |
| evidence | objetivo/versão/origem, competência primária e complementares, componentes, ajuda, válido, momento | obrigatório para avaliação |
| stimulus | alturas MIDI, duração em unidades inteiras, referência e áudio, assinatura semântica | conforme família |
| migration | origem e destino por versão/ID, desbloqueio histórico distinto de evidência | se versão mudou |

| Etapa | Pontos específicos de mapeamento |
|---|---|
| T1 | 24→22 níveis; mapear predecessores explicitamente no registro T1, laboratório guiado não vira evidência |
| T2 | 18 níveis, recortes/registro e montagem nominal; todas ocorrências válidas quando nome |
| T3 | 16 níveis, staff-placement/place; gabaritos de posição e teclado por registro, sequência nominal/instrumental |
| T4 | 14 níveis, T4.8 v1 hastes ≠ T4.8 v2 percepção; transcrição e alcance completo |
| T5 | 18→19 níveis, novo T5.2 N3; conservar outros IDs e ordem local; fill duration e assinatura rítmica |
| T6 | 17 IDs existentes, 19 receitas; fill measure e prefixo; rotação final A/B/C por regime e versão |

A tabela é correspondência conceitual; ainda não foi feito inventário campo a campo de todos os YAMLs e contratos do app. Antes da implementação produzir mapa exato de cada ID legado, resolver campos ausentes, definir schema aprovado, validar cada configuração e equivalência de comportamento, sem alteração silenciosa. T5 serialização JSON compatível YAML 1.2 precisa ser testada no parser efetivo. Não substituir YAML por simples renomeação; fixtures e testes de regressão após autorização.

## 4. Migração e aceitação

Preservar desbloqueios, conclusões e tentativas; não misturar conteúdo de versões numa tentativa. T4.8 v1 histórico de hastes, não evidência auditiva nem aprovação automática de T5.2 N3; disponibilizar recuperação sem bloqueio retroativo. T1 níveis reorganizados exigem correspondência semântica; novos objetivos não herdarem domínio inexistente. Rodadas boas acumuladas, falha não zera. Liberação docente preservada e separada. Planejar migração idempotente, prévia de diferenças, reversão e teste com dados sintéticos antes de dados reais; nenhum merge/implantação automática. Aceite técnico: verificar todos os mapas de IDs, catálogo, schema, renderização, áudio, gabaritos, progressão, migração, licenças e revisão humana. Só ativar com autorização expressa.

Extensão T7: 23 IDs/skills preservados; 25 receitas, revisão com origem, pitch_path variante find, mainGame: place por nível, reviewOrigins, piso/teto e piloto separado são requisitos documentais, não API existente. Separar nome-base/oitava escrita, sinal impresso, alteração efetiva, MIDI e contexto da ligadura. Verificar campo a campo e gabaritos antes de ativar; preservar tentativas v1.1 e não misturar versões. Não modificar código/testes.

## Complemento pós-PR #29

Esquema clube-trilha/1 aprovado conceitualmente no PR #30; nenhuma conversão autorizada nesta entrega. Preservar configurações ativas e históricas. PR #31: T4 v2.0 desativada, migração simulada; 14 níveis pedagógicos, relatório 15 pendente de investigação sem hipótese causal. TRA O09 decisão C09+C08+C07, divergência técnica pendente. Separar competências do objetivo, possibilidades da família e evidências do item; modalidade visual/auditiva distinta do formato da tarefa; origem e revisão distintas. Adequação T3 em início, sem novos requisitos técnicos. Mapa T7 é documental, não API. Nenhum código ou progressão alterado.


## T8 — 18/12/2026
Especificação pedagógica aprovada, integração documental proposta; V1–V5, extensões técnicas, conversão e ativação pendentes. [T8](../trilha/T8-escala-maior/README.md). Não alterar configurações ativas.
