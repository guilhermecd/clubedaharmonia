# T11 · Implementação (fase 13)

Registro da implementação da T11 (branch `feat/t11-escalas-menores`, 29/12/2026). A fonte é a [FICHA](FICHA.md) (normativa) e o [CONFIGURACAO.yaml](CONFIGURACAO.yaml) (dados) desta pasta, aprovados pelo Guilherme em 20/12/2026 ([registro](APROVACAO-E-INTEGRACAO.md)). Objetivos, receitas, cotas, progressão e correção são os da ficha; o que ela deixou em aberto está em [Decisões](#decisões).

| | Situação |
|---|---|
| **Implementação** | completa: 10 partes, 23 níveis e objetivos, 48 famílias, 25 receitas, 23 cartões, 11 figurinhas |
| **Decisões desta fase** | pedagógicas **aprovadas** pelo Guilherme em 29/12/2026 ([T11-I01 a I06](REGISTRO-DE-DECISOES.md#decisões-da-implementação-29122026)); a repetição entre rodadas, provisoriamente, até a V3 |
| **Disponibilidade** | aberta na homologação e no desenvolvimento (`STAGE_AVAILABILITY=implemented`); fechada em produção (`AUTHORIZED_STAGES` continua T1–T4) |
| **Validação pedagógica** | V1–V5 não iniciadas ([protocolo](VALIDACAO-PEDAGOGICA.md)); nenhum especialista nem aluno avaliou a T11 |
| **Fora desta fase** | laboratório (Fá♯ e Dó menor), modelo híbrido, CP da C23, dia 30 |

## O que existe

| Assunto | Onde |
|---|---|
| Escalas menores (três formas, relativas, homônimas, armadura) | `packages/theory/src/minor-scale.ts` |
| Famílias e receitas | `packages/games/src/scale/t11-*.ts` (`structure`, `forms`, `key`, `listen`, `music`, `common`, `v2`), sobre `minor-scales.ts`; etapa em `trail/t11.ts` e `trail/generated/t11.ts` |
| Contratos | nenhum tipo de pergunta novo: perguntas, opções e campos a mais em `pitch`, `listen`, `find`, `place`, `scaleSequence`, `keyPairs` e `noteInterval` |
| Telas | nenhuma nova; textos em `game-text/minor-scale-text.ts` e `packages/i18n` (`minor`) |
| Cartões e figurinhas | `components/organisms/minor-scale-cards.ts`, `components/atoms/stickers/catalog.ts` |
| Conferidores | `scale/t11-v2.test.ts` (gabarito refeito por uma tabela digitada à mão), `minor-scale-text.test.ts`, `minor-scale-cards.test.ts`, `TrailRound.test.tsx` (som), `apps/api/test/t11.e2e.test.ts`, `apps/web/e2e/t11.spec.ts` |

**Banco:** nenhuma migração. D11: **34 rodadas boas** no mínimo.

## Decisões

Nenhuma muda objetivo, cota ou critério de passagem.

**Pedagógicas (aprovadas em 29/12/2026; texto normativo no [registro](REGISTRO-DE-DECISOES.md#decisões-da-implementação-29122026))**

1. **Repetição entre rodadas** nos níveis de conteúdo finito: veja [Diversidade](#diversidade). Aceita provisoriamente, sujeita à V3 (T11-I01).
2. **T11.5 N1 tem um conteúdo só** (Sol → Sol♯ em Lá menor, a única tônica da ficha): as dez questões mudam de representação (nomes, pauta, clave, registro, som), não de música. Mantida (T11-I02); a V3 olha a transferência na T11.5 N2.
3. **Revisão T11.10 com tônica fixa:** a ficha fixa a tônica de cada família nas formas A, B e C. EMN02, EMN07, EMN25 e EMN29 ficam com **uma** questão possível; quem repete a forma depois de uma rodada ruim vê a mesma. É a mesma incompatibilidade com "novo item" registrada na T9 (T9-CS1). Mantida, com as exceções enumeradas na T11-I03.
4. **Cartão com o modelo da ficha:** Lá menor natural (T11.2 N1), Sol → Sol♯ (T11.5 N1) e Lá harmônica (T11.5 N3) estão no cartão porque a ficha os prescreve, e também são perguntados no nível. Na T11.3, ao contrário, Dó maior/Lá menor sai das perguntas EMN10 e EMN11 do N1, por estar no cartão. Aceito onde a ficha prevê (T11-I04).
5. **EMN44 (motivo) aceita toda resposta que cumpra as condições,** não só a guardada; três dos seis motivos têm uma solução só. Aprovado (T11-I05).
6. **EMN32: sinal de precaução é aceito** (♭ que a armadura já dá, depois da barra); sinal errado no lugar certo é `~`. Aprovado (T11-I06).

**Técnicas**

7. **EMN41 toca 15 notas e mostra só a volta do 5 ao 8 ao 5** (7 nomes): é onde as formas diferem, e é o que cabe em 360 px.
8. **EMN42 toca a tônica antes,** como referência; sem ela, "mais perto da tônica" não teria resposta de ouvido.
9. **"Melódica clássica"** aparece sempre com o nome inteiro, e a direção só é dita quando muda as notas.
10. **Som** nos valores da ficha (400 ms por nota, ataque a cada 500 ms, 600 ms entre estímulos), provisórios até a V2; a T10 usa outros (500/650/700).

## Auditoria técnica

### Diversidade

A T11 usa a assinatura, as candidatas, a rodada inteira e a memória do motor, sem nada próprio. Entra sozinha em `v2/diversity.test.ts`, com limite **zero** dentro da rodada.

Medição de 29/12/2026: 60 históricos de 5 rodadas em cada nível e em cada forma da revisão, com a memória ligada (7.500 rodadas).

- **Dentro da rodada:** nenhuma questão repetida. A cota de toda família cabe no seu universo.
- **Entre rodadas** (questões já vistas nas 3 rodadas anteriores do nível): muito acima da T10, porque a ficha usa cinco tônicas e perguntas fechadas.

| Nível | Voltam | Famílias (questões diferentes / cota) |
|---|---:|---|
| T11.5 N1 | 100% | EMN18 (4/4), EMN19 (3/3), EMN23 (3/3) |
| T11.3 N1 | 78,5% | EMN10 (4/4), EMN11 (4/3), EMN12 (10/3) |
| T11.6 N1 | 66,0% | EMN24 (5/4), EMN25 (5/3) |
| T11.1 N1 | 59,6% | EMN02 (3/3), EMN01 (9/4) |
| T11.1 N2 | 49,1% | EMN02 (3/3), EMN01 (9/3) |
| T11.2 N1 | 45,3% | EMN05 (7/4), EMN08 (9/3) |
| T11.2 N2 | 31,7% | EMN07 (3/3) |
| T11.6 N3 | 25,1% | EMN29 (5/3) |
| T11.5 N2 | 24,7% | EMN19 (8/3) |
| T11.4 N2 | 23,9% | EMN15 (14/4), EMN16 (10/3) |
| T11.2 N3 | 21,5% | EMN07 (7/3) |
| T11.7 N2 | 19,6% | EMN34 (10/3) |
| T11.5 N3 | 15,8% | EMN21 (10/3) |
| T11.6 N2 | 13,8% | EMN27 (10/3) |
| T11.9 N2 | 11,3% | EMN47 (15/4) |
| T11.10 forma A / B / C | 50,4% / 12,8% / 23,8% | tônica fixa (decisão 3) |

Os outros sete níveis ficam entre 0,3% e 6,3%. Na revisão, a medição repete a mesma forma cinco vezes seguidas; o aluno que passa troca de forma a cada rodada boa.

**Leitura:** são tabelas curtas que a ficha quer de cor (relativas, graus 3, 6 e 7 em cinco tônicas). Mudar cota ou acrescentar tônica só para melhorar o número contraria a ficha. **O risco real é o aluno decorar a resposta em vez de entender;** é o que a V3 precisa olhar, começando por T11.5 N1 e T11.3 N1.

### Assinaturas antes e depois do banco

Conferidas em 29/12/2026 (`apps/api/test/t11.e2e.test.ts`): 300 rodadas gravadas em `game_sessions` (12 de cada nível e de cada forma da revisão) e lidas de volta, com as 48 famílias. As duas assinaturas de cada questão são iguais no sorteio, no registro lido do banco e depois do leitor validado.

No motivo (EMN44), a resposta guardada não entra na assinatura: trocada por qualquer outra resposta que a correção aceita, nos seis motivos, a assinatura é a mesma. Pela API, seis rodadas seguidas de um aluno que responde o motivo de outra forma certa saem iguais ao sorteio com o histórico esperado, e a rodada gravada não muda com a resposta.

### Correção musical e som

- Cada questão de 1.000 rodadas é resolvida de novo por uma tabela das quinze escalas digitada à mão, sem usar o código do jogo: todas têm uma resposta certa só (nas de opção).
- As alturas, os ataques e o registro que chegam ao player são comparados com passos em semitons escritos à mão (três formas subindo, ida e volta, motivo, nota depois da barra), e cada cartão, com as suas alturas.
- **O som foi validado só por software.** Nenhum aparelho real, nenhuma escuta com pessoas: volume, duração e clareza dos graus 6 e 7 esperam a V2.

### Defeitos encontrados e corrigidos nesta fase

- Na T11.7 N2, o rótulo da nota já escrita dizia "no mesmo compasso" mesmo com a barra no meio, e saía cortado em 360 px.
- Na T11.7 N1, a explicação falava só da armadura quando quem decidia era o sinal ao lado da nota.
- Na figurinha T11.7, o bemol encostava na clave.

## Dependências não validadas

A T11 foi feita sem esperar a validação das anteriores. Se mudarem, ela é revista: T7 (semitom e sinais: todas as partes), T8 (graus e caminho da escala: T11.1, T11.2, T11.9), T9 (armadura, acidente local e barra: T11.4, T11.7), T10 (3ª, 2ª aumentada: T11.1, T11.5).

## Arquitetura plug and play: o que a T11 mostrou

**Funcionou.** Nenhum tipo de pergunta, tela, rota, tabela ou regra de correção nova. Partes, níveis, cotas, objetivos e origens vieram do YAML por `pnpm sheets`. Rodada, memória, diversidade, progressão, relatório, álbum, Treino livre, Desafio do dia e retomada funcionaram sem código da T11. O que faltava entrou nas peças comuns: nome da escala por modo, legenda sobre as casas (`SequenceBoard`), barra de compasso no `StaffWriter`, duas escalas lado a lado no `PitchView`, perguntas de trechos de escala (`run-question.ts`) e pauta com armadura (`keysig/staff.ts`, `score.ts`, extraídos da T9 sem mudar o resultado).

**Não funcionou tão bem.** As 48 famílias exigiram gerador próprio: o YAML diz quantas e onde, não como sortear.

| | T10 (PR #88) | T11 |
|---|---:|---:|
| Famílias / níveis | 79 / 28 | 48 / 23 |
| Código novo (linhas) | 4.496 | cerca de 3.500 |
| por família | 57 | 72 |
| Tipos de pergunta / telas novos | 1 / 1 | 0 / 0 |

O total caiu; **o custo por família não**. A T11 tem perguntas mais variadas, e parte do código comum foi escrita agora. O que mais pesou foram os geradores e os textos, que não são configuração. O próximo ganho possível é reunir as perguntas repetidas entre T8, T9 e T11 ("qual cartão quebra a escala", "complete o trecho") num gerador que receba a escala. **Não fazer agora:** é refatoração da T8 e da T9. Avaliar ao começar a T12.

Outra limitação: a T11 precisou de textos escolhidos por `mode`, porque as frases da T8 diziam "escala maior". A T12 (acordes) terá o mesmo problema com "nota" e "acorde".

## Pendências

- **"Pronto" cortado em 1280×800** na pergunta com pauta e teclado (T11.7 N1): correção no componente compartilhado, registrada em [arquitetura.md, seção 6](../../arquitetura.md#pendência-pronto-cortado-em-1280800).
- **EMN13 na forma C volta depois de três rodadas** (50% na medição): a resposta gira com o número da rodada, e "relativa" e "homônima" têm uma questão cada. Vem do rodízio, não do currículo; fica fora das exceções da T11-I03. Pode melhorar num ajuste futuro do gerador, sem mudar a ficha.
- **V1–V5** e as pendências do [registro de decisões](REGISTRO-DE-DECISOES.md); calibração do som em aparelhos reais.
- **Abrir em produção:** acrescentar `T11` a `AUTHORIZED_STAGES`, só com autorização. **Reverter:** tirar a etapa de `STAGES`; não há migração a desfazer.
