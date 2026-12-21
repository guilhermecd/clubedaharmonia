# Catálogo de referência T8 — 61 famílias

Exemplos originais, não banco fixo, nem exercícios de livros. Cada linha define estímulo, resposta, restrição e evidência; geração conforme [Ficha](FICHA.md). Posições das alternativas nos exemplos não são fixas. Números de registro são internos; na tela, usar contexto visual/sonoro adequado, nunca confundir oitava com grafia. ✓/~/✗ segundo mecânica da ficha, seleção simples sem parcial; feedback usa a explicação do gabarito após confirmação. Os exemplos precisam de V1/V2; não representam gerador implementado.

## EM01 — Escolher Dó maior ordenada entre três

**Mecânica:** lightning.

**Enunciado de referência:** Qual sequência mostra Dó maior subindo?

**Estímulo/alternativas:** Dó Ré Mi Fá Sol Lá Si Dó; contraste Dó Ré Mi Sol Fá Lá Si Dó e Dó Ré Mi Fá Sol Si Lá Dó.

**Gabarito e feedback:** A primeira: sete nomes na ordem, fechando na oitava.

**Geração e teste:** Três sequências de oito ocorrências, mesmas extremidades; permutar adjacentes internas nos dois erros; declarar direção.

**Evidência:** visual/conceitual: ordem, não construção

## EM02 — Identificar direção solicitada

**Mecânica:** lightning.

**Enunciado de referência:** Dó Si Lá Sol Fá Mi Ré Dó: qual direção?

**Estímulo/alternativas:** Descendente / ascendente.

**Gabarito e feedback:** Descendente: as alturas caminham para o grave.

**Geração e teste:** Mostrar registro por teclado estático ou pauta; nomes sozinhos com direção explicitada pelo percurso, sem ícones reveladores.

**Evidência:** visual: direção

## EM03 — Localizar única nota substituída que rompe ordem

**Mecânica:** spot.

**Enunciado de referência:** Qual cartão quebra a ordem de Dó maior ascendente?

**Estímulo/alternativas:** Quatro cartões de 4 notas: Dó Ré Mi Fá; Ré Mi Fá Sol; Mi Fá Sol Si; Fá Sol Lá Si.

**Gabarito e feedback:** Mi Fá Sol Si: depois de Sol vem Lá.

**Geração e teste:** Exatamente um cartão substituído, mesmo número de notas; erro por um nome, não por comprimento ou repetição óbvia; alternar posição.

**Evidência:** visual: ordem

## EM04 — Ordenar oito ocorrências nominais, partida fixa; tônicas intercambiáveis quando apenas nome

**Mecânica:** sequence.

**Enunciado de referência:** Monte Dó maior subindo, partindo de Dó4.

**Estímulo/alternativas:** Partida Dó; peças Ré Mi Fá Sol Lá Si Dó embaralhadas.

**Gabarito e feedback:** Ré Mi Fá Sol Lá Si Dó; o segundo Dó está uma oitava acima.

**Geração e teste:** Sete casas móveis; direção dada, ocorrência de Dó superior identificada por posição final ou registro; sem peça extra duplicada ambígua.

**Evidência:** construtiva: ordenação nominal, não grafia livre

## EM05 — Completar segmento de 3–4 notas

**Mecânica:** sequence.

**Enunciado de referência:** Complete Mi – [ ] – Sol – [ ] na subida.

**Estímulo/alternativas:** Peças Fá Lá Si.

**Gabarito e feedback:** Fá, Lá: nomes consecutivos.

**Geração e teste:** Segmento de 3–4 ocorrências, 1–3 lacunas, distrator de nome diferente, solução única.

**Evidência:** construtiva: segmento nominal

## EM06 — Identificar nota ausente

**Mecânica:** lightning.

**Enunciado de referência:** Dó Ré Mi Fá [ ] Lá Si Dó. Qual falta?

**Estímulo/alternativas:** Sol / Si / Ré / Fá.

**Gabarito e feedback:** Sol: fica entre Fá e Lá.

**Geração e teste:** Uma lacuna interna, candidatos nomes distintos; não esconder a direção.

**Evidência:** conceitual: ordem

## EM07 — Classificar distância adjacente

**Mecânica:** lightning.

**Enunciado de referência:** Mi–Fá: qual distância?

