# Receitas que precisam de decisão pedagógica

Auditoria de repetitividade, 2ª versão (28/12/2026). Cada linha foi uma proposta para o Guilherme decidir, com os números medidos pelos geradores reais (`main` 4de5236).

**Decisões de 28/12/2026 (Fase 11.3, Frente C),** tomadas com os números refeitos no motor real depois das Frentes A e B ([COMPARATIVO-FASE-11-3.md](COMPARATIVO-FASE-11-3.md), seção 1). O registro de cada decisão está no `REGISTRO-DE-DECISOES.md` da etapa (IDs `Tn-FCx`):

- **Cotas mudadas:** T8.1 N2 (EM04×1 · EM05×4 · EM06×5), T8.1 N1 (EM02×2 · EM03×4), T6.2 N1 (A2×5 · A3×1), T9.2 N2 (AC13×1 · AC15×2) e T9.3 N2 (AC20×1 · AC22×2).
- **Repetição aceita como fluência, sem mudar a receita** (cada uma com o motivo próprio no registro da etapa): T3.3 N1, T3.5 N1, T5.2 N1, T5.3 N1 (a proposta FV×3 · VC×4 só movia a repetição para o VC), T5.3 N2, T5.5 N1, T6.7 N1, T8.2 N3, T9.4 N1, T9.5 N1 e T9.5 N2 (repartir as cotas registrado como possibilidade futura, T9-FC5).
- **Mantida a receita atual:** T5.7 N1 (T5-FC5: AI×3 · AS×4 reduzia a repetição na rodada, 14,8% → 4,4%, mas aumentava a sobreposição entre rodadas, 55% → 62%).
- **Adiadas para a validação pedagógica:** T3.4 N1 (NM×5 · SP×3) e T3.5 N1 (NM×4 · CP×3) (T3-FC3).
- **Rejeitada:** T4.1 N1 REF×1 · CLV×3 (T4-FC1).
- **Correções de consistência** (seção 6, depois da análise da seção 5): T6.8 N1 e N2 com 10 questões distintas (T6-CS1); T8.10 B com EM05 no lugar da EM04 (T8-CS1); T9.9 B mantida, com a incompatibilidade registrada (T9-CS1).

As tabelas abaixo são as propostas como foram apresentadas, com os números do protótipo.

## Como ler

- **Receita:** família × cota por rodada; entre parênteses, quantas questões diferentes a família produziu em 10.000 sorteios (assinatura K3 revisada; ver `RELATORIO.md`, seção 4).
- **Na rodada:** % das 10 questões que repetem outra da mesma rodada. Três colunas: hoje → com a frente A (protótipo) → piso teórico (mínimo inevitável com a receita atual).
- **Rodada anterior:** % das 10 questões que já estavam na rodada anterior. Hoje → com A + B (memória de 3 rodadas, protótipo) → piso teórico.
- Os **pisos são limites inferiores estimados**, não resultados garantidos (seção 13 do relatório). Os valores "com A/B" vêm de um protótipo fora do produto: são estimativas, não medições do app.
- **Encaminhamento:** **R** = só mudando a receita ou o gerador (decisão pedagógica); **T** = a frente técnica resolve sem mudar receita; **F** = repetição curricular de fluência, para confirmar ou rever (decisão pedagógica, sem urgência).

## 1. Os 9 níveis com repetição forçada dentro da rodada (1ª versão)

Um nível entra aqui quando alguma família tem cota maior que o número de questões que consegue produzir. Na 2ª versão, com as assinaturas revisadas, **T2.2 N1 e T5.1 N1 saíram**: a janela do teclado passou a contar como diferença, e o REG da T5.1 N1 tem 3 formas para cota 2. Sobram 7.

