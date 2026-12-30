# T12 · Tríades e cifras

30/12/2026 · autoria 2.1 candidata, não implementada/ativa; V1–V5 pendentes. Base main 42b85ae (PR #91 integrado); metodologia v3.4, matriz oficial v0.12, extensão C24 v0.13 candidata, contrato v1.3. Revisão exclusivamente documental.

11 partes, 25 níveis/objetivos, 73 famílias, 27 receitas (24 regulares + A/B/C), 37 rodadas D11 / 26 híbrido inativo, 370/260 itens mínimos. Sete mecânicas existentes/adaptadas; C24 proposta. 

| Parte | Assunto | Níveis | D11 | Híbrido | Jogos |
|---|---|---:|---:|---:|---|
| T12.1 | Acorde, tríade e componentes | 2 | 3 | 2 | lightning, listen, sequence |
| T12.2 | Letras e primeiras cifras | 2 | 3 | 2 | lightning, pairs |
| T12.3 | Tríades maiores | 2 | 3 | 2 | find, lightning, listen |
| T12.4 | Tríades menores | 2 | 3 | 2 | find, lightning, listen, sequence |
| T12.5 | Tríades diminutas | 2 | 3 | 2 | find, lightning, listen, sequence |
| T12.6 | Tríades aumentadas | 2 | 3 | 2 | find, lightning, listen, sequence |
| T12.7 | As quatro qualidades em diferentes representações | 4 | 5 | 4 | lightning, place, sequence, spot, pairs, find |
| T12.8 | Fundamental, baixo e inversões | 3 | 4 | 3 | find, lightning, sequence |
| T12.9 | Escuta e reconstrução | 3 | 4 | 3 | find, listen |
| T12.10 | Tríades, escalas e música | 2 | 3 | 2 | lightning, listen, sequence |
| T12.11 | Revisão integrada | 1 | 3 | 2 | mixed (orquestração) |
| Total | | 25 | 37 | 26 | |

## Escopo, dependências e regras musicais

Domínio obrigatório: conceito de tríade tertiana (três classes de altura, mesmo com possíveis duplicações em música real), quatro qualidades, grafia e construção em teclado e pauta, cifras (incluindo leitura contextual de variantes de três notas), estado fundamental e duas inversões, baixo indicado, escuta relativa e aplicação elementar. Exposição: outras organizações de acordes, disposição aberta, duplicação (não avaliada como construção), outras variantes de cifra além das avaliadas em O25 (maj/M, min/−, °/dim, +/aug/aum) e simetria da aumentada; identificação auditiva com referência. Futuro: campo harmônico completo, graus romanos, função, progressão/cadências, tétrades, sus, acordes com notas acrescentadas, baixos não pertencentes, vozes múltiplas, dobramentos avaliados, condução de vozes, acidentes duplos, transposição formal e modalismo. Não exigir instrumento físico, canto ou resposta cronometrada. A idade não restringe conteúdo.

T7 C17–19: distância, acidente, enarmonia; T8 C20: graus/tônica/maior; T9 C21: armadura e sinais locais (não inferir tonalidade isolada); T10 C22.a–f/h/i: simultaneidade, número, qualidade, 3M/3m, 5J/5A/5d, produção e escuta; T11 C23.a/e/f: menor natural/harmônica/melódica, graus 1/3/5 invariantes da tônica. T10.8 inversão intervalar não prova inversão de acorde. T2–4 teclado/claves e registro; T5–6 duração e compasso. Oferecer 1–3 itens de recuperação: Dó–Mi♭ vs Dó–Ré♯ (T7/T10), quinta de Ré com 6/7/8 ST (T10), seleção 1/3/5 de Lá menor (T11). Se falhar, exemplo guiado e novo item; sem gate novo.

- Tríade aqui é organização tertiana de três classes de altura; nem todo conjunto de três notas é tríade tertiana. Em repertório há acordes não tertianos e acordes com mais notas; uma tríade pode ser arpejada ou ter notas dobradas. Não confundir três ataques com três alturas; em exercícios de classificação introdutória, usar alturas distintas. Intervalo é relação de duas alturas; acorde não é um único intervalo.
- Fundamental não é a tônica necessariamente, nem o baixo necessariamente. Terça e quinta identificadas pelo nome-base contando desde a fundamental; no estado fundamental fechado os intervalos simples são os da tabela. Inversão determinada apenas pelo componente grave; reordenar superiores, duplicar ou espaçar pode mudar disposição sem mudar estado. Qualidade independe da inversão, mas a sonoridade muda. Não deduzir função por qualidade.
- Temperamento igual 12 divisões; 1 T=2 ST. Contar deslocamentos, não teclas incluídas. Escrever 1–3–5 nominalmente antes de aplicar alturas; não trocar quinta aumentada por sexta menor enarmônica. No teclado aceitam-se alturas; na pauta e no texto exige-se grafia. Nenhuma questão auditiva distingue grafias equivalentes. Aumentada é simétrica (4+4+4 por oitava): raiz ou inversão indeterminável sem referência ou grafia/contexto suficiente. Em escuta de qualidade da aumentada, o rótulo não exige determinar raiz.

| Qualidade | Desde raiz | Terças empilhadas (ST) | Cifra canônica | Exemplo |
|---|---|---|---|---|
| Maior | 3M/5J = 4/7 | 4+3 | C | Dó–Mi–Sol |
| Menor | 3m/5J = 3/7 | 3+4 | Cm | Dó–Mi♭–Sol |
| Diminuta | 3m/5d = 3/6 | 3+3 | Cm(♭5) | Dó–Mi♭–Sol♭ |
| Aumentada | 3M/5A = 4/8 | 4+4 | C(♯5) | Dó–Mi–Sol♯ |

Política: letra maiúscula A–G; acidente da fundamental imediatamente depois; `m` minúsculo para menor; ausência de sufixo para maior; `m(♭5)` para tríade diminuta e `(♯5)` para aumentada. ASCII `b/#` aceitos em entrada textual quando normalizados para ♭/♯; não alterar grafia enarmônica. `dim`, `°`, `+`, `aug`, `aum`, `M`, `maj`, `min` e `−` são variantes encontradas em práticas diversas, não canônicas na etapa. `°`/`dim` podem indicar acorde de sétima diminuta em convenções brasileiras, portanto não oferecer como equivalentes inequívocos sem legenda explícita. `m7(♭5)` é outra estrutura (quatro classes) e não aceita. `C7`, `Cmaj7` ficam para depois. As variantes são exposição nos cartões de T12.3–6 e avaliadas somente a partir de T12.7.N3 (O25); C, Cm, Cm(♭5) e C(♯5) continuam a escrita padrão do Clube. Não ensinar M/maj como sufixo obrigatório; não interpretar maiúscula da raiz como qualidade. Barra indica baixo: C/E = Dó maior com Mi no baixo, C/G segunda; C/C redundante, aceitar só se pergunta explicitamente permite baixo da raiz; produção canônica usa C. A cifra não fixa oitava, ordem superior, ritmo, duplicações, instrumento. No exercício, baixo da tríade apenas; não declarar que toda cifra com barra é inversão em música real.

![Estruturas](figuras/01-estruturas.svg)
![Inversões](figuras/02-inversoes.svg)
![Cifra e grafia](figuras/03-cifra.svg)

### Catálogo de referência
Raízes naturais, Si♭ e Mi♭, com grafias de acidentes simples, sem depender de conhecer todas as armaduras homônimas. Raiz em cifra pode ser alterada mesmo sem escala dessa tônica ensinada. Excluir somente as combinações que exigem acidente duplo; não substituir por grafia incorreta. Raízes C♯/F♯ aparecem no reconhecimento de letra/acidente (.2), não no banco de formação obrigatório; expansão opcional após .11 depende de catálogo e revisão. Progressão: naturais primeiro, após cartão e exemplo de alteração, incluir Si♭ e Mi♭ quando disponíveis. Cotas de cobertura em CP e revisões são amostras, não certificação integral de todos os cruzamentos.
| Cifra | Grafia | Distância | Terças empilhadas |
|---|---|---|---|
| C | Dó–Mi–Sol | 4/7 ST | 4+3 |
| Cm | Dó–Mi♭–Sol | 3/7 ST | 3+4 |
| Cm(♭5) | Dó–Mi♭–Sol♭ | 3/6 ST | 3+3 |
| C(♯5) | Dó–Mi–Sol♯ | 4/8 ST | 4+4 |
| D | Ré–Fá♯–Lá | 4/7 ST | 4+3 |
| Dm | Ré–Fá–Lá | 3/7 ST | 3+4 |
| Dm(♭5) | Ré–Fá–Lá♭ | 3/6 ST | 3+3 |
| D(♯5) | Ré–Fá♯–Lá♯ | 4/8 ST | 4+4 |
| E | Mi–Sol♯–Si | 4/7 ST | 4+3 |
| Em | Mi–Sol–Si | 3/7 ST | 3+4 |
| Em(♭5) | Mi–Sol–Si♭ | 3/6 ST | 3+3 |
| E(♯5) | Mi–Sol♯–Si♯ | 4/8 ST | 4+4 |
| F | Fá–Lá–Dó | 4/7 ST | 4+3 |
| Fm | Fá–Lá♭–Dó | 3/7 ST | 3+4 |
| Fm(♭5) | Fá–Lá♭–Dó♭ | 3/6 ST | 3+3 |
| F(♯5) | Fá–Lá–Dó♯ | 4/8 ST | 4+4 |
| G | Sol–Si–Ré | 4/7 ST | 4+3 |
| Gm | Sol–Si♭–Ré | 3/7 ST | 3+4 |
| Gm(♭5) | Sol–Si♭–Ré♭ | 3/6 ST | 3+3 |
| G(♯5) | Sol–Si–Ré♯ | 4/8 ST | 4+4 |
| A | Lá–Dó♯–Mi | 4/7 ST | 4+3 |
| Am | Lá–Dó–Mi | 3/7 ST | 3+4 |
| Am(♭5) | Lá–Dó–Mi♭ | 3/6 ST | 3+3 |
| A(♯5) | Lá–Dó♯–Mi♯ | 4/8 ST | 4+4 |
| B | Si–Ré♯–Fá♯ | 4/7 ST | 4+3 |
| Bm | Si–Ré–Fá♯ | 3/7 ST | 3+4 |
| Bm(♭5) | Si–Ré–Fá | 3/6 ST | 3+3 |
| B♭ | Si♭–Ré–Fá | 4/7 ST | 4+3 |
| B♭m | Si♭–Ré♭–Fá | 3/7 ST | 3+4 |
| B♭m(♭5) | Si♭–Ré♭–Fá♭ | 3/6 ST | 3+3 |
| B♭(♯5) | Si♭–Ré–Fá♯ | 4/8 ST | 4+4 |
| E♭ | Mi♭–Sol–Si♭ | 4/7 ST | 4+3 |
| E♭m | Mi♭–Sol♭–Si♭ | 3/7 ST | 3+4 |
| E♭(♯5) | Mi♭–Sol–Si | 4/8 ST | 4+4 |

Excluídas por acidentes duplos: Si aumentada, Mi♭ diminuta.

## Mecânicas, geração e correção

Contrato v1.3 preservado. `lightning`: 2–4 alternativas, uma correta, sem parcial; `listen`: mesma regra, player obrigatório; `spot`: quatro cartões e exatamente um erro conforme comando, sem pista gráfica; `pairs`: três pares bijetivos, 3 ✓, 1 ~, 0 ✗ (2 impossível). `sequence`: casas nominais ordenadas, tokens reutilizáveis quando indicado, seletor de nome/alteração por casa, prefixo dado não conta; todas corretas ✓, pelo menos metade dos móveis (arredondar acima) ~, demais ✗; se três tokens distintos de inversão, um correto ~. `find` variante Monte o acorde: seleção múltipla por toque e confirmar, raiz ou baixo fixo, selecionar dois destinos distintos, sem ordem de toque; modo fechado exige alturas na primeira realização ascendente, modo livre com baixo fixa classe/oitava grave e admite as superiores em qualquer oitava permitida; não aceitar extras, duplicação, tecla abaixo da referência ou substituição de classe. Uma correta e uma errada ~, nenhuma/extra ✗. Teclado físico e toque simultâneo não exigidos. `place` variante acorde: duas notas independentes sobre a mesma coluna, selecionar nota 1/2, mover com setas ou toque em posição, escolher natural/sustenido/bemol, desfazer, confirmar; sem arrastar obrigatório; posição inicial neutra fora da pauta ou sem nota, não no gabarito. Sem armadura em cartões isolados; cada altura efetiva é explicitada pelo sinal quando necessário. ✓ duas notas grafadas certas, ~ uma completa ou ambas alturas corretas com grafia incorreta, ✗ resto; duas notas móveis sem sobreposição acidental de cabeças, evitar segunda na escrita tertiana fechada. Não criar API ou motor independente; extensões de seleção múltipla e escrita multi-nota propostas, capacidade real a verificar em V2. `mixed` somente orquestração.

Interação: cartão A3 exemplo resolvido com áudio, A2 completar duas notas com primeira dada, A1 ajuda a pedido, A0 item independente. Dado do enunciado (raiz, cifra ou referência sonora quando necessário) é neutro; ajuda reveladora (mostrar distância certa quando recordação é alvo, destacar tecla certa ou dar resposta) torna guiado e requer substituição inédita. Seleção de tecla pode soar na exploração; em reconstrução auditiva, silenciar o teclado até confirmar, ouvir tentativa e correta depois; em construção visual som opcional sem indicar acerto. Feedback ✓/~/✗, erro em vermelho; mostrar componente incorreto, regra e exemplo sonoro/visual; texto curto, sem penalização por replay. Erro nominal: “Esta tecla soa igual; a quinta precisa do nome Sol.” Erro de baixo: “O Mi está no baixo, mas Dó continua sendo fundamental.” Não atribuir evidência de grafia a tecla, nem percepção a feedback. Apoio após erro: 1–3 itens guiados do pré-requisito ou da parte de origem, depois item novo independente.

Geração: selecionar receita e alvos antes de posições; usar catálogo e parâmetros específicos por família. Estímulo canônico é estrutura, grafia, MIDI, ataques/durações, representação e operação; rejeitar duplicatas semânticas e assinatura repetida (embaralhar opções não cria item). Para múltipla escolha, produzir alternativas mediante mutação de um componente relevante, raiz, qualidade, inversão ou grafia; garantir exatamente uma válida segundo a operação. Nunca inserir enarmonia como alternativa auditiva distinta. Se o alvo é fórmula fixa, variar operação/contexto musical significativo conforme a família; não multiplicar artificialmente a mesma resposta pela troca de raiz irrelevante. Regenerar se necessário; registrar universos finitos na validação, sem relaxar critérios. Em `spot`, três cartões verdadeiros e um erro específico, verificar todos com o mesmo predicado. Em `pairs`, cada lado de três itens distintos, correspondência única. Para construção, validar todas as soluções permitidas, não comparar ordem de toque. Modalidade auditiva depende de reprodução completa antes de resposta; quando falha substituir por equivalente auditivo inédito ou rodada inconclusiva, não visual. A escolha de imagem de teclado é visual na resposta mas auditiva se o estímulo sonoro é indispensável.

Registros: C4=MIDI60 interno; pauta sol Lá3–Dó6, fá Dó2–Mi4, até duas suplementares, catálogo contém oitavas elegíveis de baixo por clave/estado fechado. Filtrar alcance também por altura efetiva; usar faixa midi 48–79 para escuta inicial (calibrar), sem restringir representação escrita ao áudio inicial; se inacessível alterar oitava/contexto antes de gerar. Janela de teclado até 15 teclas brancas com rolagem; assegurar que todas as soluções e distratores pedidos cabem, não cortar grupos de pretas. Enunciado claro sobre oitava exata/relativa, ordem grave→agudo e formato. Em pauta, semibreves simultâneas em cartões explicitamente não métricos; sem armadura usar sinal necessário; em trechos métricos 4/4, semínima=1, duas mínimas ou semibreve e pausas/ligaduras se ensinadas; T9/T11 persistência local por posição/oitava e barra. Não avaliar comprimento de haste ou grafia de vozes múltiplas. Fonte 16px+, controles grandes preferencialmente 48px, foco visível, navegação teclado, rótulos sem resposta, rolagem sem ocultar clave, alternativas ao arraste, sem dependência de cor. Para leitor de tela, descrição equivalente de nota/altura/posição conforme alvo sem entregar qualidade; se não preserva alvo, oferecer modalidade alternativa registrada, sem crédito auditivo/visual indevido. Professor pode liberar por acessibilidade sem declarar domínio.

## Áudio — proposta a calibrar

Piano inicial, três vozes sem clipping. Bloco: ataque simultâneo, 900ms; arpejo: 400ms por nota, ataques 0/500/1000ms, fim 1400ms; intervalo entre estímulos 700ms. Igualar janela total dentro de cada comparação, preencher silêncio se preciso; comparar arpejos com arpejos e blocos com blocos quando qualidade é alvo; apresentação é diferença relevante somente quando explicitamente avaliada. Controlar envelope, nível percebido (não simplesmente mesmo ganho por nota), duração, ritmo, número de ataques, timbre, faixa de registro, direção, posição do alvo, presença de referência e ruído. Usar todos os quatro tipos nos mesmos estratos de raiz e registro em classificação; rejeitar confusão por extremos de altura, timbre exclusivo ou posição. Variar timbre entre itens após piano, violão/xilofone somente se sustentação e audibilidade validadas. Comparações homônimas têm mesma raiz, mesma forma e registro; comparação por qualidade entre raízes usa referência diferente e testes com raiz comum. Para inversões, raiz sonora e qualidade explícitas; variar baixo MIDI entre exemplos, não ensinar a regra “mais grave = estado fundamental”. Referência não dá o gabarito do baixo. Na aumentada jamais pedir raiz/inversão isolada sem referência; verificar classes de baixo em relação à raiz dada. Não atribuir grafia por áudio; não mostrar nomes-alvo, tecla iluminada, animação sincronizada, forma de onda, duração distinta, rótulo ou posição reveladora. A reprodução completa deve habilitar confirmação; replay livre e interrupção ao avançar; registrar reprodução real, falha, ajuda, momento, modalidade. Se som desligado/indisponível, não pontuar erro ou ouvido; substituir ou rodada inconclusiva. Não usar músicas ou gravações protegidas; áudio gerado de notas originais. Tempos e faixa são hipóteses, não medições nem mudança dos parâmetros T10/T11.

## Progressão e receitas
D11: 10 válidos independentes, ≥8 ✓, ~ não pontua, 1 boa por nível, 2 acumuladas no último regular, 3 na revisão A/B/C. D17: falha repete receita com estímulos novos e não apaga boas; abandono/invalidação não avança. Híbrido experimental: uma boa por nível regular, A/B na revisão, inativo. Nunca bloquear por CP, revisão espaçada ou laboratório. Rodada regular 3 famílias em cotas 4/3/3 (exceção T12.7.N3: quatro famílias 3/3/2/2); ordem sorteada, máximo 3 iguais consecutivas. Não usar Sim/Não. Cotas de jogos longos até 3 por jogo, principal até 4; declarar principal o jogo da primeira família com 4, quando houver; nenhum outro longo excede 3. Revisão com dez famílias distintas (exceção), uma por origem, duas escutas e produção; não transplantar cotas do nível de origem. Balancear seleção simples por aridade piso/teto, excedentes rotativos entre rodadas, preservando ordem semântica; se impossível, regenerar ou registrar exceção previamente aprovada, não relaxar silenciosamente. Em múltiplos áudios igualar posição de gabarito por conjunto de aridade. Invalidação: equivalente inédito mesmo objetivo e modalidade; se não disponível, rodada inconclusiva sem penalização. Registre primeira resposta independente, versão, origem, família, competência e dimensão, modalidade, componentes, ajuda, validade, timestamp, intervalo, resultado. Uma questão conta uma vez.

## Partes, níveis e famílias (especificação normativa)

### T12.1 — Acorde, tríade e componentes

Pré-requisito: T10.1–3, T8 graus. Dimensão C24.a.

Cartão: Ouça Dó+Sol, depois Dó+Mi+Sol e as mesmas três notas em arpejo. Duas alturas formam um intervalo; aqui estudamos acordes de três classes de altura organizáveis em terças. Fundamental é a nota que dá identidade ao acorde; terça e quinta são contadas a partir dela.

#### T12.1.N1 · O01 — Distinguir intervalo, tríade e apresentação

Condição e dificuldade nova: Contrastar dois e três sons e distinguir apresentação, com exemplos não rotulados antes da resposta. D11: 1 boa(s); piloto: 1.

Receita: TR01×4, TR02×3, TR03×3.

**TR01 · listen · auditiva** — Ouça e selecione o diagrama (dois sons juntos, três juntos, três sucessivos). Gerar duas alturas simultâneas, três simultâneas ou três sucessivas em arpejo ascendente; opções de diagramas sem notas, mesmo tempo total; incluir exemplos não tertianos apenas no contraste visual. Resposta: Diagrama correspondente a número de alturas e ataques. Exemplo: Dó4 Mi4 Sol4 sucessivos; três juntos / dois juntos / três sucessivos → três sucessivos. Feedback: O acorde pode soar nota por nota; aqui são três ataques.

**TR02 · lightning · visual** — Qual conjunto pode ser ordenado em fundamental, terça e quinta?. Gerar trio tertiano natural e dois trios com segunda ou quarta; sem exigir qualidade. Apresentar grafia em ordem ascendente. Resposta: Único trio com nomes-base alternados de terça em terça. Exemplo: Dó–Mi–Sol / Dó–Ré–Sol / Dó–Fá–Sol → Dó–Mi–Sol. Feedback: Os nomes Dó, Mi e Sol estão separados por terças.

**TR03 · lightning · visual** — Qual descrição corresponde ao diagrama de ataques?. Mostrar dois ou três pontos com posições de altura e tempo; variar bloco e sequência, não usar pauta sem ensinar a legenda. Resposta: Descrição exata de número de alturas e modo de apresentação. Exemplo: Dois pontos no mesmo instante → duas alturas simultâneas; opções: dois simultâneos / dois sucessivos / três simultâneos. Feedback: As duas alturas começam juntas.

#### T12.1.N2 · O02 — Identificar fundamental, terça e quinta em estado fundamental fechado

Condição e dificuldade nova: Determinar funções em nomes ou pauta; distinguir grau da escala e componente do acorde. D11: 2 boa(s); piloto: 1.

Receita: TR04×4, TR05×3, TR06×3.

**TR04 · lightning · visual** — Qual é o componente destacado?. Trio natural maior/menor em ordem 1–3–5, nota destacada sem número; variar posição e raiz. Resposta: Fundamental/terça/quinta conforme posição tertiana. Exemplo: Ré–Fá–Lá, destacar Fá → terça. Feedback: Fá é a terça de Ré.

**TR05 · sequence · producao** — Complete os nomes-base da tríade com fundamental dada. Duas casas móveis terça e quinta, seletor sete nomes naturais; não pedir qualidade; fundamental fixa, sem acidentes neste objetivo. Resposta: Dois nomes-base exatos; um correto ~. Exemplo: Sol, __, __ → Si, Ré. Feedback: Conte de Sol até Si e até Ré.

**TR06 · lightning · visual** — Qual nota é a quinta ou terça do acorde mostrado?. Trio fechado com nomes ou pauta legível sem alterações; variar componente alvo. Resposta: Nome correto, não nota vizinha. Exemplo: Fá–Lá–Dó: quinta? Sol / Lá / Si / Dó → Dó. Feedback: Dó é a quinta de Fá.

### T12.2 — Letras e primeiras cifras

Pré-requisito: T2, T7, D01. Dimensão C24.b.

Cartão: Dó (C), Ré (D), Mi (E), Fá (F), Sol (G), Lá (A), Si (B). A letra maiúscula indica fundamental; o sinal ao lado altera essa nota. Nesta parte não se pede ainda qualidade de acorde.

#### T12.2.N1 · O03 — Associar sete nomes naturais às letras

Condição e dificuldade nova: Converter nos dois sentidos e recuperar sem legenda. D11: 1 boa(s); piloto: 1.

Receita: TR07×4, TR08×3, TR09×3.

**TR07 · pairs · visual** — Associe três nomes a três letras. Escolher três nomes distintos e embaralhar independentemente colunas; bijeção. Resposta: 3 pares ✓, 1 ~, 0 ✗. Exemplo: Dó, Lá, Fá ↔ A, F, C → C,A,F. Feedback: A é Lá, C é Dó e F é Fá.

**TR08 · lightning · visual** — Qual letra representa a nota indicada?. Sete alvos equiprováveis em janela de duas rodadas; quatro letras distintas. Resposta: Letra exata. Exemplo: Sol → A / C / G / F → G. Feedback: Sol corresponde a G.

**TR09 · lightning · visual** — Qual nome corresponde à letra?. Sete alvos, opções em português; não mostrar legenda em A0. Resposta: Nome exato. Exemplo: B → Ré / Si / Mi / Lá → Si. Feedback: B representa Si.

#### T12.2.N2 · O04 — Interpretar e escrever a fundamental alterada em símbolo

Condição e dificuldade nova: Distinguir acidente da fundamental de modificador de qualidade, ainda sem classificar qualidade. D11: 2 boa(s); piloto: 1.

Receita: TR10×4, TR11×3, TR12×3.

**TR10 · lightning · visual** — Qual é a nota representada pela letra e seu acidente?. Usar raiz natural ou com ♯/♭; alternativas mesmo nome natural e acidente oposto ou equivalente enarmônico. Resposta: Grafia nominal exata. Exemplo: B♭ → Si / Si♭ / Lá♯ / Si♯ → Si♭. Feedback: B♭ é Si bemol, não Lá sustenido.

**TR11 · lightning · visual** — Escolha a letra e o acidente da nota escrita na pauta. Sem armadura, uma nota isolada; validar alcance e sinal. Resposta: Símbolo de raiz exato. Exemplo: Mi♭4 em sol → E♭ / D♯ / E / E♯ → E♭. Feedback: A letra de Mi é E; o bemol permanece.

**TR12 · pairs · visual** — Associe três raízes alteradas às suas grafias. Três raízes de grafia e letras distintas, sem equivalência repetida no tabuleiro. Resposta: 3 ✓, 1 ~, 0 ✗. Exemplo: Fá♯, Si♭, Dó♯ ↔ C♯, F♯, B♭ → F♯,B♭,C♯. Feedback: A letra mantém o nome-base.

### T12.3 — Tríades maiores

Pré-requisito: T10.5/7, T8, T12.1–2. Dimensão C24.c.

Cartão: Dó–Mi–Sol: 3M e 3m empilhadas, 3M e 5J desde Dó. Na cifra, C já significa Dó maior. Ouça e compare a terça. Você também pode encontrar Fmaj ou FM. É o mesmo Fá maior. Apenas exposição; a avaliação de variantes começa na T12.7.N3.

#### T12.3.N1 · O05 — Reconhecer a estrutura da tríade maior

Condição e dificuldade nova: Identificar 4/7 ST e grafia, com contraste controlado. D11: 1 boa(s); piloto: 1.

Receita: TR13×4, TR14×3, TR15×3.

**TR13 · lightning · visual** — Quais são os intervalos da fundamental às outras duas notas?. Mostrar tríade escrita em estado fundamental, sem rótulo; alternar maior e menor. Na receita regular pelo menos dois do alvo e um contraste; quatro pares distintos 3M/5J, 3m/5J, 3m/5d, 3M/5A. Variar raízes; excluir modelo resolvido do cartão. Não aplicar cota à revisão isolada. Resposta: Par exato conforme notas; sem parcial. Exemplo: Ré–Fá–Lá → 3m/5J entre os quatro pares. Feedback: Ré–Fá = três ST; Ré–Lá = sete ST.

**TR14 · lightning · visual** — Qual conjunto escrito é uma tríade maior sobre a raiz dada?. Usar catálogo natural, um conjunto correto e três mutações de terça/quinta/grafia; não usar enarmonia como opção sonora. Resposta: Grafia e estrutura exatas. Exemplo: Ré–Fá♯–Lá / Ré–Fá–Lá / Ré–Fá♯–Lá♯ / Ré–Sol♭–Lá → Ré–Fá♯–Lá. Feedback: A terça de Ré é Fá♯, quatro ST acima.

**TR15 · listen · auditiva** — Ouça a referência maior e escolha qual dos dois acordes repete sua qualidade. Mesma raiz nos dois testes, raiz de referência diferente; blocos fechados; distractor altera somente terça (não rotular menor ainda). Resposta: Áudio maior. Exemplo: Ref Fá4 Lá4 Dó5; testes Ré4 Fá4 Lá4 e Ré4 Fá♯4 Lá4 → Som 2. Feedback: O segundo tem a mesma estrutura da referência maior.

#### T12.3.N2 · O06 — Construir e ler cifras maiores

Condição e dificuldade nova: Construir alturas ou nomes com raiz/cifra dada em exemplos inéditos. D11: 2 boa(s); piloto: 1.

Receita: TR16×4, TR17×3, TR18×3.

**TR16 · find · producao** — Monte a maior no teclado a partir da fundamental marcada. Raiz MIDI fixa, selecionar duas teclas distintas acima na primeira oitava; 4 e 7 ST; alvo nunca pré-aceso. Resposta: Conjunto exato de duas alturas; uma correta sem extra ~. Exemplo: Sol3 fixo, G → Si3, Ré4. Feedback: Quatro e sete ST a partir de Sol.

**TR17 · lightning · visual** — Qual cifra identifica o acorde maior escrito?. Raízes do catálogo, lista ou pauta; opção correta letra sem sufixo, outras raízes; não exigir sufixos novos. Resposta: Cifra canônica maior. Exemplo: Fá–Lá–Dó → C / D / F / G → F. Feedback: F é Fá maior.

**TR18 · lightning · visual** — Qual lista de notas corresponde à cifra maior?. Raízes naturais e Si♭/Mi♭, apenas uma lista escrita correta; variantes de grafia ou altura como distratores. Resposta: Lista 1–3–5 exata. Exemplo: B♭ → Si♭–Ré–Fá / Si–Ré–Fá / Si♭–Ré♭–Fá / Si♭–Ré–Fá♯ → primeira. Feedback: A fundamental é Si♭; Ré é a terça maior.

### T12.4 — Tríades menores

Pré-requisito: T11, T10.5, T12.3. Dimensão C24.d.

Cartão: Dó–Mi♭–Sol: 3m+3M, desde a fundamental 3m/5J. Cm é Dó menor. Comparar com C: só a terça muda. Você também pode encontrar Gmin ou G−. É o mesmo Sol menor. Apenas exposição; a avaliação de variantes começa na T12.7.N3.

#### T12.4.N1 · O07 — Classificar e discriminar maior e menor de mesma fundamental

Condição e dificuldade nova: Usar diferença na terça com quinta justa e controle auditivo. D11: 1 boa(s); piloto: 1.

Receita: TR19×4, TR20×3, TR21×3.

**TR19 · listen · auditiva** — Qual dos dois acordes é menor? Mesma fundamental, registro, bloco ou arpejo, duração/timbre; ordem alternada. Resposta: Som menor. Exemplo: Lá3 Dó♯4 Mi4 e Lá3 Dó4 Mi4 → Som 2. Feedback: A terça do segundo é menor.

**TR20 · lightning · visual** — Que nota deve mudar para converter maior em menor? Raiz e quinta fixas, selecionar nova terça com grafia correta. Resposta: Terça um ST abaixo, mesmo nome-base. Exemplo: Fá–Lá–Dó → Lá♭ / Sol♯ / Lá♯ / Dó♭ → Lá♭. Feedback: Abaixe Lá um semitom, mantendo o nome-base.

**TR21 · lightning · visual** — Quais são os intervalos da fundamental às outras duas notas?. Mostrar tríade escrita em estado fundamental, sem rótulo; alternar menor e maior. Na receita regular pelo menos dois do alvo e um contraste; quatro pares distintos 3M/5J, 3m/5J, 3m/5d, 3M/5A. Variar raízes; excluir modelo resolvido do cartão. Não aplicar cota à revisão isolada. Resposta: Par exato conforme notas; sem parcial. Exemplo: Mi–Sol♯–Si → 3M/5J entre os quatro pares. Feedback: A terça muda; a quinta justa permanece.

#### T12.4.N2 · O08 — Construir e traduzir cifras menores

Condição e dificuldade nova: Converter cifra, grafia e teclas sem confundir m com maiúscula da raiz. D11: 2 boa(s); piloto: 1.

Receita: TR22×4, TR23×3, TR24×3.

**TR22 · sequence · producao** — Complete a tríade menor escrita a partir da cifra. Raiz fixa; duas casas, seletor de nome e alteração sem predefinir nomes; catálogo. Resposta: Duas grafias certas ✓; uma ~; nenhuma ✗. Exemplo: Em → Mi, Sol, Si. Feedback: E é Mi; m indica terça menor.

**TR23 · lightning · visual** — Escolha a cifra da tríade mostrada. Pauta ou nomes; opções raiz certa maior/menor e raízes erradas; não usar notação nova. Resposta: Cifra menor canônica. Exemplo: Si–Ré–Fá♯ → B / Bm / Dm / F♯m → Bm. Feedback: Si é B; a terça Ré é menor.

**TR24 · find · producao** — Selecione a terça e a quinta de uma menor. Raiz fixa no teclado, sem dizer nomes-alvo; 3/7 ST; dois destinos na oitava. Resposta: Duas alturas ✓; uma correta sem extra ~. Exemplo: Dm, Ré4 fixo → Fá4 e Lá4. Feedback: Fá está três ST acima de Ré.

### T12.5 — Tríades diminutas

Pré-requisito: T10.6–7, T12.4. Dimensão C24.e.

Cartão: Si–Ré–Fá: duas terças menores, quinta diminuta. Bm(♭5) representa só estas três notas. Não confundir com acorde de sétima diminuta, que será estudado depois. E° e Edim podem indicar este acorde ou outro, de quatro notas. Confira o material ou pergunte ao professor. Apenas exposição; a avaliação de variantes começa na T12.7.N3.

#### T12.5.N1 · O09 — Identificar e ouvir a diferença entre menor e diminuta

Condição e dificuldade nova: Reconhecer a quinta reduzida mantendo terça menor, com raiz conhecida. D11: 1 boa(s); piloto: 1.

Receita: TR25×4, TR26×3, TR27×3.

**TR25 · listen · auditiva** — Qual acorde tem quinta reduzida em relação à menor de referência?. Dois testes mesma raiz, um menor e outro diminuto; referência de mesma raiz em bloco ou arpejo; sem informação visual da quinta. Resposta: Som diminuto. Exemplo: Ref Ré4 Fá4 Lá4; testes Ré4 Fá4 Lá♭4 e Ré4 Fá4 Lá4 → Som 1. Feedback: A quinta do primeiro é um ST menor.

**TR26 · lightning · visual** — Quais são os intervalos da fundamental às outras duas notas?. Mostrar tríade escrita em estado fundamental, sem rótulo; alternar diminuta e menor. Na receita regular pelo menos dois do alvo e um contraste; quatro pares distintos 3M/5J, 3m/5J, 3m/5d, 3M/5A. Variar raízes; excluir modelo resolvido do cartão. Não aplicar cota à revisão isolada. Resposta: Par exato conforme notas; sem parcial. Exemplo: Ré–Fá–Lá♭ → 3m/5d entre os quatro pares. Feedback: A quinta tem seis ST; a terça é menor.

**TR27 · lightning · visual** — Qual lista tem a grafia correta da quinta diminuta?. Gerar catálogo; distrator enarmônico da quinta, quinta justa e terça maior. Resposta: Grafia tertiana e 3/6 ST. Exemplo: Dó–Mi♭–Sol♭ / Dó–Mi♭–Fá♯ / Dó–Mi♭–Sol / Dó–Mi–Sol♭ → primeira. Feedback: Quinta de Dó precisa do nome Sol, aqui bemol.

#### T12.5.N2 · O10 — Construir e ler cifras diminutas de três sons

Condição e dificuldade nova: Produzir a estrutura sem antecipar tétrade. D11: 2 boa(s); piloto: 1.

Receita: TR28×4, TR29×3, TR30×3.

**TR28 · sequence · producao** — Complete as duas notas móveis da tríade diminuta cifrada. Raiz fixa; nome e alteração livres simples; selecionar catálogo sem acidentes duplos. Resposta: Grafias de terça e quinta ✓; uma ~. Exemplo: Am(♭5) → Lá, Dó, Mi♭. Feedback: A quinta de Lá é Mi♭, seis ST acima.

**TR29 · lightning · visual** — Qual cifra de três sons corresponde à escrita?. Usar m(♭5), m, maior e raiz errada; nunca usar °7 como sinônimo. Resposta: Cifra canônica. Exemplo: Ré–Fá–Lá♭ → Dm / Dm(♭5) / D / Fm(♭5) → Dm(♭5). Feedback: Ré menor com quinta abaixada.

**TR30 · find · producao** — Monte a diminuta no teclado. Raiz marcada; 3/6 ST; sem grafia cobrada; escolher duas teclas. Resposta: Conjunto exato ✓; uma correta ~. Exemplo: Bm(♭5), Si3 → Ré4, Fá4. Feedback: A partir de Si, três e seis ST.

### T12.6 — Tríades aumentadas

Pré-requisito: T10.6–7, T12.3. Dimensão C24.f.

Cartão: Dó–Mi–Sol♯: duas terças maiores e quinta aumentada. C(♯5) indica maior com quinta elevada. No som, três terças maiores completam a oitava; sem grafia ou referência não determine a fundamental. Você também pode encontrar Daug, Daum ou D+. É o mesmo Ré aumentado. Apenas exposição; a avaliação de variantes começa na T12.7.N3.

#### T12.6.N1 · O11 — Reconhecer a aumentada e o contraste com maior

Condição e dificuldade nova: Identificar quinta elevada preservando terça maior, ouvir contraste controlado. D11: 1 boa(s); piloto: 1.

Receita: TR31×4, TR32×3, TR33×3.

**TR31 · listen · auditiva** — Qual som elevou a quinta da maior?. Ref maior da mesma raiz, dois testes maior/aumentada, mesma terça e registro, ordem sorteada. Resposta: Som aumentado. Exemplo: Ref Fá4 Lá4 Dó5; testes Fá4 Lá4 Dó♯5 e Fá4 Lá4 Dó5 → Som 1. Feedback: A quinta subiu um ST.

**TR32 · lightning · visual** — Quais são os intervalos da fundamental às outras duas notas?. Mostrar tríade escrita em estado fundamental, sem rótulo; alternar aumentada e maior. Na receita regular pelo menos dois do alvo e um contraste; quatro pares distintos 3M/5J, 3m/5J, 3m/5d, 3M/5A. Variar raízes; excluir modelo resolvido do cartão. Não aplicar cota à revisão isolada. Resposta: Par exato conforme notas; sem parcial. Exemplo: Fá–Lá–Dó♯ → 3M/5A entre os quatro pares. Feedback: A quinta tem oito ST; a terça é maior.

**TR33 · lightning · visual** — Qual lista tem a quinta aumentada escrita corretamente?. Catálogo sem dobrados; mutar a quinta para sexta menor equivalente ou justa e terça para menor. Resposta: Lista 1,3,5 correta. Exemplo: Fá–Lá–Dó♯ / Fá–Lá–Ré♭ / Fá–Lá–Dó / Fá–Lá♭–Dó♯ → primeira. Feedback: A quinta de Fá se escreve Dó♯, não Ré♭.

#### T12.6.N2 · O12 — Construir e cifrar tríades aumentadas

Condição e dificuldade nova: Traduzir símbolo e grafia; reconhecer limite enarmônico. D11: 2 boa(s); piloto: 1.

Receita: TR34×4, TR35×3, TR36×3.

**TR34 · sequence · producao** — Complete a aumentada a partir da cifra. Raiz fixa, duas casas livres de grafia; catálogo sem dobrados. Resposta: 2 exatas ✓; 1 ~. Exemplo: G(♯5) → Sol, Si, Ré♯. Feedback: Ré♯ é a quinta aumentada de Sol.

**TR35 · lightning · visual** — Qual cifra descreve estas três notas?. Raiz determinada pela grafia tertiana; opções maior, menor, aumentada, raiz diferente. Resposta: Cifra canônica aumentada. Exemplo: Mi–Sol♯–Si♯ → E / Em / E(♯5) / G(♯5) → E(♯5). Feedback: A quinta é Si♯, oito ST acima.

**TR36 · find · producao** — Monte a aumentada no teclado. Raiz marcada; duas alturas +4/+8 ST, não inferir grafia. Resposta: Duas alturas ✓; uma correta ~. Exemplo: C(♯5), Dó4 → Mi4, Sol♯4. Feedback: A quinta aumentada tem oito ST.

### T12.7 — As quatro qualidades em diferentes representações

Pré-requisito: T12.3–6, T3/4, T7/T10. Dimensão C24.g.

Cartão: Tabela 1–3–5, terças consecutivas e distâncias. Uma tecla pode representar duas grafias; a pauta e o nome distinguem. Transformar muda altura, não necessariamente o nome-base. Gmin = Gm; Gaug = G(♯5). G° só garante três notas quando o material explica. C♯ não é C(♯5).

#### T12.7.N1 · O13 — Classificar quatro qualidades sem depender da raiz

Condição e dificuldade nova: Alternar raízes, grafias e formatos; reparar erro de qualidade. D11: 1 boa(s); piloto: 1.

Receita: TR37×4, TR38×3, TR39×3.

**TR37 · lightning · visual** — Qual é a qualidade desta tríade em lista ou pauta?. Sortear as quatro qualidades equilibradas; raiz não precisa ser indicada se grafia fechada inequívoca. Resposta: Qualidade segundo vetores. Exemplo: Ré–Fá–Lá♭ → maior/menor/diminuta/aumentada → diminuta. Feedback: Terça menor e quinta diminuta.

**TR38 · spot · visual** — Qual cartão apresenta estrutura e rótulo incompatíveis?. Quatro cartões distintos, exatamente um com qualidade errada; variar raiz e posição do erro. Resposta: Único cartão errado. Exemplo: C=Dó–Mi–Sol; Dm=Ré–Fá–Lá; G=Sol–Si♭–Ré; F(♯5)=Fá–Lá–Dó♯ → G. Feedback: Sol–Si♭–Ré é menor, não maior.

**TR39 · lightning · visual** — Qual sequência de terças empilhadas corresponde ao símbolo?. Cifra de catálogo; quatro vetores 4+3,3+4,3+3,4+4. Resposta: Vetor de terças consecutivas correto. Exemplo: Am → 4+3 / 3+4 / 3+3 / 4+4 → 3+4. Feedback: A menor tem terça menor seguida de maior.

#### T12.7.N2 · O14 — Transformar uma tríade mantendo a fundamental

Condição e dificuldade nova: Corrigir terça e/ou quinta; diferenciar mudança de qualidade de grafia enarmônica. D11: 1 boa(s); piloto: 1.

Receita: TR40×4, TR41×3, TR42×3.

**TR40 · sequence · producao** — Troque a(s) nota(s) necessária(s) para chegar à qualidade pedida. Raiz fixa; duas casas preenchidas editáveis, aluno pode manter nota; gerar par de qualidades elegíveis, não revelar qual casa mudar. Resposta: Duas grafias finais ✓; uma correta ~. Exemplo: Dó–Mi–Sol para diminuta → Dó–Mi♭–Sol♭. Feedback: Abaixe terça e quinta um ST.

**TR41 · lightning · visual** — Qual alteração produz a qualidade solicitada?. Quatro operações: abaixar/elevar terça/quinta; restringir pares a distância de uma operação. Resposta: Operação única. Exemplo: Am para Am(♭5): abaixar terça / elevar terça / abaixar quinta / elevar quinta → abaixar quinta. Feedback: A terça continua menor.

**TR42 · lightning · visual** — Qual grafia corresponde à estrutura, mesmo som no teclado?. Pares enarmônicos da nota alterada e outros distractores; a raiz e a qualidade determinam o nome-base. Resposta: Grafia exata. Exemplo: Dó aumentado: Sol♯ / Lá♭ / Sol / Lá → Sol♯. Feedback: Lá♭ tem o mesmo som, mas não é a quinta escrita.

#### T12.7.N3 · O25 — Cifras alternativas e contexto

Pré-requisito: T12.2 a T12.7.N2. D11: 1 boa; híbrido: 1. C24.g. Reconhecer variantes das quatro qualidades, interpretar °/dim pelo contexto, distinguir acidente da raiz de alteração da quinta e construir tríades equivalentes. Manter C, Cm, Cm(♭5), C(♯5) na produção textual. A única legenda avaliativa de TR70–73 é “Neste material, ° e dim indicam acordes de três notas.”; aparece somente quando houver ° ou dim, exceto no caso B de TR71, que traz o aviso “O material não explica este símbolo”. Não dar legenda para min, −, maj, M, aug, aum ou +; não traduzir a qualidade na legenda. Sem explicação, °/dim pode ser a tríade ou um acorde de quatro notas, cuja composição não é avaliada. Teclado por alturas. Receita TR70×3, TR71×3, TR72×2, TR73×2.

**TR70 · pairs · visual** — Associe cada cifra alternativa à forma do Clube. Três pares bijetivos com a mesma fundamental e três qualidades diferentes, para que a letra não revele a resposta. Variantes: maior maj/M; menor min/−; diminuta °/dim; aumentada +/aug/aum. Usar somente acordes do catálogo: Si não tem aumentada e Mi♭ não tem diminuta. Não usar M no mesmo quadro que tenha a menor; nesse caso, usar maj. Nunca duas variantes da mesma qualidade no quadro. Variar fundamental e trio de qualidades entre as três questões da rodada; embaralhar os lados independentemente. A única legenda é “Neste material, ° e dim indicam acordes de três notas.”, exibida somente se houver ° ou dim. As demais variantes não recebem legenda. Resposta: 3 pares ✓; 1 ~; 0 ✗. Exemplo: D−, D°, Daug ↔ Dm, Dm(♭5), D(♯5), com a legenda “Neste material, ° e dim indicam acordes de três notas.”. Feedback: A letra é a mesma; o sinal depois dela mostra a qualidade.

**TR71 · lightning · visual** — O que dá para afirmar sobre esta cifra? Na receita regular, uma questão de cada caso, em ordem sorteada: A) ° ou dim com a única legenda “Neste material, ° e dim indicam acordes de três notas.” → é a tríade diminuta; B) ° ou dim sem legenda, com o aviso “O material não explica este símbolo” → pode ser a tríade ou um acorde de quatro notas; C) min, −, aug ou + sem legenda → é a menor ou a aumentada, conforme a cifra. Não usar maj/M no caso C. Sempre quatro alternativas, com uma única correta; “Pode ser a tríade ou um acorde de quatro notas” aparece nos três casos. No caso B, incluir “É sempre a tríade diminuta” e “É sempre um acorde de quatro notas”. Não pedir as notas do acorde de quatro notas. Na revisão B, sortear um dos três casos; não fixar o caso B. Resposta: Única alternativa correta; sem parcial. Exemplo: C° sem legenda, com o aviso “O material não explica este símbolo” → pode ser a tríade ou um acorde de quatro notas / é sempre a tríade diminuta / é sempre um acorde de quatro notas / é Dó menor → primeira. Feedback: Alguns materiais usam ° para três notas; outros, para quatro. (Nos casos A e C, o feedback explica a cifra mostrada.)