**Estímulo/alternativas:** Tom / semitom.

**Gabarito e feedback:** Semitom: teclas adjacentes.

**Geração e teste:** Par adjacente da escala, em qualquer sentido, altura explicitada; equilíbrio T/ST.

**Evidência:** visual/conceitual: distância

## EM08 — Escolher par com distância pedida

**Mecânica:** lightning.

**Enunciado de referência:** Qual par de Dó maior tem um tom?

**Estímulo/alternativas:** Mi–Fá / Fá–Sol / Si–Dó.

**Gabarito e feedback:** Fá–Sol: dois semitons.

**Geração e teste:** Apenas um par satisfaz; não repetir par invertido equivalente.

**Evidência:** conceitual: comparar distância

## EM09 — Produzir próxima altura pela distância explícita

**Mecânica:** find.

**Enunciado de referência:** Parta de Ré4. Toque um tom acima.

**Estímulo/alternativas:** Teclado sem alvo destacado; partida marcada.

**Gabarito e feedback:** Mi4.

**Geração e teste:** Partida, direção e distância explícitas, uma altura alcançável; incluir teclas pretas como alternativas naturais.

**Evidência:** construtiva: deslocamento, não grafia

## EM10 — Escolher fórmula maior entre três contrastes semanticamente distintos

**Mecânica:** lightning.

**Enunciado de referência:** Qual padrão forma uma escala maior ascendente?

**Estímulo/alternativas:** T T ST T T T ST / T ST T T T T ST / T T T ST T T ST.

**Gabarito e feedback:** Primeiro: semitons nas transições 3–4 e 7–8.

**Geração e teste:** Sete passos e 12 ST em todas; dois erros com posições diferentes dos semitons, não dar fórmula na tela.

**Evidência:** conceitual: reconhecer estrutura

## EM11 — Produzir fórmula de passos: uma integral de sete posições e duas lacunas de 1–3 posições por receita regular

**Mecânica:** sequence.

**Enunciado de referência:** Monte os sete passos da escala maior subindo.

**Estímulo/alternativas:** Banco reutilizável T/ST, sete casas, sem fórmula; variantes curtas com 1–3 lacunas.

**Gabarito e feedback:** T T ST T T T ST. São cinco tons e dois semitons.

**Geração e teste:** Proposta de alteração de formato: sequence em vez de lightning; exatamente 1 integral e 2 lacunas por receita regular; sem estoque revelador de T/ST; na parcial apenas posições móveis.

**Evidência:** construtiva: integral só quando sete passos móveis

## EM12 — Localizar semitons entre graus

**Mecânica:** lightning.

**Enunciado de referência:** Entre quais graus há semitons na escala maior?

**Estímulo/alternativas:** 3–4 e 7–8 / 2–3 e 5–6 / 1–2 e 4–5.

**Gabarito e feedback:** 3–4 e 7–8.

**Geração e teste:** Pares de transições ascendentes completos, graus arábicos; não mostrar diagrama já marcado.

**Evidência:** conceitual: localização

## EM13 — Identificar único passo errado

**Mecânica:** spot.

**Enunciado de referência:** Qual cartão tem o passo errado?

**Estímulo/alternativas:** Dó–Ré = T; Ré–Mi = T; Mi–Fá = T; Fá–Sol = T.

**Gabarito e feedback:** Mi–Fá: é ST.

**Geração e teste:** Quatro pares, um rótulo errado; alternar erro T→ST/ST→T; exemplos distintos e não selecionar só pela aparência.

**Evidência:** visual/conceitual: verificar

## EM14 — Construir quatro alturas T–T–ST

**Mecânica:** find / pitch_path.

**Enunciado de referência:** Parta de Dó4 e faça T, T, ST.

**Estímulo/alternativas:** Teclado; três destinos livres.

**Gabarito e feedback:** Ré4 Mi4 Fá4.

**Geração e teste:** Quatro alturas incluindo partida fixa; percurso inicial ou segundo grupo equivalente; sem revelar alvo.

**Evidência:** construtiva: três deslocamentos, não integral

## EM15 — Completar quatro destinos a partir de prefixo

**Mecânica:** find / pitch_path.

**Enunciado de referência:** Dó4 Ré4 Mi4 Fá4 são dados. Continue a escala.

**Estímulo/alternativas:** Quatro destinos no teclado.

