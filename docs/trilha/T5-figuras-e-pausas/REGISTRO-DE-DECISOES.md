# T5 — Registro específico de decisões · v2.0

18/12/2026. As 15 decisões arquiteturais e 7 complementares foram aprovadas explicitamente nesta conversa. Registro de arquitetura de 17/12/2026 preservado fora desta versão e decisões consolidadas abaixo. D11 vigente; D17 resolvida: boas acumuladas; piloto T1–T5 experimental; T6 não modificada.

## Arquitetura — 15 aprovadas

| ID | Decisão | Alcance aprovado |
|---|---|---|
| T5-D01 | Preservar 8 partes e ampliar para 19 níveis | Manter IDs T5.1–T5.8; acrescentar T5.2 N3. |
| T5-D02 | Correções conceituais e bibliográficas | Duração relativa, unidade de tempo, pausas, ataques, barras de ligação; referências consultadas. |
| T5-D03 | Fortalecer a aprendizagem da pulsação | Distinguir pulso, ataques e duração; delimitar estímulo. |
| T5-D04 | Incorporar hastes em T5.2 N3 | Aplicar D03; reaproveitar recursos da antiga T4.8, com compatibilização. |
| T5-D05 | Preservar cinco figuras e valores fracionários | Semibreve até semicolcheia; reconhecer quartos de tempo, sem soma livre ou reconstrução complexa com quartos. |
| T5-D06 | Aprofundar proporções e pausas | Equivalências, continuidade do pulso, grafia inequívoca. |
| T5-D07 | Formalizar Complete os tempos | Preservar pedidos válidos; harmonizar peças e alternativas; aceitar toda solução válida. |
| T5-D08 | Reestruturar percepção rítmica | Duração isolada, ataques, subdivisão, silêncio e distratores significativos. |
| T5-D09 | Ampliar Monte a sequência | Repetições, três ou quatro cartões e correção diagnóstica. |
| T5-D10 | Receitas, gabaritos e revisão | Receitas propostas, sete partes cobertas nas revisões, incluindo hastes. |
| T5-D11 | Atualizar matriz | 19 objetivos, detalhar C10–C13, manter 16 IDs; C14 preliminar. |
| T5-D12 | Autorizar piloto híbrido T5 | 20 rodadas mínimas; 28 D11 como regra geral e comparador; 10 itens, 8 ✓, duas boas acumuladas no último nível. |
| T5-D13 | Laboratório do ritmo e acessibilidade | Exploração não pontuada, 80 BPM inicial, investigação de outros andamentos. |
| T5-D14 | Feedback sonoro experimental enxuto | Correto automático e escolhido quando útil; demais sob demanda. Não estender à T6 automaticamente. |
| T5-D15 | Retenção, continuidade e migração | Preservar progresso e histórico; recuperação experimental, preparar T6 sem modificá-la. |

## Especificação — 7 aprovadas

| ID | Decisão | Estado |
|---|---|---|
| T5-P01 | Pulsação, limites dos estímulos e andamento | Aprovada e consolidada |
| T5-P02 | Hastes, grafias e gabaritos visuais | Aprovada e consolidada |
| T5-P03 | Proporções, pausas e Pares | Aprovada e consolidada |
| T5-P04 | Complete os tempos | Aprovada e consolidada |
| T5-P05 | Banco auditivo e reconstrução rítmica | Aprovada e consolidada |
| T5-P06 | Receitas, balanceamento e revisões | Aprovada e consolidada |
| T5-P07 | Feedback sonoro, retenção e migração | Aprovada e consolidada |

A especificação completa está na [ficha](FICHA.md) e no [YAML separado](CONFIGURACAO.yaml), sem nova votação. D03: T5.2 N3 formal; recursos da antiga T4.8 preservados, histórico não concede aprovação automática. 

## Rastreabilidade e escolhas de elaboração

R01–R03 → D02/D03/P01; R04–R07 → D02/D04/D06/P02; R08–R10 → D07/D08/D09/P04/P05; R11–R15 → D01/D04/D05/D13/P02; R16–R18 → D06/D07/P03/P04; R19–R20 → D08/D09/P05; R21–R23 → D10/D11/P06; R24–R27 → D12–D15/P01/P07. Referências e critérios na ficha. Códigos de famílias, exemplos, campos YAML e receita concreta das revisões são escolhas editoriais, não alterações curriculares. O19 usa lado da haste (HL) como exemplo aprovado, podendo usar HE dentro das cotas. O18 distingue duas famílias semânticas de valor pela origem O05/O06, ainda que compartilhem FV. O15 valores isolados 1,2,4 tempos inteiros. O16 alvos com ao menos um B; O17 uma pausa interna e 3/4 cartões. Correção de montagem por soma e composição, distinta da reconstrução por assinatura. O11 seis tabuleiros e O12–O14 quatro fill são exceções deliberadas; medir fadiga. 

## Pendências

