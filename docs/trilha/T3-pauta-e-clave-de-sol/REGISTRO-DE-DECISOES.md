# Registro de decisões específicas — T3 v2.0

17/12/2026. As 13 decisões de arquitetura e cinco complementares foram aprovadas expressamente nesta conversa. Consolidação documental; nenhuma validação prática. O registro de aprovação anterior é histórico e está preservado em originais. A ficha e o YAML são fontes de especificação; o registro não os substitui.

| ID | Decisão | Escopo aprovado |
|---|---|---|
| T3-D01 | Preservar 8 partes e 16 níveis | Manter IDs e reorganizar objetivos internos. |
| T3-D02 | Correções conceituais e bibliográficas | Pauta sem clave não fixa altura específica; função da clave; Dó central; referências precisas, inclusive Guest. |
| T3-D03 | Metodologia de leitura combinada | Sol inicial, referências adicionais após ensino, leitura relacional e reconhecimento direto. |
| T3-D04 | Exploração guiada da pauta | Atividades interativas introdutórias fora da pontuação independente. |
| T3-D05 | Antecipar Ponha na pauta | Escrita elementar em T3.4, T3.5 e T3.6, sem eliminar desenvolvimento da T4. |
| T3-D06 | Preservar alcance e notas sem haste | Dó4–Sol5 na escrita avaliada; somente linha suplementar inferior do Dó4; sem avaliação rítmica. D03 geral sobre hastes na T4/T5 permanece em aberto. |
| T3-D07 | Precisão de registros e teclado | Referência de registro não reveladora, rolagem neutra e teclado de 15 brancas nos níveis avançados. |
| T3-D08 | Leitura de sequências | Monte a sequência nominal e instrumental; sem avaliação cronometrada; repetições válidas. |
| T3-D09 | Reestruturar Ouça e responda | Melodias de 3–5 notas, referência inicial sonora e escrita, distratores com diferenças posteriores, relações de vizinhança e igualdade no N2. |
| T3-D10 | Receitas e gabaritos | Dez itens, equivalências, parciais, variedade viável e recuperação de todas as partes. |
| T3-D11 | Atualizar matriz | 16 objetivos; detalhar C08/C09, manter 16 IDs transversais e evidência por item. |
| T3-D12 | Autorizar piloto híbrido | 17 rodadas mínimas, 10 itens independentes, 8 acertos, duas aprovações acumuladas no final; D11 geral permanece comparador de 25 rodadas. Não autoriza implantação definitiva. |
| T3-D13 | Acessibilidade, retenção e migração | Legibilidade, feedback, preservação de progresso, indicadores e revisão experimental. |

| ID | Decisão | Estado |
|---|---|---|
| T3-P01 | Posição inicial e alcance de Ponha na pauta | Aprovada em 17/12/2026; incorporada |
| T3-P02 | Referências de registro e teclado | Aprovada em 17/12/2026; incorporada |
| T3-P03 | Dificuldade e distratores auditivos | Aprovada em 17/12/2026; incorporada |
| T3-P04 | Sequências e correção parcial | Aprovada em 17/12/2026; incorporada |
| T3-P05 | Cotas de construção e revisões | Aprovada em 17/12/2026; incorporada |

## Decisões de elaboração (sem nova alteração arquitetural)

IDs das famílias e jogos como rótulos documentais; receitas O15/O16 especificadas segundo as cotas aprovadas; rótulos de modalidades e exemplos originais; mapeamento posição/MIDI; AR 2–1–1 alternado; critérios para itens inválidos e âncoras; limites de feedback e acessibilidade. São operacionalizações da aprovação, não comprovação de implementação. O08 usa comparação CP sem a distância mínima de O03; O13 AF usa duas opções de última altura e referência inicial, sem revelar a sequência. As opções de escrita com nome repetido são múltiplas quando o enunciado não restringe registro. Para O14, a condição de final comum foi explicitada como subconjunto da cota de prefixo comum, compatível com o registro aprovado. Caso o gerador não possa atender a condição, regenerar, não relaxar silenciosamente. IDs novos não representam APIs existentes. D11 permanece regra geral; D03/D17 gerais em aberto. T4 deve recuperar escrita, sem modificar sua ficha automaticamente.

## Estado e pendências

Aprovadas e especificadas: 18 decisões. Não validadas: áudio, renderizador, gerador, usabilidade, migração, retenção, fluência, transferência, licenças, indicadores e eficácia do piloto. Preservar originais e versão ativa de CONFIGURACAO no repositório até atualização coordenada com implementação. Nenhuma regra definitiva nova de passagem. Ver conferência.

## Fase 11.3: diversidade das receitas (Frente C, 28/12/2026)

Decisões do Guilherme sobre a [auditoria de repetitividade](../../auditorias/repetitividade/DECISOES-PEDAGOGICAS.md), com os números do motor real depois das Frentes A e B ([comparativo](../../auditorias/repetitividade/COMPARATIVO-FASE-11-3.md)). Repetição na rodada = % das 10 questões que repetem outra da mesma rodada; sobreposição = % das questões que já estavam na rodada anterior do mesmo aluno no nível.

| ID | Decisão | Justificativa |
|---|---|---|
| T3-FC1 | T3.3 N1: Repetição aceita como fluência (sem mudar a receita). O NM pede 4 questões e só tem 4 (as notas apresentadas na T3.3), e toda rodada mostra as 4. | Ampliar as notas anteciparia a T3.4; nomear as notas recém-apresentadas até automatizar é o objetivo do nível. |
| T3-FC2 | T3.5 N1: Repetição aceita como fluência (sem mudar a receita). O NM pede as 5 notas novas e mostra as 5 em toda rodada. | As 5 notas são o conteúdo da parte; o CP (comparar alturas, 40 formas) já varia a operação com as mesmas notas. A alternativa NM×4 · CP×3 ficou adiada (T3-FC3). |
| T3-FC3 | Alterações de cota na T3.4 N1 (NM×5 · SP×3) e na T3.5 N1 (NM×4 · CP×3) adiadas para a validação pedagógica (V1–V3 com os professores e alunos). | A repetição dentro da rodada já é baixa nas duas (0,9% e 1,8% com as Frentes A e B); a proposta reduz a sobreposição com a rodada anterior (48% → 30% e 59% → 41%), mas a T3 está em produção e a troca muda a proporção entre nomear e localizar/comparar. Decidir com evidência de alunos. |