| Nível | Receita atual | Na rodada (hoje → A → piso) | Rodada anterior (hoje → A+B → piso) | Causa | Proposta | Justificativa | Enc. |
|---|---|---|---|---|---|---|---|
| **T8.1 N2** | EM04×3 (1) · EM05×3 (106) · EM06×4 (12) | 20 → 20 → 20 | 44 → 35 → 30 | EM04 só tem 1 questão possível: Dó maior subindo, com a tônica dada. As 3 da rodada são a mesma construção com o banco embaralhado | **EM04×1 · EM05×4 · EM06×5** (sua proposta, avaliada) | No protótipo (seção 3): 0% de repetição na rodada; rodada anterior 33% com a receita nova e 18% somando a frente B; nenhuma rodada impossível; todas as questões continuam sendo de Dó maior, com o mesmo objetivo. A construção integral continua em toda rodada, uma vez só. A ficha já registra "três EM04 integrais; medir duração". Na jornada mínima, a construção idêntica de Dó maior cai de 7 para 3 vezes. **Descartado:** construir de Ré a Ré com as notas de Dó maior. Isso é outro modo (dórico), não a escala de Dó maior, e foi um erro sugerir isso na 1ª versão | R |
| **T8.1 N1** | EM01×4 (20) · EM02×3 (2) · EM03×3 (360) | 11,9 → 10 → 10 | 39 → 30 → 30 | EM02 ("sobe ou desce?") tem 2 questões possíveis, uma por direção; com 3 por rodada, uma sempre repete | **EM02×2 · EM03×4** (EM01 mantido) | Com 2 EM02, cada direção sai uma vez por rodada, equilíbrio exato. O EM03 (erro de ordem, 360 formas) já trabalha a ordem de Dó maior no mesmo objetivo | R |
| **T6.2 N1** | A1×4 (8) · A2×4 (36) · A3×2 (1) | 11 → 10 → 10 | 46 → 29 → 20 | A3 ("qual desenho começa forte?") tem 1 questão possível; muda só a ordem dos 4 diagramas | **A3×1 · A2×5** | O A3 continua como âncora visual do acento inicial. O A2 (comparar intensidade, 36 formas) é do mesmo objetivo, `localizar_acento`. Variar o próprio A3 exigiria compassos que só chegam na T6.3 | R |
| **T9.2 N2** | AC09×2 · AC10×2 · AC11×1 · AC12×1 · **AC13×2 (1)** · AC14×1 · AC15×1 (40) | 10 → 10 → 10 | 48 → 23 → 20 | AC13 ("ordene Dó♯ e Fá♯") tem 1 questão possível com dois sustenidos | **AC13×1 · AC15×2** | O AC15 (achar o erro de ordem dos sustenidos, 40 formas) é do mesmo objetivo, O05 (ordem). Ordenar 3 ou mais sustenidos anteciparia conteúdo, então não é opção | R |
| **T9.3 N2** | AC16×2 · AC17×2 · AC18×1 · AC19×1 · **AC20×2 (1)** · AC21×1 · AC22×1 (36) | 10 → 10 → 10 | 48 → 23 → 20 | o mesmo, com bemóis (Si♭ Mi♭) | **AC20×1 · AC22×2** | Espelho da T9.2 N2, objetivo O07 | R |
| **T5.3 N1** | FV×4 (3) · VF×3 (3) · VC×3 (4) | 24,1 → 12,4 → 10 | 80 → 88 → 90 | FV ("quanto vale a figura?") tem 3 questões, uma por figura ensinada. A **posição da resposta decide a figura**, porque as opções ficam sempre na mesma ordem. Com 4 por rodada, uma sempre repete | **FV×3 · VF×3 · VC×4**, junto com a frente A | Com a cota igual ao banco e as posições sem reposição (frente A), cada figura sai uma vez por família e por rodada. A receita sozinha não basta (seção 3). A sobreposição entre rodadas continua alta porque só há 3 figuras (curricular; ver F na seção 2) | R |
| **T5.7 N1** | AI×4 (3) · AS×3 (6) · AL×3 (5) | 19,6 → 10 → 10 | 67 → 53 → 50 | AI ("que figura é este som?") tem 3 questões, amarradas à posição; cota 4 | **AI×3 · AS×4**, junto com a frente A | Mesmo desenho da T5.3 N1. O AS (escolher o áudio do símbolo, 6 formas) é do mesmo objetivo auditivo | R |
| ~~T2.2 N1~~ | D1×4 (6 com janela) · D2×4 (12) · D3×2 (28) | 5 → 0 → 0 | 40 → 24 → 20 | Na 1ª versão, "toque o Dó" em outra janela do teclado contava como repetida | **sem mudança de receita** | A ficha pede "recortes Mi/Fá/Si": achar o Dó em recortes diferentes é o objetivo do nível. A frente A cobre o resto | T |
| ~~T5.1 N1~~ | PC×4 (7) · PI×2 (18) · PR×2 (18) · REG×2 (3) | 3,2 → 0 → 0 | 41 → 23 → 20 | repetição evitável, não forçada | **sem mudança** | A frente A resolve | T |

