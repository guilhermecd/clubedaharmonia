# Receitas que precisam de decisão pedagógica

Auditoria de repetitividade, 2ª versão (28/12/2026). Cada linha foi uma proposta para o Guilherme decidir, com os números medidos pelos geradores reais (`main` 4de5236).

**Decisões de 28/12/2026 (Fase 11.3, Frente C),** tomadas com os números refeitos no motor real depois das Frentes A e B ([COMPARATIVO-FASE-11-3.md](COMPARATIVO-FASE-11-3.md), seção 1). O registro de cada decisão está no `REGISTRO-DE-DECISOES.md` da etapa (IDs `Tn-FCx`):

- **Cotas mudadas:** T8.1 N2 (EM04×1 · EM05×4 · EM06×5), T8.1 N1 (EM02×2 · EM03×4), T6.2 N1 (A2×5 · A3×1), T9.2 N2 (AC13×1 · AC15×2) e T9.3 N2 (AC20×1 · AC22×2).
- **Repetição aceita como fluência, sem mudar a receita:** T5.3 N1 (a proposta FV×3 · VC×4 só movia a repetição para o VC), T3.3 N1, T3.5 N1, T5.2 N1, T5.3 N2, T5.5 N1, T6.7 N1, T8.2 N3, T9.4 N1, T9.5 N1 e T9.5 N2.
- **Sem decisão, ficam como estão:** T5.7 N1 (AI×3 · AS×4 rendia menos que o protótipo previa: 14,8% → 4,4% na rodada, com a sobreposição entre rodadas subindo de 55% para 62%), os opcionais T3.4 N1, T3.5 N1 (NM×4 · CP×3), T4.1 N1 e T9.5 N2 (repartir), e T6.8 N1 (variar andamento ou timbre).
- **Fora desta lista, vistos na Fase 11.2:** as revisões T8.10 B (EM04) e T9.9 B (AC13 e AC20) repetem a mesma questão em toda variante B; ficam para uma decisão à parte.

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

Cada proposta foi sorteada no protótipo (`scripts/proto.ts`, 300 rodadas em 30 sequências de 10) com a spec real do nível; só as cotas mudam. Saída em `dados/prototipo-propostas.csv`. "Sem A" = motor atual com a receita nova; "com A" = mais a frente A; "com A+B" = mais a memória das 3 últimas rodadas.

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