**TR72 · spot · visual** — Qual cartão interpreta incorretamente a cifra? Quatro cartões com cifra e interpretação; exatamente um errado, por raiz, acidente, qualidade ou equivalência. Usar variantes das quatro qualidades. Variar posição e tipo do erro. C♯ aparece só para leitura da raiz. Usar acordes do catálogo nas tarefas de qualidade; a leitura isolada de raiz não exige formar acorde. A única legenda “Neste material, ° e dim indicam acordes de três notas.” aparece apenas se houver ° ou dim; demais variantes sem legenda. Resposta: Único cartão incorreto; sem parcial. Exemplo: C♯: fundamental Dó♯ / C(♯5): Dó aumentado / Gaug: Sol aumentado / Dmin: Ré maior → último. Feedback: min indica terça menor: Dmin é Ré menor.

**TR73 · find · producao** — Monte a tríade desta cifra. Em cada rodada, uma diminuta (° ou dim, com a única legenda “Neste material, ° e dim indicam acordes de três notas.”) e uma aumentada (+, aug ou aum, sem legenda). Raiz fixa; duas teclas distintas acima dela, a menos de uma oitava; catálogo elegível; sem som-gabarito nem grafia exigida. Resposta: Duas alturas corretas ✓; uma correta sem extra ~; nenhuma ou com extra ✗; ordem livre. Exemplo: E+, Mi4 fixo → Sol♯4 e Si♯4 (tecla do Dó5). Feedback: Mi aumentado tem terça maior e quinta aumentada.

