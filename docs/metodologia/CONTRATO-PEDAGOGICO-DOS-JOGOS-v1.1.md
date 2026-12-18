# Contrato pedagógico dos jogos — v1.1

18/12/2026. CT-D05/06 e P03/P04 aprovadas; extensão T7-R10/R07. [v1.0](CONTRATO-PEDAGOGICO-DOS-JOGOS.md) preservada. Não é contrato de API. Regras locais de cada objetivo prevalecem sobre padrões gerais nos casos de exceção autorizada. Oito mecânicas, revisão mixed é orquestração, laboratório é guiado.

| ID de referência | Jogo | Acerto integral | Diagnóstico parcial e exceções |
|---|---|---|---|
| lightning | Relâmpago | Seleção semanticamente válida | Regra específica, não inventar parcial |
| listen | Ouça e responda | Resposta corresponde ao estímulo | Replay livre; áudio necessário para evidência auditiva; falha técnica inválida |
| find | Ache no instrumento | Tecla/conjunto solicitado | Nome certo oitava errada ~ quando tarefa exige altura exata e prevê parcial nominal; aceitar todas as ocorrências válidas se só nome |
| sequence | Monte a sequência | Ordem e elementos solicitados, repetições permitidas conforme objetivo | Componentes de nome/altura/posição; primeiro dado não pontua; soma igual não comprova ritmo; 3 cartões únicos completos admitem 3/1/0 posições |
| pairs | Pares | Três correspondências bijetivas corretas | 1 ~; 0 ✗; 2 impossível; três durações/alturas distintas conforme tarefa |
| spot | Ache o erro | Único erro conforme enunciado | Exatamente um cartão errado, sem pistas por repetição de rótulo; terceira linha aceita duas direções em hastes |
| place | Ponha na pauta | Posição dentro do conjunto válido, registro exato quando pedido | Sem gabarito na posição inicial; referência e alcance por objetivo; staff-placement alias documental T3 |
| fill | Complete os tempos / Monte o compasso | Duração, composição e condições exatas | ~ diferença ≤1 tempo ou soma certa e composição errada; ✗ diferença >1 tempo; quantidade fixa; ordem livre dentro das condições. Prefixo T6 não conta como nova peça. Contrato futuro |

## Equivalências e critérios

Equivalência nominal (mesmo nome, oitava distinta) ≠ MIDI (mesma altura entre claves) ≠ posição gráfica válida ≠ duração total ≠ assinatura sonora (início, duração, ataques e silêncios) ≠ construção válida (soma/composição). Mínima e duas semínimas têm igual soma, não mesmo ritmo; mínima e duas semínimas ligadas de mesma altura podem ser sonoramente equivalentes, não colocar como alternativas sonoramente distintas. Notação da T6 precisa caber no compasso. Não exigir grafia além do objetivo nem corrigir silenciosamente resposta do aluno. Aritmética inteira em unidades de semicolcheia (4 por tempo, 8/12/16 por compasso). Gabaritos específicos e componentes diagnósticos preservados; nunca inferir competência apenas pelo jogo.

## Geração e validação

1. Selecionar objetivo/versão/origem e receita; definir alvo e gabarito(s), alcance, modalidade, distratores; comparar assinaturas e conjuntos semânticos.
2. Conferir cotas, limites de sequência e diversidade; 10 itens válidos. Balancear seleção simples por quantidade de alternativas: piso(n/k) ou teto(n/k), quando viável; excedentes rotativos, preservar ordem semântica. Multi-seleção, Pares, teclado, pauta e fill têm contratos próprios.
3. Não repetir gabarito/alvo semântico excessivamente nem considerar nova questão só por decoração/embaralhamento; máximo 3 famílias consecutivas, regras específicas locais prevalecem, Sim/Não ≤2 e T5/T6 zero. Jogos longos até 3, principal até 4, exceções por objetivo (T4 O08/09 10 escritas; T5 O11 4 Pares + 2 erros; O12–14 quatro fill; revisões mais famílias). Preservar as exceções de T1–T4 registradas nas fichas, inclusive rodadas de família única quando justificadas. Não flexibilizar regras obrigatórias silenciosamente; regenerar ou registrar impossibilidade.
4. Durante avaliação, ajuda neutra e replay permitidos; ocultar soma parcial ou destaque revelador, posição inicial de nota não pode ser gabarito. Em reconstrução auditiva ouvir a própria montagem apenas após confirmar. Ajuda reveladora antes de confirmar torna item guiado; substituir por independente equivalente. Se não houver substituto, rodada inconclusiva. Interrupção/falha não constitui erro musical.
5. Registrar ✓/~ /✗, componentes, condição, versão, origem, ajuda, momento e validade. ~ não pontua. Questão única, sem inflar amostra. Feedback explicativo, som correto e contraste; T5/T6 experimento enxuto separado, completo comparador. Não criar diagnóstico de aprendizagem por um item.