## 2. Os 17 níveis com sobreposição teórica elevada entre rodadas (1ª versão)

São os níveis em que, mesmo sem nenhuma repetição evitável, metade ou mais de uma rodada repetiria a anterior: o banco do nível é pequeno demais para a receita. Na 2ª versão, **T2.2 N1, T2.6 N1, T6.7 N1 e T8.2 N3** caíram abaixo de 50% de piso (janela do teclado e sons comparados agora contam). Sobram 13. Todos estão listados, com os 4 que saíram riscados.

| Nível | Receita atual | Na rodada (hoje → A → piso) | Rodada anterior (hoje → A+B → piso) | Causa | Proposta | Justificativa | Enc. |
|---|---|---|---|---|---|---|---|
| T9.5 N2 | AC31×1 (5) · AC33×1 (5) · AC35×4 (4) · AC36×4 (4) | 0 → 0 → 0 | 84 → 80 → 80 | converter armaduras de sol para fá e vice-versa: 4 casos de cada lado, todos em toda rodada | **confirmar como fluência** ou **AC35×3 · AC36×3 · AC31×2 · AC33×2** | Hoje toda rodada faz as 8 conversões possíveis. Se o objetivo é automatizar, está certo. Se for avaliar, a segunda receita mantém as conversões e alterna com construção (O11/O12) | F |
| T9.5 N1 | AC31×4 (5) · AC32×1 (2) · AC33×4 (5) · AC34×1 (2) | 0 → 0 → 0 | 75 → 64 → 60 | construir as 5 armaduras estudadas em cada clave | **confirmar como fluência** | Escrever as armaduras até automatizar é o objetivo do nível; ampliar anteciparia armaduras ainda não estudadas | F |
| T5.3 N1 | (seção 1) | | 80 → 88 → 90 | só 3 figuras ensinadas | (seção 1) + **confirmar** | curricular | R + F |
| T5.2 N1 | FN×4 (4) · NF×4 (4) · FB×2 (4) | 18,4 → **0** → 0 | 74 → 82 → 80 | 4 figuras; a posição da resposta decide a figura | **sem mudança de receita**; a frente A (sem reposição das posições) zera a repetição na rodada | Cada rodada passa a mostrar as 4 figuras uma vez em cada família, o que é o próprio objetivo (reconhecer as 4). Por isso a sobreposição sobe: é cobertura completa, não defeito | T + F |
| T5.5 N1 | RN×4 (4) · NR×3 (4) · RP×3 (4) | 13,3 → **0** → 0 | 74 → 83 → 80 | 4 pausas; posição amarrada | igual à T5.2 N1 | idem | T + F |
| T5.3 N2 | FV×4 (4) · VF×3 (4) · VC×3 (6) | 15,7 → **0,1** → 0 | 67 → 69 → 60 | 4 figuras | sem mudança; frente A | idem | T + F |
| T6.8 N1 | O1×4 (4) · O2×4 (4) · O3×2 (4) | 19,1 → 7,3 → 0 | 71 → 76 → 80 | 4 padrões de agrupamento por família (binário e ternário) | **frente A** + decidir se vale **variar andamento ou timbre** dos mesmos padrões | Ouvir o mesmo padrão em outro andamento é transferência legítima para a percepção, sem conteúdo novo. Precisa de aprovação, porque muda o estímulo auditivo | T + R (opcional) |
| T3.3 N1 | NM×4 (4) · SG×3 (4) · VZ×3 (6) | 6,4 → 0,2 → 0 | 76 → 70 → 60 | só as notas apresentadas na T3.3; NM amarrado à posição | **confirmar como fluência** | Ampliar as notas anteciparia a T3.4 | F |
| T4.1 N1 | NOM×4 (4) · REF×2 (2) · CLV×2 (8) · VIZ×2 (6) | 17,3 → 1,2 → 0 | 55 → 59 → 60 | primeiras notas da clave de fá; REF tem 2 formas ("qual é Fá?" entre Mi3 e Fá3) e as duas saem em toda rodada | **REF×1 · CLV×3** (opcional) | O REF é a âncora da clave; uma vez por rodada basta. O CLV (8 formas) é do mesmo objetivo | R (opcional) |
| T3.5 N1 | NM×5 (5) · PN×3 (5) · CP×2 (40) | 18,1 → 2,1 → 0 | 56 → 58 → 60 | as 5 notas novas saem todas em toda rodada | **confirmar** ou **NM×4 · CP×3** | O CP (comparar alturas) usa as mesmas notas com outra operação | F (ou R) |
| T3.4 N1 | NM×6 (7) · SP×2 (30) · PN×2 (7) | 19,2 → **0,6** → 0 | 42 → 48 → 50 | 6 de 7 notas por rodada | **frente A**; depois, se ainda incomodar, **NM×5 · SP×3** | O SP (escolher a posição pedida, 30 formas) avalia a mesma competência (C08/C06) | T (R opcional) |
| T5.7 N1 | (seção 1) | | 67 → 53 → 50 | 3 figuras pelo som | (seção 1) | | R |
| T9.4 N1 | AC23×4 (5) · AC24×4 (10) · AC25×2 (2) | 9,1 → 5,7 → 0 | 62 → 54 → 50 | AC25 ordena Ré maior ou Si♭ maior (2 formas, as duas em toda rodada); AC23 usa 4 de 5 | **confirmar** | Ré e Si♭ são as escalas da etapa. Fazer as duas em toda rodada é equilíbrio, não defeito | F |
| ~~T2.2 N1~~ | (seção 1) | | 40 → 24 → 20 | | sem mudança | | T |
| ~~T2.6 N1~~ | R1×6 (18) · R2×2 (8) · R3×2 (8) | 1,7 → 0,3 → 0 | 40 → 16 → 0 | repetição evitável (janela do teclado conta) | sem mudança | a frente B resolve | T |
| ~~T6.7 N1~~ | P1×2 (2) · P2×2 (2) · P3×2 (4) · P4×4 (12) | 1,8 → 0 → 0 | 64 → 48 → 40 | P1/P2 ("quanto o ponto acrescenta?", "quanto dura a pontuada?") têm 2 formas cada: mínima e semínima pontuadas | **confirmar** | São as duas figuras pontuadas estudadas | F |
| ~~T8.2 N3~~ | EM14×3 (6) · EM15×2 (2) · EM16×1 (2) · EM17×4 (6) | 3,5 → 0 → 0 | 64 → 51 → 40 | EM15 (trecho de Dó maior no teclado) tem 2 formas | **confirmar**, ou estudar trechos de Dó maior que comecem em outras notas, **sempre como trecho de Dó maior** e nunca como escala de outra nota | O cuidado é o mesmo do Ré a Ré: um trecho Mi-Fá-Sol-Lá de Dó maior é legítimo; chamar Ré-Mi-Fá-Sol-Lá-Si-Dó-Ré de "escala" não é | F (R opcional) |

