# T3 v2.0 · diferenças em relação à ficha revisada

Ficha: `docs/trilha/T3-pauta-e-clave-de-sol/revisao-v2.0/FICHA.md` (e o `CONFIGURACAO.yaml` da mesma pasta). A versão 2.0 está **desligada para alunos** (`ACTIVE_CONTENT_VERSION.T3 = '1.0'`); o professor a experimenta com `?version=2.0` na rodada de experimentar, só onde `PREVIEW_PARTS` está ligado.

## Pedaço 3A · T3.1 a T3.3 (O01 a O05)

Fotos em 390×844, 360×800 e 1280×800 (`docs/telas/`):
- `t3v2-lm-erro-*.png`: LM na pauta sem clave, depois do erro, sem "Ouvir";
- `t3v2-ct-*.png` e `t3v2-ct-erro-*.png`: CT, antes da resposta e depois do erro;
- `t3v2-dr-erro-*.png`, `t3v2-ci-erro-*.png`, `t3v2-tr4-erro-*.png`: DR, CI e TR de 4 notas, depois do erro;
- `t3v2-vz-*.png`: VZ da T3.3, antes da resposta.

| Ponto | Como ficou | Por quê / alternativa |
|---|---|---|
| Gabarito equilibrado | **Família a família**: cada família de uma rodada tem o gabarito equilibrado (diferença máxima de 1), e a posição com uma questão a mais troca a cada rodada. | A ficha da T3 manda equilibrar "por conjunto de opções compatível" (§7). Linha/Espaço e Nota 1/Nota 2 são conjuntos diferentes. Na T4, o equilíbrio era entre todas as questões com o mesmo número de alternativas, como decidido para ela; **não foi levado para a T3**. |
| Pauta sem clave (T3.1) | Nada soa, nem depois da resposta, e o retorno fica sem o botão "Ouvir" (campo `silent` na questão). | §3: "não reproduzir uma altura arbitrária". **Muda em relação à 1.0**, que toca a nota. Só na 2.0. |
| LI | 4 das 5 linhas, de baixo para cima; as 3 que não são a resposta saem de toda a pauta, não só as vizinhas. | Na 1.0, as 4 opções eram sempre vizinhas. |
| LM | 4 das 9 posições, de baixo para cima, sempre com linhas **e** espaços; as outras 3 também saem de toda a pauta. Todas as 9 posições aparecem como resposta ao longo das rodadas. | §5: "misturando linhas/espaços". |
| PS | A outra nota fica a 1–3 posições da certa. No O01, a posição pedida é sempre uma linha; no O02, qualquer posição. | O O01 é das linhas; o O02 acrescenta os espaços. |
| CP (O03) | Três perguntas, em partes iguais: "Qual nota é mais aguda?", "Qual nota é mais grave?" e "A Nota 2 é mais grave ou mais aguda que a Nota 1?". Pares a 4 posições ou mais. | §5 ("mais grave/aguda ou relação da segunda com a primeira"). |
| Pares sem repetir | Um par de notas nunca se repete na mesma rodada (CP, CT, DR, CI). | §7: "evitar repetições de exemplos". |
| DR (O03) | "A melodia sobe ou desce?", respostas **Sobe** e **Desce**, com pares a 4 posições ou mais. | O O03 é de "posições distantes"; a ficha não dá distância própria para a DR. |
| CT (nova) | A pauta com a Nota 1 e a Nota 2; duas alternativas **lado a lado**, cada uma com o mesmo teclado em miniatura, **Dó4 a Sol5** (todo o alcance da T3), com as teclas das duas notas acesas e numeradas "1" e "2": numa, na ordem certa; na outra, trocadas. O texto ("O 1 à esquerda", "O 1 à direita") fica só para leitor de tela. | §5: "não exige nome nem altura exata; duas alternativas distintas; referência gráfica consistente". As teclas acesas são as das notas, mas nada pede para reconhecê-las. Uma em cima da outra não cabia no celular (passava 176 px antes da resposta); o teclado Dó4–Si5 (14 brancas) ficava apertado demais lado a lado. |
| CT (O04) | Notas vizinhas (1 posição). | Aprovado em 18/12/2026: contrasta com as distâncias amplas do O03. |
| CI (O04) | "A Nota 2 é igual, mais grave ou mais aguda que a Nota 1?", três respostas; vizinhas ou iguais. Com 4 CI e 3 respostas, cada rodada tem 2–1–1, e a resposta com 2 troca a cada rodada; toda rodada tem pelo menos um "Igual". | §5 e §6.1 ("mesma altura só com resposta igualdade"). |
| TR (O04) | 3 ou 4 notas vizinhas ou repetidas, nunca todas iguais; "Como a melodia andou?", 4 alternativas na ordem fixa (subiu, repetiu, desceu). Com 4 notas, a resposta tem 3 movimentos ("Subiu, repetiu, desceu"). Desde o 3B, uma das erradas difere da resposta em um movimento só; as outras saem de todos os demais. | §5. A ficha não diz quantas alternativas: 4, como a REL da T4. Distrator próximo: decisão de 18/12/2026. |
| TR: retorno sem nomes | Na T3.2, o retorno diz o movimento e "Compare cada nota com a seguinte.", sem os nomes das notas (ensinados só na T3.3). | Ordem da trilha. |
| NM e VZ (T3.3) | Alternativas sempre **Fá, Sol, Lá, Si**; as duas notas da VZ ficam em Fá4–Si4. | §6.1 ("Em O05 as quatro opções são Fá/Sol/Lá/Si"). |
| SG (T3.3) | Duas formas (desde o 3B): "Qual delas é o Sol?" (Sol4 e outra nota de Fá4–Si4) e "Em que linha a clave de sol marca o Sol?" (pauta com clave e sem notas, a 2ª linha e outra). 2 de uma e 1 da outra por rodada, trocando a cada rodada. | §5 ("selecionar Sol4 entre duas notas ou identificar a segunda linha"); decisão de 18/12/2026. |
| Modo `tight` depois da resposta | Na CT e na TR, a linha "Modo professor" e a etiqueta da etapa saem no celular depois da resposta, como já acontecia na T4. | O retorno de erro de 2 linhas não cabia em 360 px. |