#### T12.7.N4 · O15 — Produzir tríades em pauta nas duas claves

Condição e dificuldade nova: Escrever notas simultâneas com acidente correto em estado fundamental fechado, sem armadura. D11: 2 boas; piloto: 1.

Receita: TR43×4, TR44×3, TR45×3.

**TR43 · place · producao** — Escreva a terça e a quinta acima da fundamental na pauta. Raiz fixa na pauta, duas notas móveis independentes, seletor natural/♯/♭; filtrar alcance completo; símbolos não revelados; sem barras. Resposta: Duas posições e alterações ✓; uma nota exata ou ambas alturas com grafia errada ~; restantes ✗. Exemplo: Clave de fá Ré3, D(♯5) → Fá♯3 e Lá♯3. Feedback: A terça é Fá♯ e a quinta é Lá♯.

**TR44 · lightning · visual** — Qual pauta representa a cifra?. Quatro acordes grafados na mesma clave e região; só um corresponde integralmente; variar qualidade e raiz. Resposta: Pauta exata. Exemplo: Cm em sol: Dó4–Mi♭4–Sol4 entre três variações de terça/quinta → correta. Feedback: A terça deve ser Mi♭.

**TR45 · spot · visual** — Qual cartão tem grafia incorreta em relação à cifra?. Quatro pautas legíveis, todas uma nota alterada quando necessário, único erro nominal ou sonoro. Resposta: Único erro. Exemplo: C correto, Dm correto, F(♯5) com Ré♭ no lugar de Dó♯, G correto → F(♯5). Feedback: Ré♭ não ocupa a quinta escrita de Fá.