## 3. Propostas de receita simuladas

Cada proposta foi sorteada no protótipo (`scripts/proto.ts`, retirado depois do motor da rodada inteira; no Git até `a3e1443`, 300 rodadas em 30 sequências de 10) com a spec real do nível; só as cotas mudam. Saída em `dados/prototipo-propostas.csv`. "Sem A" = motor atual com a receita nova; "com A" = mais a frente A; "com A+B" = mais a memória das 3 últimas rodadas.

| Proposta | Na rodada: atual → sem A → com A | Rodada anterior: atual → sem A → com A+B | 3 anteriores: atual → com A+B | Rodadas impossíveis |
|---|---|---|---|---|
| T8.1 N2 · EM04×1 · EM05×4 · EM06×5 | 20 → **0** → 0 | 44 → 33 → **18** | 59 → 49 | 0 |
| T8.1 N1 · EM01×4 · EM02×2 · EM03×4 | 12 → 2,3 → **0** | 39 → 28 → 20 | 48 → 21 | 0 |
| T6.2 N1 · A1×4 · A2×5 · A3×1 | 11 → 2,1 → **0** | 46 → 36 → 18 | 64 → 45 | 0 |
| T9.2 N2 · AC13×1 · AC15×2 | 10 → **0** → 0 | 48 → 38 → **13** | 68 → 51 | 0 |
| T9.3 N2 · AC20×1 · AC22×2 | 10 → **0** → 0 | 48 → 39 → **13** | 68 → 51 | 0 |
| T5.3 N1 · FV×3 · VF×3 · VC×4 | 24 → 22,5 → **2** | 80 → 79 → 98,5 | 96 → 99,9 | 0 |
| T5.7 N1 · AI×3 · AS×4 · AL×3 | 20 → 14,7 → **0,1** | 67 → 66 → 60 | 87 → 95 | 0 |
| T4.1 N1 · REF×1 · CLV×3 (opcional) | 17 → 14,6 → 1,1 | 55 → 49 → 39 | 80 → 88 | 0 |
| T3.4 N1 · NM×5 · SP×3 (opcional) | 19 → 14,6 → 0 | 42 → 35 → 30 | 66 → 56 | 0 |
| T3.5 N1 · NM×4 · CP×3 (opcional) | 18 → 12,4 → 0,2 | 56 → 45 → 40 | 76 → 67 | 0 |
| T9.5 N2 · AC35×3 · AC36×3 · AC31×2 · AC33×2 (se não for fluência) | 0 → 0 → 0 | 84 → 61 → 52 | 89 → 86 | 0 |

