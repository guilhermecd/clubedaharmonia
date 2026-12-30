# T4 · Clave de fá e linhas suplementares — v2.0

> **Situação atual (30/12/2026):** etapa implementada e aberta na homologação; V1–V5 pendentes; não autorizada para produção ([quadro por etapa](../README.md#situação-por-etapa)). O que o texto abaixo diz sobre implantação, ativação ou produção é da data em que a ficha foi escrita.

**Estado:** especificação pedagógica aprovada (T4-D01–D14, T4-P01–P06, 17/12/2026); validação e implementação pendentes. Não substitui a configuração ativa. Fonte estruturada: [CONFIGURACAO.yaml](CONFIGURACAO.yaml); decisões: [REGISTRO-DE-DECISOES.md](REGISTRO-DE-DECISOES.md); conferência: [CONFERENCIA.md](CONFERENCIA.md).

## 1. Finalidade e escopo

Fase 1, Bloco A. Fechar o ciclo som→nomes/teclado→pauta→integração. Pré-requisitos: T1–T3 v2.0; C01/C02, C06/C07 e C08/C09. A T4 amplia leitura e escrita, sem cobrar execução pianística ou ouvido absoluto. Clave de fá na quarta linha; clave de sol na segunda. As claves favorecem a legibilidade, não separam de forma absoluta grave/agudo. Uma posição gráfica não fixa uma altura sem clave ou outra referência. Dó central = C4/MIDI 60, não centro da tela; números internos, nomes Dó–Ré–Mi na interface. Teclas pretas têm nomes estudados na T7.

Até duas linhas suplementares em cada direção, inclusive espaços externos; 17 posições por clave, 29 alturas distintas. Notas sem haste para trabalhar altura, sem atribuir duração em segundos. D03 resolvida: hastes (direção e lado) formalmente na T5; preservar materiais v1 e não mudar a T5 ainda. Clave de dó, claves em outras linhas, valores e intervalos formais fora do escopo.

## 2. Arquitetura e passagem

| Parte | Título | Níveis | D11 | Piloto |
|---|---|---:|---:|---:|
| T4.1 | A clave de fá | 1 | 2 | 1 |
| T4.2 | As notas na clave de fá | 2 | 3 | 2 |
| T4.3 | Linhas suplementares na clave de sol | 1 | 2 | 1 |
| T4.4 | Linhas suplementares na clave de fá | 1 | 2 | 1 |
| T4.5 | As duas claves | 2 | 3 | 2 |
| T4.6 | Escreva a nota | 2 | 3 | 2 |
| T4.7 | Leia e toque | 2 | 3 | 2 |
| T4.8 | Ouça nas duas claves | 1 | 2 | 1 |
| T4.9 | Revisão | 2 | 4 | 3 |
| Total | | 14 | 24 | 15 |

Sete jogos: Relâmpago, Ache o erro, Pares, Ponha na pauta, Ache no instrumento, Monte a sequência, Ouça e responda. Laboratório/exploração não pontuado. D11 vigente: dez itens, oito ✓, uma boa nos níveis não finais, duas no último regular, três no último da revisão. Piloto autorizado: uma boa por nível e duas boas acumuladas no último de T4.9 (15 rodadas/150 questões vs 24/240); D17 geral aberta. Não contar ~. Não cronometrar passagem. Repetir áudio livremente. Ajuda reveladora registra tentativa guiada, substitui por item independente equivalente; erro de geração substituído sem penalizar. Recuperação direcionada após erros; liberação docente preservada, não equivale a domínio.

## 3. Mapeamento musical e renderização

Posição interna 0 = primeira linha, +1 por passo diatônico; -4 até +12. Linhas da pauta numeradas de baixo para cima; suplementares numeradas da pauta para fora. Na posição externa, desenhar somente linhas necessárias, localmente sob/ao redor da nota. Exemplos: Ré4 em sol (posição -1) sem linha extra, Dó4 (-2) uma, Si3 (-3) uma, Lá3 (-4) duas.

| Posição | Descrição | Sol (MIDI) | Fá (MIDI) | Linhas extras |
|---:|---|---|---|---:|
| -4 | 2ª linha inferior | Lá3 (57) | Dó2 (36) | 2 |
| -3 | 2º espaço inferior | Si3 (59) | Ré2 (38) | 1 |
| -2 | 1ª linha inferior | Dó4 (60) | Mi2 (40) | 1 |
| -1 | 1º espaço inferior | Ré4 (62) | Fá2 (41) | 0 |
| 0 | 1ª linha | Mi4 (64) | Sol2 (43) | 0 |
| 1 | 1º espaço | Fá4 (65) | Lá2 (45) | 0 |
| 2 | 2ª linha | Sol4 (67) | Si2 (47) | 0 |
| 3 | 2º espaço | Lá4 (69) | Dó3 (48) | 0 |
| 4 | 3ª linha | Si4 (71) | Ré3 (50) | 0 |
| 5 | 3º espaço | Dó5 (72) | Mi3 (52) | 0 |
| 6 | 4ª linha | Ré5 (74) | Fá3 (53) | 0 |
| 7 | 4º espaço | Mi5 (76) | Sol3 (55) | 0 |
| 8 | 5ª linha | Fá5 (77) | Lá3 (57) | 0 |
| 9 | 1º espaço superior | Sol5 (79) | Si3 (59) | 0 |
| 10 | 1ª linha superior | Lá5 (81) | Dó4 (60) | 1 |
| 11 | 2º espaço superior | Si5 (83) | Ré4 (62) | 1 |
| 12 | 2ª linha superior | Dó6 (84) | Mi4 (64) | 2 |

Equivalências exatas: Lá3, Si3, Dó4, Ré4, Mi4. Uma nota em cada clave com mesmo MIDI deve soar igual (mesmo timbre e parâmetros). O01 determina clave entre sol e fá apenas se o nome fixa resposta única; sem áudio antes. A escolha de clave não deve ser sempre fá.

## 4. Ciclo didático e especificação dos níveis

Cartões guiados precedem a avaliação, com referências, som e demonstrações. Retirar legendas/destaques reveladores antes do item independente. Leitura combinada: referência inicial Fá3, outras referências conhecidas (Sol2/Lá3, Dó4), reconhecimento direto e relações de vizinhança. Na pauta de sol recuperar referências da T3. A ideia de transcrição é conservar altura, não posição. Cada objetivo possui dez itens, uma evidência primária por questão; componentes para diagnóstico, não novos itens. Os exemplos abaixo são originais e ilustrativos, não banco fechado. IDs versionados T4-O01–O14; prefixo O nos quadros = T4-O.

### T4-O01 — T4.1 N1

**Objetivo:** Identificar a referência da clave de fá e deduzir as notas vizinhas. **Pré-requisitos:** T3-O05, C06. **Competências:** C08; C06. **Condição:** bass D3–G3; determinações de clave em posições 4–7, com nomes de ambas as claves. **Dificuldade/erro diagnóstico:** Aplicar a clave de sol ou trocar a direção da sequência.

**Cartão e prática guiada:** Explicar por que os dois pontos indicam Fá e descobrir Ré/Mi/Sol ao redor.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| NOM  | 4 | lightning | Nome da nota | Terceira linha em fá → Ré. |
| REF  | 2 | lightning | Escolha da nota de referência | Entre Mi3 e Fá3, qual é Fá? → Fá3. |
| CLV  | 2 | lightning | Determinação de clave | Pauta sem clave, 3ª linha, Si → sol; Ré → fá. |
| VIZ  | 2 | lightning | Relação nominal | Qual nome fica logo acima de Fá3? → Sol. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O02 — T4.2 N1

**Objetivo:** Nomear e relacionar Dó3–Lá3 na clave de fá. **Pré-requisitos:** O01. **Competências:** C08; C06. **Condição:** bass C3–A3. **Dificuldade/erro diagnóstico:** Transferir nomes da clave de sol.

**Cartão e prática guiada:** Explorar a partir do Fá3 e das posições Dó3 e Lá3.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| NOM  | 4 | lightning | Nomeação | 2º espaço → Dó. |
| VIZ  | 3 | lightning | Vizinhança | Nota imediatamente abaixo de Fá3 → Mi3. |
| ERR  | 3 | spot | Identificar rótulo incorreto | C3/Dó, D3/Ré, F3/Fá, A3/Sol → quarto cartão, Lá. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O03 — T4.2 N2

**Objetivo:** Ler as nove posições internas e sequências curtas em fá. **Pré-requisitos:** O02. **Competências:** C08; C02/C06 conforme item. **Condição:** bass G2–A3; sequências 3–4 notas vizinhas ou repetidas. **Dificuldade/erro diagnóstico:** Perder direção ou usar a clave errada.

**Cartão e prática guiada:** Usar Sol2, Fá3 e Lá3 como referências; ler uma sequência em ambas as direções.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| NOM  | 4 | lightning | Nomeação | 1ª linha → Sol. |
| REL  | 2 | lightning | Leitura relacional | Sol2–Lá2–Si2 → subiu duas vezes. |
| SEQ-N  | 2 | sequence | Montagem nominal | D3 E3 E3 F3 → Ré Mi Mi Fá. |
| ERR  | 2 | spot | Erro único | G2/Sol, A2/Lá, C3/Dó, D3/Mi → quarto, Ré. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O04 — T4.3 N1

**Objetivo:** Nomear e localizar linhas e espaços externos em sol. **Pré-requisitos:** T3-O09. **Competências:** C08; C06. **Condição:** treble A3–D4 e G5–C6. **Dificuldade/erro diagnóstico:** Contar na direção errada; confundir linha e espaço.

**Cartão e prática guiada:** Estender Dó central e Sol5 para as posições externas, primeiro abaixo, depois acima.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| NOM  | 4 | lightning | Nomeação | 2ª linha suplementar inferior → Lá3. |
| SUP  | 3 | lightning | Identificação de posição | Si3 → 2º espaço suplementar inferior. |
| ERR  | 3 | spot | Erro único | A3/Lá, B3/Si, D4/Ré, C6/Mi → quarto, Dó. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O05 — T4.4 N1

**Objetivo:** Transferir a lógica das suplementares para fá. **Pré-requisitos:** O01–O04. **Competências:** C08; C06. **Condição:** bass C2–F2 e B3–E4. **Dificuldade/erro diagnóstico:** Aplicar nomes de sol ou inverter região.

**Cartão e prática guiada:** Comparar Dó4 nas duas claves e estender as posições externas de fá.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| NOM  | 4 | lightning | Nomeação | 2ª linha suplementar superior → Mi4. |
| SUP  | 3 | lightning | Identificação de posição | Fá2 → 1º espaço suplementar inferior, sem linha extra. |
| ERR  | 3 | spot | Erro único | C2/Dó, D2/Ré, E2/Mi, B3/Sol → quarto, Si. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O06 — T4.5 N1

**Objetivo:** Alternar corretamente as referências de sol e fá. **Pré-requisitos:** O03–O05. **Competências:** C08; C06. **Condição:** duas claves; 17 alturas por clave. **Dificuldade/erro diagnóstico:** Usar a referência da outra clave.

**Cartão e prática guiada:** Comparar a mesma posição com nomes diferentes e alternar clave entre cartões.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| PAR-N  | 4 | pairs | Pares nominais | sol E4, fá D3, fá F3 → Mi, Ré, Fá. |
| NOM  | 4 | lightning | Nomeação | 3ª linha em sol → Si; em fá → Ré. |
| CLV  | 2 | lightning | Determinação de clave | 4ª linha e Ré → sol; Fá → fá. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O07 — T4.5 N2

**Objetivo:** Reconhecer alturas equivalentes e comparar registros. **Pré-requisitos:** O06, C07. **Competências:** C07; C08. **Condição:** Lá3–Mi4 para equivalência; comparações no alcance de cada clave. **Dificuldade/erro diagnóstico:** Confundir mesmo nome com mesma altura.

**Cartão e prática guiada:** Demonstrar as cinco equivalências; tocar o mesmo som sem mudar sua altura.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| PAR-H  | 4 | pairs | Pares por altura | A3 C4 E4 em sol ↔ mesmas alturas em fá. |
| EQ  | 3 | lightning | Selecionar representação equivalente | Dó4 em sol → Dó4 em fá, não Dó3. |
| CMP-H  | 3 | lightning | Comparação de alturas | Nota 1 C4 em sol; Nota 2 B3 em fá → mais grave. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O08 — T4.6 N1

**Objetivo:** Escrever alturas nas nove posições internas de cada clave. **Pré-requisitos:** T3-O06–O11, O03/O06. **Competências:** C09; C08/C07 conforme item. **Condição:** sol E4–F5; fá G2–A3. **Dificuldade/erro diagnóstico:** Posição da outra clave ou registro incorreto.

**Cartão e prática guiada:** Posicionar uma nota por nome, tecla e relação; corrigir antes de confirmar.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| PN  | 4 | place | Nome → pauta | Ponha um Mi em sol: E4 ou E5. |
| KP  | 3 | place | Teclado → pauta | Tecla D3 → 3ª linha em fá. |
| PV  | 3 | place | Escrita por vizinhança | Logo acima de F3 em fá → G3. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O09 — T4.6 N2

**Objetivo:** Escrever alturas externas e transcrever entre claves. **Pré-requisitos:** O04–O08. **Competências:** C09; C08/C07 conforme item. **Condição:** 17 posições por clave; transcrição somente A3–E4. **Dificuldade/erro diagnóstico:** Preservar a posição em vez da altura.

**Cartão e prática guiada:** Comparar cinco equivalências; transcrever uma nota e depois 2–3 guiadas.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| PNR  | 3 | place | Nome e região/registro | Lá acima da pauta em sol → A5. |
| KP  | 3 | place | Teclado → pauta | Tecla C2 → 2ª linha suplementar inferior em fá. |
| TRA  | 4 | place | Transcrição exata | C4 em sol → 1ª linha suplementar superior em fá. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O10 — T4.7 N1

**Objetivo:** Relacionar alturas da região Sol2–Fá3 à tecla exata e ler sequências. **Pré-requisitos:** O03, T3-O10–O12. **Competências:** C08; C07/C06/C02 conforme item. **Condição:** fá G2–F3; recorte F2–F3; sequências 3–4 vizinhas/repetidas. **Dificuldade/erro diagnóstico:** Mesmo nome em outra oitava.

**Cartão e prática guiada:** Mapa do teclado mostra Fá2 em relação ao Dó central; comparar os dois Fás.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| LOC  | 5 | find | Localização exata | F3 escrito → Fá3, não Fá2. |
| CMP-I  | 2 | find | Localizar extremo | G2 e D3: toque o mais grave → G2. |
| SEQ  | 3 | sequence | Sequência nominal ou instrumental | G2 A2 A2 B2 → Sol Lá Lá Si ou teclas G2 A2 A2 B2. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O11 — T4.7 N2

**Objetivo:** Ler e tocar nas duas claves, incluindo suplementares e pequenos saltos. **Pré-requisitos:** O10, O04–O07. **Competências:** C08; C07/C06/C02 conforme item. **Condição:** 17 posições por clave; 3–4 notas; movimentos 0, ±1, ±2 posições naturais. **Dificuldade/erro diagnóstico:** Perder transição, registro ou clave.

**Cartão e prática guiada:** Alternar pautas e recortes; demonstrar salto de duas posições sem nome intervalar.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| LOC  | 4 | find | Localização exata | C6 em sol → C6. |
| CMP-I  | 3 | find | Localizar extremo | C2 e E2 em fá: toque a mais aguda → E2. |
| SEQ  | 3 | sequence | Sequência nominal ou instrumental | C4 E4 D4 D4 em sol → teclas C4 E4 D4 D4. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O12 — T4.8 N1

**Objetivo:** Relacionar alturas e melodias ouvidas às duas claves com referência inicial. **Pré-requisitos:** T3-O13/O14, O05/O07. **Competências:** C01/C02/C08/C07 conforme item. **Condição:** 3–4 sons, vizinhas/repetições; duas claves juntas apenas A3–E4. **Dificuldade/erro diagnóstico:** Ignorar movimento intermediário ou confundir registro.

**Cartão e prática guiada:** Ouvir a referência; comparar a escrita do Dó central e melodias em cada clave.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| AP  | 4 | listen | Áudio → pauta | C4 D4 E4 D4 vs C4 D4 C4 D4 → alternativa que coincide com áudio. |
| PA  | 3 | listen | Pauta → áudio | Pauta em fá D3 E3 F3 E3 → gravação dessas alturas. |
| AR  | 3 | listen | Comparação auditiva relativa | Referência C4, depois B3 → mais grave. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.

### T4-O13 — T4.9 N1

**Objetivo:** Recuperar as oito partes anteriores com evidência independente. **Pré-requisitos:** O01–O12. **Competências:** revisão dos objetivos de origem. **Condição:** Cobertura R13 1–2–1–1–1–1–1–2. **Dificuldade/erro diagnóstico:** Lacuna localizada por objetivo.

**Cartão e prática guiada:** Retomar somente os erros; não dar resposta antes da avaliação.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| CLV T4-O01 | 1 | lightning | Determinação de clave | Pauta sem clave, 3ª linha, Si → sol; Ré → fá. |
| NOM T4-O02 | 1 | lightning | Nomeação | 2º espaço → Dó. |
| SEQ-N T4-O03 | 1 | sequence | Montagem nominal | D3 E3 E3 F3 → Ré Mi Mi Fá. |
| SUP T4-O04 | 1 | lightning | Identificação de posição | Si3 → 2º espaço suplementar inferior. |
| NOM T4-O05 | 1 | lightning | Nomeação | 2ª linha suplementar superior → Mi4. |
| EQ T4-O07 | 1 | lightning | Selecionar representação equivalente | Dó4 em sol → Dó4 em fá, não Dó3. |
| KP T4-O08 | 1 | place | Teclado → pauta | Tecla D3 → 3ª linha em fá. |
| LOC T4-O10 | 1 | find | Localização exata | F3 escrito → Fá3, não Fá2. |
| AP T4-O12 | 1 | listen | Áudio → pauta | C4 D4 E4 D4 vs C4 D4 C4 D4 → alternativa que coincide com áudio. |
| PA T4-O12 | 1 | listen | Pauta → áudio | Pauta em fá D3 E3 F3 E3 → gravação dessas alturas. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.
A sequência de famílias é apenas composição; embaralhar de modo viável. O11/SEQ em O14 é instrumental; O13/SEQ-N nominal. O14/TRA e EQ preservam altura; as questões AP/PA/AR são auditivas independentes. Nenhum item de hastes.

### T4-O14 — T4.9 N2

**Objetivo:** Integrar conhecimentos em novos registros, recortes e sequências. **Pré-requisitos:** O01–O13. **Competências:** revisão dos objetivos de origem. **Condição:** Cobertura R14 1–1–1–1–2–1–1–2. **Dificuldade/erro diagnóstico:** Falha de transferência ou de registro.

**Cartão e prática guiada:** Exemplos guiados diferentes dos itens avaliativos.

| Família | Qtde. | Jogo | Evidência | Exemplo e gabarito |
|---|---:|---|---|---|
| REF T4-O01 | 1 | lightning | Escolha da nota de referência | Entre Mi3 e Fá3, qual é Fá? → Fá3. |
| ERR T4-O03 | 1 | spot | Erro único | G2/Sol, A2/Lá, C3/Dó, D3/Mi → quarto, Ré. |
| NOM T4-O04 | 1 | lightning | Nomeação | 2ª linha suplementar inferior → Lá3. |
| SUP T4-O05 | 1 | lightning | Identificação de posição | Fá2 → 1º espaço suplementar inferior, sem linha extra. |
| PAR-N T4-O06 | 1 | pairs | Pares nominais | sol E4, fá D3, fá F3 → Mi, Ré, Fá. |
| EQ T4-O07 | 1 | lightning | Selecionar representação equivalente | Dó4 em sol → Dó4 em fá, não Dó3. |
| TRA T4-O09 | 1 | place | Transcrição exata | C4 em sol → 1ª linha suplementar superior em fá. |
| SEQ T4-O11 | 1 | sequence | Sequência nominal ou instrumental | C4 E4 D4 D4 em sol → teclas C4 E4 D4 D4. |
| AP T4-O12 | 1 | listen | Áudio → pauta | C4 D4 E4 D4 vs C4 D4 C4 D4 → alternativa que coincide com áudio. |
| AR T4-O12 | 1 | listen | Comparação auditiva relativa | Referência C4, depois B3 → mais grave. |
| **Total** | **10** | | | |

**Passagem:** dez itens independentes, ≥8 ✓; parcial não pontua. Feedback curto identifica posição/clave/registro correto e recupera erro específico. Não revelar resposta antes da confirmação.
A sequência de famílias é apenas composição; embaralhar de modo viável. O11/SEQ em O14 é instrumental; O13/SEQ-N nominal. O14/TRA e EQ preservam altura; as questões AP/PA/AR são auditivas independentes. Nenhum item de hastes.

## 5. Jogos, gabaritos e feedback

### Relâmpago / Ache o erro

Nomeação: quatro nomes distintos plausíveis, selecionar apenas entre nomes válidos, não duplicar nomes por oitava; avaliar nome, não registro. Distrator da outra clave útil, sem impor frequência incompatível com equilíbrio. CLV: nota em pauta sem clave com nome; duas opções; em O01 posições da 3ª linha ao 4º espaço, uma de cada clave correta. Para SUP usar quatro textos plausíveis (linha/espaço e direção), distinguir número da posição de quantidade de linhas desenhadas. O04/O05: cinco alvos primários de cada lado; entre três SUP, 2 linhas/1 espaço ou 1 linha/2 espaços alternado. No ERR o cartão incorreto é alvo. Quatro alturas e nomes verdadeiros distintos; quatro rótulos exibidos distintos; exatamente um rótulo incorreto; nome correto do cartão errado não aparece em outro. Distrator vizinho ou da outra clave quando viável. Feedback mostra nome correto, ✓/✗ e rótulo riscado; toca notas após resposta; sem contagem de quatro evidências independentes.

### Pares

Três cartões de cada lado, ligação bijetiva, desfazer antes de confirmar, botão Pronto só após três pares. O06 três nomes distintos (pautas de ambas as claves; correspondência pelo nome). O07 três alturas distintas das cinco comuns, uma representação por clave, gabarito pelo MIDI; dez trios possíveis, não repetir trio na rodada. Preservar exemplo de mesma posição entre claves em parte dos tabuleiros nominais quando compatível. 3 ✓, 1 ~, 0 ✗; 2 impossível em permutação completa. Um tabuleiro = uma questão. Mostrar conexões corretas com números e traços, não só cores. O07/CMP-H: uma igualdade, uma grave, uma aguda; EQ aceita somente mesma altura, distratores nota vizinha ou mesmo nome em outro registro dentro do alcance.

### Ponha na pauta

O08: 9 posições internas de cada clave. O09: 17. Enunciado genérico pelo nome aceita toda ocorrência dentro do alcance disponível; enunciado por região/registro, tecla, vizinhança ou transcrição exige altura exata. Se a palavra “acima”/“abaixo” significar vizinhança, dizer “a posição imediatamente acima/abaixo”; garantir existência. Transcrição só nas cinco alturas comuns: duas de sol→fá e duas de fá→sol em O09. Excluir TODAS as posições corretas do sorteio inicial; distância de 2–5 passos até gabarito válido mais próximo, variar a direção, reamostrar se necessário; relaxamento explícito somente se incompatível, sem iniciar no gabarito. Botões ≥56 px, setas/Enter no computador, permitir corrigir, Pronto após primeiro movimento. Áudio apenas após confirmação. Marcar “a sua” e “a certa”; em caso de conjunto válido mostrar uma solução explicada ou a resposta aceita. Nome certo/oitava errada ~ quando altura específica; demais ✗; ✓ todas as respostas permitidas. Não exigir desenho manual de cabeça/clave. O08/O09 dez atividades de escrita, exceção aprovada, alternar famílias 4–3–3/3–3–4; medir carga.

### Ache no instrumento

O10 Fá2–Fá3, oito brancas, alvos Sol2–Fá3 (subconjunto da pauta); referência Fá2 fora dos alvos em minimapa que mostre C4 em relação ao recorte. Fá2 não é gabarito de Fá3; ~. O11 15 brancas, recortes fá C2–C4 ou C3–C5, sol C3–C5 ou C4–C6. Para O08/O09 teclado→pauta: oito brancas, fá C2–C3/C3–C4/C4–C5, sol C3–C4/C4–C5/C5–C6; filtrar alvo à região escrita ensinada. Escolher janela entre as que possuem alvos válidos no nível, antes do alvo, respeitando existência de todos os alvos/seq; referência de registro conhecida, não revelar resposta nem determinar gabarito pela rolagem. Minimapa/âncora quando C4 fora do recorte; não ensinar números ao aluno. Tecla iluminada na tradução tecla→pauta é dado, não resposta escrita. Referência Fá2 fixa em O10; outras âncoras variar entre possibilidades válidas, evitando correlação sistemática com gabarito. Não forçar C4 centralizado. Preservar seleções e evitar toque acidental ao rolar. Nome correto em outra oitava ~; altura exata ✓; outra nota ou preta ✗. Nas comparações, só usar alturas distintas e ambas disponíveis.

### Monte a sequência

O03: 3–4 nomes a partir da pauta, incluindo repetição. O10/O11: uma nominal e duas instrumentais por rodada; todas as alturas da instrumental cabem no mesmo teclado. O03/O10 vizinhas/repetição, O11 admite salto de duas posições naturais, sem terminologia formal. Banco reutilizável de nomes (ou cartões multiplicados explicitamente), sem exigir destreza; para nominal, distrator plausível quando pertinente. Instrumental grava altura MIDI na ordem, não apenas nome. Corrigir escolhas antes de confirmar, reproduzir após confirmação; sem tempo musical obrigatório. Posição fornecida não pontua. ✓ todos os componentes exigidos; ~ pelo menos um componente válido de nome/altura, sem total correto; ✗ nenhum; contadores nominais e exatos separados. Uma sequência é uma questão, não três/quatro.

### Ouça e responda — T4.8 v2.0

Piano, 3–4 sons, movimento vizinho ou repetição, durações semelhantes, sem acentos-pista. AP: quatro questões, uma com duas alternativas em sol, uma em fá, duas em claves diferentes com gabarito em cada clave uma vez. Se duas claves, ambas sequências em Lá3–Mi4. Mesmo comprimento e primeira altura conhecida nas alternativas; sequências diferentes em MIDI, não apenas na clave. Pelo menos duas AP com duas primeiras notas comuns e uma também final comum (pode coexistir); variar divergência e direção; escolher alternativas realmente distintas. Não tocar a pauta-alternativa antes de confirmar. PA: três questões, 2–1 entre claves, alternando excedente; pauta não sonorizada antes; primeira referência pode soar, opções sonoras reproduzíveis livremente. AR: uma comparação grave, uma igual, uma aguda; referência escrita/sonora, posição seguinte escondida. Se a leitura não for necessária, evidência C01, não C08. Replay livre; feedback reproduz a resposta e mostra representação correta, incluindo outra clave quando possível. Novos saltos ou cinco notas somente após validação e definição aprovada. Validar audibilidade principalmente extremos graves.

## 6. Regras de geração, revisão e qualidade

Dez itens por rodada, no máximo três da mesma família consecutiva, dois Sim/Não e três CLV. Equilíbrio matematicamente viável de posições das alternativas (diferença de uma ocorrência quando possível, alternar excedente), variar alvos, nunca embaralhar teclas. Em tabuleiros variar posições dos erros e pareamentos. Até três de cada jogo longo, exceções: quatro Pares O06/O07, dez escritas O08/O09, até três de cada longo nas revisões. Mais de quatro famílias nas revisões para cobertura; ao menos três jogos. Em treino livre de jogo único, dez itens não equivalem a uma rodada curricular mista. Evitar repetição excessiva do alvo entre itens; permitir repetição musical dentro de sequência. O13/O14 têm 1–2–1–1–1–1–1–2 e 1–1–1–1–2–1–1–2 por parte, respectivamente. As receitas concretas em §4 são escolhas operacionais; não aplicar cotas integrais de uma família de origem às amostras de revisão. Cada revisão contém escrita independente, leitura instrumental e duas auditivas; O14 inclui equivalência exata.

Feedback por erro: nome certo em registro errado → “É Mi, mas esta altura está em outra oitava”; clave errada → “Na clave de sol seria Si; aqui, em fá, a 3ª linha é Ré”; suplementar → “Conte a partir da pauta”; transcrição → “A posição muda, mas a altura permanece”. Erro em vermelho, sempre com símbolos e legendas. Texto curto, ≥16 px e controles ≥48 px (movimentação ≥56), ampliar pauta, preservar testes de recorte/contraste, usar leitores de tela sem revelar nome em avaliação de leitura; alternativa acessível e liberação docente registradas à parte.

## 7. Competências, recuperação e validação

C07: nome/altura, registros e cinco equivalências; C08: leitura nominal, relacional, instrumental, auditivamente integrada e equivalências; C09: nome/tecla→pauta, suplementares, registros e transcrição. Aplicações C01/C02/C06 somente se a tarefa exigir; não creditar áudio quando apenas feedback. Revisões guardam origem. Critério experimental CP: ≥10 itens independentes em dois momentos ≥5 cada, ≥80% em cada, cobertura essencial; pode exigir mais itens, sem novo bloqueio. Abaixo de 5 evidências: amostra insuficiente; não confundir passagem com domínio. Dia 0 revisão, dias 1/3/7/14 recuperação opcional, sem atrasos acumulados; novas configurações e retenção separadas. Durante T5/T6 preservar recuperação de alturas sem misturar indiscriminadamente avaliação rítmica.

Migração T4.8: ID de parte preservado, conteúdo e objetivo versionados. Hastes v1 não comprova O12. Preservar tentativas, resultados, desbloqueios e conclusão anterior; se já passou, oferecer nova T4.8 sem bloqueio retroativo; se ainda não chegou, segue v2 após implantação. Tentativa em curso permanece associada à versão, não misturar objetivos. Histórico de hastes não aprova automaticamente futura T5. Não implementar migração nesta entrega.

## 8. Fundamentação interna (consulta direta documentada na auditoria T4)

- Lacerda, *Compêndio de Teoria Elementar da Música*, 3ª ed., cap. II itens 6–7 p. 3; cap. III itens 10–17 pp. 4–7 (PDF 5–7): suplementares, função das claves, Dó central, hastes.
- Lacerda, *Exercícios de Teoria Elementar da Música*, cap. II exercícios 6–7 (PDF 9); cap. III exercício 13 itens 2–6 (PDF 10–11): posições externas, nomeação e determinação de clave.
- Med, *Teoria da Música*, 4ª ed., caps. II–III pp. 14–19 (PDF 8–10), cap. IV pp. 20–23 (PDF 11–12): notação e transcrição, partes das figuras e hastes.
- Ramires Rosa de Lima e Ferreira de Figueiredo, *Exercícios de Teoria Musical: uma abordagem prática*, 6ª ed., pp. 25–33 (PDF 29–37), exercícios 15–17: leitura relacional, transcrição e progressão de movimentos/saltos.
- Chediak, *Harmonia e Improvisação* I, parte 1 seção VI pp. 43–44 (PDF 45–46): pauta, suplementares e claves.
- Guest, *Harmonia: método prático* I, seção A item 1 p. 13 (PDF 10): teclado e pauta; Dó3 na convenção do autor corresponde a C4 do Clube.

Referências verificadas na auditoria precedente, não reinspecionadas nesta consolidação. As escolhas de receitas, interface, amostra e progressão são do Clube, não dos autores. D03: Lacerda apresenta hastes junto à pauta, Med junto aos valores; opção própria pela T5.

## 9. Estado e validação

Conferência documental e simbólica acompanha o pacote. Não testado: renderizador, gerador com todas as restrições, áudio/licenças, acessibilidade real, fadiga, aprendizagem, migração, retenção e comparação de modelos. Preservar os ajustes registrados em `docs/diferencas-T4.md` (Pronto, legendas, contraste, rolagem e testes de desenho/revisão); a nova especificação altera explicitamente exceção dos dois Fás, início da rolagem dependente do alvo, nomes sem repetição, limiar parcial de sequências e escopo de hastes. Não modificar código-fonte ou substituir a configuração ativa sem compatibilização e revisão do responsável.