### T12.8 — Fundamental, baixo e inversões

Pré-requisito: T12.7, T10.8 apenas como contraste. Dimensão C24.h.

Cartão: Dó–Mi–Sol, Mi–Sol–Dó, Sol–Dó–Mi: mesmas notas, baixos diferentes. Estado fundamental: baixo é a fundamental; primeira inversão: terça; segunda: quinta. Reordenar notas superiores sem mudar o baixo não muda a inversão.

#### T12.8.N1 · O16 — Identificar baixo e fundamental de tríades em diferentes disposições

Condição e dificuldade nova: Reconstruir ordem tertiana a partir de grafia; não pressupor nota mais grave como raiz. D11: 1 boa(s); piloto: 1.

Receita: TR46×4, TR47×3, TR48×3.

**TR46 · lightning · visual** — Qual é a fundamental da tríade escrita?. Usar três grafias distintas, quatro qualidades; inversões fechadas e abertas em exemplos escritos com ordem grave→agudo; grafia tertiana determina raiz inclusive aumentada. Resposta: Raiz nominal. Exemplo: Mi4–Sol4–Dó5 → Mi / Sol / Dó / Lá → Dó. Feedback: Reorganizando por terças, Dó–Mi–Sol.

**TR47 · lightning · visual** — Qual nota ocupa o baixo?. Pauta ou lista com alturas ordenadas; três opções componentes. Resposta: Nota mais grave real. Exemplo: Sol3–Dó4–Mi4 → Dó / Mi / Sol → Sol. Feedback: Sol é a nota mais grave; não é a fundamental.