Leitura:

- **Na T5.3 N1 e na T5.7 N1, a receita sozinha não resolve.** Como a posição da resposta decide a figura, a repetição só cai quando a receita nova vem junto com a frente A (posições sem reposição). Com a receita atual, a frente A para nos pisos de 12% e 10%.
- **Nas mesmas duas, a sobreposição entre rodadas sobe com a frente A** (até 98–100%). Isso é esperado: cada rodada passa a mostrar todas as figuras do nível, uma vez cada. Com 3 figuras ensinadas, não há o que variar entre rodadas sem antecipar conteúdo. Por isso elas também estão como **F**.
- Nas outras, a receita nova já resolve a repetição na rodada, ou quase. A frente B reduz pela metade a sobreposição com a rodada anterior.

## 4. Resumo das decisões pedidas

1. **Mudanças de receita recomendadas** (as 7 com repetição forçada): T8.1 N2, T8.1 N1, T6.2 N1, T9.2 N2, T9.3 N2, T5.3 N1 e T5.7 N1. Todas trocam cota entre famílias **do mesmo objetivo**. Nenhuma introduz conteúdo novo, e nenhuma mexe na progressão (D11/D17) ou na correção.
2. **Para confirmar como fluência** (repetição curricular): T9.5 N1/N2, T5.2 N1, T5.3 N1/N2, T5.5 N1, T3.3 N1, T3.5 N1, T9.4 N1, T6.7 N1 e T8.2 N3. A proposta padrão é **não mudar** e registrar na ficha que a repetição é intencional.
3. **Opcionais, depois das frentes A e B:** T4.1 N1 (REF×1), T3.4 N1 (NM×5), T6.8 N1 (variar andamento ou timbre).

Cada mudança de receita aprovada exige atualizar a ficha, o `CONFIGURACAO.yaml`, o registro de decisões e a evidência por família da etapa, no mesmo PR. Para isso valem as regras já em uso (`versions.test.ts`, contrato pedagógico).

## 5. Análises pedidas em 28/12/2026 (antes das correções da seção 6)