Validação docente e com alunos; áudio/relógio/envelope; gerador e balanceamento conjunto; renderização e acessibilidade; licenças; migração; comparação de D11/híbrido e feedback completo/enxuto; retenção e transferência. C14 e conferência transversal T1–T6 pendentes; D17 resolvida: boas acumuladas. Sem código, sem merge e sem alteração T6.


## Consolidação 20/12/2026
Base main ab037bc5e061a385f13a5bbe6a68cfdc734378de. As 22 decisões aprovadas são preservadas; textos anteriores registram a situação de 18/12. Novas escolhas de elaboração, submetidas à revisão neste PR:
- T5-C01: promover a documentação v2.0 à pasta principal, mantendo histórico Git, sem ativar conteúdo.
- T5-C02: aplicar D17 resolvida, D18 e contrato v1.3; híbrido inativo.
- T5-C03: O19 A/B/C com duas variantes novas, sem aumentar rodadas nem alterar objetivos.
- T5-C04: correção de redação no exemplo de quatro peças em três tempos.
- T5-C05: evidência auditiva condicionada à reprodução; invalidação/substituição independente, sem bloqueio CP.
- T5-C06: laboratório não pontuado e recuperação opcional, sem medir execução motora.
- T5-C07: O04 não dependerá do componente legado retirado no PR #47; validar interface atual antes de implementar.
- T5-C08: manter semínima-unidade apenas como convenção local; pausa de compasso inteiro, ponto, ligadura e métrica reservados à T6.
Nenhuma decisão de implementação, ativação, migração ou merge foi tomada.

## Fase 11.3: diversidade das receitas (Frente C, 28/12/2026)

Decisões do Guilherme sobre a [auditoria de repetitividade](../../auditorias/repetitividade/DECISOES-PEDAGOGICAS.md), com os números do motor real depois das Frentes A e B ([comparativo](../../auditorias/repetitividade/COMPARATIVO-FASE-11-3.md)). Repetição na rodada = % das 10 questões que repetem outra da mesma rodada; sobreposição = % das questões que já estavam na rodada anterior do mesmo aluno no nível.

| ID | Decisão | Justificativa |
|---|---|---|
| T5-FC1 | T5.2 N1: Repetição aceita como fluência (sem mudar a receita). FN e NF pedem 4 cada, com as 4 figuras ensinadas. | Associar nome e símbolo das 4 figuras até automatizar; não há outra figura sem antecipar conteúdo. |
| T5-FC2 | T5.3 N1: Repetição aceita como fluência (sem mudar a receita). O nível inteiro só gera 10 questões diferentes para uma rodada de 10 (3 figuras). | A proposta FV×3 · VF×3 · VC×4 só movia a repetição do FV para o VC (13,1% → 6,6% na rodada) e aumentava a sobreposição com a rodada anterior (88% → 94%); não foi adotada. |
| T5-FC3 | T5.3 N2: Repetição aceita como fluência (sem mudar a receita). O FV ("quanto vale a figura?") pede 4 e tem 4 questões possíveis, uma por figura da parte, e mostra as 4 em toda rodada. | O objetivo do nível é automatizar o valor de cada figura em tempos; perguntar o valor das 4 figuras a cada rodada é a prática pedida, e a T5 só ensina essas 4 figuras (semibreve, mínima, semínima e colcheia). VF (do valor para a figura) e VC (comparar valores) já variam a operação. |
| T5-FC4 | T5.5 N1: Repetição aceita como fluência (sem mudar a receita). RN ("como se chama esta pausa?") e NR ("qual é a pausa?") mostram as 4 pausas ensinadas em toda rodada. | Associar nome e símbolo de cada pausa nas duas direções é o objetivo do nível; as 4 pausas são todo o conteúdo da parte. O RP (pares de figura e pausa) varia a operação. |
| T5-FC5 | T5.7 N1: a receita AI×4 · AS×3 · AL×3 **fica como está**. | A proposta AI×3 · AS×4 reduzia a repetição dentro da rodada (14,8% → 4,4%) mas aumentava a sobreposição com a rodada anterior (55% → 62%): com 3 figuras ouvidas, cada rodada passa a mostrar todas. Sem ganho claro, a receita aprovada da ficha fica. |

## Correção de conformidade (motor da rodada inteira, 29/12/2026)

Defeito do gerador encontrado pela guarda permanente de diversidade (`packages/games/src/v2/diversity.test.ts`); nenhuma receita, cota ou conteúdo muda.

| ID | Correção | Justificativa |
|---|---|---|
| T5-CS1 | T5.4 N1: as três questões EQ (O08) passam a ter sempre uma de cada razão, 2, 4 e 8, em toda rodada. | A T5-P03 pede "nas três questões quantitativas O08 uma de cada". O gerador fixava a razão ausente só para O09 (três de quatro) e deixava O08 ao balanceamento comum das questões de 3 opções, junto com GC; nas rodadas 5, 7 e 8 (de cada 10) duas EQ pediam a mesma razão, e a 8 só tem uma questão (semibreve e colcheia), que saía repetida: 2% das questões do nível. Agora O08 sorteia a ordem das três razões, uma de cada. |