**TR48 · lightning · visual** — Qual disposição mantém a mesma fundamental e o mesmo baixo?. Mostrar referência e três ordens; uma altera só a ordem/oitava das superiores, as outras mudam baixo ou classe. Resposta: Ordem com mesmo conjunto e baixo. Exemplo: Dó4 Mi4 Sol4 → Dó4 Sol4 Mi5 / Mi4 Sol4 Dó5 / Dó4 Mi♭4 Sol4 → primeira. Feedback: Dó continua no baixo e a qualidade não muda.

#### T12.8.N2 · O17 — Classificar e construir inversões em estado fechado

Condição e dificuldade nova: Distinguir 0/1/2; especificar baixo e ordem quando solicitada. D11: 1 boa(s); piloto: 1.

Receita: TR49×4, TR50×3, TR51×3.

**TR49 · lightning · visual** — Em que estado está a tríade?. Lista/pauta, três grafias, todas quatro qualidades, raiz inferível por escrita. Resposta: Fundamental / primeira / segunda conforme função do baixo. Exemplo: Fá4 Lá♭4 Ré5 → estado fundamental / 1ª / 2ª → 1ª (Ré diminuta). Feedback: Fá é a terça de Ré.

**TR50 · sequence · producao** — Ordene as três notas na inversão fechada pedida. Três tokens completos, cada um uma vez; altura implícita sobe no menor registro possível; raiz/qualidade dada, sem oitava pedida. Resposta: Ordem cíclica exata ✓; um posição exata ~; nenhuma ✗. Exemplo: C, segunda inversão → Sol, Dó, Mi. Feedback: A quinta fica no baixo.

