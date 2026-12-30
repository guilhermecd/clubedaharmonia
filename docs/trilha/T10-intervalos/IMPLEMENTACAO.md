# T10 · Implementação (fase 12)

Registro da implementação da T10 (branch `feat/t10-intervalos`, 29/12/2026). A fonte é a [FICHA](FICHA.md) (normativa) e o [CONFIGURACAO.yaml](CONFIGURACAO.yaml) (dados) desta pasta, aprovados pelo Guilherme em 20/12/2026 ([registro](APROVACAO-E-INTEGRACAO.md)). Objetivos, receitas, cotas, progressão e correção são os da ficha; o que ela deixou em aberto e foi decidido aqui está em [Decisões a revisar](#decisões-a-revisar).

| | Situação |
|---|---|
| **Implementação** | completa: as 79 famílias, os 28 níveis e as 30 receitas |
| **Decisões desta fase** | **propostas**, aguardando a revisão do Guilherme |
| **Disponibilidade** | aberta na homologação e no desenvolvimento (`STAGE_AVAILABILITY=implemented`); não autorizada para produção, ambiente ainda não publicado (`AUTHORIZED_STAGES` vazia desde 30/12/2026) |
| **Validação pedagógica** | V1–V5 pendentes ([protocolo](VALIDACAO-PEDAGOGICA.md)); nenhum especialista nem aluno avaliou a T10 |
| **Fora desta fase** | Laboratório de Intervalos, modelo híbrido (29 rodadas), CP da C22, outros timbres, intervalos compostos |

## Estado em que a T10 foi retomada

Só havia documentação: nenhum código, gerador, tela ou som ([registro de aprovação](APROVACAO-E-INTEGRACAO.md), seção 1). O desenvolvimento estava parado à espera do ciclo do motor (Fases 11.1 a 11.3, correções de consistência e motor da rodada inteira, PRs #82 a #86).

## O que existe

11 partes, 28 níveis, 28 objetivos, 79 famílias, 30 receitas (26 regulares, a revisão N1 e as formas A, B e C), 7 mecânicas (Relâmpago, Ouça e responda, Monte a sequência, Ache o erro, Ponha na pauta, Ache no instrumento, Pares), 28 cartões, competência C22 (dimensões a–i), 12 figurinhas (11 de bronze e a prata). D11: **40 rodadas boas** no mínimo.

| Assunto | Onde |
|---|---|
| Intervalos entre alturas escritas (26 classes, inversão, cruzamento) | `packages/theory/src/written-interval.ts` |
| Famílias e receitas | `packages/games/src/interval/` (`t10-read`, `t10-build`, `t10-listen`, `t10-context`, `t10-cards`, `t10-v2`); etapa em `trail/t10.ts` |
| Contrato | tipo novo `noteInterval` (`interval/questions.ts`); `listen`, `find`, `place`, `scaleSequence` e `keyPairs` estendidos |
| API | DTOs em `apps/api/src/games/dto/questions/`, Swagger, `openapi.json`; `apps/api/test/t10.e2e.test.ts` |
| Telas | `apps/web/src/games/IntervalView.tsx`; extensões em `FindView`, `PlaceView`, `ListenView`, `KeyPairsView`; textos em `game-text/interval-text.ts` e `packages/i18n` (`interval`) |
| Cartões e figurinhas | `components/organisms/interval-cards.ts`, `components/atoms/stickers/catalog.ts` |

**Banco:** nenhuma migração.

## Decisões a revisar

Propostas desta fase. Nenhuma muda objetivo, cota ou critério de passagem.

1. **Um tipo de pergunta novo, `noteInterval`,** para as perguntas de ler, medir e nomear pares escritos. Construir, ouvir, ordenar e ligar usam os tipos que já existiam.
2. **O exemplo resolvido no cartão nunca é perguntado naquele nível** (regra da ficha), conferido no sorteio (`cardExampleFree`).
3. **Ache no instrumento em silêncio:** o aluno escolhe a tecla, pode trocar, e confirma em "Pronto"; depois da resposta toca o par dele e o par certo. Tecla uma oitava fora é ✗, nunca parcial.
4. **Ponha na pauta:** ✓ só a escrita pedida; `~` para o lugar certo com outro sinal, a oitava trocada ou a mesma tecla com outro nome; ✗ o resto. O ♮ de cortesia é aceito.
5. **IN39 (o que o ouvido não prova):** o cartão errado é sempre "N semitons ouvidos provam tal classe", e há sempre um cartão verdadeiro com "podem ser".
6. **Alcance por família:** IN34 usa nomes usuais; IN40 e IN41 incluem Mi♯, Fá♭, Si♯ e Dó♭; IN52 e IN54 invertem justos, maiores e menores de 2ª a 7ª; IN43 a IN47 não pedem uníssono justo nem 2ª diminuta; IN33 não pede uníssono justo.
7. **IN29 descendo parte da tônica de cima:** da tônica ao 3º grau, descendo, é 6ª menor. É correto e mais difícil do que parece: pergunta para a V1.
8. **Pares só com nomes** (`Dó ↑ Mi`) partem sempre da oitava 4, que não aparece; o mesmo par de nomes não volta na rodada em nenhum outro desenho.
9. **IN64 e IN68** perguntam ora a maior, ora a menor distância; **IN79** tem três opções no bloco 5/6/7 semitons.
10. **Volume do par harmônico:** 3 dB a menos em cada nota, com silêncio até a duração do par melódico, para nem o volume nem a duração entregarem a resposta. Provisório até calibrar em aparelho.
11. **Modalidade gravada:** de ouvido conforme o YAML; o que o aluno constrói é `constructive`; IN15, IN21, IN30, IN45, IN53, IN55, IN56 e IN57 (sem par escrito para ler) são `conceptual`; o resto, `visual`.
12. **Pares com palavras:** número e marca de certo/errado ficam embaixo das palavras, não sobre elas (`words` no `PairsBoard`; as outras etapas não mudam).

## Auditoria técnica

### Diversidade

Nenhuma solução própria: a T10 usa a assinatura, as candidatas por lugar, a rodada inteira e a memória das 3 últimas rodadas do motor. Os 28 níveis entram sozinhos em `v2/diversity.test.ts`, com limite **zero** para a repetição dentro da rodada (`noDuplicateSemanticStimulus` da ficha).

Medição de 29/12/2026: 60 históricos de 5 rodadas em cada nível, com a memória ligada.

- **Dentro da rodada:** nenhuma questão repetida em 8.400 rodadas.
- **Entre rodadas** (questões já vistas nas 3 rodadas anteriores do nível): 0 a 0,1% em 23 níveis. Cinco repetem, porque alguma família tem menos questões do que quatro rodadas pedem:

| Nível | Volta de questões | Família | Questões diferentes | Cota |
|---|---:|---|---:|---:|
| T10.5 N2 | 29,3% | IN30 (Pares 6ª/7ª e semitons); IN29 | 4; 18 | 3; 3 |
| T10.4 N1 | 27,5% | IN21 (Pares justos e semitons) | 4 | 3 |
| T10.8 N1 | 17,4% | IN53 (número da inversão) | 8 | 3 |
| T10.8 N2 | 9,7% | IN55 (nome da inversão) | 26 | 4 |
| T10.3 N1 | 5,6% | IN15 (semitons em tons) | 12 | 3 |

**Universo e cota, conferidos antes da montagem:** toda família tem mais questões do que a sua cota (teste "universes and quotas"). As outras 73 vão de 28 (IN08) a mais de 1.000 questões na amostra; número amostrado, portanto mínimo, não total.

A IN21 e a IN30 são conteúdo finito (três ligações escolhidas entre quatro classes, sempre a mesma tabela): a repetição entre rodadas é de fluência. **Decisão do Guilherme:** aceitar como fluência, como nos 11 níveis da Fase 11.3, ou rever as cotas depois da V3. Recomendo aceitar.

### Som

Toda atividade com som tem teste das alturas que chegam ao player contra a teoria (diretriz de [arquitetura.md](../../arquitetura.md), seção 3): registro, 500 ms por nota, ataque a cada 650 ms, 700 ms entre estímulos, simultaneidade do harmônico, dois ataques no uníssono melódico. Conferido também que o registro não entrega a distância, que comparação parte da mesma nota e correspondência, de outra, e que nenhuma pergunta de ouvido pede classe ou grafia. Os cartões são conferidos contra alturas escritas à mão.

### Correção musical

Cada resposta sorteada é recalculada por um segundo cálculo, independente do código do jogo (`t10-test-oracle.ts`), que confere que só uma opção é certa. As pautas ficam dentro do alcance da ficha, com um sinal no máximo por nota.

### Defeitos encontrados e corrigidos

- Os textos das perguntas de ouvido da T10 (`t10…`) caíam nos da T1, pelo prefixo `t1`; agora um teste percorre toda pergunta dos 28 níveis e exige texto completo.
- Nos cartões desenhados faltava o ✓ e o ✗ (só a cor dizia o certo); no Pares, a marca cobria as palavras.
- Na IN72 (ouvir e tocar a segunda nota), as teclas ignoravam o toque até o som terminar sem ficarem desabilitadas, e a tela de 360×800 passava 16 px; achado pela suíte inteira do navegador.
- O retorno de erro nas perguntas de ouvido mandava "contar o pulso", conselho da T5.

### Verificação

- **theory, games, API e front:** suítes completas; o resultado final e o do CI estão na descrição do PR.
- **Navegador** (`apps/web/e2e/t10.spec.ts`): uma rodada toda certa em cada um dos 28 níveis, cabendo na tela, em 412, 360×800 e computador.
- **Só em navegador de teste.** Nenhum aparelho real, nenhum teste auditivo com pessoas.

## Auditoria pedagógica

Conferência do código contra a ficha feita na própria implementação; **não é parecer independente**.

| Exigência da ficha | Situação |
|---|---|
| Número e distância separados, sem definir intervalo só por semitons | Atendida (T10.2 e T10.3; IN16 a IN18) |
| Ouvido mede semitons, nunca grafia | Atendida; é o assunto da IN39 e do retorno do trítono |
| Inversão muda uma nota de oitava, não a ordem | Atendida; o cartão da T10.8 diz isso |
| Revisão com origem, um item de cada parte anterior e duas escutas | Atendida; objetivo de origem gravado com O27/O28 |
| Uma ordem só por tela, Dó-Ré-Mi, sem número de oitava | Atendida |
| Balancear subida e descida, claves de sol e fá | Atendida no sorteio; carga real a medir na V3 |
| Sete colocações em T10.7 N2 (T10-D08) | Implementada como aprovada; medir fadiga na V3 |

Pontos que eu levaria ao César e ao Renan: a decisão 7 (IN29 descendo), o rigor da T10.6 N3 (Sol–Si♯, Fá♭) para alunos de 8 a 11 anos, a distância 8–11 semitons de ouvido (T10.9 N4) e o tamanho da etapa: 40 rodadas boas, a mais longa da trilha até aqui.

## Dependências pedagógicas não validadas

A T10 foi feita sem esperar a validação das etapas anteriores, com autorização do Guilherme. Se uma destas mudar, a T10 é revista:

| Etapa | O que a T10 usa | Pendência | Partes afetadas |
|---|---|---|---|
| T1 | contorno (sobe, desce, fica igual) | V1–V5 e calibração auditiva | T10.1, T10.9 |
| T2 | nomes e teclas | V1–V5 | T10.3, T10.4, T10.7 |
| T3 e T4 | leitura nas duas claves, linhas suplementares | V1–V5 | T10.2, T10.4 a T10.8 |
| T5 e T6 | figuras e compasso | V1–V5 | T10.10 N2 (IN76–IN79) |
| T7 | semitom, sinais, enarmonia | V1–V5 | T10.3 a T10.9 |
| T8 | escala maior e graus | V1–V5 | T10.5 N2 (IN29), T10.10 N1 |
| T9 | armadura e acidente local | V1–V5; C21.b com cobertura insuficiente; modo compacto e crescimento da pauta provisórios | T10.10 |

## Pendências

- **Revisão do Guilherme:** as decisões 1 a 12 e a repetição entre rodadas da T10.4 N1 e da T10.5 N2.
- **V1–V5** e as pendências T10-P02 a P10 do [registro de decisões](REGISTRO-DE-DECISOES.md). Esta fase entrega o gerador, as cotas e a notação que a T10-P03 e a T10-P09 pedem para conferir; as duas continuam abertas até a V2.
- **Calibração do som em aparelhos reais** (500/650/700 ms e os 3 dB do par harmônico).
- **Autorizar para produção:** acrescentar `T10` a `AUTHORIZED_STAGES`, só com autorização e depois das validações. **Reverter:** tirar a etapa de `STAGES`; não há migração a desfazer.