### Competências (tabela aprovada em 18/12/2026)

Cada questão grava só o que a família dela pede (`answers.competencies`), sempre dentro das "competências possíveis" da família (§5; o sorteio recusa a rodada se uma família gravasse fora delas). Nenhum acerto é atribuído competência a competência: a resposta grava o resultado da questão inteira.

| Objetivo | Família → competências gravadas | Evidência preparatória |
|---|---|---|
| O01 | LS, LI, PS: C08 | sim |
| O02 | ES, LM, PS: C08 | sim |
| O03 | CP, CT: C08+C01 · DR: C08+C02 | sim |
| O04 | CI, CT: C08+C01 · TR: C08+C02 | sim |
| O05 | NM, VZ: C08+C06 · SG: C08 | não |

- **Três camadas separadas no código:** as competências **associadas ao objetivo** (`T3_OBJECTIVE_COMPETENCIES`, tiradas da matriz v0.7, §4; a ficha da T3 não dá uma lista por objetivo. É informação técnica derivada, para relatório, **não uma definição pedagógica oficial**, e não é gravada); as **possíveis da família** (`T3_POSSIBLE_COMPETENCIES`, iguais às do YAML, conferidas por teste); e as **exigidas pelo item** (gravadas).
- **Evidência preparatória:** coluna nova `answers.preparatory` (migração só aditiva; as respostas antigas ficam `false`). O01 a O04 gravam `true`: o C08 delas é preparação espacial e relacional (pauta sem clave, posições e relações), não leitura de altura determinada, e não serve sozinho como prova de leitura. Nas revisões (T3.8), a marca segue o objetivo de origem.
- **C01 e C02 visuais** (O03, O04) ficam com a modalidade `visual`: aplicação da relação gráfica, não evidência auditiva (matriz §4).