**TR51 · lightning · visual** — Qual baixo produz a inversão indicada?. Cifra simples e três notas componentes; escolher baixo. Resposta: Componente correspondente. Exemplo: Am, primeira inversão → Lá / Dó / Mi → Dó. Feedback: A terça é o baixo da primeira inversão.

#### T12.8.N3 · O18 — Interpretar cifras com baixo indicado e distinguir disposição

Condição e dificuldade nova: Ler e escrever barra para baixo que integra tríade; reconhecer limite de cifra sem oitava. D11: 2 boa(s); piloto: 1.

Receita: TR52×4, TR53×3, TR54×3.

**TR52 · lightning · visual** — Qual cifra com barra descreve as notas e o baixo?. Grafia e baixo dados; alternativas raiz confundida com baixo, outra inversão e outra qualidade; somente baixos membros. Resposta: Cifra canônica com barra quando não raiz. Exemplo: Mi4 Sol4 Dó5 → C/E / Em/C / C/G / Cm/E → C/E. Feedback: C é Dó maior e E é o baixo Mi.

**TR53 · lightning · visual** — Qual realização corresponde à cifra com barra?. Quatro ordens, variar posições superiores; apenas uma tem conjunto e baixo pedidos; não restringir arbitrariamente disposição. Resposta: Conjunto e baixo corretos. Exemplo: Am/C → Dó4 Mi4 Lá4 / Lá3 Dó4 Mi4 / Mi4 Lá4 Dó5 / Dó4 Mi4 Lá♭4 → primeira. Feedback: Dó é o baixo e Lá continua fundamental.