Números do motor atual (Fases 11.1 a 11.3, com memória; `dados/fase-11-3/`). Os pisos são estimativas pelo tamanho dos bancos, não medições.

### 5.1 T6.8 N1: manter, variar o andamento ou variar o timbre

**Hoje:** O1×4 · O2×4 · O3×2, cada família com 4 questões possíveis (2 métricas × 2 timbres, clique e madeira). A rodada mostra quase todo o banco: repetição dentro da rodada de 7% (O1 10,6%, O2 6,9%), sobreposição com a rodada anterior de 76% e com as 3 anteriores de 97%. O objetivo é distinguir agrupamentos de 2 e 3 tempos pelo acento (`distinguir_binario_ternario`).

**Os 7% dentro da rodada são deficiência do gerador, não do banco.** A ficha pede "duas perguntas de cada métrica" no O1 e no O2 e diz que "o banco tem combinações de métrica, tipo e áudio suficientes para 10 itens distintos". Com 2 métricas × 2 timbres, as duas perguntas de 2/4 podem ter timbres diferentes, mas o timbre se alterna pela rodada inteira (`timbreOf`, `evenly`), sem olhar a métrica, e às vezes as duas saem com o mesmo timbre. As candidatas da Fase 11.1 não trocam o timbre sem quebrar essa alternância. Alternar o timbre dentro de cada família e métrica zeraria esses 7% sem estímulo novo, sem mudar a receita e sem ligar timbre a métrica (a cada rodada a combinação muda).

| | Manter (com o ajuste do gerador) | Variar o andamento | Variar o timbre |
|---|---|---|---|
| O que muda | nada no som; timbre alternado por família e métrica | entre perguntas (nunca dentro de uma), por exemplo 72, 80 e 88 batidas/min | um terceiro timbre entre perguntas, por exemplo a nota lá 4 que a T6.8 N2 já usa (T6-I02) |
| Questões possíveis por família | 4 | 12 (× 3 andamentos) | 6 (× 3 timbres) |
| Repetição dentro da rodada (piso) | 0 | 0 | 0 |
| Sobreposição com a anterior (piso) | cerca de 80% | perto de 0 | cerca de 40% |
| Dificuldade | igual | muda: a 88 o trecho dura 8,2 s, a 72, 10 s; andamento mais rápido pode fazer o aluno agrupar os pulsos em unidades maiores (2 virar 4) | igual, se o acento continuar claro; um timbre sustentado pode apagar a diferença entre forte e fraco, que a ficha proíbe |
| Competência | preservada | preservada se a faixa for estreita; a ficha pede medir tempo total e fadiga "antes de decidir variar velocidade" (V3) | preservada; a ficha já pede "variar timbre entre perguntas" e "nunca fazer um timbre corresponder sempre a um compasso" |
| Custo e risco | baixo, só gerador; teste de som igual | médio: sons novos, teste "som conferido contra a música", decisão pedagógica e medição com alunos | baixo a médio: som já existente, teste de som, conferir o acento no celular |

**Recomendação:** primeiro o ajuste do gerador (atende a ficha, sem mudar som nem receita). Depois, se a repetição entre rodadas incomodar na validação, variar o timbre antes do andamento: a ficha já prevê isso e não mexe na dificuldade. O andamento só depois da medição de duração e fadiga que a própria ficha pede. Nada disso foi implementado.

### 5.2 Revisões T8.10 B (EM04) e T9.9 B (AC13 e AC20)

**O que acontece:** na variante B, que se repete enquanto o aluno não alcança 8 (D17), EM04, AC13 e AC20 saem iguais toda vez. Com a memória, a sobreposição com a rodada anterior é de 10,6% na T8.10 B (1 questão de 10) e de 20% na T9.9 B (2 de 10). Isso é exatamente o que essas famílias repetem; o resto da variante já varia.

