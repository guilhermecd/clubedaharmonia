# T1 · Conferência documental v2.0

17/12/2026. Conferência realizada nesta entrega sobre ficha e YAML, por leitura e verificações estruturais/combinatórias locais. Não é teste do aplicativo, do gerador de produção, de áudio ou de aprendizagem. A aprovação das decisões é do proprietário, não certificação pedagógica.

## Resultado

| Verificação | Resultado |
|---|---|
| YAML externo e bloco na ficha | Idênticos byte a byte no conteúdo do bloco; leitura válida |
| Partes, níveis, objetivos | 7, 22, 22 IDs únicos consecutivos |
| Jogos avaliativos | 3; Laboratório guiado separado |
| Rodadas | 23 no piloto, 30 comparador D11; 230/300 itens mínimos independentes |
| Receitas | 22, todas com dez itens; famílias existentes no catálogo |
| Montagens | Cotas respeitadas; O06/O13 3, O10 4, O21 3, O22 1 |
| Ordem de famílias | Sequência possível com no máximo 3 consecutivas, salvo O09/O16/O20 (exceções aprovadas por princípio) |
| Gabarito por posição | Distribuição abstrata com diferença ≤1 por grupo de alternativas em todas as receitas; não certifica viabilidade conjunta de estímulos reais |
| Revisão O21 | 7 competências cobertas; extras C01/C02/C03 |
| Revisão O22 | 4 integrações, 1 recuperação de cada uma das seis competências anteriores |
| Recuperações | Famílias presentes nos objetivos de origem indicados |
| Originais | Quatro cópias idênticas aos arquivos de origem (SHA-256) |

## Conferência por objetivo

Distribuições por aridade são exemplos de cotas abstratas (ex.: 3: 2,1,1 significa quatro questões com três alternativas); não são uma lista fixa de posições. Montagem e X2 não entram nos grupos de seleção simples. A coluna de ordem é uma testemunha de viabilidade por tipo, não uma rodada que foi implementada. As exceções de família única variam classes/estímulos. Excedentes precisam alternar entre rodadas.

| Objetivo | Montagens | Itens auditivos | Cotas por aridade | Ordem possível de famílias |
|---|---:|---:|---|---|
| T1-O01 | 0 | 8 | 2: 4,4 / 3: 1,1,0 | CL CL CL CP CT CC CL CP CT CC |
| T1-O02 | 0 | 10 | 2: 5,5 | AG AA AG AA AG AA AR AG AA AR |
| T1-O03 | 0 | 10 | 2: 5,5 | AG AA AG AA AG AA AR AG AA AR |
| T1-O04 | 0 | 10 | 2: 5,5 | AG AA AG AA AG AA AR AG AA AR |
| T1-O05 | 0 | 10 | 2: 5,5 | AG AA AG AA AG AA AR AG AA AR |
| T1-O06 | 3 | 10 | 3: 3,2,2 | ATG ATO ATG ATA ATM ATO ATG ATA ATM ATO |
| T1-O07 | 0 | 10 | 2: 5,5 | DG DG DV DG DV DG DV DG DV DG |
| T1-O08 | 0 | 10 | 2: 5,5 | DM DM DG DM DG DM DG DM DG DM |
| T1-O09 | 0 | 10 | 3: 4,3,3 | DI DI DI DI DI DI DI DI DI DI |
| T1-O10 | 4 | 10 | 3: 2,2,2 | DC DC DC DO DC DO DC DO DC DO |
| T1-O11 | 0 | 10 | 2: 5,5 | TC TL TC TL TC TL TR TC TL TR |
| T1-O12 | 0 | 10 | 2: 2,2 / 3: 2,2,2 | TI TI TI TD TI TD TI TD TI TD |
| T1-O13 | 3 | 10 | 3: 3,2,2 | TTM TO TTM TTX TTI TO TTM TTX TTI TO |
| T1-O14 | 0 | 10 | 2: 5,5 | IF IW IF IW IF IW IR IF IW IR |
| T1-O15 | 0 | 10 | 2: 2,2 / 3: 2,2,2 | II II II IF II II IW II IF IW |
| T1-O16 | 0 | 10 | 3: 4,3,3 | IE IE IE IE IE IE IE IE IE IE |
| T1-O17 | 0 | 10 | 2: 4,4 / 3: 1,1,0 | B2 BR B2 BR B2 BR BT B2 BR BT |
| T1-O18 | 0 | 10 | 2: 1,1 / 3: 1,1,0 / 4: 2,2,1,1 | B4 B4 B4 BC B4 B4 BD B4 BC BD |
| T1-O19 | 0 | 10 | 2: 2,2 / 4: 2,2,1,1 | B4 B4 B4 BR B4 BR B4 BR B4 BR |
| T1-O20 | 0 | 10 | 4: 3,3,2,2 | X1 X1 X1 X1 X1 X1 X1 X1 X1 X1 |
| T1-O21 | 3 | 10 | 2: 2,1 / 3: 1,1,0 / 4: 1,1,0,0 | CL AG DO TC II B4 X1 ATO DC TO |
| T1-O22 | 1 | 10 | 2: 2,1 / 3: 1,0,0 / 4: 1,0,0,0 | X2 X2 X2 CL X2 AA DO TL II B4 |

## Gabaritos simbólicos e espaço de variação