**TR54 · find · producao** — Monte a tríade com baixo indicado. Janela de até 15 brancas, escolher duas alturas distintas acima do baixo, marcado como referência não selecionada; duas notas superiores podem estar em qualquer oitava visível; pedido declara liberdade. Resposta: Conjunto de classes e baixo, sem extras ✓; uma superior correta sem extra ~. Exemplo: C/E, Mi4 fixo → Sol4 e Dó5 ou Dó5 e Sol5 se disponíveis. Feedback: Mi é o baixo; Dó e Sol completam a tríade.

### T12.9 — Escuta e reconstrução

Pré-requisito: T12.3–8, T10.9. Dimensão C24.i.

Cartão: Ouça o acorde inteiro, compare sonoridades, depois reconstrua com referência dada. Não use tristeza/felicidade nem altura absoluta. Na aumentada, a simetria impede recuperar raiz única só pelo som.

#### T12.9.N1 · O19 — Classificar as quatro qualidades em estado fundamental fechado

Condição e dificuldade nova: Generalizar entre raízes, registros e bloco/arpejo; primeiro escuta comparada, depois isolada. D11: 1 boa(s); piloto: 1.

Receita: TR55×4, TR56×3, TR57×3.

**TR55 · listen · auditiva** — Qual é a qualidade do acorde ouvido?. Três alturas em posição fundamental fechada, bloco ou arpejo ascendente; raízes MIDI e timbres cruzados com qualidade; quatro rótulos. Resposta: Qualidade por vetor de terças. Exemplo: Fá3 Lá♭3 Dó♭4 → maior/menor/diminuta/aumentada → diminuta. Feedback: As terças têm três ST cada.

**TR56 · listen · auditiva** — Qual dos três sons tem a qualidade da referência?. Referência em raiz diferente; três testes mesma raiz e apresentação, classes distintas; ordem aleatória. Resposta: Único som de mesma qualidade. Exemplo: Ref Dó4 Mi♭4 Sol4; testes Ré4 Fá♯4 Lá4 / Ré4 Fá4 Lá4 / Ré4 Fá4 Lá♭4 → Som 2. Feedback: O segundo repete a estrutura menor em outra raiz.

**TR57 · listen · auditiva** — Qual diagrama de distâncias corresponde ao arpejo ouvido?. Arpejo ascendente fundamental fechado, quatro vetores visuais de ST sem nomes; não revelar alturas. Resposta: Vetor exato. Exemplo: Lá3 Dó♯4 Mi♯4 → 3+4 / 4+3 / 3+3 / 4+4 → 4+4. Feedback: Ouvimos duas terças maiores.

#### T12.9.N2 · O20 — Reconstruir as alturas de uma tríade ouvida com referência

Condição e dificuldade nova: Sem ouvido absoluto; produzir duas alturas relativas a raiz marcada; separar grafia. D11: 1 boa(s); piloto: 1.

Receita: TR58×4, TR59×3, TR60×3.

**TR58 · find · auditiva** — Ouça e reconstrua acima da referência. Raiz sonora e tecla inicial dada; arpejo ascendente ou bloco, alvos 3/4 e 6/7/8 conforme catálogo; teclado silencioso durante avaliação até confirmar, replay livre. Resposta: Duas alturas ✓; uma correta ~; sem inferência de grafia. Exemplo: Raiz Ré4, áudio Ré4 Fá4 Lá4 → Fá4, Lá4. Feedback: A terça está a três ST e a quinta a sete.

**TR59 · listen · auditiva** — Qual teclado sem rótulos de nota corresponde ao som relativo?. Raiz indicada igualmente nas quatro imagens; posições de terça/quinta variam; áudio antes de responder; sem teclas piscando. Resposta: Diagrama com distâncias exatas. Exemplo: Raiz Sol3, arpejo Sol3 Si3 Ré♯4 → diagrama +4,+8 entre quatro. Feedback: A segunda terça também é maior.

**TR60 · listen · auditiva** — Qual nota relativa foi modificada entre dois acordes?. Mesma raiz, posição fechada; primeiro maior ou menor, segundo uma única alteração de um ST na terça ou quinta; quatro operações. Resposta: Terça/quinta e sentido exatos. Exemplo: Dó4 Mi4 Sol4 → Dó4 Mi♭4 Sol4; abaixou terça / elevou terça / abaixou quinta / elevou quinta → primeira. Feedback: Só a terça desceu um ST.

#### T12.9.N3 · O21 — Reconhecer inversões auditivamente com fundamental de referência

Condição e dificuldade nova: Identificar função da nota grave em relação à raiz fornecida; sem exigir raiz absoluta nem inversão da aumentada isolada. D11: 2 boa(s); piloto: 1.

Receita: TR61×4, TR62×3, TR63×3.

**TR61 · listen · auditiva** — Com a fundamental de referência, qual componente está no baixo?. Dar som e nome da raiz, qualidade já fornecida, tocar estado fundamental, primeira ou segunda inversão, incluir quatro qualidades apenas se raiz explicitamente fornecida; variar baixo e registro. Resposta: Fundamental/terça/quinta por classe grave relativa. Exemplo: Referência Dó4 e C; áudio Mi4 Sol4 Dó5 → terça. Feedback: Mi está no baixo e é a terça de Dó.

**TR62 · listen · auditiva** — Qual dos três sons tem a inversão pedida?. Referência raiz e qualidade, três posições fechadas, igual duração; balancear MIDI do baixo entre itens; três áudios sem nomes de nota. Resposta: Som correspondente. Exemplo: Referência Ré4, Dm, segunda inversão; sons Fá4 Lá4 Ré5 / Lá3 Ré4 Fá4 / Ré4 Fá4 Lá4 → Som 2. Feedback: Lá é a quinta de Ré e está no baixo.

**TR63 · listen · auditiva** — Qual estado do acorde ouvido com referência?. Raiz/qualidade fornecida sem baixo visual, tocar disposição aberta ou fechada; usar registro de referência independente da oitava do baixo; sem aumentada sem referência. Resposta: 0/1/2 por classe grave. Exemplo: Ref Sol4, G; áudio Ré3 Sol3 Si4 → segunda. Feedback: Ré é a quinta, mesmo com notas superiores afastadas.

### T12.10 — Tríades, escalas e música

Pré-requisito: T5/6, T8–11, T12.8/9. Dimensão C24.j.

Cartão: Os graus 1,3,5 de uma escala formam a tríade da tônica. Outros graus também podem servir de fundamental. Um acorde maior não determina sozinho a tonalidade. Não memorizar funções nem graus romanos nesta etapa.

#### T12.10.N1 · O22 — Extrair e classificar tríades de escalas fornecidas

Condição e dificuldade nova: Empilhar graus alternados, inclusive cruzar oitava; distinguir fundamental e tônica. D11: 1 boa(s); piloto: 1.

Receita: TR64×4, TR65×3, TR66×3.

**TR64 · sequence · producao** — Extraia a tríade começando no grau indicado da escala dada. Escala de T8/T11 fornecida com nomes, forma/sentido explícitos; usar extensão por repetição; três casas, primeira fixa se indicada; limitar ao catálogo; não pedir campo inteiro. Resposta: Três nomes (ou dois móveis) exatos ✓; metade móveis ~. Exemplo: Dó maior, começando em Ré → Ré,Fá,Lá. Feedback: Salte um grau entre as notas.

**TR65 · lightning · visual** — Qual qualidade resulta da seleção de graus mostrada?. Escalas fornecidas; indicar 1,3,5 desde raiz local, não grau da tônica; quatro qualidades. Resposta: Qualidade derivada. Exemplo: Lá harmônica, graus 3,5,7: Dó–Mi–Sol♯ → aumentada. Feedback: Dó é a raiz dessa tríade, não a tônica Lá.

**TR66 · lightning · visual** — Qual cifra corresponde à tríade extraída?. Escala e raiz dadas; usar quatro cifras canônicas já ensinadas; não inferir função. Resposta: Cifra exata. Exemplo: Dó maior, começar em Si → B / Bm / Bm(♭5) / Dm(♭5) → Bm(♭5). Feedback: Si–Ré–Fá forma a diminuta.

#### T12.10.N2 · O23 — Aplicar cifra, leitura, ritmo e escuta em fragmento original

Condição e dificuldade nova: Relacionar um evento harmônico contextualizado a uma representação e manter escuta indispensável. D11: 2 boa(s); piloto: 1.

Receita: TR67×4, TR68×3, TR69×3.

**TR67 · listen · auditiva** — Qual cifra do compasso-alvo corresponde ao áudio e à fundamental informada?. Trecho original 2 compassos 4/4, cada compasso uma tríade em duas mínimas reatacadas; destacar compasso-alvo sem mostrar notas; raiz explícita só do alvo; opções três qualidades de mesma raiz, mesmo ritmo. Resposta: Cifra da qualidade ouvida no alvo. Exemplo: Compasso 1 C (Dó4 Mi4 Sol4); compasso 2 Am (Lá3 Dó4 Mi4), raiz Lá; A/Am/Am(♭5) → Am. Feedback: No segundo compasso, a terça de Lá é menor.