**Causa: limitação do universo da família escolhida, não falha do gerador nem necessidade pedagógica.**
- A EM04 vem da T8.1 N2 ("Ordenar Dó maior com repetição da tônica"): Dó maior subindo, com a tônica dada. Só existe uma questão, e o gerador a produz corretamente. A AC13 ("ordene dois sustenidos": Fá♯ e Dó♯) e a AC20 (Si♭ e Mi♭) também têm uma única resposta; os 4 cartões são fixos.
- A ficha da T8 pede, na revisão refeita, "repetir receita com novos itens", e a da T9 "resolva um novo item" em "trechos inéditos". Com essas famílias, a variante B não consegue cumprir isso: é uma inconsistência entre a especificação e as famílias escolhidas para a B.
- Não há necessidade pedagógica de repetir a mesma questão: a revisão quer recuperar o objetivo de origem, e outras famílias do mesmo objetivo têm questões novas.

**Alternativas (nenhuma aplicada):**
1. **Aceitar como âncora**, registrando que essas famílias são uma questão fixa da variante. Custo zero; sobra 1 questão (T8) ou 2 (T9) repetidas a cada refação.
2. **Trocar a família na variante B por outra do mesmo objetivo de origem** (mudança de receita da revisão, decisão pedagógica):
   - T8.10 B: EM04 → EM05 (T8.1 N2, mesmo objetivo C20.b, também construtiva, 106 formas: completar um trecho de Dó maior). Mantém a modalidade construtiva da variante.
   - T9.9 B: AC13 → AC15 (O05, achar o erro de ordem dos sustenidos, 40 formas) e AC20 → AC22 (O07, 36 formas). Mantém o objetivo, mas troca construção por identificação: a variante B perde 2 das suas questões construtivas (continua com AC36 e AC40). Trocar só uma das duas é um meio-termo.
3. **Ampliar a própria EM04, AC13 ou AC20 na revisão** (outra escala, outros sinais): **não recomendado.** Mudaria o objetivo de origem (Dó maior; os dois primeiros sinais) e anteciparia ou duplicaria outras famílias (EM25 e EM31; AC25).
4. **Mudar a regra de refação** (outra variante quando a B falha): **não recomendado.** Mexe na progressão D11/D17 para resolver um problema de receita.

**Recomendação:** a alternativa 2 na T8.10 B (EM04 → EM05), que preserva objetivo e modalidade. Na T9.9 B, decidir entre a alternativa 1 e trocar só uma das duas (por exemplo, AC20 → AC22), para não tirar duas construções da variante.

## 6. Correções de consistência (28/12/2026)

Autorizadas pelo Guilherme depois da seção 5, num PR próprio, sem reabrir as Frentes A, B e C. Medição no motor real: as 186 unidades, 100 sequências × 10 rodadas cada (1.000 rodadas), com a memória das 3 rodadas, contra a medição da Fase 11.3 (`dados/fase-11-3/` → `dados/consistencia-completa/`). Mudaram só as 4 unidades abaixo; as outras 182 saíram iguais em todos os indicadores.

| Unidade | Repetição na rodada % | Sobreposição com a anterior % | Com as 3 anteriores % |
|---|---|---|---|
| T6.8 N1 | 7,0 → 0 | 76,4 → 80,1 | 96,5 → 97,8 |
| T6.8 N2 | 2,3 → 0 | 30,5 → 26,2 | 89,2 → 90,8 |
| T6.9 N2 A (usa a O1) | 0 → 0 | 5,8 → 4,7 | 15,1 → 13,7 |
| T8.10 B | 0 → 0 | 10,6 → 0,8 | 19,7 → 9,7 |

Nas 186 unidades: repetição média na rodada 0,45 → 0,40%; unidades com 5% ou mais, 6 → 5; com 10% ou mais, 2 → 2 (T5.3 N1 e T5.7 N1, decididas na Frente C). Nenhuma rodada impossível; o tempo de montar uma rodada não mudou além do ruído da medição (média geral 2,41 → 2,52 ms; T6.8 N1 7,3 → 8,0 ms).

### 6.1 T6.8 N1 e N2 (T6-CS1): ajuste do gerador

