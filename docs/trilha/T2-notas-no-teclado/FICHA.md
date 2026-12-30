# T2 · Notas no teclado — v2.0

> **Situação atual (30/12/2026):** etapa implementada e aberta na homologação; V1–V5 pendentes; não autorizada para produção ([quadro por etapa](../README.md#situação-por-etapa)). O que o texto abaixo diz sobre implantação, ativação ou produção é da data em que a ficha foi escrita.

17/12/2026 · **Consolidada documentalmente; validação de áudio, gerador, interface, professores e alunos pendente.** Aprovações T2-D01–D12 e T2-P01–P05. Substitui a especificação T2 v1 apenas como versão documental aprovada; não implica implantação. T1 v2.0 preservada.

## 1. Finalidade e escopo

Relacionar som, nome e teclado; localizar, nomear, ordenar notas naturais, compreender a repetição de nomes em alturas diferentes e interpretar pequenas melodias com referência inicial. Pré-requisitos: C01/C02 da T1 como apoio; recuperar dificuldades sem exigir domínio prévio como novo bloqueio. Sem pauta, cifras, alterações, classificação formal de intervalos, ouvido absoluto, canto avaliado ou execução cronometrada. Teclado é representação comum, não curso de técnica pianística.
## 2. Resumo para programar
| Parte | Título | Níveis | Objetivos | Jogos | D11 | Piloto |
|---|---|---:|---|---|---:|---:|
| T2.1 | Teclas brancas e pretas | 1 | T2-O01 a T2-O01 | find, lightning | 2 | 1 |
| T2.2 | Ache o Dó | 1 | T2-O02 a T2-O02 | find, lightning | 2 | 1 |
| T2.3 | Toque a nota | 3 | T2-O03 a T2-O05 | find | 4 | 3 |
| T2.4 | Que nota é esta? | 3 | T2-O06 a T2-O08 | find, lightning | 4 | 3 |
| T2.5 | Antes e depois | 3 | T2-O09 a T2-O11 | lightning, sequence | 4 | 3 |
| T2.6 | Os nomes se repetem | 2 | T2-O12 a T2-O13 | find, lightning | 3 | 2 |
| T2.7 | Ouça e descubra as notas | 3 | T2-O14 a T2-O16 | listen, sequence | 4 | 3 |
| T2.8 | Revisão | 2 | T2-O17 a T2-O18 | find, lightning, listen, sequence | 4 | 3 |
| Total | | 18 | 18 | 4 mecânicas | 27 | 19 |
270 itens mínimos no comparador D11; 190 no piloto híbrido aprovado, sem contar prática, substituições de itens inválidos, recuperação, tentativas extras ou revisão espaçada. Quatro jogos: Ache no instrumento, Relâmpago, Ouça e responda, Monte a sequência; mixed é apenas agrupamento. Laboratório guiado não pontuado.
## 3. Regras gerais e critérios de avaliação
- Dez itens independentes válidos por rodada; ≥8 ✓ aprovam. Piloto: uma rodada boa por nível; duas acumuladas em O18, sem apagar acerto anterior. D11 comparador: duas rodadas boas no último nível de cada parte regular, três no último nível da revisão; consecutividade D17 não definida. D11 segue vigente nas outras etapas; piloto não é implantação definitiva.
- ~ e ✗ não contam para os oito acertos. Registrar componentes, sem convertê-los em itens independentes. Repetir áudio e receber ajuda de interface não altera independência. Pista reveladora antes de responder: registrar item guiado, substituí-lo por equivalente novo da mesma família, condições e objetivo de origem, mantendo cotas. Item inválido também é substituído sem penalizar; não repetir o mesmo item revelado como evidência.
- Insucesso: feedback, 1–3 atividades guiadas direcionadas, nova rodada independente. Aprovação com dificuldade localizada: sugerir recuperação, sem novo bloqueio. Liberação manual pelo professor mantém progressão, sem atribuir domínio. Preservar histórico e desbloqueios v1; versionar itens; nenhuma reinicialização automática.
- Respostas textuais: distribuir posições por grupo de quantidade de opções com diferença máxima de uma quando viável; alternar excedentes. Sim/Não máximo 2, balancear uma de cada quando dois. Posições físicas: não embaralhar teclado; equilibrar somente entre possibilidades válidas, registrar impossibilidades estruturais. Não repetir o mesmo nome-alvo mais de duas vezes seguidas quando houver escolha (Dó fixo em O02 e outros alvos fixos justificados são exceções necessárias). Limite 3 itens da mesma família seguidos. O14/O15: duas famílias reais, exceção aprovada; misturas O17/O18 com famílias de origem, exceção ao limite de quatro famílias pela cobertura planejada aprovada. Máximo 3 montagens por rodada, O16 permite 4. Seleção múltipla R3 até 3 por rodada. Não usar velocidade para aprovação.
- Nomes Dó–Ré–Mi–Fá–Sol–Lá–Si; letras só internas até T12. Teclas pretas têm nomes, mas serão estudados na T7. Nas tarefas de notas naturais, se tocar preta, explicar: Nesta atividade, procure a nota natural nas teclas brancas. As pretas também têm nomes, que veremos depois. Em G1 tocar preta é resposta válida.
- Antes/depois sempre no sentido da ordem ascendente dos nomes, salvo direção explícita. Próxima branca não significa próxima tecla cromática. Oitava: próxima repetição do nome em outra altura; contagem inclusiva de oito brancas, distância de sete posições (12 semitons internos, não cobrados).
- Faixa instrumental Dó3–Si5, convenção Dó4 central/MIDI 60; não é subconjunto de Sol3–Dó6 da T1. Faixa auditiva será validada dentro dos limites instrumentais; não presumir audibilidade.
## 4. Tipos de perguntas e gabaritos
Os exemplos são originais, não exercícios copiados. Gabaritos são calculados a partir da representação musical e do enunciado, não de posição fixa. Famílias abaixo especificam condições de geração.
| Código | Jogo | Tipo | Exemplo | Geração e correção |
|---|---|---|---|---|
| G1 | find | grupo | Toque no grupo de três teclas pretas. | Escolher 2 ou 3; grupo completo visível. Qualquer preta do grupo solicitado ou sua área de seleção é válida; realçar o grupo inteiro após confirmar. |
| G2 | lightning | contagem | Quantas teclas pretas há neste grupo? | Destacar um grupo completo, sem mostrar número; opções 2/3, gabarito é a cardinalidade. |
| G3 | find | posição | Toque na branca entre a primeira e a segunda preta deste grupo de três. | Indicar grupo completo e relação inequívoca: esquerda, direita, entre as duas ou entre 1ª/2ª ou 2ª/3ª. Só pedir posição existente; gabarito é a branca correspondente. Sem nomes. |
| D1 | find | localização | Toque o Dó. | Recortes Mi/Fá/Si; único Dó, sem legenda. Gabarito: sua posição. |
| D2 | find | vizinhança espacial | Toque a branca logo antes do Dó. | Sortear esquerda/direita; vizinha branca existente; não exigir nome da vizinha. |
| D3 | lightning | verificação | Esta tecla é o Dó? | Destacar uma branca; Sim/Não; verdade se nome Dó. Balancear uma de cada nas duas verificações. |
| L1 | find | localização nominal | Toque uma nota chamada Mi. | Alvo do conjunto do nível; preferir recorte com ocorrência única e geometria completa. Aceitar toda ocorrência do nome no recorte. |
| L2 | find | relação nominal | Toque a nota natural que fica entre Dó e Mi. | Apenas relações de vizinhança natural inequívocas: antes/depois com direção ascendente ou entre duas vizinhas do alvo. Todos os nomes referidos devem pertencer ao conjunto familiarizado até o nível; alvo do nível. Se a relação é só nominal, aceitar todas as ocorrências do alvo. |
| L3 | find | escolha espacial | Qual destas duas teclas é o Ré? | Destacar duas brancas de nomes diferentes, exatamente uma do alvo; escolher 1 ou 2. Não destacar duas ocorrências do mesmo alvo. |
| N1 | lightning | nomeação | Que nota é esta? | Uma branca destacada sem legenda; 3 opções em O06 (Dó/Ré/Mi), 4 em O07 (Fá/Sol/Lá/Si), 4 em O08 (alvo + distratores plausíveis). Gabarito: nome da tecla. Distratores não deixam alvo sempre no centro da sequência. |
| N2 | lightning | verificação nominal | Esta tecla é o Lá? | Uma branca destacada, nome proposto no conjunto do nível; Sim/Não; gabarito por igualdade. Uma verdadeira e uma falsa se dois itens. |
| N3 | find | operação inversa | Qual destas duas teclas é o Sol? | Mesma regra de L3; conjunto de nomes do nível. Registrar como localização O03/O04/O05, não nomeação. |
| V1 | lightning | anterior | Na ordem das notas naturais, qual vem antes do Sol? | Ordem ascendente dos nomes; quatro alternativas distintas; anterior módulo 7. O09 sem cruzar Si–Dó. |
| V2 | lightning | posterior | Na ordem das notas naturais, qual vem depois do Si? | Quatro alternativas distintas; posterior módulo 7. O09 sem cruzar Si–Dó. |
| V3 | lightning | intermediária | Na sequência em direção ao agudo, qual nota natural fica entre Si e Ré? | Extremos separados por duas posições naturais na direção dada; quatro alternativas; gabarito único. O09 sem cruzar Si–Dó. |
| V4 | lightning | lacuna | Sol, Fá, __, Ré. Qual nota falta? | Sequência de 3–5 nomes consecutivos, direção explícita, uma lacuna interna; quatro opções distintas; gabarito pela posição. |
| V5 | sequence | montagem nominal | Comece no Lá e siga para o agudo: organize quatro notas naturais vizinhas. | 3–5 posições; direção e começo explícitos; cartões distintos suficientes, distrator plausível quando pertinente. Se primeira posição preenchida pelo app, excluí-la da pontuação; se apenas instruída e deve ser colocada, também não contar como componente independente fornecido. Ordem exata; sem saltos. Reproduzir só depois de confirmar. |
| R1 | find | próxima repetição | Toque o próximo Sol mais grave que a tecla marcada. | 15 brancas, referência marcada, destino exatamente 7 posições brancas à esquerda/direita (12 semitons). Só sortear direção se destino existir. Se o enunciado disser qualquer outro, aceitar todos na direção, mas receita padrão usa próximo. |
| R2 | lightning | contagem de nomes | Quantos Dós há neste teclado? | 15 brancas inteiras em visão geral, sem nomes nas teclas; opções 2/3. Contar ocorrências do nome pedido. Não usar nome como pista única: balancear globalmente por quantidade e variar recortes. |
| R3 | find | conjunto de ocorrências | Selecione todos os Dós deste teclado. | 15 brancas roláveis; selecionar e desmarcar livremente, confirmar não vazio. Gabarito é conjunto exato; subconjunto próprio não vazio sem erros ~; qualquer tecla errada ✗. Registrar acertos e omissões separadamente. |
| A1 | listen | identificação melódica | Começa no Ré. Qual sequência você ouviu? | Nome e som iniciais; 3 notas estritamente crescentes/decrescentes em O14, ambas as direções viáveis no mesmo recorte. O15/O16: 3–4/4–5 notas, vizinhas ou iguais; opções de mesma extensão, mesmo começo, distintas, com prefixo comum quando possível. Gabarito único pela sequência completa. |
| A2 | listen | nota final | Começa no Fá. Qual foi a última nota? | O14: 3 notas estritamente monotônicas, ambas as direções possíveis, opções dos dois finais, sem tocar alternativas. Gabarito: nome final. |
| A3 | listen | complementação | Começa no Mi. Ouça e escolha o nome que falta. | O15: 3–4 notas, uma lacuna não inicial; 2–4 nomes plausíveis, distintos; cada alternativa forma sequência legal de vizinhas/iguais, pelo menos duas opções. Gabarito: nome na posição oculta. Não revelar contorno completo antes. |
| A4 | sequence | reconstrução auditiva | Começa no Lá. Monte os nomes da melodia que você ouviu. | O16: 4–5 notas; primeira posição preenchida como referência, demais posições vazias; banco de sete nomes reutilizável. Sem som de escolha antes da confirmação. Gabarito: sequência exata incluindo repetições; avaliar apenas posições não fornecidas. |
| A5 | listen | áudio–teclado | Ouça a melodia. Qual tecla é a última? | O16: 4–5 notas com referência inicial marcada e som; duas a quatro teclas candidatas de finais válidos, sem som prévio; opção única corresponde à altura exata final. Não é montagem adicional; registrar C02 e C06 conforme a evidência. |
### Regras comuns de montagem e seleção múltipla
V5 e A4: ✓ se todas as posições avaliadas corretas, ~ se algumas, ✗ se nenhuma. Primeira nota fornecida não é evidência de acerto; registrar componentes restantes. V5 possui nomes distintos (3–5 em percurso sem saltos); A4 permite nomes repetidos e edição antes da confirmação. R3: conjunto exato ✓, subconjunto próprio não vazio sem erro ~, qualquer seleção errada ✗; não confirmar resposta vazia. Registrar componentes sem aumentar escore. A5 é seleção de última altura, não montagem.
### Receitas por nível
| Objetivo | Receita (família × quantidade) |
|---|---|
| T2-O01 | G1 × 3, G2 × 3, G3 × 4 |
| T2-O02 | D1 × 4, D2 × 4, D3 × 2 |
| T2-O03 | L1 × 4, L2 × 3, L3 × 3 |
| T2-O04 | L1 × 4, L2 × 3, L3 × 3 |
| T2-O05 | L1 × 4, L2 × 3, L3 × 3 |
| T2-O06 | N1 × 6, N2 × 2, N3 × 2 |
| T2-O07 | N1 × 6, N2 × 2, N3 × 2 |
| T2-O08 | N1 × 6, N2 × 2, N3 × 2 |
| T2-O09 | V1 × 4, V2 × 4, V3 × 2 |
| T2-O10 | V1 × 4, V2 × 4, V3 × 2 |
| T2-O11 | V4 × 4, V1 × 2, V2 × 1, V5 × 3 |
| T2-O12 | R1 × 6, R2 × 2, R3 × 2 |
| T2-O13 | R1 × 4, R2 × 3, R3 × 3 |
| T2-O14 | A1 × 6, A2 × 4 |
| T2-O15 | A1 × 6, A3 × 4 |
| T2-O16 | A4 × 4, A1 × 4, A5 × 2 |
| T2-O17 | G1 × 1, G3 × 1, D1 × 1, L1 × 1, N1 × 1, V1 × 1, V4 × 1, R1 × 1, A1 × 1, A2 × 1 |
| T2-O18 | G3 × 1, D1 × 1, L1 × 1, N1 × 1, V5 × 1, R1 × 1, R3 × 1, A1 × 1, A4 × 1, A5 × 1 |
O17: 2 orientação, 1 Dó, 1 localização, 1 nomeação, 2 sequência, 1 oitava, 2 melodia. O18: 1 orientação, 1 Dó, 1 localização, 1 nomeação, 1 sequência, 2 oitavas, 3 melodia. As famílias concretas estão fixadas acima; cada uma usa condições do objetivo de origem no YAML. O18 tem duas montagens, não excede três. O11 distribui as três questões de vizinhança em 2 anteriores/1 posterior; alternar o excedente em variantes futuras somente se versionado.
## 5. Jogos, interfaces e exploração guiada
**Ache no instrumento (find):** teclado sem legenda na avaliação; selecionar uma tecla ou grupo, ou múltiplas teclas com confirmação. Grupos têm área de toque ampliada sem sobrepor brancas. Rolagem não deve registrar toque. R3 preserva seleção fora do visor, permite desfazer e voltar à referência.
**Relâmpago (lightning):** duas a quatro opções, texto curto, tecla destacada ou sequência; sem pauta, sem tempo limite. N3 usa find e não conta como nomeação. G2/D3 podem usar componentes de resposta do Relâmpago sem criar novo jogo.
**Ouça e responda (listen):** áudio original do piano, nome e som inicial, posição inicial marcada quando altura exata exigida. Alternativas sem prévia sonora na reconstrução. Repetir melodia inteira livremente. Feedback toca resposta correta e, quando útil, mostra teclas em ordem.
**Monte a sequência (sequence):** V5 ordena nomes; A4 reconstrói áudio com banco reutilizável. Toque para inserir e remover cartões, sem depender de arrastar. Primeira nota fornecida fica fixada em A4; demais posições editáveis. Sem som das escolhas antes de confirmar em A4/A5 e modalidades avaliativas de reconstrução.
**Laboratório do teclado:** T2.1 ouvir teclas e destacar grupos de duas/três pretas; T2.3 mostrar nomes, reduzir legendas a referências e retirar antes de pontuar; T2.6 comparar notas de mesmo nome em alturas diferentes, explorar rolagem. Toda exploração é guiada, sem pontuação.
## 6. Partes em detalhe — objetivos mensuráveis
Cada nível tem objetivo primário, condição, evidência e erro diagnóstico. A dificuldade nova é indicada no cartão/descrição da parte; objetivos de origem permanecem rastreáveis em revisões. Feedback é exemplar, deve variar segundo resposta concreta e não repetir explicação incompatível.
### T2.1 — Teclas brancas e pretas
**Pré-requisitos:** T1 C01/C15 e orientação espacial. **Cartão guiado:** Explore as brancas e pretas: dois grupos, sons mais graves à esquerda e mais agudos à direita. Nomes ainda não cobrados.
Usar ambos os grupos; G3 incluir esquerda/direita e brancas internas. Início Dó permitido aqui. Não pedir branca cuja referência completa não apareça.
| Nível/objetivo | Objetivo observável | Condição | Evidência | Erro diagnóstico | Feedback (exemplo) | Competência |
|---|---|---|---|---|---|---|
| N1 · T2-O01 | Identificar grupos de duas e três pretas e localizar brancas adjacentes | 8 brancas; inícios Dó/Mi/Fá/Si; sem nomes; ambos grupos completos | Selecionar, contar e localizar relativamente | Confundir grupos, lados e brancas internas | Este grupo tem três pretas. Observe as teclas juntas. | C06 |
### T2.2 — Ache o Dó
**Pré-requisitos:** O01. **Cartão guiado:** O Dó fica imediatamente à esquerda do grupo de duas pretas.
Variar início Mi/Fá/Si. D2 pede branca imediatamente anterior/posterior ao Dó, sem nomeá-la.
| Nível/objetivo | Objetivo observável | Condição | Evidência | Erro diagnóstico | Feedback (exemplo) | Competência |
|---|---|---|---|---|---|---|
| N1 · T2-O02 | Localizar o Dó a partir do grupo de duas pretas | 8 brancas; Mi/Fá/Si; único Dó; sem legenda | Localização direta, vizinhas e verificação | Escolher sempre a primeira branca ou confundir Dó e Fá | O Dó fica logo à esquerda das duas pretas. | C06 |
### T2.3 — Toque a nota
**Pré-requisitos:** O02. **Cartão guiado:** Mostrar Dó/Ré/Mi ao redor das duas pretas, depois Fá/Sol/Lá/Si ao redor das três. Retirar nomes antes de avaliar.
O03 só exige relações Dó/Ré/Mi; O04 amplia para Fá–Si e O05 combina sete nomes. Cobrir todos os alvos do nível, evitar posição fixa.
| Nível/objetivo | Objetivo observável | Condição | Evidência | Erro diagnóstico | Feedback (exemplo) | Competência |
|---|---|---|---|---|---|---|
| N1 · T2-O03 | Localizar Dó, Ré e Mi sem legendas | Mi/Fá/Si; alvos Dó/Ré/Mi; relações somente entre nomes conhecidos deste conjunto | Seleção direta, relações, escolha entre teclas | Trocar Ré e Mi | Ré fica entre as duas pretas; Mi fica à direita delas. | C06 |
| N2 · T2-O04 | Localizar Fá, Sol, Lá e Si sem legendas | Mi/Fá/Si; alvos Fá/Sol/Lá/Si; relações com nomes já ensinados | Seleção direta, relações, escolha entre teclas | Trocar Sol/Lá ou Fá/Si | Sol fica entre a primeira e a segunda preta do grupo de três. | C06 |
| N3 · T2-O05 | Localizar qualquer nota natural em recortes variados | Mi/Fá/Si; sete nomes; sem legendas; vizinhança branca | Localização e relações em configurações variadas | Memorizar posição fixa; confundir Mi/Fá e Si/Dó | Use os grupos de pretas como referência, mesmo quando o teclado muda. | C06 |
### T2.4 — Que nota é esta?
**Pré-requisitos:** O03–O05. **Cartão guiado:** Faça o caminho inverso: veja uma tecla, diga seu nome.
O06 concentra três nomes já ensinados; O07 quatro, O08 sete com quatro alternativas por item. Seis nomeações mais duas verificações; duas inversas são evidência de localização, não de nomeação.
| Nível/objetivo | Objetivo observável | Condição | Evidência | Erro diagnóstico | Feedback (exemplo) | Competência |
|---|---|---|---|---|---|---|
| N1 · T2-O06 | Nomear Dó, Ré e Mi a partir de uma tecla marcada | Mi/Fá/Si; 3 alternativas Dó/Ré/Mi; notas sem legenda | Nomeação e verificação; inversa registrada em O03 | Confundir posições ou depender da legenda | Esta é a tecla Ré, entre as duas pretas. | C06 |
| N2 · T2-O07 | Nomear Fá, Sol, Lá e Si a partir de uma tecla marcada | Mi/Fá/Si; 4 alternativas Fá/Sol/Lá/Si | Nomeação e verificação; inversa registrada em O04 | Confundir as duas brancas internas do grupo de três | Lá fica entre a segunda e a terceira preta. | C06 |
| N3 · T2-O08 | Nomear qualquer nota natural em recortes variados | Mi/Fá/Si; quatro alternativas plausíveis; sete alvos | Nomeação e verificação; inversa registrada em O05 | Depender de posição, confundir nomes próximos | O nome depende da posição em relação aos grupos, não do início da tela. | C06 |
### T2.5 — Antes e depois
**Pré-requisitos:** O05/O08. **Cartão guiado:** Os nomes têm ordem; depois do Si vem Dó. Explorar ascendência e descendência.
O09 sem cruzar Si–Dó, O10 inclui travessias, O11 lacunas e construção. Sem teclado antes da resposta; mostrar o teclado depois para feedback.
| Nível/objetivo | Objetivo observável | Condição | Evidência | Erro diagnóstico | Feedback (exemplo) | Competência |
|---|---|---|---|---|---|---|
| N1 · T2-O09 | Identificar anterior, posterior e intermediária sem cruzar Si–Dó | Sem teclado; ordem ascendente explícita; cadeia Dó–Si | Relações nominais de vizinhança | Recitar sempre desde Dó ou inverter direção | Na ordem das notas, antes de Sol vem Fá. | C06 |
| N2 · T2-O10 | Aplicar a continuidade Si–Dó e Dó–Si | Sem teclado; ordem circular; incluir as duas direções e relações atravessando Si–Dó | Respostas de anterior/posterior/intermediária | Acreditar que Si é o final da sequência | Depois de Si, os nomes voltam a Dó, em altura mais aguda. | C06 |
| N3 · T2-O11 | Completar e construir sequências de 3–5 notas naturais vizinhas | Direção e início determinados; sem saltos; cruzar Si–Dó em parte dos itens | Lacunas, relações e montagem nominal | Inverter a direção ou omitir nome | Confira cada vizinha, na direção indicada. | C06 |
### T2.6 — Os nomes se repetem
**Pré-requisitos:** O05/O10; C01. **Cartão guiado:** Ouça dois Dós consecutivos: mesmo nome, alturas diferentes. O próximo Dó de mesmo nome está uma oitava adiante.
15 brancas com rolagem. O12 Dó/Sol; uma contagem 2 e uma 3 (3 só para Dó em Dó3–Dó5); O13 2–1 alternando entre 2/3 por rodada. R1 exige destino existente. R3 permite confirmar seleção completa.
| Nível/objetivo | Objetivo observável | Condição | Evidência | Erro diagnóstico | Feedback (exemplo) | Competência |
|---|---|---|---|---|---|---|
| N1 · T2-O12 | Localizar Dós e Sóis em registros diferentes e reconhecer a próxima repetição | 15 brancas; alvos Dó/Sol; referência inequívoca; contagem 2 e 3 | Próxima repetição, contagem e seleção de conjuntos | Confundir mesmo nome com mesma altura | É outro Dó, uma oitava na direção pedida. | C07 |
| N2 · T2-O13 | Aplicar a repetição dos nomes às sete notas naturais | 15 brancas; todas as notas; alvos de contagem variados; direção válida | Localizar, contar, selecionar conjunto completo | Escolher registro incorreto ou esquecer ocorrência | Os nomes se repetem; confira também as teclas fora da parte visível. | C07 |
### T2.7 — Ouça e descubra as notas
**Pré-requisitos:** O11/O13; C02 da T1. **Cartão guiado:** Ouça a primeira nota e siga os movimentos para a branca vizinha ou repetição.
O14 três sons monotônicos; O15 3–4 com inversão/repetição; O16 4–5 e construção. Pelo menos duas alternativas válidas, mesma referência. O15/O16 incluir estímulos que divergem após prefixo igual; não revelar resposta com áudio das opções. A5 marca posição inicial.
| Nível/objetivo | Objetivo observável | Condição | Evidência | Erro diagnóstico | Feedback (exemplo) | Competência |
|---|---|---|---|---|---|---|
| N1 · T2-O14 | Identificar sequências ascendentes/descendentes de três notas dada a primeira | Nome e som inicial; 3 sons; vizinhas brancas sem repetição; duas direções viáveis | Escolha da sequência e do nome final | Acertar direção sem relacionar nomes | Começou em Ré e subiu de branca em branca: Ré, Mi, Fá. | C02 |
| N2 · T2-O15 | Interpretar sequências de 3–4 sons com mudança de direção ou repetição | Nome e som inicial; movimentos −1,0,+1; incluir mudança e repetição | Identificação e lacuna auditiva | Ouvir só o começo ou ignorar novo ataque igual | Ouça cada movimento: uma nota pode se repetir sem mudar de altura. | C02 |
| N3 · T2-O16 | Reconstruir sequências de 4–5 notas a partir de referência inicial | Nome e som; posição marcada para altura exata; movimentos −1,0,+1; sem áudio da resposta antes de confirmar | Montagem, identificação e última altura no teclado | Perder transição, repetição ou continuidade Si–Dó | Compare sua sequência com a melodia, movimento por movimento. | C02 |
### T2.8 — Revisão
**Pré-requisitos:** O01–O16. **Cartão guiado:** Relembre os conhecimentos em novas situações, sem mostrar resposta antes.
O17 consolidação, O18 aplicação/transferência; usar mapa de origem abaixo, variar recortes e exemplos em relação aos itens de treino. Estímulo novo não implica domínio ou transferência demonstrada sem evidência suficiente.
| Nível/objetivo | Objetivo observável | Condição | Evidência | Erro diagnóstico | Feedback (exemplo) | Competência |
|---|---|---|---|---|---|---|
| N1 · T2-O17 | Recuperar a organização do teclado, nomes, sequência e registros | Mistura planejada de T2.1–T2.7; estímulos dos níveis já trabalhados | Cobertura das sete partes, incluindo escuta | Lacunas localizadas | Retomar a explicação do objetivo de origem. | transversal |
| N2 · T2-O18 | Aplicar conhecimentos em recortes, registros e melodias inéditos | Mistura com configurações novas; referência auditiva; cobertura das sete partes | Questões integradas com origem rastreável | Acertar exemplos familiares, mas não novos | Explicar a relação e mostrar o exemplo correto após confirmar. | transversal |
### Origem dos itens em revisões e operações inversas
O06/N3 → O03; O07/N3 → O04; O08/N3 → O05. Para O17 e O18:
| Família | O17: origem | O18: origem |
|---|---|---|
| G1 | O01 | — |
| G3 | O01 | O01 |
| D1 | O02 | O02 |
| L1 | O05 | O05 |
| N1 | O08 | O08 |
| V1 | O10 | — |
| V4 | O11 | — |
| R1 | O13 | O13 |
| A1 | O15 | O16 |
| A2 | O14 | — |
| V5 | — | O11 |
| R3 | — | O13 |
| A4 | — | O16 |
| A5 | — | O16 |
C06 primária O01–O11; C07 O12/O13; C02 primária O14–O16 com C06 como tradução nominal e C01 como fundamento. Só atribuir evidência de C01 quando item efetivamente avalia relação auditiva de altura; localizar visualmente não comprova escuta. C15 recuperada apenas na exploração. O17/O18 não criam competência nova.
## 7. Antes de começar — linguagem e continuidade
Curiosidade opcional: os nomes iniciais vieram de um hino medieval associado a Guido d’Arezzo; Ut tornou-se Dó, Si foi acrescentado posteriormente. Não cobrar história. Usar grave/agudo, esquerda/direita, vizinha branca, nota natural e oitava; evitar alto/baixo para altura. Ao concluir, preparar T3 sem ensinar pauta ou Dó central na escrita.
## 8. Especificação técnica sem código-fonte
### Geometria e regras de sorteio
8 brancas consecutivas, faixa Dó3–Si5: Dó3/4, Mi3/4, Fá3/4, Si3/4 como inícios possíveis; avaliações de nomeação/localização excluem Dó, exceto introdução. Os dois extremos compartilham nome. Renderizar pretas entre brancas quando diferença de altura for de dois semitons; não cortar grupo nem criar tecla fictícia. Para O03–O08 preferir alvos de ocorrência única e com grupo de referência completo; se duas ocorrências forem válidas pelo nome, aceitar ambas. Em L3/N3 destacar exatamente uma ocorrência correta. Se não houver referência suficiente para um alvo, gerar outro recorte.
15 brancas: Dó3–Dó5, Mi3–Mi5, Fá3–Fá5, Si3–Si5; só o nome inicial ocorre três vezes, os demais duas. O12 pode contar Dó/Sol com resposta 2, Dó com resposta 3. O13 equilibrar quantidades globalmente, não por cada nome; alternar excedente. Em R1 variar referência/direção respeitando a existência do destino. Preferir cobertura das sete notas ao longo da rodada e/ou momentos; não sacrificar correção por cota. R2 é evidência complementar, não basta para domínio.
### Áudio
Piano Salamander previsto no acervo do app; não foram verificados arquivos ou licenças. Usar pequenas sequências originais de alturas naturais; manter timbre, intensidade percebida, andamento e duração das notas semelhantes. Como ponto de partida de calibração (não regra validada): notas de cerca de 0,45 s, intervalo de cerca de 0,10 s, ataques distinguíveis nas repetições. Referência inicial é a primeira nota da melodia, não um som extra confundível com ela; se houver demonstração isolada, separar claramente. Deixar replay livre. Evitar áudio das alternativas antes de confirmar. Na exploração e tarefas de localização/nomeação, preservar reprodução ao tocar/confirmar, sem revelar resposta indevidamente. Não equiparar reprodução de feedback a avaliação de ouvido. Validar faixa grave, duração, conforto e clareza em dispositivos.
### Interface, acessibilidade e feedback
Celular em pé; 8 brancas, largura ideal de referência 44 px, sem declarar que cabe com margens; se insuficiente, adaptar layout/áreas de toque. 15 brancas roláveis com referência recuperável; visão geral reduzida apenas para contagem sem toque em teclas pequenas. Modo paisagem e dica somente se efetivamente implementados; opcional. Texto ≥16 px, botões de referência ≥48 px; não depender só da cor; ✓ ~ ✗, erro em vermelho. Não limitar velocidade, permitir replay, feedback persistente até avançar. Alternativa visual de acessibilidade não demonstra percepção auditiva; liberação manual registrada.
### Registro, domínio e retenção
Registrar versão de item, ID de objetivo e origem, competência primária, condição/registro/nota-alvo, resposta, componentes, ajuda, repetição de áudio, momento, liberação manual. Indicador experimental: ≥10 itens independentes em dois momentos ≥5 cada, ≥80% em cada, cobertura essencial e nenhuma lacuna sistemática não investigada. C06 requer sete nomes, localização, nomeação e vizinhança inclusive Si–Dó; C07 requer próxima repetição em ambas direções, conjuntos e registros. A amostra pode exceder dez. Não criar bloqueios. Separar domínio, progressão, transferência e retenção. Revisão experimental dias 1/3/7/14, 1–3 itens, sem acúmulo de atraso; registrar intervalo real. Propor recuperação após erro e antes de repetir a rodada; não inferir dificuldade de um único item.
## 9. Configuração sugerida (YAML)
Configuração documental, não contrato de API nem código-fonte implementado. O texto complementa as condições e gabaritos. O arquivo YAML separado é idêntico a este bloco.
A configuração estruturada desta revisão está no arquivo [CONFIGURACAO.yaml](CONFIGURACAO.yaml), separado da ficha. O bloco YAML do pacote consolidado foi transferido integralmente, sem alteração dos dados.
## 10. Referências bibliográficas e contribuições
| Sigla | Obra e localização consultada na auditoria | Contribuição |
|---|---|---|
| OL-C | Osvaldo Lacerda, Compêndio de Teoria Elementar da Música, 3ª ed., cap. III, itens 8, 9, 15, 17, pp. 4 e 7 (PDF 5–7) | Nomes, teclado, oitava |
| OL-E | Osvaldo Lacerda, Exercícios de Teoria Elementar da Música, caps. II–III, PDF 8–10 | Altura e preparação para leitura; não é fonte direta de jogos de teclado |
| BM | Bohumil Med, Teoria da Música, 4ª ed., cap. II, pp. 13–14 (PDF 7–8) | Nomes e repetição, teclas naturais |
| MR | Marisa Ramires Rosa de Lima e Sérgio Luiz Ferreira de Figueiredo, Exercícios de Teoria Musical: uma abordagem prática, 6ª ed., pp. 17–20, exercícios 10–12 (PDF 21–24) | Vizinhança, sequências e leitura nominal |
| AC | Almir Chediak, Harmonia e Improvisação, v. I, parte 1, seções VII–VIII, pp. 46–47 (PDF 48–49) | Teclado, posição do Dó, oitavas |
| IG | Ian Guest, Harmonia: método prático, v. I, seção A, item 1, pp. 13–14 (PDF 10–11) | Teclado e pauta, registros; convenção Dó central = Dó3 no autor, Dó4 no Clube |
Referências foram examinadas visualmente na auditoria anterior; conceitos e diagramas fundamentam a proposta, não foram copiados textos, partituras ou exercícios. Lacerda/Med organizam notação cedo; Clube preserva teclado antes da pauta. Ramires/Figueiredo inspiram organização e aplicação nominal; parâmetros de jogo, receitas e indicadores são autoria do Clube e não eficácia demonstrada pelos autores. Nenhuma pesquisa externa de eficácia nesta consolidação. Bibliotecas/áudio citados na v1 são referências de implementação, licenças não verificadas nesta entrega.
## 11. A confirmar com César e Renan / piloto
- Linguagem de oitava, uso do teclado como representação comum, adequação das melodias de até cinco notas e exploração sem legendas.
- Audibilidade em celulares, ataques, repetições, timbre, conforto e licenças das amostras.
- Gerador real: testar gabaritos, distractores, recortes e cotas; interface: rolagem, toque, confirmação, acessibilidade.
- Comparar 19/27 rodadas, retenção e transferência à T3, sem concluir eficácia a partir de redução de quantidade. Validar indicadores; verificar migração sem perda do progresso.
- Conferência documental e combinatória abstrata acompanha esta ficha; não houve teste do aplicativo, alunos ou áudio. Decisões adicionais de elaboração estão no registro de fechamento.