**TR68 · lightning · visual** — Qual realização escrita corresponde à cifra e à duração indicadas?. Pauta em 4/4, uma tríade simultânea por ataque, quatro cartões, variar qualidade/baixo ou duração; enunciado explicita ambas condições. Resposta: Notas, baixo quando indicado e duração exatos. Exemplo: C/E por 4 tempos em 4/4 → Mi4 Sol4 Dó5 em semibreves entre opções com Dó no baixo, Cm/E♭ e mínimas + pausa → primeira. Feedback: Mi está no baixo e a semibreve ocupa quatro tempos.

**TR69 · lightning · visual** — Qual afirmação sobre o acorde e a tonalidade é sustentada?. Fornecer tonalidade e pequeno trecho cifrado; opções distinguem raiz, tônica, pertencimento e função não inferida. Resposta: Única afirmação factual. Exemplo: Em Dó maior aparece Am: raiz Lá / tônica Lá / Am torna música menor / Am é tríade maior → raiz Lá. Feedback: Um acorde pode ter raiz diferente da tônica.

### T12.11.N1 — O24: revisão integrada

10 origens, duas escutas indispensáveis e pelo menos uma produção por receita; sem novo conteúdo. Rodadas A/B/C, ordem sorteada. Retomar origem em erro, não gerar domínio novo automaticamente.

- A: TR01 (T12.1.N1), TR08 (T12.2.N1), TR13 (T12.3.N1), TR20 (T12.4.N1), TR28 (T12.5.N2), TR32 (T12.6.N1), TR37 (T12.7.N1), TR46 (T12.8.N1), TR55 (T12.9.N1), TR65 (T12.10.N1)
- B: TR01 (T12.1.N1), TR09 (T12.2.N1), TR14 (T12.3.N1), TR24 (T12.4.N2), TR27 (T12.5.N1), TR33 (T12.6.N1), TR71 (T12.7.N3), TR54 (T12.8.N3), TR58 (T12.9.N2), TR66 (T12.10.N1)
- C: TR01 (T12.1.N1), TR10 (T12.2.N2), TR16 (T12.3.N2), TR23 (T12.4.N2), TR29 (T12.5.N2), TR35 (T12.6.N2), TR40 (T12.7.N2), TR48 (T12.8.N1), TR61 (T12.9.N3), TR68 (T12.10.N2)

## Laboratório de Acordes (proposta conceitual local, não bloqueio)

Reutilizar componentes do Laboratório de Escalas aprovado e das variantes existentes: seleção de tônica/raiz, catálogo, teclado, pauta, player, grau/distância e controles de ajuda; não impor arquitetura nova. Aba Acordes liberada opcionalmente após T12.1; letras após .2, maior após .3, menor após .4, diminuta .5, aumentada .6, escrita .7, inversão .8, escuta relativa .9, escalas/contexto .10. Seletor de raiz e qualidade só permite catálogo já ensinado; no modo livre, até seis alturas, nunca classificar automaticamente um trio não tertiano como erro musical. Alternar modo “construir uma tríade” (três classes) e “explorar sons” (sem gabarito). Mostre componentes, distâncias relativas à raiz e terças empilhadas, cifra e pauta sincronizadas; trocar qualidade muda notas e destaca somente componente alterado no modo guiado. Inverter move o baixo para o componente escolhido, mantendo grafia e classes; escolha de disposição aberta dentro da faixa; comparação A/B lado a lado e botão bloco/arpejo, mesmo nível percebido, referências. Ao selecionar escala, realçar 1/3/5 ou três graus alternados a partir de grau explicitamente escolhido; sem automatizar função/campo inteiro. Se acorde não cabe em clave ou janela, oferecer outra oitava ou clave (não alterar fundamental). Aumentada: quando livre, indicar múltiplas grafias possíveis e solicitar raiz nominal antes de cifrar. Salvar criação somente por ação explícita; não compartilhar publicamente por padrão. Navegação por toque, teclado, rótulos e leitor; reprodução com controles parar/repetir. Sem escore, sem CP automático; treino voluntário separado. Reutilização técnica, catálogo ampliado, acessibilidade e calibração a validar em V2/V3.

## Retenção, domínio e transferência

Revisão opcional em dias 0/1/3/7/14: 1–3 itens, alternar reconhecimento, construção, escuta e contexto; registrar intervalo real, prática intermediária e ajuda; sem dívida. Dia 30 somente autorização específica. CP experimental: dois momentos prospectivos de 44 itens, ≥36/44 e ≥5/6 da dimensão i de escuta em cada, cobertura essencial correta; outros itens auditivos registrados sem compensação visual de i. Amostra em [validação](VALIDACAO-PEDAGOGICA.md), não gate nem certificação cruzada. Transferir para novas raízes, registros, claves, inversões, timbres calibrados e fragmentos originais equivalentes; distinguir aplicação inédita e recuperação após intervalo. Encerramento da Trilha 1 em [documento próprio](ENCERRAMENTO-TRILHA-1.md), sem nova etapa ou requisito de desbloqueio.

## Requisitos da revisão 2.1

T12.7.N3 (O25, cifras alternativas) exige uma boa; T12.7.N4 (O15, escrita na pauta), duas. Revisão B mantém TR71, agora com origem N3 e sorteio entre casos A, B e C; A/C preservadas. Cotas de contraste TR13/21/26/32 só nas receitas regulares. Não repetir assinatura semântica quando houver alternativas; variar posição de opções não cria problema novo. Memória das três últimas rodadas é preferência, não garantia em universo finito. Excluir exemplo resolvido do cartão dos itens independentes do nível; não excluir toda sua raiz/qualidade. Em universos finitos (letras, vetores, componentes) medir repetição em V3, não multiplicar artificialmente itens.

Áudio: comparação antes de classificação autônoma; referência audível quando necessária; janela comparável de 1400 ms (bloco de 900 + 500 silêncio; arpejo 400 ms por nota, ataques a cada 500 ms); 700 ms entre estímulos. Calibrar nível percebido e duração; parâmetros candidatos. Faixa MIDI 48–79 para todas notas avaliativas; selecionar disposição elegível, não alterar gabarito. Testar alturas reais inclusive acidentes em teclas brancas. Replay sem custo, sem ouvido absoluto, emoções obrigatórias ou evidência independente de feedback.

TR54: baixo fixo fora da seleção; duas notas superiores, aceitar qualquer disposição elegível, não sequência de toques. TR61: todos estados quando solicitados, com referência. Aumentada simétrica não tem raiz determinada só pelo som. Pauta por grafia, teclado por altura. Não duplicar teoria na interface.

Plug and play: FICHA normativa, YAML fonte de dados. T12 fora de BUILT; não gerar TypeScript nem modificar código nesta entrega. Na implementação integrar configuração gerada e contratos vigentes; estender find para conjunto de notas e place para pauta multi-nota apenas se necessário, capacidades compartilhadas, não componentes específicos por ID. Preservar persistência de rodada, reenvio seguro, interrupção, feedback, acessibilidade e regras de disponibilidade. Treino livre/desafio diário seguem motor existente. Testar 360/390 px, 844×390 e 1280×800 com Pronto visível e alcançável; retestar T7–11 sem mudar conteúdo.

[Cartões e objetivos para o aluno](CARTOES-E-OBJETIVOS-ALUNO.md) e [figurinhas](FIGURINHAS.md). Híbrido, CP, laboratório e recuperação espaçada experimentais/inativos, não gates. [Encerramento](ENCERRAMENTO-TRILHA-1.md) sem novo exame ou liberação automática de outra trilha.

### Requisitos específicos para a implementação futura (sem programar nesta revisão)

- Escrita padrão: a tríade diminuta deve ser exibida como `m(♭5)` e a aumentada como `(♯5)`. Atualmente `chord-symbols.ts` escreve ° e +; na futura implementação, selecionar a representação canônica da T12 sem mudar silenciosamente a convenção de outros jogos. As variantes de TR70–73 são estímulos intencionais, não o padrão de produção.
- Sortear pelo catálogo de 34 acordes desta ficha e do YAML, não pelo filtro `hasUsualSpelling`, que barra E(♯5) e A(♯5). Não alterar esse filtro, pois o jogo Acordei depende dele.
- Guardar na questão a cifra efetivamente exibida e a legenda (inclusive ausência; guardar o aviso de TR71.B quando aplicável). Em TR70–73, elas compõem a identidade semântica usada na memória entre rodadas: a convenção e o caso alteram a interpretação. Nas demais famílias, mudar somente a escrita da cifra não cria uma questão nova. Em Pares e Ache o erro preservar as cifras de cada cartão e a legenda do quadro.
- Guardar o baixo indicado separadamente da fundamental. Não inferir fundamental da nota grave nem confundir ausência de barra com uma nova grafia.

A fundamentação bibliográfica registra escolhas de autoria anteriores; para o escopo obrigatório e a legenda avaliativa, esta revisão 2.1 é a proposta normativa. Nenhuma alteração de código, contrato ativo, filtro, BUILT ou ativação está autorizada por esta documentação.