## Pedaço 3B · T3.4 e T3.5 (O06 a O09)

Fotos em 390×844, 360×800 e 1280×800 (`docs/telas/`):
- `t3v2-sg-linha-*.png`: SG pela 2ª linha, antes da resposta;
- `t3v2-rg-erro-*.png`: RG depois do erro;
- `t3v2-pn-registro-*.png` e `t3v2-pn-registro-erro-*.png`: "Ponha o … mais agudo/grave", antes e depois do erro (~);
- `t3v2-sn-*.png` e `t3v2-sn-erro-*.png`: SN com o banco de 7 nomes, antes e depois do erro.

| Ponto | Como ficou | Por quê / alternativa |
|---|---|---|
| NM | 4 nomes distintos: o certo, pelo menos um vizinho dele e pelo menos um mais distante, na ordem da escala dando a volta (ex.: Sol, Lá, Si, Ré), com a resposta em qualquer posição (equilibrada). Nome sem registro. | §5; decisão 4 de 18/12/2026 (não só nomes seguidos). |
| SP | Duas notas de nomes diferentes, a outra a 1–3 posições; só uma tem o nome pedido. | §5 ("exatamente uma alternativa válida"). |
| PN: início | Qualquer posição do alcance que não seja resposta, vindo de cima e de baixo em partes iguais quando há espaço. **Não** usa a distância de 2–5 posições da T4. | §6.2. |
| PN: alcance | Os botões param nos limites do objetivo (O06 Mi4–Ré5, O07 Mi4–Fá5, O08 Dó4–Sol4, O09 Dó4–Sol5). A única linha suplementar possível é a do Dó central. | §6.2 ("linha suplementar somente em C4"). |
| PN: gabarito | Nome sozinho: toda posição com o nome é ✓ (ex.: "Ponha o Mi" em Mi4–Fá5 → Mi4 ou Mi5). Com registro ("o Mi mais agudo", "o Dó central"): só a posição exata é ✓; o mesmo nome em outra oitava é ~, outro nome ✗. | §6.2. A correção de outra oitava (~) já existia na T4. |
| PN: som | Nada soa enquanto a nota se move; a nota certa soa depois do "Pronto". | §6.2. |
| PN: formas por nível | O06: 2 nomes sozinhos; O07: 1 nome que a pauta tem duas vezes + 1 com registro; O08: Dó central + 2 nomes; O09: nome duplo + registro + Dó central. | **Escolha minha:** a ficha não fixa a divisão. Em Mi4–Ré5 (O06) cada nome aparece uma vez, então não há registro a distinguir. |
| SN | 3 ou 4 notas de Mi4–Fá5 (vizinhas, repetidas ou a uma terça; nunca todas iguais); uma das duas SN repete nota. Banco com os 7 nomes, que podem ser usados de novo, em 2 linhas de 4 colunas. Ordem exata; ✓ todos, ~ algum, ✗ nenhum; `components` = acertos/total. | §6.4. **Escolha minha:** saltos até terça e a divisão "uma repete, outra não". |
| SN: som | Tocar um nome não soa; depois do "Pronto", a sequência certa soa com as notas acesas. | §6.4. |
| SN: competências | C08+C06, sem C02. | Decisão 2 de 18/12/2026: só nomes em ordem, sem interpretar movimento. |
| CP (O08) | Pares de Dó4–Sol4, de 1 a 4 posições, nas três perguntas da CP. Grava C08+C01. | Sem a distância mínima do O03. O C01 no O08 é divergência com a matriz, já registrada. |
| RG | "Qual delas é o Mi mais agudo?" ou "mais grave?", em partes iguais; duas notas de mesmo nome a uma oitava, em Dó4–Sol5. Retorno: "Os dois são Mi. O mais agudo fica mais alto na pauta: é a Nota 2." | §5. |

## Pedaço 3C · T3.6 Leia e toque (O10 a O12)