Foram enumerados pares ordenados de alturas internas na faixa MIDI 55–84, sem afirmar que todas essas alturas são audíveis no dispositivo. Resultados teóricos para os parâmetros da ficha:

| Família de níveis | Pares ordenados admissíveis |
|---|---:|
| O02 | 232 |
| O03 | 132 |
| O04 | 106 |
| O05 | 56 |
| O09 | 136 |

- O06: 500 trios crescentes com diferenças adjacentes de 3–7 semitons, 3000 ordens possíveis de apresentação. Mediana única porque as alturas são distintas. Três cartões únicos: das seis permutações possíveis, uma com três posições certas, três com uma, duas com zero; exatamente duas corretas é impossível. O mesmo raciocínio vale para TO com durações distintas.
- O10: 9 padrões de sinais de duas transições e 27 de três transições, todos realizáveis em pelo menos uma sequência de alturas na faixa, usando passos de três semitons ou repetição. Para cada alvo há ao menos dois distratores que mantêm o primeiro movimento e diferem depois; é possível exigir ao menos um distrator com primeiro movimento igual. Cada sequência tem um único vetor de sinais. Nenhuma medida exata de intervalo é cobrada. Exemplos com reversões e repetição são viáveis; verificar cobertura conjunta no banco final.
- O13: quatro conjuntos distintos de três durações, seis permutações cada, 24 ordens possíveis antes de variar altura/timbre. Valores simbólicos não confirmam duração percebida.
- X2: três conjuntos possíveis de duas propriedades dentre três. Comparação de todos os nove pares gabarito/resposta: três acertos integrais e seis parcialmente corretos (um elemento comum). Zero elemento correto é impossível quando se escolhem exatamente dois. A distribuição 2/1/1 em uma rodada e alternância do excedente na outra produz cobertura 3/3/2 entre duas rodadas, em alguma ordem. Não confundir facilidade combinatória com dificuldade auditiva.
- O01: oito itens auditivos e dois conceituais; são evidências separadas. O21/O22 registram objetivos de origem, não apenas pontuação de revisão. A mínima de 230 questões do piloto inclui 228 auditivas e 2 conceituais, sem tentativas extras. No comparador são 296 auditivas e 4 conceituais (O01 repetido duas vezes).

## Limitações e pendências de validação

| Área | Verificação antes de implantação | Critério de aceitação documental proposto |
|---|---|---|
| Áudio | Ouvir cada família, registros comuns, ataques/término, ganho, timbre, estímulos de fronteira e todas as combinações X2; aparelhos/fones representativos | Contraste alvo claro, ausência de pista sistemática, conforto; retirar/ajustar estímulo ambíguo, registrar versão |
| Banco e sorteio | Gerar rodadas concretas, verificar cotas simultâneas, posição, classe, fonte, variedade e reposição | Todos os itens válidos, exatamente 10 independentes, gabarito único ou conjunto correto, cobertura respeitada |
| Interface | Separar tocar/responder, repetir, montar, confirmar, ajuda, falhas e acessibilidade | Sem confirmação acidental; reposição preserva cotas; símbolos/texto legíveis; sem pista visual indevida |
| Progressão | Comparar piloto híbrido e D11; testar 8/10, ~, reprovações, duas boas acumuladas | Reprovação não apaga boa anterior no piloto; nenhuma alteração em produção sem aprovação |
| Migração | Validar histórico v1, versões e desbloqueios manuais | Nenhum reinício automático; novos objetivos não demonstrados retroativamente |
| Professores | Linguagem, dois semitons, construção, pulso, fontes e integração | Aprovação pedagógica ou revisão documentada; não mudar obrigatoriedade silenciosamente |
| Alunos | Observar erros, carga, interesse, transferência, retenção, diferenças de faixa etária | Evidências contextualizadas, sem inferir eficácia de pequena amostra ou diagnosticar audição |
| Licenças e privacidade | Conferir fontes, créditos, autorização, coleta de dados de menores | Uso autorizado e minimização de dados; não gravar aluno |

Não foram renderizadas telas reais, reproduzidos arquivos de áudio, enumerados bancos concretos de timbre ou testadas as cotas conjuntas do gerador. Os parâmetros numéricos iniciais, exemplos, famílias, política de feedback, nomes dos campos e mapeamentos editoriais são especificações de autoria derivadas das aprovações, não resultados empíricos. O09 mantém pares na avaliação principal, trios com repetição em O10; C05 inclui discriminação direta BT, além do reconhecimento de fontes. A estrutura é suficientemente especificada para revisão técnica, não um contrato de API. A conferência transversal definitiva T1–T6 ocorrerá após as auditorias restantes.

## Integridade das cópias originais

| Arquivo | SHA-256 |
|---|---|
| METODOLOGIA-CLUBE-DA-HARMONIA.md | `4f6aa73e793d4ee9ad669ee05d38ac3828701d8f34abd25aa3b2da82c9b0e006` |
| REGISTRO-APROVACAO-T1-2026-12-17.md | `3bf2f99c532ae985f66146d723a4dc57dd2dfdd3d225028c42d515787899839a` |
| REGISTRO-DE-DECISOES.md | `35ebe97cf590ece7fcd25a05ee21895fd2eb010904fd64ecd7d956eaea3cfb60` |
| T1-o-som.md | `6c3ea0e7ff2a3bd5d74e0bedb30a35b96b08065564cd5c022345561d4b56849d` |