**Gabarito e feedback:** Sol4 Lá4 Si4 Dó5.

**Geração e teste:** Prefixo de quatro alturas, quatro destinos; apoio de fórmula somente quando alvo aplicação, não memória; não creditar integral.

**Evidência:** construtiva: trecho

## EM16 — Construir Dó maior integral, sete destinos

**Mecânica:** find / pitch_path.

**Enunciado de referência:** Parta de Dó4 e construa Dó maior até o Dó agudo.

**Estímulo/alternativas:** Sete destinos no teclado.

**Gabarito e feedback:** Ré4 Mi4 Fá4 Sol4 Lá4 Si4 Dó5.

**Geração e teste:** Partida fixa; janela contém oitava; sem destaque ou prefixo; fórmula pode estar dada se alvo aplicação e registrar ajuda.

**Evidência:** construtiva: alturas integrais, não grafia

## EM17 — Escolher altura que completa relação estrutural

**Mecânica:** lightning.

**Enunciado de referência:** Dó Ré Mi [ ]: complete mantendo o padrão.

**Estímulo/alternativas:** Fá / Fá♯ / Sol / Mi♭.

**Gabarito e feedback:** Fá: o terceiro passo é ST.

**Geração e teste:** Variações de prefixo curto e posição, somente um alvo nominal ou sonoro conforme pergunta.

**Evidência:** conceitual: escolha de passo

## EM18 — Nota para grau

**Mecânica:** lightning.

**Enunciado de referência:** Em Dó maior, que grau é Lá?

**Estímulo/alternativas:** 6 / 5 / 7 / 3.

**Gabarito e feedback:** 6: conte a partir da tônica.

**Geração e teste:** Escala pronta dentre as cinco, com nomes sem graus; variar tônicas e graus 1–7; não contar duplicata da tônica como grau novo.

**Evidência:** conceitual: nota→grau

## EM19 — Grau para nota

**Mecânica:** lightning.

**Enunciado de referência:** Em Dó maior, qual nota é grau 4?

**Estímulo/alternativas:** Fá / Mi / Sol / Ré.

**Gabarito e feedback:** Fá.

**Geração e teste:** Escala pronta dentre as cinco sem número; alternar tônica e posição do correto; graus 1–7.

**Evidência:** conceitual: grau→nota

## EM20 — Três correspondências bijetivas nota/grau

**Mecânica:** pairs.

**Enunciado de referência:** Ligue os graus 2, 4 e 6 às notas de Dó maior.

**Estímulo/alternativas:** Ré Fá Lá, embaralhadas.

**Gabarito e feedback:** 2 Ré; 4 Fá; 6 Lá.

**Geração e teste:** Três pares bijetivos e notas distintas, sem 1 e 8 concorrentes; ✓3, ~1, ✗0; dois acertos impossíveis em bijeção completa.

**Evidência:** construtiva/conceitual: relações, um item

## EM21 — Identificar tônica em escala fornecida

**Mecânica:** lightning.

**Enunciado de referência:** Qual é a tônica desta escala maior completa: Dó…Dó?

**Estímulo/alternativas:** Dó / Mi / Sol.

**Gabarito e feedback:** Dó: grau 1.

**Geração e teste:** Escala ordenada de oitava, não melodia arbitrária; variar direção, representação e tônica entre as cinco escalas fornecidas prontas; não exigir construção antes das partes 4/5.

**Evidência:** conceitual: tônica estrutural, não tonalidade auditiva

## EM22 — Identificar nome da escala fornecida

**Mecânica:** lightning.

**Enunciado de referência:** Como se chama a escala maior mostrada de Dó a Dó?

**Estímulo/alternativas:** Dó maior / Ré maior / Sol maior.

**Gabarito e feedback:** Dó maior: nome vem da tônica.

**Geração e teste:** Escala completa correta fornecida, variar tônicas entre as cinco e direção; não revelar nome no estímulo; nomes de tonalidade não são resposta se estímulo for melodia ambígua.

**Evidência:** conceitual: nome de escala

## EM23 — Identificar repetição da tônica na oitava

**Mecânica:** lightning.

**Enunciado de referência:** Dó4 e Dó5 nesta escala representam quantos graus diferentes?

**Estímulo/alternativas:** Um / dois.

**Gabarito e feedback:** Um: grau 1 em duas oitavas.