Fotos em 390×844, 360×800 e 1280×800 (`docs/telas/`):
- `t3v2-tk8-*.png`: TK no teclado de 8 brancas, antes da resposta;
- `t3v2-tk15-escolhida-*.png`: TK nas 15 brancas com uma tecla escolhida, antes do "Pronto";
- `t3v2-tk15-oitava-*.png`: TK respondida no mesmo nome em outra oitava (~);
- `t3v2-tc-*.png`, `t3v2-kp-*.png`: TC e KP, antes da resposta;
- `t3v2-sk-*.png` e `t3v2-sk-oitava-*.png`: SK antes e depois de uma resposta com os nomes certos em outra oitava (~).

| Ponto | Como ficou | Por quê / alternativa |
|---|---|---|
| Teclados | O10: 8 brancas (Dó4–Dó5); O11 e O12: 15 brancas (Dó4–Dó6). Dó4 e Ré4 no O10, e as teclas acima do alcance no O11 e O12, podem ser tocadas mas nunca são pedidas. | §6.3. |
| Referência de registro | Uma tecla com ponto, que varia entre Dó central, Sol da 2ª linha e Dó do 3º espaço, com a frase "O ponto marca …". Nunca é a tecla pedida, nem uma das notas comparadas, nem uma nota da melodia. Para a mesma nota pedida, a referência muda. | §6.3 ("variada, explícita e inequívoca, nunca uma tecla solicitada"; "evitar Dó exceto quando alvo é Dó"). **Escolha minha:** essas três referências, todas da pauta já ensinada. |
| Rolagem | Começa sempre na ponta esquerda, qualquer que seja a resposta. | §6.3 ("início da rolagem neutro e independente do alvo"). **Muda em relação à 1.0**, que levava o teclado até a ponta da nota. |
| Escolher e confirmar | TK, TG, TA, TC: tocar escolhe sem som; outra tecla troca; "Pronto" envia; a tecla certa soa depois. | Lista de atenção de 18/12/2026 ("sem reprodução das escolhas antes da confirmação"). **Diferente da T4**, em que o toque já responde e soa. |
| Correção | Exata ✓; mesmo nome em outra oitava ~; outra tecla ou preta ✗. TG/TA/TC só com nomes diferentes, então a outra nota do par é sempre ✗. | §6.3. |
| TC | "Mais grave" e "mais aguda" em turnos, sobra alternando por rodada. | §5 ("equilibrar os enunciados"). |
| KP | Tecla acesa nas 15 brancas inteiras; escrever a nota exata em Mi4–Fá5; início fora da resposta, de cima e de baixo; nada soa ao mover. | §5 e §6.2. **Alternativa:** trecho menor com mapa, como na T4. |
| SK | 3–4 notas de Dó4–Sol5 (vizinhas, repetidas ou a uma terça); cada posição corrigida na ordem; tecla repetida também em seguida; "Apagar" tira a última; nada soa antes do "Pronto". Comprimento e repetição 2–1 por rodada, com sobra alternando, sorteados de forma independente. | §6.4. |
| SK: competências | C08+C07+C02, como a tabela aprovada. | Divergência com a matriz já registrada. **Pendente:** confirmar o C02. |
| Tecla escolhida | Azul com contorno (antes, cinza-claro). Também muda nos toques de "todos os Dós" da 1.0 e na SEQ da T4. | No celular, o cinza-claro quase não aparecia. |

## Pedaço 3D · T3.7 Ouça na pauta (O13 e O14)

Fotos em 390×844, 360×800 e 1280×800 (`docs/telas/`):
- `t3v2-am-*.png`: AM antes da resposta (duas pautas empilhadas);
- `t3v2-af-*.png` e `t3v2-af-erro-*.png`: AF antes (só a primeira nota) e depois de um erro (a melodia inteira);
- `t3v2-ax-erro-*.png`: AX depois de um erro, com a melodia acendendo na pauta certa;
- `t3v2-ar-*.png` e `t3v2-ar-acerto-*.png`: AR antes e depois de um acerto;
- `t3v2-som-falhou-*.png`: o piano não carregou; respostas fechadas, nada conta.