## Interface e QA

Alvos ≥48 px, texto ≥16 px, notação real ampliável, contraste/símbolos, não depender exclusivamente de cor, arraste ou velocidade. Teste de áudio e replay livre, interromper som ao avançar. Acessibilidade não é pista por si; alternativa visual não certifica audição. Validar gabarito exaustivamente em bancos finitos e propriedades/amostras reproduzíveis em bancos grandes; nenhuma falha crítica conhecida. Consultar [metodologia](METODOLOGIA-CLUBE-DA-HARMONIA-v3.2.md) e fichas específicas.

## Extensões locais T7

[Especificação v2.0](../trilha/T7-tom-e-semitom/revisao-v2.0/FICHA.md). find habilita pretas na T7, não muda regra T2. pitch_path variante find, não novo jogo: partida fixa não pontua, repetição após reversão válida, ✓ sequência exata, ~ ≥ceil(m/2) passos relativos corretos sem acerto integral, ✗ restante; confirmação com todas as casas preenchidas. sequence com distrator e alturas distintas, parcial local por casas móveis; nenhuma alternativa enarmônica concorrente quando alvo é som. place posição/registro e sinal, ✓ grafia exata; ~ condições de componentes (nome/posição, sinal/oitava ou altura equivalente) conforme ficha, sem pontuação; P4 principal T7.5 N3 até quatro. Pares 3/1/0 em bijeção de três. Distância MIDI ≠ direção ≠ nome/grafia ≠ sinal impresso ≠ alteração efetiva. listen registra contraste, correspondência e classificação independente separadas; D2 som→representação; replay livre, falha inválida; não estender feedback enxuto. T7.11 exceção explícita 10 famílias/10 itens, duas escutas, uma por parte anterior; origem, A/B/C D11 ou A/B piloto, D17 acumulativa. Não flexibilizar gabaritos/cotas; registrar impossibilidade. Laboratório não pontuado. Não é API nem autorização de código.


## Compatibilização pós-PR #29

Competências associadas ao objetivo, possibilidades da família e competências efetivamente exigidas pelo item são conjuntos distintos. Alvo pedagógico principal e pré-requisitos não criam hierarquia técnica ou crédito automático. Preparação com ajuda reveladora não é avaliação independente; evidência visual/auditiva depende do estímulo indispensável antes da resposta, não do feedback. Formato da tarefa é distinto. Revisão registra objetivo de revisão e origem, atribui evidência à origem e conta o item uma vez. Componentes e quase acertos são diagnósticos, não domínio ou passagem. CP, recuperação espaçada e piloto permanecem experimentais, sem novos bloqueios. Nenhum novo requisito de implementação T3 ou outras etapas é autorizado. Esquema clube-trilha/1 aprovado conceitualmente, conversão pendente de autorização; YAML preservados.

Precedentes: PRs #30/#31, docs/diferencas-T4-v2.md e docs/implementacao-v2/fase-2-t4.md. T4 v2.0 implementada e desativada; migração simulada. 14 níveis oficiais; relatório menciona 15, causa indeterminada, investigar separadamente. TRA O09: C09+C08+C07 conforme decisão aprovada; declarações original/revisão no código divergem, efeito em execução não verificado. Sem correção técnica neste PR. Histórico anterior preservado.