**Geração e teste:** Variar tônicas entre as cinco e perguntar o grau da tônica superior (1 repetido/8 como posição) e relação de oitava; não oferecer 1 e 8 como respostas mutuamente exclusivas sem distinguir conceito.

**Evidência:** conceitual: repetição

## EM24 — Identificar alteração necessária

**Mecânica:** lightning.

**Enunciado de referência:** Em Ré maior, qual grafia completa o grau 3?

**Estímulo/alternativas:** Fá / Fá♯ / Sol♭ / Sol.

**Gabarito e feedback:** Fá♯: mantém o nome Fá e a distância de tom desde Mi.

**Geração e teste:** Uma nota-alvo por item; em Ré/Si♭ ambos acidentes cobertos na rodada; nome-base e contexto explícitos; não usar dois alvos numa questão singular.

**Evidência:** conceitual: alteração/grafia

## EM25 — Produzir grafia nominal: uma escala integral de sete posições móveis e um segmento por receita regular; revisão C somente segmento

**Mecânica:** sequence.

**Enunciado de referência:** Monte Fá maior a partir de Fá, usando nome e alteração em cada casa.

**Estímulo/alternativas:** Sete casas; banco de nomes e natural/♯/♭ reutilizáveis, não informar contagem de sinais.

**Gabarito e feedback:** Sol Lá Si♭ Dó Ré Mi Fá.

**Geração e teste:** Proposta: uma produção nominal integral e um segmento 3–4 por receita regular; revisão C só segmento; nomes/acidentes selecionáveis, sem limitar peças às certas; tônica fixa.

**Evidência:** construtiva: grafia nominal integral somente se todas as sete móveis

## EM26 — Construir segmento de 3–4 alturas

**Mecânica:** find / pitch_path.

**Enunciado de referência:** Em Sol maior, parta de Mi4 e avance T, ST.

**Estímulo/alternativas:** Teclado.

**Gabarito e feedback:** Fá♯4 Sol4.

**Geração e teste:** Segmentos de 3–4 alturas incluindo partida; passos e direção definidos; janela adequada; sem afirmar grafia a partir da tecla.

**Evidência:** construtiva: alturas parciais

## EM27 — Construir escala integral

**Mecânica:** find / pitch_path.

**Enunciado de referência:** Construa Ré maior subindo a partir de Ré4.

**Estímulo/alternativas:** Teclado com sete destinos.

**Gabarito e feedback:** Mi4 Fá♯4 Sol4 Lá4 Si4 Dó♯5 Ré5.

**Geração e teste:** Escala atual, tônica fixa, nenhuma outra casa pronta; ✓ alturas exatas; não inferir grafia.

**Evidência:** construtiva: altura integral

## EM28 — Identificar única nota cuja altura rompe estrutura

**Mecânica:** spot.

**Enunciado de referência:** Qual cartão contém altura que rompe Si♭ maior?

**Estímulo/alternativas:** Si♭ Dó Ré; Ré Mi♭ Fá; Fá Sol Lá; Mi Fá Sol.

**Gabarito e feedback:** Mi Fá Sol: precisa de Mi♭.

**Geração e teste:** Quatro cartões de segmentos corretos exceto um, erro ±1 ST de uma altura; manter direção e nomes; se erro só enarmônico não usar aqui.

**Evidência:** visual: erro sonoro representado, não auditivo

## EM29 — Reconhecer ordem descendente

**Mecânica:** lightning.

**Enunciado de referência:** Qual é a ordem descendente de Sol maior?

**Estímulo/alternativas:** Sol Fá♯ Mi Ré Dó Si Lá Sol / Sol Lá Si Dó Ré Mi Fá♯ Sol / Sol Fá Mi Ré Dó Si Lá Sol.

**Gabarito e feedback:** Primeira.

**Geração e teste:** Mesma extensão e oito ocorrências; erros de direção/estrutura distintos; usar somente escalas ensinadas.

**Evidência:** conceitual: ordem

## EM30 — Reconhecer/completar passos reversos

**Mecânica:** lightning.

**Enunciado de referência:** Qual padrão vai da tônica aguda à grave?

**Estímulo/alternativas:** ST T T T ST T T / T T ST T T T ST / T ST T T ST T T.

