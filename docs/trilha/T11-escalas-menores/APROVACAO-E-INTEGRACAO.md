# T11 — Registro de aprovação e integração documental

20/12/2026. Este registro fixa o estado atual da T11. Os demais arquivos da pasta foram integrados **exatamente como entregues** (pacote `T11-Clube-da-Harmonia-v1.1.zip`, proposta v1.1, base `main` `472e788ba39fea88eab6e9f5e05ec1dcc8c66123`, já com a T10 integrada). As menções a "proposta", "aguardando aprovação do proprietário", "C23 proposta" e "não abrir branch antes disso" nesses arquivos são **históricas**: descrevem o estado antes da decisão abaixo. O valor `C23_proposta` no `CONFIGURACAO.yaml` também foi mantido como veio. Nenhum conteúdo pedagógico foi reescrito na integração.

## 1. Estados distintos

| Estado | Situação da T11 | Observação |
|---|---|---|
| Aprovação pedagógica do proprietário | **Aprovada** (pedido de integração do proprietário em 20/12/2026, nos mesmos termos da T10) | Escopo, 10 partes, 23 níveis e objetivos, 48 famílias, 25 receitas, C23, decisões T11-P01 a T11-P21 e atualizações T11-R01 a T11-R04. |
| Validação empírica (V1–V5) | **Não iniciada** | Nenhum parecer de César e Renan, teste técnico, sessão com alunos, comparação D11 × híbrido ou retenção. A aprovação não declara eficácia nem aptidão para produção. |
| Implementação | **Feita** em 29/12/2026; aprovada pelo proprietário na revisão do PR #90 (T11-I01 a I06) | Registro em [IMPLEMENTACAO](IMPLEMENTACAO.md). Em 20/12/2026 não havia código, e o `CONFIGURACAO.yaml` é organização local da proposta: não é configuração ativa, API nem esquema `clube-trilha/1`; o adaptador para os consumidores YAML continua pendente. |
| Ativação | **Não ativada em produção** | Aberta só na homologação e no desenvolvimento. Híbrido inativo (`pilot_active: false`), CP inativo e sem bloqueio (`CP_experimental.active: false`). |

A autoauditoria ([AUDITORIA](AUDITORIA.md)) e a conferência ([CONFERENCIA](CONFERENCIA.md)) do pacote não são parecer independente.

## 2. C23 na matriz geral

A C23 deixa de ser "proposta" e entra na [matriz de competências v0.12](../../metodologia/MATRIZ-COMPETENCIAS-T1-T11-v0.12.md) como a 23ª competência, com ID estável, no modelo da C20 (T8), C21 (T9) e C22 (T10):

- **C23 — Compreensão, construção e percepção das escalas menores.** Dimensões `a` contraste homônimo e terça (T11.1), `b` estrutura e construção natural (T11.2), `c` relativas e homônimas (T11.3), `d` armadura (T11.4), `e` harmônica e sensível (T11.5), `f` melódica clássica (T11.6), `g` representação e escrita (T11.7), `h` percepção (T11.8), `i` aplicação musical (T11.9). T11.10.N1 (revisão) conserva a origem de cada item, sem crédito automático.
- As dimensões `a`–`i` são subdivisões da C23, **não novos IDs gerais**.
- Evidência só quando a operação é indispensável; modalidade auditiva só com som indispensável antes da resposta. Classificar uma escala inteira não dá C22.h.
- **C22 preservada como oficial**, com crédito só por operação indispensável: EMN04 dá C22.d só na variante de qualidade; EMN20 dá C22.e só na 2A, C22.d só na 2m e C22.c quando a distância é exigida.
- **CP da C23 experimental, sem bloqueio:** dois momentos prospectivos de 42 itens, ≥34 em cada, subamostra auditiva `h` ≥4/5 e cobertura essencial correta; c/d precisam de bloco complementar ([VALIDACAO-PEDAGOGICA](VALIDACAO-PEDAGOGICA.md)). Dia 30 só com condição própria.
- **C21 e C22 mantêm seus estados:** CP experimental sem bloqueio em ambas; C21.b sem certificação por cobertura cruzada insuficiente. A T11 não muda nenhum critério delas.

## 3. Parâmetros auditivos que dependem de calibração