- **O que mudou:** o timbre de O1 e O2 segue o compasso da pergunta. Cada compasso tem o seu rodízio de timbre, e a segunda pergunta do mesmo compasso na mesma família leva o outro timbre. Acento, andamento, timbres (`tick`, `wood`), cotas, objetivos e correção não mudaram.
- **Distinção efetiva, não só a assinatura:** um teste confere, em 1.000 rodadas de cada nível, o que o aluno encontra em cada questão (o que se pergunta, o compasso pedido, o timbre e os sons, em qualquer ordem): 10 diferentes em toda rodada. O mesmo teste lê o compasso dos próprios ganhos do som (o pulso forte acima de todos os outros) e confere que bate com o pedido. Pela API, 15 rodadas gravadas de cada nível, lidas do banco.
- **Regra do timbre preservada e reforçada:** cada compasso é ouvido nos dois timbres em toda rodada (antes, falhava em 0,8% das rodadas do N2). A primeira versão desta correção, com o rodízio por família e compasso, fazia isso falhar em 11,7% das rodadas do N2; foi descartada antes do commit.
- **Sobreposição entre rodadas no N1:** subiu para 80%, e não há como baixar sem mudar o universo. O N1 tem 12 questões possíveis e cada rodada mostra 10 delas, então duas rodadas seguidas compartilham pelo menos 8 das 10. Baixar isso exige variar o timbre ou o andamento (seção 5.1), que dependem de decisão e de medição com alunos.

### 6.2 T8.10 B (T8-CS1): EM05 no lugar da EM04

- **Equivalência conferida:** mesma origem (T8.1.N2), mesma competência (C20.b), mesma modalidade (construtiva). Em 300 rodadas de cada variante, B continua com 4 questões construtivas por rodada, entre elas duas escalas inteiras com a tônica nas duas pontas (EM27 Si♭ maior subindo e EM34 descendente).
- **Dificuldade:** o item fica menor (completar 1 a 3 notas de um trecho de 3 ou 4, contra montar as 8 da escala) e não mostra os dois Dós. Nas variantes A e C, o lugar da T8.1 já é visual (EM01, EM03), mais leve que a EM05. A regra de passagem não muda. **A dificuldade do item é menor; se isso pesar, a decisão volta para a validação (V3).**
- **Itens novos na refação:** em 500 alunos simulados com 3 rodadas B seguidas, mais de 97% receberam 3 EM05 diferentes (o teste exige isso); pela API, com o banco, as 3 rodadas B de um aluno vieram iguais ao sorteio com o histórico esperado e com 3 EM05 diferentes.

### 6.3 T9.9 B (T9-CS1): mantida, incompatibilidade registrada

Nenhuma alternativa dentro do currículo aprovado preserva ao mesmo tempo as duas questões construtivas, o equilíbrio entre sustenidos e bemóis, os objetivos (O05 e O07) e a dificuldade, aumentando a diversidade na refação:

| Alternativa | Construção | Sustenido e bemol | Objetivo | Diversidade na refação |
|---|---|---|---|---|
| AC25 (ordenar os sinais de Ré ou Si♭ maior) | sim | sim | não (O08) | não: mesma resposta, mesmos cartões |
| AC14 e AC21 (sinal que falta na ordem) | não (conceitual) | sim | sim | pouca (2 formas cada) |
| AC15 e AC22 (erro de ordem) | não (identificação) | sim | sim | sim; recusada pelo Guilherme |
| AC31, AC33 ou AC35 (construir ou converter armaduras) | sim | sim | não (O11 a O13; a T9.5 já está na B pela AC36) | sim |
| Variar os cartões distratores da AC13/AC20 | sim | sim | sim | não: mesma resposta e mesma operação |
| Trocar só quando a B é refeita | depende | sim | sim | muda a receita a cada tentativa |

A causa está no currículo: a ficha avalia só os dois primeiros sinais de cada tipo, então "ordene dois sustenidos" e "ordene dois bemóis" têm uma questão cada. A configuração fica como está, e o registro diz que é **incompatibilidade entre a diversidade esperada ("resolva um novo item") e o universo disponível, não fluência**. Efeito: 2 das 10 questões voltam iguais quando a B é refeita (20% de sobreposição com a rodada anterior). A decisão (aceitar ou rever o texto da ficha para essas duas origens) fica para a validação V2.