**Gabarito e feedback:** Primeiro: ordem inversa dos passos da subida.

**Geração e teste:** Distratores sete passos e soma 12 ST; ausência de fórmula pronta.

**Evidência:** conceitual: padrão reverso

## EM31 — Reconstruir sequência nominal descendente

**Mecânica:** sequence.

**Enunciado de referência:** Monte Ré maior descendo a partir de Ré5.

**Estímulo/alternativas:** Sete ocorrências nominais embaralhadas.

**Gabarito e feedback:** Dó♯ Si Lá Sol Fá♯ Mi Ré.

**Geração e teste:** Partida superior dada; nome e acidente; tônica repetida; avalia ordem nominal, não número de grau salvo resposta adicional prevista.

**Evidência:** construtiva: ordem/grafia

## EM32 — Identificar grau na descida

**Mecânica:** lightning.

**Enunciado de referência:** Descendo em Dó maior, qual grau é Mi?

**Estímulo/alternativas:** 3 / 6 / 4 / 5.

**Gabarito e feedback:** 3: grau não muda com a direção.

**Geração e teste:** Não rotular posições; variar graus e escalas; evitar pista de contagem a partir da primeira nota descendente.

**Evidência:** conceitual: invariância do grau

## EM33 — Construir segmento descendente

**Mecânica:** find / pitch_path.

**Enunciado de referência:** Em Fá maior, parta de Dó5 e faça T abaixo, ST abaixo.

**Estímulo/alternativas:** Teclado.

**Gabarito e feedback:** Si♭4 Lá4.

**Geração e teste:** Três ou quatro alturas contando partida; percurso reverso correto, nota anterior vira partida; sem grafia por tecla.

**Evidência:** construtiva: trecho descendente

## EM34 — Construir escala descendente integral

**Mecânica:** find / pitch_path.

**Enunciado de referência:** Parta de Si♭4 e construa a escala descendente inteira.

**Estímulo/alternativas:** Sete destinos no teclado.

**Gabarito e feedback:** Lá4 Sol4 Fá4 Mi♭4 Ré4 Dó4 Si♭3.

**Geração e teste:** Oitava superior inicial fixa; uma integral por rodada, rodízio por sucessos; demais escalas em segmentos.

**Evidência:** construtiva: altura integral

## EM35 — Completar segmento nominal descendente

**Mecânica:** sequence.

**Enunciado de referência:** Complete Sol Fá♯ [ ] Ré em descida.

**Estímulo/alternativas:** Peças Mi Dó Fá.

**Gabarito e feedback:** Mi.

**Geração e teste:** Segmentos de 3–4, 1–3 móveis, alternativa enarmônica só se nome alvo.

**Evidência:** construtiva: ordem nominal

## EM36 — Escolher destino seguinte

**Mecânica:** lightning.

**Enunciado de referência:** Em Ré maior, partindo de Ré5, qual próxima altura ao descer?

**Estímulo/alternativas:** Dó♯5 / Dó5 / Si4 / Ré♯5.

**Gabarito e feedback:** Dó♯5: semitom abaixo.

**Geração e teste:** Escala e direção explícitas; variar posição interna; opções sem duplicata sonora.

**Evidência:** conceitual: próximo passo

## EM37 — Identificar nota destacada na pauta

**Mecânica:** lightning.

**Enunciado de referência:** Na clave de fá, segunda linha com ♭: que nota?

**Estímulo/alternativas:** Si♭ / Si / Ré♭ / Lá♯.

**Gabarito e feedback:** Si♭.

**Geração e teste:** Nota isolada ou posição destacada sem ordinal; contexto gráfico completo; validar sinal efetivo.

**Evidência:** visual: leitura nominal

## EM38 — Identificar grau exigindo leitura, sem pista ordinal

**Mecânica:** lightning.

**Enunciado de referência:** Em Sol maior, que grau representa nota na quinta linha da clave de sol, com ♯?

**Estímulo/alternativas:** 7 / 6 / 4 / 2.

**Gabarito e feedback:** 7: Fá♯.

**Geração e teste:** Pauta com nota isolada ou recorte sem ordinal; tônica explicitada; leitura necessária.

**Evidência:** visual/conceitual: grau após leitura

## EM39 — Localizar altura exata escrita

**Mecânica:** find.

**Enunciado de referência:** Toque a altura escrita na clave de fá: Si♭2, segunda linha, com ♭.