| Ponto | Como ficou | Por quê / alternativa |
|---|---|---|
| Som | Piano; mesma duração, força e espaçamento em todas as notas; as opções nunca soam. | §6.5. |
| Ouvir até o fim | As respostas só abrem depois de a melodia tocar inteira uma vez. Som que falha mostra aviso e nunca vira erro. | Lista de atenção ("não classificar falhas de áudio como erro do aluno"). **Escolha minha:** travar as respostas até ouvir. **Diferente da 1.0 e da T4.8**, em que se pode responder antes. |
| Retorno | Depois de qualquer resposta, a melodia toca de novo com as notas acesas, e o texto diz as notas ouvidas. | Lista de atenção. **Diferente da 1.0 e da T4.8**, que só repetem depois do erro. |
| AM | 3–4 notas vizinhas, sem repetir; separação na 2ª, 3ª ou 4ª nota, variando na rodada. | §5 e §6.5. |
| AF | Só a primeira nota antes da resposta; duas pautas de uma nota, ambas alcançáveis por uma melodia daquele comprimento; a certa é a mais perto da primeira nota em metade das vezes. | §5 e §6.5. O equilíbrio perto/longe evita acertar sem ouvir (antes, 79%). |
| AX | 4–5 notas, vizinhas ou repetidas; cotas de prefixo e final comuns; repetição e volta em toda rodada; nunca a mesma nota três vezes seguidas. | §6.5. **Escolha minha:** o limite de repetição (pendente). |
| AR | Três pautas (descer, igual, subir), da mais grave para a mais aguda; 2–1–1 com sobra alternando. | §5 e §6.5; C08 só porque a resposta é uma pauta. **Diferente da T4.8**, que responde com texto. |
| Pautas empilhadas | AM e AX: uma embaixo da outra, mais compridas; depois da resposta, o botão Ouvir de cima sai e a etiqueta da etapa some no celular. AF e AR: lado a lado. | §7 ("pautas empilhadas no celular"); 5 notas lado a lado ficavam apertadas em 360 px. |
| AR em 360 px | "Opção 2" quebra em duas linhas no botão estreito depois da resposta. | Só estética; pendente. |

## Pedaço 3E · T3.8 Revisão (O15 e O16) e fechamento

As questões da revisão usam as mesmas telas das partes, já fotografadas nos pedaços anteriores. As fotos `t3v2-ar-*.png` e `t3v2-ar-acerto-*.png` foram refeitas com os botões "1", "2", "3".

| Ponto | Como ficou | Por quê / alternativa |
|---|---|---|
| Receitas | O15 e O16 iguais ao YAML, origem por origem; 10 questões, 2 auditivas por nível; cobertura 1/1/1/2/2/1/2 e 1/1/1/1/2/2/2. | Ficha §7 e YAML. |
| O que cada questão grava | Objetivo da revisão, objetivo de origem, competências da família na parte de origem, modalidade e C08 preparatório (origens O01–O04). | Pedido de 18/12 e mesmo modelo da T4.9. |
| Ordem das questões | Sorteada (no máximo 3 da mesma família seguidas). | Como na T4.9. **Leitura minha** do "na ordem" da ficha: quantidade por parte, não ordem das questões. |
| AX isolada | A regra "repetição e volta na rodada" não vale para uma AX só. | A regra é da amostra de 6 AX do O14. |
| D11 e piloto | Sem mudança: 1 rodada boa no nível 1, 3 no último; piloto só configurado, desligado. | Pedido de 18/12. |
| Botões das pautas na T3.7 | "1", "2", "3", com nome acessível completo. | Decisão 4 do 3D. |
| Migração | Só simulada (`pnpm migration:simulate T3`), sem nada substituído; idempotente e reversível no teste. | Ficha e README da implementação, item 11. |
