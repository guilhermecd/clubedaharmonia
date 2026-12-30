# T7 · Tom e semitom

> **Situação atual (30/12/2026):** etapa implementada e aberta na homologação; V1–V5 pendentes; não autorizada para produção ([quadro por etapa](../README.md#situação-por-etapa)). O que o texto abaixo diz sobre implantação, ativação ou produção é da data em que a ficha foi escrita.

Fase 1 (teoria elementar) · Bloco C (altura) · sétima etapa da trilha.  
Ficha v2.0 aprovada em 18/12/2026, consolidada documentalmente em 21/12/2026. Sem nova versão de conteúdo, IDs ou receitas. Histórico no Git; V1–V5 e Fase 9 pendentes. Metodologia v3.4, matriz v0.12, contrato v1.3.

Até a T4, o aluno aprendeu onde estão as notas naturais e como representá-las. Na T5 e T6, aprendeu a organizar suas durações. Na T7, aprende a medir distâncias entre alturas, modificar uma nota com acidentes, distinguir nome escrito de som, interpretar alterações dentro do compasso e ouvir e construir pequenos caminhos melódicos. O teclado temperado é a referência instrumental.

**Ficam para depois:** acidentes duplos, acidentes fixos e armaduras (T9), acidentes de precaução como conteúdo formal, classificação numérica e qualitativa dos intervalos (T10), escalas (T8/T11), transposição, cifras em letras (T12), sistemas de afinação, comas, intervalos harmônicos simultâneos, canto e execução cronometrada avaliada. Não apresentar estes tópicos como pré-requisitos da T7.

- **Partes:** 11 (T7.1–T7.11).
- **Níveis:** 23.
- **Jogos:** 7 famílias já especificadas (Relâmpago, Ache no instrumento, Ouça e responda, Pares, Ache o erro, Ponha na pauta, Monte a sequência); uma nova variante de Ache no instrumento, **Caminho das notas**, com lógica sequencial. Não pressupõe que todos estejam implementados.
- **Rodadas mínimas:** D11 35 (350 itens); piloto híbrido autorizado 24 (240 itens), uma boa por nível e duas no último da revisão. Não incluem tentativas extras, atividades guiadas ou recuperação; duração real a medir.

## Resumo para programar

| Parte | Assunto | Principal | Também aparece | Níveis | Rodadas mínimas |
|---|---|---|---|---:|---:|
| T7.1 | A distância entre os sons | Ouça e responda | Relâmpago | 1 | 2 |
| T7.2 | Tom e semitom | Ache no instrumento | Relâmpago | 2 | 3 |
| T7.3 | Os sinais de alteração | Relâmpago | Ache no instrumento | 2 | 3 |
| T7.4 | Notas alteradas e enarmonia | Relâmpago | Pares, Ache no instrumento | 2 | 3 |
| T7.5 | Leia e escreva notas alteradas | Relâmpago (N1–2), Ponha na pauta (N3) | Ache no instrumento, Ache o erro | 3 | 4 |
| T7.6 | Os acidentes no compasso | Relâmpago | Ache o erro, Ache no instrumento | 3 | 4 |
| T7.7 | Medindo distâncias entre notas alteradas | Relâmpago | Ache no instrumento, Ache o erro | 2 | 3 |
| T7.8 | Semitom cromático e diatônico | Relâmpago | Ache o erro | 1 | 2 |
| T7.9 | Ouça o tom e o semitom | Ouça e responda | — | 3 | 4 |
| T7.10 | Caminho das notas | Caminho das notas (`find`, variante) | Relâmpago, Monte a sequência, Ache o erro | 2 | 3 |
| T7.11 | Revisão | Todos conforme receita | — | 2 | 4 |
| **Total** | | | | **23** | **35** |

**Progressão:** 10 itens independentes válidos, ≥8 ✓. D11: 1 boa por nível, 2 no último regular, 3 na revisão final. Piloto híbrido: 1 por nível, 2 na revisão final. ~ não pontua. D17 resolvida: boas acumuladas; falha não apaga aprovações; abandono ou invalidação sem substituição não avança. Liberação docente sem atribuição de domínio. Recuperação guiada opcional de 1–3 itens após dificuldade; repetir avaliação com estímulos novos. A/B/C no D11 e A/B no piloto.

## Regras da etapa

### Convenções musicais e de nomenclatura

- Altura: grave/agudo; deslocamento ascendente/descendente ou "suba/desça". Não confundir tom (distância), tempo (pulso/duração) e timbre (característica sonora). “Intervalo” pode ser explicado como distância de altura, sem classificar 2ª, 3ª etc.
- No teclado temperado de 12 divisões da oitava, 1 semitom = distância entre teclas consecutivas considerando brancas **e** pretas; 1 tom = 2 semitons. Contar passagens, não teclas incluindo a inicial. Distância é magnitude, direção é independente. Mesma altura = zero semitons. No texto para crianças, “mesma altura”, não “uníssono” como assunto formal.
- Entre notas naturais consecutivas (na mesma região ou atravessando a oitava): Dó–Ré T; Ré–Mi T; Mi–Fá ST; Fá–Sol T; Sol–Lá T; Lá–Si T; Si–Dó ST. Não ensinar a fórmula de escala como objeto de memorização ainda.
- Sustenido ♯ eleva a altura **natural** do nome-base um semitom; bemol ♭ abaixa um semitom; bequadro ♮ cancela a alteração, restabelecendo a altura natural. O efeito do bequadro pode subir ou descer. Novo sinal substitui o anterior, não soma: Fá♯ seguido de Fá♭ = Fá♭, distância de dois semitons entre os sons, não Fá natural. Sem dobrados.
- Na pauta, o sinal precede a cabeça da nota, alinhado à mesma posição vertical. No nome escrito, fica depois: Fá♯, Si♭, Lá♮. Ler “Fá sustenido”, “Si bemol”, “Lá bequadro”. Nas respostas sobre altura natural, “Lá”; nas que identificam o símbolo presente, “Lá bequadro”. Não tratar ausência de símbolo como equivalente gráfico a ♮ quando o pedido exige o símbolo.
- Uma tecla não determina sozinha a grafia. Enarmônicas são grafias distintas com a mesma altura no sistema temperado do app. Ensinar os cinco pares de pretas e quatro casos simples em brancas. Si♯ = Dó da oitava seguinte; Dó♭ = Si da anterior. Não comparar apenas classe de altura quando a oitava importa.
- Na convenção de escrita da etapa, sem armadura, o acidente ocorrente vale para as ocorrências seguintes da mesma posição (nome-base + oitava escrita) na mesma pauta e compasso, até nova alteração ou barra. Não altera a outra oitava. A ligadura de prolongamento mantém a altura da nota ligada através da barra; o efeito não é herdado por novos ataques no compasso seguinte. Se um novo ataque precisar continuar alterado, o sinal é escrito novamente. Notas ligadas têm mesma grafia-base e altura efetiva. Não criar exercícios com vozes simultâneas, troca de pauta, acidentes de cortesia, mudanças de armadura ou convenções editoriais especiais.
- Semitom cromático: duas grafias com mesmo nome-base e distância efetiva de um semitom; diatônico: nomes-base diferentes e distância efetiva de um semitom. Verificar a distância **antes** de classificar. Dó♯–Ré♭, na mesma altura, é enarmonia, não semitom. Mi–Fá e Si–Dó são diatônicos naturais. Não pedir distinção auditiva cromático/diatônico.
- Nomes Dó–Ré–Mi–Fá–Sol–Lá–Si, sem letras das cifras. Oitavas numéricas (Dó4 etc.) são internas, usando Dó central = Dó4 como na T4. Não importar a numeração de Guest (Dó central = Dó3 na obra). Na tela, especificar por posição da pauta, tecla marcada, referência do Dó central ou “mais grave/agudo”, não por números.

| Tecla preta (entre) | Sustenido | Bemol |
|---|---|---|
| Dó e Ré | Dó♯ | Ré♭ |
| Ré e Mi | Ré♯ | Mi♭ |
| Fá e Sol | Fá♯ | Sol♭ |
| Sol e Lá | Sol♯ | Lá♭ |
| Lá e Si | Lá♯ | Si♭ |

### Representação e apresentação

- Teclado de 8 brancas com início em Mi, Fá ou Si, sorteado sem cortar grupos; os diagramas estáticos de Dó a Dó são apenas cartões explicativos. Para leitura com oitava inequívoca, usar referência do Dó central e janela suficiente; usar 15 brancas com rolagem se necessário. Não centralizar automaticamente a resposta certa. Em cada item, partida e todos os destinos válidos devem estar disponíveis; para deslocamentos, excluir partidas de borda que inviabilizem o pedido. Evitar rolagem em comparações curtas; quando a tecla preta for estreita, ampliar teclado/rolagem ou disponibilizar seleção acessível por indicadores neutros, sem revelar nomes. Validar 48 px de área de toque, inclusive nas pretas, sem sobreposição ambígua; não reduzir a fonte para encaixar. Teclas podem ter nomes naturais nos cartões e no treino guiado inicial, mas não revelar o alvo em pergunta avaliada de nomenclatura. Alteradas sem rótulos em avaliação.
- T7.1–T7.2 não nomeiam pretas nos estímulos avaliados. T7.3 introduz acidentes simples, incluindo casos de tecla branca quando forem necessários ao funcionamento do sinal; os quatro casos serão sistematizados na T7.4 N2. Antes de T7.5 não exigir leitura de uma nota com acidente desconhecido: quando a pauta aparecer como apoio, dar nome-base no cartão. Uma nova dimensão por vez.
- Pauta: sol (natural Lá3–Dó6), fá (Dó2–Mi4) com até duas linhas suplementares por lado, conforme T4. Para leitura com acidentes iniciar dentro da pauta: sol Mi4–Fá5, fá Sol2–Lá3; depois expandir somente a posições já dominadas. Limitar som inicial a Dó2–Dó6, verificar amostras incluindo alterações de borda; excluir fora do alcance. Para notas isoladas, cabeça de semibreve sem fórmula, em cartões independentes (não são compassos incompletos). T7.6 usa compassos completos, uma voz e clave, sem armadura, 2/4 ou 4/4, semínimas e mínimas; 3/4 pode aparecer no treino livre posterior, não é exigência. A figura é contexto e não alvo de correção. Não apresentar duas notas independentes como sucessão no mesmo compasso sem explicitar cancelamento.
- Tela vertical, instruções curtas, ≥16 px, área de toque ≥48 px (setas de escrita ≥56 px), símbolos ✓ ✗ ~, erro em vermelho. Usar fonte musical verdadeira e notação renderizada; as figuras originais deste documento são esquemas didáticos, não assets finais de interface. Retorno de uma frase, mais som e destaque da solução quando necessário. Cartões ensinam; perguntas avaliadas não contêm a solução. A ordem semântica dos controles é consistente: grave → agudo, semitom → tom quando ordenados por tamanho, ou título e opções citando a mesma ordem. Equilibrar o alvo em opções fixas sem embaralhar arbitrariamente a ordem.
- Piano como timbre inicial. Toda nota mostrada soa depois da resposta, na ordem apresentada; teclas em atividades de instrumento soam ao tocar (sem pista de certo/errado antes de confirmar em montagens). Em escrita, som após “Pronto”. Em comparações e tabuleiros, reproduzir na ordem visual, interrompível ao avançar. Se o volume de áudio ficar excessivo, testar e submeter mudança ao usuário; não mudar a regra consolidada silenciosamente. Em escuta, áudio antes, repetir à vontade, sem cronômetro; nenhuma animação de altura ou teclado durante a resposta independente. Se áudio falhar, não pontuar, permitir nova tentativa. Liberação manual e treino visual equivalente por acessibilidade não comprovam percepção auditiva.

### Dois critérios diferentes de correção

| Alvo primário | ✓ | Não aceitar como ✓ |
|---|---|---|
| Altura sonora / distância (toque, percurso, áudio) | Altura efetiva e registro correto quando especificado | Mesma classe em outra oitava quando o registro é dado |
| Nome, símbolo ou grafia | Nome-base, alteração solicitada e posição/oitava quando dadas | Outra grafia enarmônica, ainda que soe igual |
| Enarmonia | Grafia diferente, mesma altura efetiva; respeitar a categoria pedida | Repetir a mesma grafia; mesma classe em oitava diferente |
| Classificação de semitom | Distância de 1 ST e relação correta entre nomes-base | Par que não mede 1 ST, mesmo que os nomes pareçam adequados |

Uma tecla preta sozinha não autoriza “Qual é o nome?” com dois gabaritos concorrentes. Perguntar “Qual é o nome **com bemol**?” ou aceitar todos os nomes válidos em uma pergunta de múltiplas respostas explicitamente planejada. Nesta ficha, seleção tem **uma** alternativa certa; não usar múltipla escolha multirresposta. Quando o objetivo é apenas tocar uma altura, a tecla correta é suficiente; não inferir que o aluno domina a grafia.

## Tipos de pergunta em cada rodada

Cada código abaixo designa uma família de itens, detalhada nas partes. Cotas são exatas. Seleção binária (2) e de 4 opções (4) balanceadas separadamente por rodada; ação/construção (A) não tem posição de alternativa correta. Não há Sim/Não. Nos níveis regulares, misturar 3–4 tipos, no máximo três consecutivos do mesmo tipo. Perguntas longas (Pares, Ache o erro, Monte a sequência, escrita e Caminho das notas) até 3 por jogo, ou 4 quando principal; o som não torna questão automaticamente longa, mas medir duração. Na revisão, 2 itens auditivos em cada rodada e 10 famílias (exceção local T7-R07). Um item com vários passos continua valendo uma pergunta.

| Parte / nível | Tipos e cotas (opções) | Total |
|---|---|---:|
| T7.1.N1 | D1 × 4 (2), D2 × 3 (2), D3 × 3 (2) | 10 |
| T7.2.N1 | T1 × 4 (2), T2 × 3 (2), T3 × 3 (2) | 10 |
| T7.2.N2 | T4 × 4 (A), T5 × 3 (2), T6 × 3 (2) | 10 |
| T7.3.N1 | A1 × 3 (2), A2 × 4 (A), A3 × 3 (2) | 10 |
| T7.3.N2 | A4 × 4 (4), A5 × 2 (A), A6 × 4 (2) | 10 |
| T7.4.N1 | E1 × 4 (4), E2 × 3 (A), E3 × 3 (A) | 10 |
| T7.4.N2 | E4 × 4 (4), E5 × 3 (A), E6 × 3 (A) | 10 |
| T7.5.N1 | P1 × 4 (4), P2 × 3 (A), P3 × 3 (4) | 10 |
| T7.5.N2 | P1 × 4 (4), P2 × 3 (A), P3 × 3 (4) | 10 |
| T7.5.N3 | P4 × 4 (A), P1 × 3 (4), P3 × 3 (4) | 10 |
| T7.6.N1 | K1 × 4 (4), K2 × 3 (4), K3 × 3 (A) | 10 |
| T7.6.N2 | K4 × 4 (4), K5 × 3 (4), K6 × 3 (A) | 10 |
| T7.6.N3 | K7 × 4 (4), K8 × 3 (4), K9 × 3 (A) | 10 |
| T7.7.N1 | M1 × 3 (2), M2 × 4 (A), M3 × 3 (2) | 10 |
| T7.7.N2 | M4 × 4 (4), M5 × 3 (4), M6 × 3 (4) | 10 |
| T7.8.N1 | C1 × 4 (2), C2 × 3 (4), C3 × 3 (4) | 10 |
| T7.9.N1 | L1 × 4 (2), L2 × 4 (2), L3 × 2 (2) | 10 |
| T7.9.N2 | L4 × 4 (2), L5 × 4 (2), L6 × 2 (2) | 10 |
| T7.9.N3 | L7 × 4 (2), L8 × 4 (2), L9 × 2 (2) | 10 |
| T7.10.N1 | Q1 × 4 (A), Q2 × 3 (A), Q3 × 3 (4) | 10 |
| T7.10.N2 | Q4 × 4 (A), Q5 × 3 (A), Q6 × 3 (4) | 10 |
| T7.11.N1 | D1 × 1 (2), T4 × 1 (A), A2 × 1 (A), E1 × 1 (4), P1 × 1 (4), K1 × 1 (4), M4 × 1 (4), C1 × 1 (2), L4 × 1 (2), Q1 × 1 (A) | 10 |
| T7.11.N2 A | D1 × 1 (2), T1 × 1 (2), A1 × 1 (2), E4 × 1 (4), P4 × 1 (A), K4 × 1 (4), M5 × 1 (4), C2 × 1 (4), L7 × 1 (2), Q4 × 1 (A) | 10 |
| T7.11.N2 B | D1 × 1 (2), T4 × 1 (A), A5 × 1 (A), E2 × 1 (A), P4 × 1 (A), K7 × 1 (4), M4 × 1 (4), C1 × 1 (2), L8 × 1 (2), Q4 × 1 (A) | 10 |
| T7.11.N2 C | D1 × 1 (2), T3 × 1 (2), A1 × 1 (2), E5 × 1 (A), P2 × 1 (A), K5 × 1 (4), M6 × 1 (4), C3 × 1 (4), L9 × 1 (2), Q5 × 1 (A) | 10 |

### Balanceamento e diversidade

- Para seleção simples, por aridade k e número n de itens, distribuir posições em piso(n/k) ou teto(n/k) quando viável; alternar excedentes, preservar ordem semântica e não criar opções artificiais. Teclado, Pares, pauta e montagens seguem contratos próprios. Validar conjuntamente; regenerar ou registrar impossibilidade.
- Não repetir estímulos, pares ou percursos idênticos dentro da rodada; não transformar uma troca de cor, timbre ou posição do botão em novo problema conceitual. Alternar partida, direção, registro, nome-base e representação **dentro** dos limites do nível. Evitar mesmo gabarito semântico por mais de dois itens consecutivos quando possível; para conjuntos restritos, equilibrar alvos e alternar contexto. Um tabuleiro de Pares deve ter correspondência bijetiva única. Um Ache o erro tem exatamente um cartão errado e três válidos, com exemplos diferentes.
- Em classificação por quatro categorias, alvos devem realmente abranger as categorias oferecidas; não inventar quarta alternativa absurda. Em itens com quatro nomes, usar vizinhos plausíveis e erros de sinal/grafia, sem dois nomes corretos sob a condição. Não oferecer nomes duplicados com símbolo e palavra como alternativas separadas. Em perguntas de teclado, erro de oitava só pode ser pontuado quando o registro foi indicado.

## Adaptações e jogo novo

### Ache no instrumento — notas alteradas e deslocamentos

Reutiliza `find`. O teclado precisa aceitar pretas como respostas válidas; a regra antiga de tratá-las como erro pertence à T2, não à T7. A pergunta de deslocamento marca a partida (texto ou indicador), informa distância e sentido; toque na chegada confirma um item simples. Não obrigar tocar todas as teclas intermediárias. Se o pedido for “Toque a nota um tom mais grave”, a partida não vale. Mostrar a sequência de passagens após responder; toque errado soa, solução é destacada e toca em seguida. Quando o alvo é altura sonora, equivalentes enarmônicos são aceitos como a mesma tecla; nome é avaliado em outro tipo de questão.

### Ponha na pauta — variante com acidentes

Reutiliza `place`, setas e botão Pronto da T4. Exibir uma pauta com clave, uma nota móvel e quatro escolhas de sinal: Sem sinal · ♯ · ♭ · ♮, todas rotuladas de modo acessível. A escolha se mantém ao mover a nota. Cartão inicial explica como sinal e posição são independentes. Mostrar uma indicação inequívoca do registro (faixa de pauta com um único nome-base possível ou “na 2ª linha”/“no 2º espaço” quando o objetivo for aplicar sinal a posição dada; para testar escrita independente, usar faixa que determine a oitava sem indicar posição exata). Não iniciar com a solução pronta. Sem som ao mover; confirmar apenas com Pronto. Teclas de direção e Enter mantêm acessibilidade. Resposta ✓ se posição, nome-base, sinal pedido e contexto forem exatos. ~ se acertou o nome-base e a posição, mas errou sinal, ou se acertou nome-base e sinal em oitava errada; também ~ para grafia enarmônica com altura correta, quando o alvo era escrever um nome específico. ✗ nos demais casos. Nunca usar ~ para avançar. Mostrar a nota do aluno em cinza e a solução em verde, com o motivo; não aceitar enarmonia como acerto de grafia. Bequadro em construção somente quando o contexto mostra alteração anterior ou quando o enunciado pede explicitamente o símbolo. Em nota natural isolada sem sinal pedido, não exigir ♮.

### Pares — associação enarmônica

Reutiliza `pairs` da T4: três cartões de cada lado, toque para ligar e desfazer, numeração dos pares, Pronto quando todos ligados. Três alturas diferentes, nenhuma duplicação de classe/registro que gere outra bijeção; se nomes somente (sem oitava), escolher classes distintas. Na associação de pauta, mesma altura efetiva, não mesma posição. Correção conforme contrato vigente: 3/3 ✓, 1/3 ~, 0/3 ✗; 2/3 impossível em bijeção completa de três. Não criar exceção futura automaticamente. Não alterar a T4. Retorno mostra pares corretos e toca cada par. Cada tabuleiro conta 1 item.

### Ouça e responda — comparação de pares melódicos

Reutiliza `listen`. Cada botão Som 1/Som 2 toca duas notas sequenciais; em referência + alternativas, há três botões (Referência, Som 1, Som 2), não seis opções de resposta. Não reproduzir tudo automaticamente em loop; permitir repetir cada áudio. T7.1 e T7.9 distinguem comparação auditiva, reconhecimento e transferência. Quando o item contém desenho estático como resposta, avaliar correspondência som–representação, não rotular como reconhecimento exclusivamente auditivo. Não usar notas simultâneas. Detalhes acústicos na seção técnica.

### Caminho das notas — variante de Ache no instrumento (`find`, `pitch_path`)

**Lacuna:** resolver um deslocamento isolado não mede a aplicação cumulativa. O jogador deve usar o resultado anterior como nova partida. A construção prepara T8, sem ensinar escala antes da hora. Não requer uma família de jogo independente nem execução no tempo.

![Diagrama original de um percurso ascendente Dó, Ré, Mi bemol, Fá.](figuras/05-caminho.png)

Tela: nota inicial marcada e bloqueada; duas ou três setas com distância e direção, por exemplo “Tom ↑ · Semitom ↑ · Tom ↑”; casas vazias para próximas notas. Um toque em tecla insere a altura na próxima casa, inclusive se for a mesma tecla em passos não consecutivos. Tocar soa; nenhuma confirmação de certo/errado durante montagem. Apagar desfaz a última escolha, Pronto ativa somente com número correto de casas. Mostrar números das etapas (1, 2, 3) além de cor. Não sugerir automaticamente a tecla de destino. Partida permanece visível ou acessível sem perder o contexto; todos os destinos possíveis na janela selecionada. N1: três notas (duas ações), ambas na mesma direção; N2: quatro notas (três ações), uma ou duas mudanças de direção. As alturas podem se repetir após mudança de direção. Exemplo Dó → Ré → Mi♭ → Ré, não impedir repetição de tecla. O mesmo passo nunca é zero. Cada montagem vale uma pergunta.

**Correção:** alvo primário é distância sonora. Partida p0; para cada passo somar ±1 (ST) ou ±2 (T). ✓ se toda a sequência de alturas coincidir com a solução única; ~ se pelo menos metade dos passos relativos estiver correta (arredondar para cima), mas sequência não integral; ✗ caso contrário. Calcular passos relativos a cada resposta anterior, não somente comparar casas absolutas; um erro inicial não deve esconder acertos subsequentes. Não confundir ~ com aprovação. No retorno, mostrar o primeiro passo incorreto e tocar caminho correto; se o aluno acertou a distância mas começou a partir de destino errado, explicar a propagação. Na sequência, nome exibido em teclas pretas pode ser substituído por indicador neutro durante resposta; após, mostrar uma grafia de referência explicitamente identificada como possível, não única, e se necessário listar enarmonia. Não exigir grafia para corrigir percurso sonoro. Quando o item pede nomes escritos, explicitar nome-base ou sinal de cada alvo para tornar o gabarito único.

**Monte a sequência** (`sequence`) aparece como atividade complementar: quatro ou três casas, cartões com nomes em uma grafia escolhida pelo banco e 1 distrator; partida fixada; instrução de percurso e nome-base/sinal quando necessário. Manter nomes distintos nos cartões conforme T4; excluir percursos com altura repetida nessa variante (continuam válidos em Caminho). Aceitar qualquer arranjo que cumpra todas as condições explícitas; gerador garante uma solução no conjunto de cartões. ✓ completo, ~ pelo menos metade das casas móveis certas, ✗ restante. Não usar um cartão alternativo enarmônico como distrator de um alvo de altura. Exigir grafia somente se declarada. Esta extensão utiliza casas e cartões já descritos, sem exigir arrastar.

## Apoios graduais e integração ao Laboratório de Escalas (T7-R04/R05)

Antes de cada novidade, exemplo resolvido curto; problema de conclusão quando pertinente; depois item inédito independente. Apoios dispensáveis, não novos níveis. T7.5: demonstrar posição e sinal; completar sinal na posição dada em treino; escrever novo alvo com referência de registro não reveladora. T7.6: demonstrar o mapa de alteração até barra; completar altura da nota destacada num exemplo guiado; interpretar trecho novo sem destaque revelador. T7.10: demonstrar Dó→Ré→Mi♭ (+2,+1); completar último passo em exemplo guiado; construir Sol→Fá→Fá♯→Mi (-2,+1,-2) em novo item independente. Não reutilizar exemplo revelado como evidência; exemplos são ilustrações, não itens obrigatórios.

Modo preparatório opcional do [Laboratório de Escalas](../../metodologia/LABORATORIO-DE-ESCALAS.md), sem pontuação nem novo laboratório: criar/editar 3–6 alturas em teclado temperado, escutar percurso, identificar passos de 1/2 ST e direções, experimentar retorno e variação; exemplo Dó–Ré–Mi♭–Ré–Mi–Mi♭. Reusar find/pitch_path e reprodução, sem exigir instrumento físico ou execução cronometrada. Livre escolha de partida dentro de alcance; não exigir fórmula de escala ou grafia exclusiva. Não inferir domínio de composição, não integrar ao denominador avaliativo. Visual e som sincronizados no ensino, sem pistas na avaliação. Validar V1/V3. Não criar nona mecânica.

## Partes em detalhe

Objetivos possuem IDs estáveis `T7.x.Ny`, explicitados também no [YAML](CONFIGURACAO.yaml). Cada nível tem a meta operacional de 8/10 e rodadas boas previstas; objetivos e evidências não são condições adicionais. Exemplos são originais e ilustram famílias parametrizadas, não um banco estático de 350 perguntas. Em todos os níveis, os distratores e a amostragem devem seguir regras gerais e particulares.

### T7.1 · A distância entre os sons

**Cartão:** “Um som pode subir um pouquinho ou subir bastante. Escute a diferença.” Dois pares com a mesma partida; depois mostrar desenho de dois pontos em alturas diferentes e teclado aceso. Não usar ainda tom/semitom como termos cobrados.

| Nível / ID | Objetivo observável e condição | Evidência e novidade |
|---|---|---|
| 1 / T7.1.N1 | Comparar duas distâncias de altura em pares sonoros e representações, escolhendo a maior ou menor | D1, D2, D3; passa de reconhecer direção (T1) a reconhecer tamanho |

| Tipo | Jogo / opções | Estímulo, gabarito e exemplo de retorno |
|---|---|---|
| D1 | Ouça / 2 | Duas duplas ascendentes de mesma partida, distâncias 1–2 versus 5–7 ST. “Qual caminho foi menor?” Ex.: Dó4–Ré4 x Dó4–Sol4, Som 1. ✓ “Isso! O Som 1 deu um passo menor.” ✗ “O Som 1 mudou menos de altura.” |
| D2 | Ouça / 2 | Uma dupla e dois diagramas estáticos de pontos (mesma direção, um deslocamento curto e um longo). Ex.: Mi4–Lá4, escolher o longo; usar as mesmas classes contrastantes de D1 (1–2 versus 5–7 ST), com o contraste explicado no cartão; não cobrar nomes das notas. ✓ “Isso! O som deu um salto maior.” ✗ “Ouça de novo: a distância foi maior.” |
| D3 | Relâmpago / 2 | Dois cartões com pares de teclas destacadas no mesmo registro; escolher o maior/menor por contagem espacial de passagens. Ex.: Ré–Mi versus Ré–Lá; pedir maior: segundo. ✓ “Isso! As teclas estão mais distantes.” ✗ “O caminho maior tem mais passagens.” |

Distribuir D1 entre maior/menor, não usar o contorno de duração ou a intensidade para diferenciar. D2 não pede a nota exata; no retorno mostrar os pontos e as teclas. D3 inclui pretas sem nome e evita comparações de comprimentos em pixels que contradigam a contagem de passos. Recuperação: voltar ao cartão de pares contrastantes sem repetir a T1.

### T7.2 · Tom e semitom

**Cartão:** “Uma tecla vizinha dá um semitom. Dois passos dão um tom.” Apresentar branca–preta e branca–branca (Mi–Fá); tocar cada exemplo. “Conte os passos, não as teclas.” Si–Dó atravessa o ciclo já conhecido da T2.

![Distâncias: Dó–Ré um tom; Mi–Fá e Si–Dó um semitom.](figuras/01-distancias.png)

| Nível / ID | Objetivo | Evidência e novidade |
|---|---|---|
| 1 / T7.2.N1 | Classificar distâncias entre naturais consecutivas, no teclado e por nomes | T1, T2, T3; nomeia a unidade, inclui as duas exceções entre brancas |
| 2 / T7.2.N2 | Localizar e comparar distâncias de um ou dois passos em ambas as direções, incluindo pretas ainda sem nome | T4, T5, T6; constrói o destino em vez de reconhecer apenas pares |

| Tipo | Jogo / opções | Estímulo e exemplo |
|---|---|---|
| T1 | Relâmpago / 2 | Par natural destacado: “Tom ou semitom?” Mi–Fá → ST. |
| T2 | Relâmpago / 2 | Dois cartões de pares naturais consecutivos: “Qual tem um tom?” Dó–Ré x Si–Dó → primeiro. |
| T3 | Relâmpago / 2 | Par natural apenas em nomes (registro adjacente declarado pelo cartão): “De Lá até Si, qual é a distância?” → T. |
| T4 | Ache no instrumento / A | Partida acesa, direção e distância. Ex.: partindo de Mi, “Toque um semitom mais agudo” → Fá. De Sol, “Um tom mais grave” → Fá. Incluir partida preta sem nome, ex.: preta entre Dó/Ré, um tom acima → preta entre Ré/Mi. |
| T5 | Relâmpago / 2 | Duas teclas acesas (qualquer cor), sem nomes de pretas: classificar T/ST. |
| T6 | Relâmpago / 2 | Duas setas de percurso com partida comum, uma de 1 passo e outra de 2, escolher a que atende o pedido. Mostrar teclas reais, não distância em pixels. |

**Retorno:** ✓ “Isso! Dois passos de semitom formam um tom.” ✗ “Entre Mi e Fá não há outra tecla: é um semitom.” Em construção errada: “Você deu dois passos; o pedido era um.” No retorno, marcar transições e tocar partida e destino certo. N1 amostra Mi–Fá e Si–Dó em toda rodada (ao menos um de cada), equilibrando classes por alvos e posições; N2 inclui ambas as direções, branca–preta, preta–preta de tom e branca–branca de semitom. Não ensinar que teclas pretas são sempre passagem intermediária de um tom.

### T7.3 · Os sinais de alteração

**Cartões:** N1, “Sustenido: um semitom mais agudo. Bemol: um semitom mais grave.” Nome-base e símbolo juntos, tocar nota natural e alterada. N2, “O bequadro cancela a alteração: volta à nota natural.” Comparar Fá♯→Fá♮ e Si♭→Si♮, sem mudar a posição na pauta.

| Nível / ID | Objetivo | Evidência e novidade |
|---|---|---|
| 1 / T7.3.N1 | Interpretar e aplicar ♯/♭ a uma nota natural, selecionando símbolo, direção ou tecla correta | A1, A2, A3; significado do acidente, preservação do nome-base |
| 2 / T7.3.N2 | Cancelar ♯ ou ♭ com ♮ e identificar o deslocamento resultante | A4, A5, A6; função de cancelamento não depende de direção fixa |

| Tipo | Jogo / opções | Estímulo e exemplo |
|---|---|---|
| A1 | Relâmpago / 2 | “Qual símbolo deixa o Ré um semitom mais agudo?” ♯/♭ → ♯. Alternar nome de sinal e função, não usar só reconhecimento visual. |
| A2 | Ache no instrumento / A | Natural marcada: “Toque o Sol bemol” → preta anterior a Sol; aceitar a tecla, não inferir escrita. Nome-base dado. |
| A3 | Relâmpago / 2 | “O Fá♯ soa mais grave ou mais agudo que o Fá natural?” → mais agudo. |
| A4 | Relâmpago / 4 | “Qual símbolo cancela o bemol de Si?” opções ♮, ♯, ♭, sem sinal (no mesmo compasso) → ♮. Mostrar contexto simples e nome da nota anterior, não exigir leitura de acidente corrente antes da T7.6. |
| A5 | Ache no instrumento / A | Partida Si♭ marcada, “Toque a nota depois do bequadro” → Si natural. Incluir cancelamento de ♯ e ♭. |
| A6 | Relâmpago / 2 | “De Fá♯ para Fá♮, o som sobe ou desce?” → desce. |

**Retorno:** ✓ “Isso! Sol bemol fica um semitom mais grave que Sol.” ✗ “O sustenido eleva; para abaixar, use bemol.” N2: “O bequadro cancelou o bemol; o som ficou mais agudo.” Incluir exemplos de tecla branca em cartões quando o sinal a produzir, sem avaliar ainda o catálogo dos quatro casos. A4 alternativas incluem ausência de sinal apenas com contexto explícito de alteração ainda válida; em isolamento, sem sinal poderia corresponder ao som natural. A1 e A3 equilibradas em direção e posição, A4 quatro itens com uma resposta em cada posição. Não usar dobrados.

### T7.4 · Notas alteradas e enarmonia

**Cartão N1:** “A mesma tecla pode ter dois nomes escritos. Esta é Dó♯ ou Ré♭: o som é igual no teclado.” Mostrar dois nomes e tocar o par. N2: “Sustenido e bemol também podem cair em teclas brancas.” Exemplificar Mi♯/Fá, Fá♭/Mi, Si♯/Dó seguinte, Dó♭/Si anterior, com teclado atravessando o limite de oitava.

![Cinco pares enarmônicos nas teclas pretas e exemplos nas teclas brancas.](figuras/02-enarmonia.png)

| Nível / ID | Objetivo | Evidência e novidade |
|---|---|---|
| 1 / T7.4.N1 | Localizar e associar os cinco pares de grafias simples das pretas, com o sinal solicitado | E1, E2, E3; separa nome e altura |
| 2 / T7.4.N2 | Identificar e localizar enarmonia em teclas brancas, incluindo mudança de oitava escrita | E4, E5, E6; supera a regra falsa “alteração = preta” |

| Tipo | Jogo / opções | Estímulo e exemplo |
|---|---|---|
| E1 | Relâmpago / 4 | Preta destacada: “Qual nome com bemol?” entre Sol e Lá → Lá♭; opções Lá♭, Sol♭, Si♭, Ré♭. Sem dois nomes válidos com o sinal pedido. |
| E2 | Pares / A | Ligar três nomes com ♯ a seus equivalentes com ♭. Ex.: Dó♯, Fá♯, Lá♯ ↔ Ré♭, Sol♭, Si♭, embaralhados. |
| E3 | Ache no instrumento / A | “Toque o Mi♭” e “Toque o Ré♯” em itens distintos. Se houver duas teclas de mesma classe, destacar a região da desejada ou aceitar ambas quando registro não foi dado; preferir uma janela com alvo único. |
| E4 | Relâmpago / 4 | “Qual tem o mesmo som de Mi♯?” Fá, Mi, Fá♯, Ré → Fá. Para Si♯/Dó♭, cartão indica região ou diz “Dó imediatamente mais agudo”/“Si imediatamente mais grave”. |
| E5 | Pares / A | Ligar três grafias simples alteradas a naturais de mesma altura: Mi♯↔Fá, Dó♭↔Si, Fá♭↔Mi. Usar classes distintas e variar trios dos quatro casos. |
| E6 | Ache no instrumento / A | Partida natural marcada, “Toque Mi♯ nesta região”, ou Dó♭ com Dó natural de referência, tecla Si imediatamente anterior. |

**Retorno:** ✓ “Isso! Lá♯ e Si♭ têm grafias diferentes e a mesma altura aqui.” ✗ “O nome pedido tem bemol: é Si♭, mesmo som de Lá♯.” Para brancas: “Mi♯ sobe um semitom e chega à tecla Fá.” Incluir pelo menos os cinco pares ao longo dos itens de cada rodada N1 (um tabuleiro pode cobrir três); N2 cobre os quatro casos, em mais de uma ordem/representação. Não exigir grafia por escuta isolada. Distinguir a equivalência de alturas da equivalência de nomes; não chamar as grafias “a mesma nota escrita”.

### T7.5 · Leia e escreva notas alteradas

**Cartão:** “O Lá continua no mesmo espaço. O sinal na frente muda o som.” Mostrar três cartões isolados (Lá♭, Lá natural sem sinal, Lá♯); a posição não muda. No N2 lembrar a referência da clave de fá da T4. No N3 demonstrar como mover e escolher sinal separadamente, sem áudio enquanto move.

![Três notas na mesma posição em cartões independentes: Lá bemol, natural e sustenido.](figuras/03-escrita.png)

| Nível / ID | Objetivo | Evidência e novidade |
|---|---|---|
| 1 / T7.5.N1 | Ler notas naturais e alteradas isoladas na clave de sol e localizar a altura no teclado | P1, P2, P3; traduz grafia em som |
| 2 / T7.5.N2 | Ler notas naturais e alteradas na clave de fá e localizar a altura no teclado | P1, P2, P3; transfere à segunda clave, não aplica posição de sol |
| 3 / T7.5.N3 | Escrever notas alteradas nas duas claves escolhendo posição, registro indicado e sinal | P4, P1, P3; produção independente da grafia |

| Tipo | Jogo / opções | Estímulo e exemplo |
|---|---|---|
| P1 | Relâmpago / 4 | Pauta isolada: “Que nota está escrita?” Lá♭ no 2º espaço da clave de sol → Lá♭; distratores Lá♯, Sol♭, Si♭. Se símbolo ♮ aparece explicitamente, resposta “Lá♮ (Lá bequadro)”, não natural sem sinal como opção concorrente. |
| P2 | Ache no instrumento / A | “Toque esta nota” com pauta isolada. Ex.: Ré♭ na 3ª linha da clave de fá, tocar a tecla de Ré♭3, enarmônica de Dó♯3. Dó central referenciado e janela suficiente; exigir altura real. |
| P3 | Ache o erro / 4 | Quatro cartões pauta + nome, três correspondências exatas, uma grafia divergente. Ex.: Si♭ escrito e chamado Lá♯; o som pode coincidir, mas o nome está errado. Perguntar “Qual cartão está com o nome escrito errado?”. |
| P4 | Ponha na pauta / A | “Escreva Lá♭ na região indicada” (clave de sol, dentro da pauta, só um Lá possível). Posição Lá4 + ♭. Em caso ♮, mostrar nota anterior alterada como contexto fixo e pedir o símbolo, não exigir interpretação de acidentes implícitos neste nível. |

N1 e N2: usar posições internas da pauta, com foco em naturais e alterações simples; um ou dois itens podem ter ♮ explícito em cartão isolado com pedido de nome do sinal, não simular cancelamento ausente. Incluir ao menos um caso em tecla branca alterada por rodada. N3: misturar sol e fá; primeiras atividades guiadas fora da avaliação, depois avaliar ambos os componentes. Pode usar uma linha suplementar já ensinada, e eventualmente duas se registro inequívoco e janela adequada; nunca introduzir nova posição. A escrita de um acidente à esquerda não muda duração. Não exigir leitura de compassos ainda.

**Retorno:** ✓ “Isso! Lá bemol, no segundo espaço.” ✗ “A posição é Lá; o sinal é bemol.” Erro de clave: “Na clave de fá, esta linha é Ré, não Si.” Erro de grafia equivalente: “Soa igual, mas o pedido era Lá♭. Escreva o Lá e acrescente ♭.” Para erro de oitava, mostrar a posição/tecla de referência, sem números de oitava ao aluno. O registro de P2 é obrigatório quando pauta define altura.

### T7.6 · Os acidentes no compasso

**Cartão N1:** “O sustenido continua valendo para o mesmo Fá neste compasso. A barra encerra seu efeito.” A nota não precisa repetir o símbolo. Mostrar o retorno de natural na ausência de armadura. N2: “Outro acidente muda o efeito; o bequadro volta à nota natural. Um Fá de outra oitava não recebe a alteração automaticamente.” N3: “Se o som está ligado através da barra, ele continua com a mesma altura. Depois da ligadura, uma nova nota segue a regra do novo compasso.”

![Exemplo original em 2/4, Fá sustenido seguido de Fá sustenido sem novo sinal; após a barra, Fá natural.](figuras/04-compasso.png)

**Notação interna de catálogo:** nomes com números são apenas para especificação. Uma nota entre parênteses indica duração em tempos. `|` = barra simples, `~` no texto do catálogo = ligadura (não o símbolo de quase certo da interface), `[♯]`/`[♭]`/`[♮]` = sinal impresso; sem colchetes = nenhum acidente impresso. Nos exemplos abaixo, o símbolo musical tem posição e altura escritas coerentes; a partitura real deve ser renderizada. Todas as sequências do catálogo usam uma voz, sem armadura, em 2/4 ou 4/4.

| ID | Fórmula / escrita interna (por compasso) | Alturas efetivas, na ordem | Conceito |
|---|---|---|---|
| K01 | 2/4 · Fá4[♯](1), Fá4(1) \| Fá4(1), Fá4(1) | Fá♯4, Fá♯4, Fá4, Fá4 | Persistência e barra |
| K02 | 4/4 · Si4[♭](1), Lá4(1), Si4(1), Lá4(1) \| Si4(2), Lá4(2) | Si♭4, Lá4, Si♭4, Lá4, Si4, Lá4 | Mesmo nome reaparece após outra nota |
| K03 | 4/4 · Sol4[♯](1), Sol4[♮](1), Sol4(1), Lá4(1) | Sol♯4, Sol4, Sol4, Lá4 | Bequadro e persistência natural |
| K04 | 4/4 · Ré4[♭](1), Ré4[♯](1), Ré4(1), Mi4(1) | Ré♭4, Ré♯4, Ré♯4, Mi4 | Substituição, não soma |
| K05 | 4/4 · Fá4[♯](1), Fá5(1), Fá4(1), Fá5(1) | Fá♯4, Fá5, Fá♯4, Fá5 | Registro distinto |
| K06 | 4/4 · Mi3[♭](1), Mi2(1), Mi3[♮](1), Mi3(1) | Mi♭3, Mi2, Mi3, Mi3 | Clave de fá, oitava e bequadro |
| K07 | 2/4 · Fá4[♯](2) ~ \| Fá4(1), Fá4(1) | Fá♯4 sustentado, Fá♯4 continuação, Fá4 novo ataque | Ligadura, não propaga a novo ataque |
| K08 | 2/4 · Si3[♭](2) ~ \| Si3(1), Si3[♭](1) | Si♭3 sustentado, Si♭3 continuação, Si♭3 novo ataque | Novo sinal necessário para novo ataque alterado |
| K09 | 2/4 · Ré4[♯](2) \| Ré4(1), Ré4(1) | Ré♯4, Ré4, Ré4 | Contraste sem ligadura |
| K10 | 2/4 · Sol3[♭](1), Sol3(1) ~ \| Sol3(2) | Sol♭3, Sol♭3 novo ataque, Sol♭3 continuação ligada | Ligadura desde nota com acidente herdado |

| Nível / ID | Objetivo | Evidência e novidade |
|---|---|---|
| 1 / T7.6.N1 | Determinar a altura efetiva antes e depois de uma barra, com acidente simples sem cancelamento | K1, K2, K3; estado por compasso |
| 2 / T7.6.N2 | Interpretar bequadro, troca de acidente e isolamento entre oitavas | K4, K5, K6; estado por posição, novo sinal substitui |
| 3 / T7.6.N3 | Identificar a altura sustentada pela ligadura através da barra e o próximo ataque independente | K7, K8, K9; reutiliza T6 sem confundir ataque e duração |

| Tipo | Jogo / opções | Estímulo e exemplo |
|---|---|---|
| K1 | Relâmpago / 4 | K01/K02: destacar uma nota após acidente ou barra; “Que nota soa aqui?” Fá♯ ou Fá natural, entre quatro nomes plausíveis; distinguir nome e altura. |
| K2 | Ache o erro / 4 | Quatro cartões de dois compassos completos, cada um com uma nota destacada e nome abaixo; só um nome não corresponde à altura efetiva. |
| K3 | Ache no instrumento / A | Tocar altura de nota destacada no compasso, sem repetir visualmente o sinal herdado. Ex.: segundo Fá de K01 → Fá♯4. |
| K4 | Relâmpago / 4 | K03/K04: destacar nota após ♮ ou troca, perguntar altura efetiva. Incluir natural após bequadro e alteração oposta; distratores não podem soar iguais sob o nome solicitado. |
| K5 | Ache o erro / 4 | K05/K06: comparar cartões com nomes das notas destacadas em oitavas diferentes; um cartão atribui o acidente à oitava errada. |
| K6 | Ache no instrumento / A | Tocar Fá5 natural ou Fá♯4 em K05, conforme indicação; a janela deve comportar ambas as oitavas e mostrar referência. |
| K7 | Relâmpago / 4 | K07–K10: destacar continuação ou novo ataque, perguntar “Que nota soa aqui?”. Na revisão B, restringir K7 aos casos com ligadura K07/K08/K10, alternar continuação e novo ataque entre formas; barra e cancelamento são recuperados por K1/K4/K5 nas outras receitas. |
| K8 | Ache o erro / 4 | Quatro cartões com ligadura/barra e altura destacada; só um confunde manutenção na ligadura com validade no novo ataque. Não mostrar ligação inválida como modelo correto. |
| K9 | Ache no instrumento / A | Destacar nota ligada ou novo ataque, tocar altura isolada como resposta de leitura, sem sugerir que a partitura deveria ter novo ataque na continuação. No retorno, tocar a passagem com ligadura real. |

**Retorno:** ✓ “Isso! O sustenido ainda vale neste compasso.” ✗ “A barra encerrou a alteração; agora soa Fá natural.” N2: “Esse Fá é de outra oitava.” N3: “A ligadura mantém a altura; a próxima nota sem sinal volta ao natural.” Quando o alvo for a nota ligada, não tocar nova nota como ataque na reprodução da passagem. O catálogo é base de geração, não enunciados fixos: transpor por escolha de novo nome-base dentro dos limites, trocar ♯/♭ quando apropriado, variar posição do alvo, clave e registro, sempre recalcular estado e manter compasso completo. Não usar alteração arbitrária de todos os sons sem reconstruir grafia. Pelo menos um item de persistência e outro de barra no N1; bequadro, substituição e oitava no N2; manutenção e novo ataque no N3. Exceção da ligadura é ampliação aprovada da estrutura, mas validar dificuldade com professores.

### T7.7 · Medindo distâncias entre notas alteradas

**Cartão:** “Leia o nome, encontre a altura e conte os passos.” Ex.: Dó♯–Ré = 1 ST; Fá♯–Sol♯ = 1 T; Mi–Fá♯ = 1 T. Enarmônicas não têm diferença de altura. Não apresentar classificação de intervalos maiores (T10).

| Nível / ID | Objetivo | Evidência e novidade |
|---|---|---|
| 1 / T7.7.N1 | Medir e construir T/ST entre notas naturais e alteradas com teclado visível | M1, M2, M3; aplica alterações à medida |
| 2 / T7.7.N2 | Classificar distâncias por nomes escritos ou pauta isolada, sem teclado visível, distinguindo mesma altura, ST, T e mais de T | M4, M5, M6; recupera modelo mental e inclui não exemplos |

| Tipo | Jogo / opções | Estímulo e exemplo |
|---|---|---|
| M1 | Relâmpago / 2 | Teclas destacadas e nomes apresentados: Dó♯–Ré, T/ST → ST. Alturas coincidem com grafia; pares de 1 ou 2 ST. |
| M2 | Ache no instrumento / A | Partida alterada marcada: “Um tom mais agudo a partir de Fá♯” → Sol♯/Lá♭ na altura correta. A grafia não é cobrada; a partida é inequívoca. |
| M3 | Relâmpago / 2 | Dois pares de teclas com nomes alterados, escolher aquele que atende à distância solicitada. Um ST e um T. |
| M4 | Relâmpago / 4 | Dois nomes com registro claro (par na mesma região, travessia indicada quando necessário) ou pauta de cartões independentes: Fá♯–Sol♭ → mesma altura; Dó–Mi → mais de um tom. Opções: Mesma altura · Semitom · Tom · Mais de um tom. |
| M5 | Ache o erro / 4 | Quatro cartões de pares escritos e classificação por tamanho. Três válidos, um inválido (ex.: Mi–Fá♯ marcado ST, correto T). |
| M6 | Relâmpago / 4 | “Qual par tem um semitom?” quatro pares, exatamente um da classe pedida. Ex.: Dó–Ré (T), Mi–Fá (ST), Sol♯–Lá♭ (0), Ré–Fá (3 ST). Variar a classe pedida. |

**Retorno:** ✓ “Isso! Mi até Fá♯ tem dois passos.” ✗ “Dó♯ e Ré♭ soam igual aqui; não há distância entre as alturas.” N2 sem teclado durante a questão, mostra teclado no retorno. Para texto sem pauta, escolher pares dentro da mesma oitava escrita quando inequívocos ou declarar a relação (ex.: Si imediatamente anterior ao Dó). Evitar “Dó–Dó” sem registro definido. Se a grafia cruzar oitava (Si♯4 e Dó5), o enunciado mostra pauta/referência de registro. Pauta em cartões separados quando acidentes independentes; se as duas notas compartilham compasso, declarar contexto e calcular efeito, mas a avaliação desta parte prioriza cartões independentes para não misturar o alvo. Nas formas de revisão, alternar M4 entre naturais (incluindo Mi–Fá ou Si–Dó) e alteradas, 0/1/2/>2 ST; uma amostra não exige todas as classes.

### T7.8 · Semitom cromático e diatônico

**Cartão:** “Os dois são semitons. Se o nome-base continua, é cromático. Se muda, é diatônico.” Comparar Dó–Dó♯ e Dó–Ré♭, com o mesmo som final; depois Mi–Fá (natural, diatônico). Não confundir nome-base com o nome completo da grafia.

| Exemplo (mesmo registro de relação) | Distância | Classificação |
|---|---|---|
| Dó4–Dó♯4 | 1 ST | Cromático |
| Sol♭4–Sol4 | 1 ST | Cromático |
| Dó4–Ré♭4 | 1 ST | Diatônico |
| Si4–Dó5 | 1 ST | Diatônico |
| Lá♯4–Si♭4 | 0 ST | Não é semitom; enarmonia (apenas contraste no cartão) |

| Nível / ID | Objetivo | Evidência e novidade |
|---|---|---|
| 1 / T7.8.N1 | Classificar pares que medem exatamente 1 ST pela relação de nomes-base, em texto e pauta | C1, C2, C3; grafia distinta de extensão sonora |

| Tipo | Jogo / opções | Estímulo e exemplo |
|---|---|---|
| C1 | Relâmpago / 2 | Nome ou pauta independente: Mi–Fá → diatônico; Lá–Lá♭ → cromático. |
| C2 | Relâmpago / 4 | “Qual destes semitons é cromático?” Quatro pares de 1 ST, exatamente um cromático, três diatônicos. Ex.: Dó–Dó♯; Mi–Fá; Sol–Lá♭; Si–Dó seguinte. Inverter a classe solicitada em outros itens. |
| C3 | Ache o erro / 4 | Quatro cartões de pares de 1 ST com classificação escrita, um errado. Ex.: Ré–Ré♯ identificado como diatônico. |

**Retorno:** ✓ “Isso! O nome-base é Ré nas duas: cromático.” ✗ “Mi e Fá têm nomes-base diferentes: diatônico.” Não sortear pares de 0 ou 2 ST nas questões desta parte; o não exemplo fica no cartão ou na T7.7. Em todos os itens, verificar a diferença sonora antes da classificação. Alternar direções, casos com alterações simples e naturais. Duas categorias em texto; não usar iniciais C/D isoladas para evitar confusão com cifras da T12. Não confundir com escala cromática, fora desta etapa.

### T7.9 · Ouça o tom e o semitom

**Cartão:** tocar um semitom, depois um tom da mesma partida, com teclado e rótulo; pedir que o aluno escute o tamanho do passo. Mostrar visual apenas no cartão e retorno. Antes do N2, apresentar amostra de cada categoria; antes do N3, demonstrar que a distância pode ser a mesma ao subir e descer. Não usar melodias reconhecíveis ou mnemônicos dependentes de repertório; gerar os pares.

![Esquema conceitual de botões de áudio e respostas sem teclado visível.](figuras/06-escuta.png)

| Nível / ID | Objetivo | Evidência e novidade |
|---|---|---|
| 1 / T7.9.N1 | Discriminar 1 e 2 ST comparando pares de mesma partida, com referência sonora e sem pista visual na resposta | L1, L2, L3; contraste fino |
| 2 / T7.9.N2 | Classificar e reconhecer T/ST em pares ascendentes sem teclado, com alturas iniciais variadas | L4, L5, L6; identificação sem referência visual, inclusive classificação de um único par |
| 3 / T7.9.N3 | Generalizar a percepção de T/ST a registros e direções diferentes, sem pistas visuais | L7, L8, L9; separa direção de distância |

| Tipo | Jogo / opções | Estímulo e exemplo |
|---|---|---|
| L1 | Ouça / 2 | Dois pares mesma partida, um de 1 e um de 2 ST; “Qual mudou menos/mais de altura?” Som 1/Som 2. Ex.: Dó4–Ré4 / Dó4–Dó♯4, menor = Som 2. |
| L2 | Ouça / 2 | Mesma comparação, nome da unidade no pedido: “Qual é o tom?” / “Qual é o semitom?”. Ex.: Fá4–Fá♯4 / Fá4–Sol4, tom = Som 2. |
| L3 | Ouça / 2 | Referência e duas alternativas com partida comum entre si, mas diferente da referência; escolher a dupla de mesma extensão. Variar direção só no N3, aqui todas ascendentes. |
| L4 | Ouça / 2 | Um par ascendente, “Tom ou semitom?” Ex.: Sol♯4–Lá4 → ST. Sem nomes ou teclado antes da resposta. |
| L5 | Ouça / 2 | “Qual som tem um tom/semitom?” Dois pares ascendentes com partidas diferentes (um de cada classe); exemplo Dó4–Ré♭4 / Fá4–Sol4, tom = Som 2. |
| L6 | Ouça / 2 | Referência ascendente e duas alternativas ascendentes com partidas diferentes; escolher extensão igual, não nota final igual. Ex.: Mi4–Fá4 ref.; Lá4–Si4 e Ré4–Mi♭4, resposta Som 2. |
| L7 | Ouça / 2 | Um par ascendente ou descendente, “Tom ou semitom?” Ex.: Sol4–Fá♯4 → ST; pelo menos um de cada direção no grupo. |
| L8 | Ouça / 2 | Dois pares com direções variadas e partidas diferentes, um ST, um T; pedir a classe. Ex.: Lá4–Sol4 (T) / Ré4–Mi♭4 (ST). Contrabalancear relação direção–classe. |
| L9 | Ouça / 2 | Referência e duas alternativas com direção que pode diferir; escolher mesma magnitude. Ex.: Mi4–Fá4, ref.; Sol4–Fá♯4 e Lá4–Sol4; resposta Som 1. |

**Retorno:** ✓ “Isso! Foi um semitom: um passo.” ✗ “Foi um tom: dois semitons. Ouça de novo.” Mostrar o caminho no teclado e tocar novamente após resposta, sem exigir a grafia das notas ou ouvido absoluto. Se o aluno erra reconhecimento independente mas acerta comparação, oferecer no retorno treino comparativo, sem reduzir critério de passagem. Duração, timbre, intensidade, silêncio e forma de áudio iguais por item; detalhamento na seção técnica. No N3, não associar “descendente” sistematicamente a ST ou T. L3/L6/L9 têm referência e dois áudios de comparação, com posições de resposta balanceadas; não fazer referência e gabarito idênticos em registro quando o objetivo é transferência. A identificação independente de um par (L4/L7) precisa ser registrada separadamente da comparação. Não classificar “acerta pelo ouvido” só pelo retorno sonoro de outros jogos. A dificuldade auditiva é hipótese a verificar no piloto.

### T7.10 · Caminho das notas

**Cartão N1:** “Comece nesta tecla. Cada seta diz quanto subir ou descer. A chegada vira a próxima partida.” Demonstrar duas passagens com teclado aceso, depois ocultar solução para itens. N2: “O caminho também pode mudar de direção; você pode voltar a uma tecla já tocada.” A variante não apresenta a fórmula da escala maior.

| Nível / ID | Objetivo | Evidência e novidade |
|---|---|---|
| 1 / T7.10.N1 | Construir três alturas sucessivas a partir de uma partida e dois deslocamentos na mesma direção | Q1, Q2, Q3; aplica cumulativamente o conhecimento |
| 2 / T7.10.N2 | Construir quatro alturas com três deslocamentos e mudança de direção, localizando um passo errado | Q4, Q5, Q6; retém partida intermediária e direção |

| Tipo | Jogo / opções | Estímulo e exemplo |
|---|---|---|
| Q1 | Caminho / A | Dó, T↑, ST↑ → Ré, Mi♭ (ou Ré♯ como nome de referência possível, não cobrado). Fá, ST↓, T↓ → Mi, Ré. |
| Q2 | Monte a sequência / A | Partida Ré, T↑, ST↑; cartões móveis Mi, Fá, Sol, uma casa por altura (dois móveis, um a mais). Solução Mi, Fá. Mostrar nome-base ou sinal caso haja grafias alternativas no pedido; banco inclui uma grafia por altura. |
| Q3 | Relâmpago / 4 | Caminho de três alturas, uma lacuna (não partida): “Dó → (T↑) → ? → (ST↑) → Mi♭. Qual nota falta?” Ré; opções Dó♯, Ré, Mi, Fá, sem outra equivalente. |
| Q4 | Caminho / A | Dó, T↑, ST↑, ST↓ → Ré, Mi♭, Ré (tecla repetida); Sol, T↓, ST↑, T↓ → Fá, Fá♯, Mi. |
| Q5 | Monte a sequência / A | Partida Mi, ST↑, T↑, ST↓ → Fá, Sol, Fá♯, cartões Fá, Sol, Fá♯, Lá (um a mais; alturas distintas). Se o objetivo for só altura, nenhum distrator enarmônico de um alvo. |
| Q6 | Ache o erro / 4 | Quatro cartões de caminhos de quatro notas, cada um com partida e setas; três corretos, um com um único passo errado. Ex.: Dó, T↑, ST↑, T↓ deveria terminar Dó♯/Ré♭; cartão termina Ré, diferença de ST em vez de T. |

**Catálogo de percursos originais:** entradas (p0 e passos) podem ser transpostas no teclado se todos os pontos couberem. Soluções de referência abaixo são alturas; usar oitavas internas e grafia de referência apenas no retorno.

| ID | Partida | Passos (ST inteiros) | Solução de referência | Uso |
|---|---|---|---|---|
| Q01 | Dó4 | +2,+1 | Dó4, Ré4, Mi♭4 | N1 |
| Q02 | Mi4 | +1,+2 | Mi4, Fá4, Sol4 | N1 |
| Q03 | Sol4 | +2,+2 | Sol4, Lá4, Si4 | N1 |
| Q04 | Ré4 | +1,+1 | Ré4, Mi♭4, Mi4 | N1 |
| Q05 | Fá4 | -1,-2 | Fá4, Mi4, Ré4 | N1 |
| Q06 | Si4 | -2,-1 | Si4, Lá4, Lá♭4 | N1 |
| Q07 | Sol4 | -2,-2 | Sol4, Fá4, Mi♭4 | N1 |
| Q08 | Mi♭4 | -1,-1 | Mi♭4, Ré4, Ré♭4 | N1 |
| Q09 | Dó4 | +2,+1,-1 | Dó4, Ré4, Mi♭4, Ré4 | N2; repetição |
| Q10 | Sol4 | -2,+1,-2 | Sol4, Fá4, Fá♯4, Mi4 | N2 |
| Q11 | Mi4 | +1,+2,-1 | Mi4, Fá4, Sol4, Fá♯4 | N2 |
| Q12 | Si4 | +1,-2,-1 | Si4, Dó5, Si♭4, Lá4 | N2; cruzamento |
| Q13 | Fá4 | -1,+2,+1 | Fá4, Mi4, Fá♯4, Sol4 | N2 |
| Q14 | Lá4 | -2,-1,+2 | Lá4, Sol4, Fá♯4, Lá♭4 | N2 |
| Q15 | Ré4 | +1,-2,+2 | Ré4, Mi♭4, Ré♭4, Mi♭4 | N2; repetição |
| Q16 | Dó5 | -1,+2,-1 | Dó5, Si4, Dó♯5, Dó5 | N2; repetição |

**Retorno:** ✓ “Isso! Cada chegada virou a próxima partida.” ✗ “Do Ré para Mi♭ é um semitom; aqui você deu dois passos.” ~ mostrar primeiro erro e quais passos relativos foram acertados. Na Q6, a alteração do cartão errado deve modificar apenas um passo relativo (por exemplo, último destino); se modificar nota intermediária, validar que não criou duas falhas quando a instrução exige uma. A sequência toda toca no retorno com destaque de cada casa. N1 amostra subida e descida; N2 inclui pelo menos um percurso com retorno a altura anterior em Q4 e mudança de direção em todos os itens. Q5 exclui repetições. Usar caminhos diferentes nos quatro itens Q1/Q4; reservar outros para Q2/Q3/Q5/Q6, sem repetir pedido idêntico na mesma rodada.

### T7.11 · Revisão

**Cartão:** “Agora leia, encontre, escreva e escute as distâncias entre as notas.” Não mostrar gabaritos nem introduzir conceitos novos.

| Nível / ID | Objetivo | Evidência |
|---|---|---|
| 1 / T7.11.N1 | Consolidar os conhecimentos das dez partes anteriores em novos itens equivalentes | Receita N1; origem explícita |
| 2 / T7.11.N2 | Aplicar conhecimentos em estímulos inéditos das dez partes anteriores, incluindo escrita independente, escuta e construção | Receitas A/B/C; origem explícita |

| Origem | N1 | A | B | C |
|---|---|---|---|---|
| T7.1 | D1 (T7.1.N1) | D1 (T7.1.N1) | D1 (T7.1.N1) | D1 (T7.1.N1) |
| T7.2 | T4 (T7.2.N2) | T1 (T7.2.N1) | T4 (T7.2.N2) | T3 (T7.2.N1) |
| T7.3 | A2 (T7.3.N1) | A1 (T7.3.N1) | A5 (T7.3.N2) | A1 (T7.3.N1) |
| T7.4 | E1 (T7.4.N1) | E4 (T7.4.N2) | E2 (T7.4.N1) | E5 (T7.4.N2) |
| T7.5 | P1 (T7.5.N1) | P4 (T7.5.N3) | P4 (T7.5.N3) | P2 (T7.5.N2) |
| T7.6 | K1 (T7.6.N1) | K4 (T7.6.N2) | K7 (T7.6.N3) | K5 (T7.6.N2) |
| T7.7 | M4 (T7.7.N2) | M5 (T7.7.N2) | M4 (T7.7.N2) | M6 (T7.7.N2) |
| T7.8 | C1 (T7.8.N1) | C2 (T7.8.N1) | C1 (T7.8.N1) | C3 (T7.8.N1) |
| T7.9 | L4 (T7.9.N2) | L7 (T7.9.N3) | L8 (T7.9.N3) | L9 (T7.9.N3) |
| T7.10 | Q1 (T7.10.N1) | Q4 (T7.10.N2) | Q4 (T7.10.N2) | Q5 (T7.10.N2) |

Cada célula é um item, não dez itens da receita de origem. Preservar alcance, gabarito, modalidade e condições essenciais locais; cotas internas de origem não se transplantam literalmente. D1 e L4/L7/L8/L9 são escuta efetiva. Registrar objetivo do nível, objetivo de origem, versão e competência realmente exigida. Dez famílias distintas: exceção local T7-R07, somente revisão. Ordem das questões variada; ordem das receitas N1, depois A→B→C (D11) ou A→B (piloto). Falha repete a mesma receita com novos estímulos; boa avança, sem apagar aprovações anteriores. Invalidação sem substituto ou interrupção não avança. D17 acumulativa.

| Receita | Condições locais |
|---|---|
| N1 | T4 partida/destino visíveis; P1 sol; K1 persistência ou barra; L4 ascendente independente; Q1 duas passagens na mesma direção. |
| A | E4 branca, incluindo Si♯/Dó♭ em formas alternadas; P4 sol, registro inequívoco e sinal explícito; K4 cancelamento/substituição; L7 classificação independente; Q4 com reversão. |
| B | E2 três correspondências bijetivas; P4 fá; K7 continuação ligada ou novo ataque (alternar entre formas, explicitar ligadura); L8 contrabalancear classe e direção; Q4 com retorno a altura anterior. |
| C | E5 brancas, três casos distintos; P2 fá com altura exata; K5 oitava; L9 comparação com referência e direção variada; Q5 sem alturas repetidas. |

Alternar T/ST, sinais, direções, registros, enarmonia e subtipos entre formas sem alterar a semântica. A e B não são permutáveis: sol/fá independentes e ligadura em B são condições intencionais. Um item por parte garante amostragem, não comprova cobertura de todos os microcasos nem CP. Aritades (binárias/4 opções/ações): N1 3/4/3; A 4/4/2; B 3/2/5; C 4/3/3. Aplicar piso/teto por aridade, excedentes rotativos e ordem semântica. Não inventar distrator para balancear. Nenhum jogo longo excede sua cota local. Se impossível, regenerar ou registrar rodada inconclusiva.

**Retorno:** explicação da relação musical de origem. Após dificuldade, oferecer 1–3 itens guiados e novo item/rodada independente conforme situação. Não inferir domínio por aprovação.

## Antes de começar a etapa

| Conhecimento anterior | Uso concreto na T7 | Recuperação sem refazer etapa |
|---|---|---|
| T1: altura, agudo/grave, direção, discriminação de propriedades | Comparar tamanho do deslocamento sem confundir intensidade | T7.1, cartão com dois pares e timbre igual |
| T2: grupos de pretas, Dó, nomes naturais, repetição de oitava | Contar teclas vizinhas, nomear pretas, interpretar registro | T7.2, localizar Mi–Fá e Si–Dó; INC-01 tratada na especificação T2 v2.0; não alterar versões ativas |
| T3: pauta e clave de sol | Ler nome-base e altura natural antes do acidente | T7.5 N1, retomar posição de Lá |
| T4: clave de fá, linhas suplementares, escrita, teclado ↔ pauta | Ler e escrever nas duas claves e distinguir oitavas | T7.5 N2/N3, retomar Dó central e seletor |
| T5: figuras, pulso, dobro/metade | Distinguir tempo de tom; usar semínima/mínima em trechos | T7.6; sem soma nova |
| T6: barras, fórmula, ligadura de prolongamento | Entender duração do efeito do acidente e exceção da ligadura | T7.6 N1/N3; cartão com dois compassos |

Pré-requisito operacional: conclusão T6 ou liberação manual. Se a criança não lembra da pauta ou do teclado, oferecer treino livre específico da T2/T3/T4, sem rodada obrigatória adicional. T6 é conteúdo concluído em elaboração, não pressupõe validação ou implementação. D03 resolvida: hastes na T5.2 N3; T4.8 v2.0 desenvolve escuta em duas claves. Recuperar essas habilidades sem novo bloqueio; não avaliar hastes na T7.

Vocabulário distribuído: distância de altura; tom; semitom (meio tom); sinal de alteração/acidente; nota natural/alterada; sustenido; bemol; bequadro; enarmonia; cromático; diatônico. Termos técnicos introduzidos gradualmente, nunca lista longa na abertura. “Mais agudo” e “mais grave”, não “alto/baixo” para altura. “Acidente ocorrente” pode aparecer em cartão de T7.6 ao lado de “sinal escrito junto da nota”; não exigir rótulo de classificação (fixo, precaução) antes da T9.

## O que precisa existir no código

Especificação pedagógica e técnica para futura implementação; nenhum código-fonte de aplicativo entregue.

| Reaproveitar | Acrescentar ou verificar |
|---|---|
| Teclado T2/T3/T4 e `find` | Habilitar pretas em T7, distinguir altura real de grafia, registro, seleção acessível e janela de partida/destino; não mudar comportamento da T2 automaticamente |
| Relâmpago | Nome completo e sinais, pares de notas, 2–4 opções, cartões de pauta independentes, estados de acidente no compasso |
| `listen` | Dois sons por par; comparação A/B; referência + alternativas; repetição sem limite; retorno audiovisual; registro separado de reconhecimento e comparação |
| `pairs`, `spot` | Bijeção por altura; erro por grafia/altura efetiva conforme enunciado; gabarito único |
| `place` | Seletor de sinais com estado próprio, posição/registro e contexto fixo de bequadro; resposta parcial segundo critérios |
| `sequence` | Cartões para alturas em percurso; um a mais, sem duplicatas semânticas; posição inicial bloqueada |
| `find` variante `pitch_path` | Seleção de sequência com repetição possível, Apagar, Pronto, estado de partida/chegada e correção de passos |
| Renderizador da T4 e T6 | Sinais musicais antes da cabeça, alinhamento, linhas suplementares, fórmula, barras, ligadura; distinguir gráfico de altura de partitura |

### Modelo musical interno (proposta de dados, não API existente)

Separar três dimensões: `nomeBase` (Dó...Si), `oitavaEscrita` (inteiro), `alteracaoEfetiva` (-1/0/+1). Guardar também `sinalImpresso` (ausente, ♭, ♮, ♯) e `ligadaDaAnterior` (booleano) para leitura contextual. Um identificador de altura sonora inteira, por exemplo MIDI, é calculado, nunca substitui grafia. Base de classes naturais em semitons a partir de Dó: [0,2,4,5,7,9,11]. Convenção MIDI Dó4 = 60; p = 12 × (oitavaEscrita + 1) + classeNatural + alteracaoEfetiva. Assim Si♯4 = Dó5 = 72; Dó♭4 = Si3 = 59. Não normalizar a grafia ao mudar a oitava da altura. Nomes visíveis sempre em português. Distância = valor absoluto de p2 − p1, direção pelo sinal da diferença; 0, 1, 2, >2 conforme T7.7. Para escrita, comparar campos de grafia, não somente MIDI.

**Estado por compasso:** iniciar mapa vazio (sem armadura). Chave por pauta, nome-base e oitava escrita; uma voz. Em nota atacada, sinal explícito altera o mapa (♮ grava 0); se ausente, usar mapa ou 0. Na barra, zerar mapa. Na nota de continuação ligada, manter altura da anterior e grafia-base; não atualizar automaticamente o estado do compasso com alteração herdada; restringir exercícios a continuação sem novo sinal e mesma grafia-base. Se houver um sinal explícito redundante nessa continuação, fica fora do banco desta fase. Ao terminar ligadura, novos ataques consultam mapa local. Duração não se confunde com número de ataques. Excluir ligação impossível, acidente em outra voz, grafia dupla, acidente fixo e alturas fora de faixa. Em cartão independente, cada nota começa com mapa vazio; se o item só representa símbolo, não inferir contexto que não foi mostrado.

**Classificador:** enarmônicas se p igual e grafias diferentes (considerar nome-base, oitava escrita, alteração efetiva; ♮ e ausência de sinal isolado representam a mesma grafia natural em termos de altura/nome, não par enarmônico). Semitom cromático/diatônico só se |p2 − p1| = 1; mesmo nome-base = cromático, diferente = diatônico. Proibir classificação de Dó♯–Ré♭ como semitom. Não confundir semitom com contagem de graus (T10).

### Som e estímulos auditivos

- Reutilizar piano da T2 (Salamander conforme ficha); verificar amostras das 12 classes e intervalo físico Dó2–Dó6. O acervo de sons e a qualidade real não foram auditados nesta entrega. Para escuta inicial, partidas na região Dó4–Si4, excluindo destino fora da faixa; no N3, ampliar para Sol3–Dó5 como partidas, destinos dentro de Fá3–Ré5. Em T7.1 usar partida e destino em faixa confortável, sem exigir absoluto. No teste, conferir diferença de intensidade percebida por amostra e evitar pistas de timbre nas pretas vs brancas.
- Valores iniciais para protótipo: cada nota 550 ms, silêncio entre 180 ms, intervalo entre pares 450 ms; pares têm dois ataques, não glissando. Volume de reprodução equivalente por pergunta, sem mudança de duração ou timbre que sinalize a classe. Não apresentar a mesma altura de início sempre para tom e outra para semitom; distribuir partida, destino, direção e classe de forma contrabalanceada. L1/L2 usam partida comum; L3 alternativas de mesma partida entre si, distinta da referência; L4–L9 variam partidas conforme nível. Em L6/L9, não dar a alternativa correta pela igualdade literal de primeira/última altura (preferir três partidas distintas), e evitar que um único áudio seja repetição idêntica da referência. No N3, balancear direção × classe ao longo da rodada e tentativas. A sequência de retorno deve corresponder ao gabarito efetivo, inclusive enarmonia e ligadura.
- Antes da primeira escuta, teste de áudio da T1. Botão ouvir novamente sempre; sem limite, sem penalização e sem cronômetro. Desabilitar resposta antes da primeira reprodução necessária; não exigir ouvi-la completa novamente em caso de replay. Se o som falha, questão inválida, substituir sem punir. Parar áudio ao avançar ou trocar de item. Em itens de comparação, controles individualmente acionáveis. L1–L9 não exibem teclado, nomes ou animação sincronizada antes da resposta; D2 tem desenho estático como opção, não animação que revele gabarito. Não avaliar canto, execução no tempo ou uso de microfone.

### Sorteio e correção

Gerar primeiro objetivo, tipo e gabarito, depois contexto e distratores. Verificar restrições de representação, janela, registro, sinal, altura, quantidade de opções e distribuição de respostas. Não exibir duas opções semanticamente válidas. Em nomes escritos, um bemol correto e um sustenido enarmônico são distratores válidos **apenas** com a condição de grafia expressa. Em perguntas de som, nunca usar enarmônico como alternativa errada nem oferecer dois nomes de mesma altura como opções concorrentes; em K1–K9, se o alvo for nome/grafia, explicitar essa condição. Em Ache o erro, construir três modelos corretos e um erro controlado, validar de novo antes de exibir. Pares: conferir unicidade da associação. Caminho: simular todas as somas, garantir teclado contém partida e percurso, manter repetição permitida. Monte a sequência: enumerar permutações dos cartões móveis, verificar uma ou mais soluções válidas conforme condições, evitar equivalentes ambíguos e aceitar todas as válidas. Em M4 e C1, controlar distribuição dos alvos conforme conjunto de opções; não ordenar ao acaso se a ordem é semântica. C2 e C3 só aceitam pares de 1 ST. K1–K9 validam soma por compasso e regra de ligadura, além de alturas. Se uma questão não tiver gabarito único para seleção, regenerar sem contar como tentativa.

Limites: 10 itens, três ou quatro tipos nos níveis regulares (10 na revisão, exceção T7-R07), max. 3 consecutivos, zero Sim/Não nesta ficha. Limites por jogo longo e posição de gabarito conforme receitas; registrar resultados de validação. Nomes das teclas não aparecem quando revelam resposta. Ajuda neutra/replay não invalidam; ajuda reveladora transforma o item em guiado, exigindo substituição equivalente independente com mesma origem, família e condição; sem substituto rodada inconclusiva. Interrupção/falha não é erro musical. A partir de T7.5, pauta e teclado devem usar a mesma referência interna de oitava. Em Q4, o aluno pode tocar uma nota já selecionada anteriormente; em Q5, os cartões não repetem nome conforme T4. Proibir perguntas dependentes de cor, posição de botão constante, ou áudio de retorno que comece antes de responder.

### Avaliação, transferência e retenção

Ver [objetivos e evidências](OBJETIVOS-DE-APRENDIZAGEM.md) e [matriz vigente v0.12](../../metodologia/MATRIZ-COMPETENCIAS-T1-T11-v0.12.md). Registrar etapa/versão, nível, objetivo do nível e de origem, família/subtipo, competência primária/complementares realmente exigidas, dimensões, modalidade, alcance, gabarito, resposta, componentes, ✓/~ /✗, ajuda, validade, momento/intervalo real, replay, exposição intermediária, tempo ativo, interrupção e liberação. Um item = uma evidência no total; componentes não aumentam denominador. Não inferir áudio de resposta visual ou domínio por passagem/liberação. L4/L7 classificação independente; D1/L1/L2/L5/L8 contraste; L3/L6/L9 correspondência com referência; D2 som→representação; D3 visual. C08/C09 exigem leitura/escrita efetiva; C14 só quando limite do compasso realmente exigido.

CP experimental (D16): ≥10 itens independentes válidos, ≥2 momentos predefinidos, ≥5 em cada, ≥80% ✓ em cada e cobertura essencial correta; incluir erros e ~ válidos, sem selecionar retrospectivamente melhores rodadas. A amostra pode exceder 10. CP auditivo de C17.d exige amostra própria com áudio, não compensada por acertos visuais. Registrar amostra insuficiente, lacuna de cobertura, condição não avaliada e liberação separadas; nenhum bloqueio novo.

D05/D18: dia 0 consolidação, 1/3/7/14 recuperação opcional de 1–3 itens sem dívida ou punição, antes da T8 recuperar distância e grafia. Dia 30 apenas investigação opcional conforme protocolo aprovado, sem estender automaticamente o subconjunto a C17–C19. Primeira resposta independente antes de ensino corretivo; registrar intervalos e exposições. Transferência próxima = exemplo inédito equivalente; entre representações/contextos já ensinados = bloco distinto; aplicação musical opcional = laboratório. Novos timbres somente investigação separada. Não inferir retenção de item imediato.

Feedback completo permanece: resultado + relação musical relevante + próxima ação quando útil, som e contraste conforme regra local, interromper ao avançar. Não estender automaticamente o experimento enxuto T5/T6. Medir tempo de áudio, ajuda, fadiga e interrupções; velocidade não pontua. Pausa/retomada é investigação, não autorização técnica. Ver plano V1–V5.

### Critérios de aceite antes da implementação/liberação

1. Conferência de somas de níveis/rodadas, receitas e YAML; validação de famílias, gabaritos e restrições de sorteio.
2. Renderizar casos de acidente na mesma linha/espaço, Si♯/Dó♭ com cruzamento de oitava, bequadro explícito, notas em claves de sol e fá, barras e ligaduras. Conferir pauta com professor, inclusive ausência de sinal no novo ataque após ligadura.
3. Testar todas as teclas brancas/pretas, seleção por toque em celular vertical, área acessível, janela com partida e destino, ausência de pistas no sorteio e caminhos repetidos. Confirmar alturas da amostra sonora e sincronismo do retorno.
4. Pilotar T7.1/T7.9 com crianças de 8–11 anos de diferentes experiências, medir erros de reconhecimento vs comparação, fadiga e replay, sem inferir falha de aluno se estímulo for ambíguo. Observar compreensão do bequadro, grafia, efeito na barra e mudança de direção; ajustar pontualmente antes de reduzir conteúdo.
5. Aplicar D17 acumulativa e contrato Pares 3/1/0; validar parciais de escrita e percurso. Nenhum ajuste muda automaticamente T1–T6. Não houve auditoria técnica de aplicativo nem execução de teste com alunos nesta ficha.

## Configuração estruturada

A fonte oficial dos dados estruturados é [CONFIGURACAO.yaml](CONFIGURACAO.yaml), versionada com receitas T7-R07, D17, balanceamento e piloto T7-R06. Esta ficha é a fonte normativa das regras pedagógicas, enunciados e gabaritos. Campos novos descrevem requisitos, não uma API implementada. `pitch_path` é variante de `find`. Para a cota de jogo longo em T7.5 N3, o jogo principal do nível é `place`, como indicado no resumo; o campo `game` da parte é `lightning` (N1–N2). A implementação deverá considerar essa distinção por nível.

## Fundamentação bibliográfica e decisões metodológicas

### Referências efetivamente consultadas

Foram examinadas diretamente as páginas digitalizadas na etapa de fundamentação anterior à aprovação. As digitalizações não têm texto pesquisável, mas foi possível ler os trechos relevantes visualmente, incluindo diagramas e partituras. O mapa funcionou como índice; não foi tomado como evidência do conteúdo. Os exemplos, textos infantis, cartões, catálogos, diagramas e receitas desta ficha são criações próprias do Clube, não reprodução de livros. Páginas abaixo distinguem números impressos dos do PDF (1-based).

| Sigla | Obra e localização | Contribuição verificada | Aplicação T7 |
|---|---|---|---|
| OL-C | Osvaldo Lacerda, *Compêndio de Teoria Elementar da Música*, 3ª ed., cap. XVII, itens 88–90, p. 53–54; XVIII, 91–94, p. 55–58; XIX, 95–96, p. 59 (PDF 30–33). | Noção de intervalo antes das unidades, referência no teclado, sinais e validade por compasso/oitava, exceção da ligadura, enarmonia, cromático/diatônico. | T7.1–T7.8, em especial acidentes no compasso. |
| OL-E | Osvaldo Lacerda, *Exercícios de Teoria Elementar da Música*, caps. XVII–XIX, itens 88–96 (PDF 70–75). | Identificar distâncias, escrever, alterar, associar enarmonia, distinguir tipos de semitom. | T7.2–T7.8; transformar em famílias digitais originais de reconhecimento e produção. |
| BM | Bohumil Med, *Teoria da Música*, 4ª ed., cap. V, p. 30–38 (PDF 16–20); XIV, p. 82–83 (PDF 42). | Delimita sistema temperado; mostra escrita dos acidentes, natural/diatônico/cromático, acidentes ocorrentes e ligadura, enarmônicas também em brancas. | Precisão das convenções, T7.2–T7.8. Não incluir comas nem enarmonia de intervalos inteiros. |
| MR | Marisa Ramires Rosa de Lima e Sérgio Luiz Ferreira de Figueiredo, *Exercícios de Teoria Musical: uma abordagem prática*, 6ª ed., p. 67–75 (PDF 69–77), em particular p. 72–73. | Distâncias no teclado e violão, sinais, semitom cromático/diatônico, tocar/cantar e reconhecer auditivamente, criar sequências de tons/semitons e enarmonizar. | T7.2–T7.4, T7.8–T7.10; escuta e criação melódica adaptadas à primeira versão. |
| AC | Almir Chediak, *Harmonia e Improvisação*, v. I, seções XIX–XXI, p. 57–61 (PDF 59–63). | Tom/semitom, diagramas de teclado e braço, acidentes, enarmonia, naturais e alteradas nas duas claves. | T7.2–T7.5, integração instrumento/pauta. |
| IG | Ian Guest, *Harmonia: método prático*, v. I, 1ª parte A, itens 1–3, p. 13–17 (PDF 10–14). | Notas e alterações antes de tom/semitom; importância da visualização mental do teclado para escalas, intervalos e acordes; quatro exceções de teclas brancas, violão como referência adicional. | T7.2–T7.5, T7.7 e T7.10; modelo mental e continuidade com T8. |

Correção do índice: no arquivo MR, p. impressa 67 é PDF 69 (não 71), p. 74 é PDF 76. OL-C inclui itens 88–90 e 96 além dos acidentes 91–95 destacados no mapa. AC p. 61 complementa a correspondência teclado/pauta; BM p. 38 complementa a exceção da ligadura. O [mapa bibliográfico](../../referencias/2c-mapa-dos-livros.md) recebe a correção de localização na proposta de encerramento; as demais etapas permanecem sem alteração de conteúdo. Não foi necessário consultar obras avançadas de harmonia/modalismo para conteúdo elementar. A consulta bibliográfica musical anterior é preservada. D18 complementa o desenho instrucional (ver FUNDAMENTACAO.md); não comprova eficácia do Clube.

### Convergências, divergências e complementaridades

| Dimensão | Lacerda (C/E) | Med | Ramires/Figueiredo | Chediak | Guest |
|---|---|---|---|---|---|
| Ordem | Noção de intervalo → distâncias → sinais → enarmonia/tipos | Distâncias e sistemas → sinais → tipos; enarmonia em capítulo posterior | Distâncias → acidentes → tipos → prática auditiva → enarmonia | Distâncias → acidentes/enarmonia → pauta | Teclado/pauta e sinais → distâncias |
| Instrumento | Piano | Piano | Teclado e cordas com trastes | Piano e violão | Teclado e violão |
| Grafia e efeito no compasso | Explícitos | Aprofundados | Sinais e exercícios | Sinais e diagramas | Sinais e exceções |
| Percepção/aplicação | Exercícios de escrita e identificação | Exemplos e exercícios teóricos | Sugestões específicas de escuta, canto, criação | Aplicação instrumental | Visualização mental para estrutura musical |

Convergência: todos tratam distâncias e alterações como base da compreensão musical; o teclado oferece representação concreta. Divergência de ordem: Guest inicia com nomes e sinais antes de formalizar a distância, enquanto os demais apresentam a distância primeiro. Divergência de aprofundamento não é necessariamente contradição teórica: Med contextualiza temperamento e Lacerda ressalva intervalos menores em outras tradições; o app delimita o sistema temperado, sem pretender uma definição universal de menor intervalo. Complementaridade: Lacerda oferece a espinha conceitual e tarefas de produção; Med precisão notacional; Ramires/Figueiredo escuta e sequências; Chediak integração pauta/instrumento; Guest representação mental. Não se atribui a nenhum autor validação das mecânicas ou dos critérios digitais aqui propostos.

### Base fundamental própria do Clube (aplicação do referencial metodológico)

A proposta não é uma redução linear de um livro em perguntas. É uma organização por habilidades, dependências, evidências e aplicação musical, conforme referencial v3.1, integrado na v3.2. O aluno precisa experimentar antes de receber nomenclatura quando isso for útil; compreender o fenômeno; reconhecer exemplos e não exemplos; relacionar representações; produzir uma resposta; consolidar e transferir. Não é exigência de seis níveis por tópico; cada acréscimo de nível traz uma dificuldade identificável. O ciclo é um critério de design a validar, não uma teoria de eficácia já comprovada.

| Movimento | Na T7 | Evidência concreta |
|---|---|---|
| Experimentar | T7.1 e cartões auditivos T7.2 | Comparar tamanho do deslocamento sem depender do nome |
| Compreender | T7.2–T7.4 | Contar passos, aplicar sinais, cancelar, reconhecer nome ≠ altura |
| Reconhecer | T7.2–T7.8 | Classificar e localizar alvos e erros plausíveis |
| Relacionar | T7.4–T7.7 | Teclado ↔ nome ↔ pauta ↔ altura efetiva em contexto |
| Aplicar | T7.5 N3, T7.6, T7.10 | Escrever, interpretar acidente contextual e construir percurso |
| Consolidar | T7.9 e T7.11; retomada nas etapas seguintes | Reconhecimento auditivo independente e transferência em situações novas |

**Por que a sequência aprovada:** T7.1 separa direção e magnitude antes da nomenclatura; T7.2 dá unidade à distância antes de atribuir significado aos sinais; T7.3 introduz alteração e cancelamento antes de enarmonia; T7.4 inclui brancas para prevenir falsa regra; T7.5 transfere a escrita e T7.6 usa conhecimento de barra/ligadura da T6; T7.7 reúne medidas e alterações; T7.8 distingue grafia de altura após aprender enarmonia (ordem diferente de Med e MR); T7.9 passa de contraste a reconhecimento independente, sem deixar escuta só para o fim (T7.1 já a usa); T7.10 prepara escalas com percursos curtos; T7.11 recupera os alvos. Essa ordem é uma escolha própria, apoiada na teoria e no contexto do aluno, não cópia da ordem bibliográfica.

**Decisões aprovadas nesta conversa:** 11 partes/23 níveis/35 rodadas, enarmonia nas teclas brancas, acidentes no compasso incluindo ligadura, cromático/diatônico em um nível, adaptar Ponha na pauta e incluir Caminho das notas. Aprovação da estrutura não é aprovação automática de cada pormenor de implementação ou da eficácia. Escolhas de elaboração a validar: faixas de áudio, tempos de reprodução, limite 2/4 e 4/4 nos exemplos, política de parcial em escrita/Pares/percursos, regras de registro e janelas de teclado, parâmetros de elaboração anteriores; receitas finais atualizadas por T7-R07, duas questões auditivas por rodada de revisão. Preservar D01/D02/D04/D09–D15; D03/D17 resolvidas, D05/D16 experimentais, D18 concluída documentalmente e D19 aberta por etapa. Não antecipar aprovação dos limites de T8–T12.

**Alternativas rejeitadas nesta proposta:** estrutura reduzida (somente nomes das pretas e distância) pouparia rodadas mas deixaria lacunas de escrita, acidente contextual e transferência; estrutura tradicional ampliada com dobrados, armaduras e sistemas de afinação aumentaria carga sem necessidade imediata. Preferimos a intermediária, sem meta artificial de quantidade. Comparação auditiva precede reconhecimento independente porque contraste fino pode ser difícil; a sequência é hipótese a testar. Não exigir que o aluno nomeie enarmonia pelo ouvido ou demonstre ouvido absoluto. Caminho das notas usa construção para avaliar cumulatividade, não para acrescentar um jogo por novidade superficial.

**Fontes internas complementares:** `2a-contexto.md`, `2b-plano-T6-a-T12.md`, `2c-mapa-dos-livros.md`, `2d-fase-1-plano-original.md`, `T1-o-som.md` a `T6-compasso-simples.md`, `CONFERENCIA-T6.md`, `METODOLOGIA-CLUBE-DA-HARMONIA.md`, `REGISTRO-DE-DECISOES.md`. As etapas anteriores foram consultadas na fundamentação aprovada. Nenhum original foi alterado. A correção de inconsistências anteriores permanece na fila de manutenção; não reiniciar a trilha. Não foi usado conteúdo do Musicca nem copiado material didático protegido. Os seis diagramas PNG são originais, explicativos e conceituais; validar notação final com renderizador do app. As imagens usam exemplos de Dó a Dó apenas em cartões estáticos, não revogam a regra de sorteio de teclado. O diagrama 02 resume equivalências de altura; para Si♯ e Dó♭, explicitar no cartão interativo o Dó imediatamente mais agudo e o Si imediatamente mais grave. O diagrama 05 ilustra a mecânica (três passos ascendentes), não um item avaliado de N2, que exige mudança de direção.

## A confirmar com o César e o Renan

- [ ] A progressão auditiva T7.1 → T7.9 (contraste amplo, T/ST com referência, reconhecimento independente e direção variada) funciona em 8–11 anos? Os pares e comparações de referência cabem confortavelmente nas sessões? Avaliar sem pistas visuais e separar comparação de classificação.
- [ ] Os quatro casos Mi♯, Fá♭, Si♯ e Dó♭ e o semitom cromático/diatônico devem continuar avaliados como proposto? A criança distingue altura e nome sem confundir enarmonia com semitom? Se houver dificuldade, ajustar cartões/ordem primeiro.
- [ ] A convenção dos acidentes no compasso e sua exceção com ligadura está clara e correta na notação e no áudio? Validar exemplos K01–K10 e se a faixa de oitavas é confortável.
- [ ] O seletor de acidente no Ponha na pauta e os caminhos com mudança de direção são fáceis de manipular, incluindo pretas, teclado rolável e repetição de tecla? Validar regras de quase certo, também nos Pares (INC-08) e verificar aderência técnica à D17 acumulativa.
- [ ] O desempenho por objetivo e a revisão A/B/C fornecem evidência suficiente sem fadiga excessiva? Medir duração e dificuldades nos pilotos, sem reduzir conteúdo apenas para igualar número de rodadas anteriores.


## Compatibilização documental pós-PR #29

A fonte oficial dos dados estruturados é CONFIGURACAO.yaml, em formato anterior ao esquema clube-trilha/1. A expressão fonte canônica anteriormente usada não significa adoção desse esquema. [Mapa condicional de evidências](EVIDENCIAS-POR-FAMILIA.md): alvo do objetivo não equivale a evidência por item; modalidade depende da informação necessária antes da resposta. Nenhuma alteração de receitas ou progressão.

## Consolidação pedagógica 21/12/2026 — complementos normativos

[Cartões por objetivo](CARTOES-PEDAGOGICOS.md), [auditoria](AUDITORIA.md) e [validação](VALIDACAO-PEDAGOGICA.md) complementam esta ficha. Preservar todas as famílias, receitas, gabaritos e limites anteriores. Dificuldade decorre das operações ensinadas, não da idade.

| Estatuto | Conteúdo |
|---|---|
| Formal e avaliável | Altura relativa, magnitude, direção quando pedida, 1 ST/1 T, teclas consecutivas incluindo brancas e pretas, Mi–Fá e Si–Dó, ♯/♭/♮, enarmonia simples (brancas e pretas), leitura e escrita nas duas claves, acidentes ocorrentes e ligadura, contagem de passos, cromático/diatônico, escuta T/ST, percursos de dois/três passos. |
| Introdução sem nova cobrança | 12 classes sonoras por oitava, distância gráfica versus sonora, intervalo como distância sem número/qualidade, tom como medida distinta de tonalidade, precaução apenas explicativa, relação dos passos com escalas futuras. |
| Laboratório | Explorar semitons consecutivos, motivos, alternância de direção, grafias da mesma altura, teclado/pauta/som. Não exigir nome ou fórmula da escala cromática. |
| Posterior | Escalas completas T8/T11, armadura T9, número/qualidade/inversão de intervalos T10, acordes/cifras T12. Ciclo de quintas não é requisito da T9 vigente. Duplos acidentes, microtons e outros sistemas de afinação fora do banco, não impossibilidades musicais. |

Nota escrita contém nome-base e registro; tecla e som representam altura, não grafia. 12-TET é o contexto do teclado, não afirmação sobre menor distância audível em qualquer sistema. Uma oitava tem 12 passos e 12 classes, repetição na 13ª tecla contando extremidades. Um tom são duas transições, não duas teclas intermediárias. Dó–Ré, Dó♯–Ré♯ e Mi♭–Fá exemplificam combinações de cores diversas. Dó♯4 e Ré♭4 soam iguais mas ocupam posições gráficas diferentes; Dó4 e Dó♯4 têm mesma posição-base e alturas distintas. Mi♯4–Fá♭4 tem grafia ascendente e movimento sonoro descendente de 1 ST, exemplo guiado de distância em T7.7, sem taxonomia intervalar. T7.8 pressupõe exatamente 1 ST e compara nome-base: Dó–Dó♯ cromático, Dó–Ré♭ diatônico. Não medir extensão em pixels ou espaços de pauta. [Diagrama](figuras/07-altura-grafia.svg).

### Geração, correção, feedback e recuperação

Seleção/spot: ✓ ou ✗; exatamente uma alternativa atende o comando. Pares E2/E5: 3 ✓, 1 ~, 0 ✗, dois acertos impossíveis em bijeção de três. Não parear por cor, posição ou ordem. P4 aplica parcial por componentes conforme ficha: sinal impresso explícito não pode ser substituído por ausência de sinal como acerto integral, mesmo se altura coincide. Exigir grafia/oitava só quando enunciado determina. Q1/Q4: origem fixa, corrigir cada diferença relativa a partir da escolha anterior e integralidade do caminho, não somente o destino final. Q4 permite repetir tecla, Q2/Q5 cartões distintos em nome completo e altura, não proibir mesmo nome-base com sinais diferentes. Preservar parcial local por casas móveis. M4–M6 classes 0/1/2/>2 ST; C1–C3 somente 1 ST. Sem enarmônica concorrente como alternativa errada de altura.

T7.6: nome/oitava escritos, símbolo impresso, alteração efetiva, altura MIDI são campos distintos. Novo sinal substitui, não soma. Bequadro cancela e pode elevar ou baixar. Uma voz sem armadura, persistência pela mesma posição no compasso, não outra oitava; barra reinicializa. Continuação ligada mantém altura sem novo ataque, não propaga para ataques posteriores. K07 termina em Fá natural; K08 novo Si♭ tem sinal explícito. Catálogos K01–K10, Q01–Q16 são referência; não transpor de forma a introduzir dobrados, registros ou claves não ensinados.

Feedback identifica operação e componente, sem julgamento pessoal. Após erro, explicar regra ou passo; exemplo diferente guiado se necessário, depois item independente inédito da mesma família. Ajuda que revela resposta invalida evidência independente. D05 dias 0/1/3/7/14, 1–3 itens opcionais, sem dívida; dia 30 para C17–C19 requer decisão. Revisões guardam origem e não adicionam bloqueio por subtipo. Interface legível, texto ≥16px, toque ≥48px ou controles acessíveis equivalentes, rolagem e foco, indicação não só por cor. Testar 360/390px e desktop; referência neutra de registro quando Dó central fora da janela, sem marcar solução. Alternativa visual à escuta é treino de outra modalidade.

### Escuta — operação indispensável, atenção não presumida

D1/L1/L2/L5/L8: ouvir ambos pares completos; L3/L6/L9: referência e ambas alternativas completas; D2/L4/L7: par completo. Habilitar resposta após reprodução efetiva dos estímulos necessários conforme infraestrutura, não só clique ou cronômetro. Replay livre, sem penalidade; não inferir atenção por playback. Falha, saída ou ajuda reveladora: invalidar item independente, substituir por equivalente inédito; sem substituição, rodada inconclusiva. Nunca registrar evidência auditiva porque som tocou no feedback. Classificação independente, contraste e correspondência são medidas separadas.

Variar partida, classe, direção e registro no escopo: N1 mesma partida quando previsto, N2 ascendentes de partidas distintas, N3 quatro cruzamentos direção × classe entre formas. Em L7 quatro cruzamentos possíveis. L3/L6/L9 não ter final igual como pista única nem referência idêntica apenas renomeada. Igualar número de ataques, duração, envelope e intensidade percebida; evitar associação entre registro, timbre, cor, posição e gabarito. 550/180/450ms provisórios, calibrar fones, alto-falantes, latência, interrupção e replay. Sem ouvido absoluto, canto ou grafia cromática/diatônica por escuta isolada. Reconstrução auditiva de motivos com partida de referência e sem som revelador durante resposta é hipótese de treino opcional a validar; não acrescentar família obrigatória.

### Laboratório integrado sem ativação

T7.2 explorar teclas e passagens; T7.3–4 sinais e equivalência de grafias inclusive cruzamento de oitava; T7.5 alternar representação em sol/fá; T7.10 criar/editar 3–6 alturas, observar passos e direções e ouvir/comparar caminhos. Em livre sem métrica, notas isoladas; acidente contextual só com compasso explícito. A3 exemplo completo, A2 componente dado, A1 ajuda sob demanda, A0 prática sem pista; treino escolhido não é CP. Não liberar fórmula, catálogo de tônicas ou armadura antecipadamente. Reusar player, teclado, pauta e percurso. Proposta de integração inativa, sem armazenamento automático ou nova mecânica.

### Contrato e requisitos Fase 9

Base 891cc4c75d25b4a150fe57fca0e03fc820326df8. [Arquitetura](../../arquitetura.md), Fases 6/6.1/6.2: reutilizar união discriminada e validação persistida; gerador/corretor internos, projeção pública não expõe gabaritos ou metadado revelador. Controller → Service → Repository → Prisma; UI componentes atômicos existentes, lógica musical separada. Backend autoridade de correção, resultado e avanço. Atualizar DTO/Swagger/cliente gerado e validação juntos quando autorizada a implementação; teste de dados adulterados, projeção pública, persistência, idempotência e histórico. Disponibilidade pelo mecanismo central por ambiente (aberta na homologação para alunos e turmas, fechada em produção), sem deploy ou migração. PR #55 (T5) integrado: tipos rítmicos e modalidade `constructive` conferidos na main na Fase 9. T6 fornece barra e ligadura para T7.6, não pré-requisito de altura nos demais níveis. Reaproveitar altura/grafia, estado de acidentes, escrita e percurso na T8–T12; sem refatoração geral. YAML aprovado anterior a clube-trilha/1, preservado sem conversão; testes devem considerar formato efetivo, decisão de migração separada. Implementada na Fase 9 ([IMPLEMENTACAO.md](IMPLEMENTACAO.md)).