**Estímulo/alternativas:** Teclado de registro exato; sem nome alvo na tela.

**Gabarito e feedback:** Si♭2 (tecla enarmônica).

**Geração e teste:** Enunciado do aluno apenas pauta; nome aqui é gabarito; janela alcança nota; sem grafia inferida.

**Evidência:** construtiva: pauta→altura exata

## EM40 — Produzir posição e acidente ausentes

**Mecânica:** place.

**Enunciado de referência:** Escreva o sétimo grau de Sol maior, registro agudo da escala iniciada em Sol4.

**Estímulo/alternativas:** Pauta de sol, posição e sinal editáveis.

**Gabarito e feedback:** Fá♯5, quinta linha, ♯.

**Geração e teste:** Tônica/registro unívocos ou recorte com lacuna; estado local explícito; validar alcance antes de sorteio.

**Evidência:** construtiva: escrita

## EM41 — Escolher grafia ausente correta

**Mecânica:** lightning.

**Enunciado de referência:** Em Ré maior, qual grafia completa Mi–[ ]–Sol na pauta?

**Estímulo/alternativas:** Fá♯ / Sol♭ / Fá / Mi♯.

**Gabarito e feedback:** Fá♯.

**Geração e teste:** Pauta deve exigir leitura do recorte ou escolha de cartão escrito; se texto resolve sozinho, não creditar leitura.

**Evidência:** visual/conceitual: grafia

## EM42 — Completar segmento nominal correspondente à pauta

**Mecânica:** sequence.

**Enunciado de referência:** Leia três notas na clave de fá e monte seus nomes em ordem.

**Estímulo/alternativas:** Pauta Dó3 Ré3 Mi3, peças Mi Dó Ré Fá.

**Gabarito e feedback:** Dó Ré Mi.

**Geração e teste:** Sem nomes na pauta; 3–4 alturas; se ordem pode ser deduzida só do contorno sem ler, não creditar C08.

**Evidência:** construtiva: leitura nominal

## EM43 — Identificar única altura ou ordem incorreta conforme enunciado

**Mecânica:** spot.

**Enunciado de referência:** Qual trecho escrito tem altura errada para Fá maior?

**Estímulo/alternativas:** Quatro cartões na mesma clave e registro adequado: Fá Sol Lá; Lá Si natural Dó; Dó Ré Mi; Mi Fá Sol.

**Gabarito e feedback:** Lá Si natural Dó: use Si♭.

**Geração e teste:** Mesma clave/registro por opção; erro único no alvo, sem confundir ordem e grafia; declarar qual regra se verifica.

**Evidência:** visual: erro de altura/ordem

## EM44 — Identificar grafia incorreta, inclusive enarmônica

**Mecânica:** spot.

**Enunciado de referência:** Qual cartão tem grafia incorreta para Ré maior apesar de soar certo?

**Estímulo/alternativas:** Mi Fá♯ Sol; Lá Si Dó♯; Mi Sol♭ Sol; Sol Lá Si.

**Gabarito e feedback:** Mi Sol♭ Sol: Fá♯ é o grau 3.

**Geração e teste:** Mesmas alturas quando comparado ao correto; pauta com sinais reais, sem pista de cor; nunca auditivo.

**Evidência:** visual: grafia enarmônica

## EM45 — Escolher correção de altura, ordem ou grafia

**Mecânica:** lightning.

**Enunciado de referência:** Em Si♭ maior, está escrito Mi natural no grau 4. Qual correção?

**Estímulo/alternativas:** Mi♭ / Ré♯ / Mi♯ / Fá.

**Gabarito e feedback:** Mi♭.

**Geração e teste:** Uma condição clara de altura/ordem/grafia por questão; opções de pauta se alvo leitura, não texto revelador.

**Evidência:** visual/conceitual: seleção de correção

## EM46 — Produzir correção escrita

**Mecânica:** place.

**Enunciado de referência:** Corrija na pauta de sol o grau 7 de Dó maior ascendente com Si♭4 no terceira linha.

**Estímulo/alternativas:** Nota editável, posição e sinal.

**Gabarito e feedback:** Si4 natural (sem sinal em cartão isolado; ♮ se necessário em contexto).