Os valores abaixo estão na ficha e no YAML como especificação. Nenhum foi medido em aparelho; só podem ser fixados depois de V2 (técnica) e V3/V4 (uso). Os níveis são **relativos** ("mesma intensidade"); não há valor em dB SPL, que exigiria calibração por aparelho.

| Parâmetro | Valor proposto | Onde | O que precisa ser verificado |
|---|---|---|---|
| Duração de cada nota | 400 ms | FICHA §Mecânicas; `audio.note_ms` | Clareza dos graus 6/7 em escalas completas; igualdade entre alternativas |
| Intervalo entre ataques | 500 ms | `audio.ioi_ms` | Escalas de 8 e 15 ataques sem fadiga nem perda de contorno |
| Pausa entre estímulos | 600 ms | `audio.gap_between_ms` | Separação nas comparações de duas escalas |
| Extensão sonora | MIDI 36–84 (Dó2–Dó6), tônicas abaixo de Dó5 | `audio.range_midi`; FICHA | Qualidade das amostras de piano nos extremos graves |
| Intensidade, articulação, registro inicial, ritmo e número de ataques | iguais entre alternativas | FICHA | Que nenhum deles indique a forma da escala |
| Variação de registro | entre itens, nunca dentro do contraste | FICHA | Que o registro absoluto não preveja a resposta |
| Teste de som neutro e volume ajustável | antes da escuta | FICHA §Acessibilidade | Funcionamento em celular, sem dar pista |

**Diferença em relação à T10, a resolver em V2:** a T10 propõe 500/650/700 ms e MIDI 48–79; a T11, 400/500/600 ms e MIDI 36–84. As duas propostas foram mantidas como vieram. Se o motor de som for comum, V2 deve decidir se os valores ficam por etapa ou se harmonizam, com registro da decisão.

Regras que não dependem de calibração continuam normativas: áudio integral antes de confirmar, replay livre, falha de som permite repetir e trocar sem penalidade e nunca vira item visual com evidência de escuta, natural e melódica clássica descendentes não aparecem como alternativas distintas, e escuta classificada por padrão, nunca por emoção.

## 4. Decisões locais preservadas

- **Revisão T11.10 com dez famílias** (T11-P10): formas A/B/C com nove partes de origem e uma segunda escuta, reaproveitando a exceção de dez famílias já usada na T7 e na T8. É decisão específica da T11.
- **Nenhuma exceção de cota de jogo longo:** nenhuma receita passa de quatro `place`, `spot` ou `sequence`.
- **Cinco tônicas obrigatórias** (Lá, Mi, Si, Ré, Sol) e duas opcionais (Fá♯, Dó, com armadura fornecida); sem ciclo completo nem acidentes duplos (T11-P02, P03, P18).

## 5. Pendências preservadas

- **V1–V5** ([VALIDACAO-PEDAGOGICA](VALIDACAO-PEDAGOGICA.md)), sem exceção, incluindo cobertura do CP, duração do áudio, leitura com sinais locais, validade dos distratores e independência auditiva.
- Do [registro de decisões](REGISTRO-DE-DECISOES.md): a aprovação de T11-P01 a P21 e da C23 fica cumprida por este registro; a integração da C23 na matriz e dos totais fica cumprida nesta integração, sem nova versão da metodologia, do contrato dos jogos ou do plano de validação. Continuam pendentes: esquema `clube-trilha/1` e consumidores YAML, geradores, renderizador, catálogo adicional, dia 30 e atividades do laboratório.
- **Compatibilidade definitiva com a T12:** a pasta da T12 ainda não existe. A [TRANSICAO-T12](TRANSICAO-T12.md) é ponte conceitual (graus 1/3/5 isolados, sem acordes nem cifras), não escopo aprovado da T12.
- A [TRANSICAO-T11](../T10-intervalos/TRANSICAO-T11.md) da T10 continua como estava; a compatibilização curricular T10–T11 foi feita na própria proposta v1.1 (CC13, T11-R01 a R03).
- **D19** continua aberta.

Observação da conferência: a ficha nomeia a revisão como "T11.10 · Revisão integrada", sem o rótulo `T11.10.N1` usado no YAML; como a parte tem um nível só, não há ambiguidade.

Nenhuma migração, ativação, alteração de código ou merge foi feita nesta integração.