**Geração e teste:** Indicar posição inicial e estado do acidente; terceiro traço = terceira linha; mudança do sinal e/ou posição; não exigir ♮ sem contexto.

**Evidência:** construtiva: correção escrita

## EM47 — Escolher estrutura correspondente à referência

**Mecânica:** listen.

**Enunciado de referência:** Ouça a referência e escolha qual das duas sequências tem a mesma estrutura.

**Estímulo/alternativas:** Referência [0,2,4,5,7,9,11,12]; A [0,2,4,6,7,9,11,12]; B [0,2,4,5,7,9,11,12].

**Gabarito e feedback:** B, mesmo padrão.

**Geração e teste:** Alturas relativas à partida; mesmas oito notas/direção/extremos/ritmo; referência e opções devem terminar; variar tônicas em bloco, opção transposta somente com pares controlados.

**Evidência:** auditiva: contraste completo

## EM48 — Escolher estrutura diferente da referência

**Mecânica:** listen.

**Enunciado de referência:** Qual das duas sequências tem estrutura diferente da referência?

**Estímulo/alternativas:** Referência e A maior; B [0,2,3,5,7,9,11,12].

**Gabarito e feedback:** B.

**Geração e teste:** Mesmo controle EM47, alternar posição; não fazer estímulo diferente mais curto ou mais forte.

**Evidência:** auditiva: contraste diferente

## EM49 — Contrastar segmentos; evidência parcial

**Mecânica:** listen.

**Enunciado de referência:** Qual trecho corresponde ao primeiro grupo de quatro notas da referência?

**Estímulo/alternativas:** Ref [0,2,4,5]; A [0,1,3,5]; B [0,2,4,5].

**Gabarito e feedback:** B.

**Geração e teste:** Quatro ataques, mesmos extremos; não inferir domínio da escala inteira nem usar ~ para questão de escolha simples.

**Evidência:** auditiva: cobertura parcial da estrutura

## EM50 — Corresponder áudio a diagrama estático de passos

**Mecânica:** listen.

**Enunciado de referência:** Ouça e selecione o diagrama de passos que corresponde.

**Estímulo/alternativas:** Áudio [0,2,4,5,7,9,11,12]; diagramas maior, T ST T T T T ST e T T T ST T T ST.

**Gabarito e feedback:** Diagrama maior.

**Geração e teste:** Diagramas sete passos estáticos sem animação reveladora; não informar que é maior no enunciado; variar áudio maior e não maior.

**Evidência:** auditiva: som→passos

## EM51 — Corresponder áudio a teclado estático; referência audível se altura exata

**Mecânica:** listen.

**Enunciado de referência:** Ouça a partida e o percurso. Qual teclado estático representa as alturas?

**Estímulo/alternativas:** Referência Dó4; percurso Dó4 Ré4 Mi4 Fá4; dois teclados com Dó Ré Mi Fá / Dó Ré Mi♭ Fá.

**Gabarito e feedback:** Primeiro.

**Geração e teste:** Referência audível quando altura absoluta importa; mesmos extremos e quantidade; não tocar alternativas por rótulos; não creditar grafia.

**Evidência:** auditiva/visual: som→teclado

## EM52 — Corresponder áudio a representação; direção não pode resolver sozinha

**Mecânica:** listen.

**Enunciado de referência:** Qual sequência escrita corresponde ao som?

**Estímulo/alternativas:** Referência Sol4; som Sol4 Lá4 Si4 Dó5; pautas com Sol Lá Si Dó / Sol Lá Si♭ Dó, mesma clave e registro.

**Gabarito e feedback:** Primeira.

**Geração e teste:** Exigir escuta, ambas mesma direção e extremos; nenhuma opção equivalente por enarmonia; referência para altura exata.

**Evidência:** auditiva/visual: som→pauta, não grafia enarmônica

## EM53 — Classificar ascendente maior/não maior

**Mecânica:** listen.

**Enunciado de referência:** O percurso ouvido é uma escala maior ascendente?

**Estímulo/alternativas:** Áudio [0,2,4,5,7,9,11,12]; Maior / Não é maior.

**Gabarito e feedback:** Maior.

**Geração e teste:** Oito ataques, um estímulo, sem referência de modelo; maior e não maior balanceados; variar tônica/registro; nenhuma pista visual.

**Evidência:** auditiva: classificação isolada

## EM54 — Classificar descendente maior/não maior

**Mecânica:** listen.

**Enunciado de referência:** O percurso ouvido é uma escala maior descendente?

**Estímulo/alternativas:** Áudio [12,11,9,7,5,4,2,0]; Maior / Não é maior.

**Gabarito e feedback:** Maior.

**Geração e teste:** Gerar reversos de bancos ascendentes, mesmo comprimento/extremos; não inverter apenas rótulo.

**Evidência:** auditiva: classificação isolada descendente

## EM55 — Escolher única maior entre três sem referência

**Mecânica:** listen.

**Enunciado de referência:** Qual dos três percursos é maior?

**Estímulo/alternativas:** A [0,2,4,6,7,9,11,12]; B [0,2,4,5,7,9,11,12]; C [0,2,3,5,7,9,11,12].

**Gabarito e feedback:** B.

**Geração e teste:** Todos ouvidos até o fim, uma única maior, mesmas características e sem referência; não rotular como classificação isolada.

**Evidência:** auditiva: seleção independente

## EM56 — Identificar pertencimento à escala dada

**Mecânica:** lightning.

**Enunciado de referência:** Qual nota pertence à escala explicitada de Sol maior?

**Estímulo/alternativas:** Fá♯ / Fá / Si♭ / Dó♯.

**Gabarito e feedback:** Fá♯.

**Geração e teste:** Uma alternativa válida, contexto escala e não tonalidade absoluta; quando alvo altura, não incluir enarmônicas concorrentes.

**Evidência:** conceitual: pertencimento

## EM57 — Identificar única nota fora da condição explícita

**Mecânica:** spot.

**Enunciado de referência:** Qual cartão tem nota fora da escala de Fá maior?

**Estímulo/alternativas:** Fá Sol Lá; Lá Si♭ Dó; Dó Ré Mi; Sol Lá Si.

**Gabarito e feedback:** Sol Lá Si: Si natural está fora da escala pedida.

**Geração e teste:** Um único cartão viola a condição; não confundir nota fora com música errada.

**Evidência:** visual: pertencimento condicionado

## EM58 — Escolher melodia inteiramente na escala dada

**Mecânica:** lightning.

**Enunciado de referência:** Qual pequena melodia usa somente notas de Ré maior?

**Estímulo/alternativas:** Ré Fá♯ Mi Ré / Ré Fá Mi Ré / Ré Fá♯ Dó Ré.

**Gabarito e feedback:** Primeira.

**Geração e teste:** Mesma contagem e extremos; demais têm uma nota não pertencente; não inferir tonalidade por coleção.

**Evidência:** conceitual: aplicação

## EM59 — Escolher única nota válida entre opções

**Mecânica:** lightning.

**Enunciado de referência:** Em Dó maior, após Mi, escolha a nota que sobe e pertence à escala.

**Estímulo/alternativas:** Fá / Mi♭ / Ré / Fá♯.

**Gabarito e feedback:** Fá.

**Geração e teste:** Uma única alternativa satisfaz TODAS condições; não pressupor salto ou passo se não pedido; gerar e enumerar.

**Evidência:** conceitual: condições

## EM60 — Produzir qualquer altura válida

**Mecânica:** find.

**Enunciado de referência:** Após Mi4, toque qualquer nota mais aguda de Dó maior, até Sol4.

**Estímulo/alternativas:** Teclado com limite Mi4–Sol4 explicitado.

**Gabarito e feedback:** Fá4 ou Sol4.

**Geração e teste:** Aceitar todas alturas válidas, não só exemplo; partida não conta; não exigir grafia por teclado.

**Evidência:** construtiva: aplicação

## EM61 — Completar melodia por condições locais e globais

**Mecânica:** sequence.

**Enunciado de referência:** Complete Dó4–[ ]–[ ]–Sol4, sempre subindo, só com notas de Dó maior.

**Estímulo/alternativas:** Banco nominal com registro, reutilizável, limites de alcance explícitos.

**Gabarito e feedback:** Ré/Mi, Ré/Fá ou Mi/Fá (oitava 4).

**Geração e teste:** Verificar cada móvel por pertencimento e relação com anterior; relação com chegada é global; aceitar todas soluções; ✓ locais e globais; ~ teto(m/2) locais sem integral; ✗ restante.

**Evidência:** construtiva: produção por condições
