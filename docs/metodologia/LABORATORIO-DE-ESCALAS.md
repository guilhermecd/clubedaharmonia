# Laboratório de Escalas — decisão conceitual

> **Especificação vigente (01/01/2027):** [Laboratório musical](../laboratorio/ESPECIFICACAO.md). Este documento fica como registro do conceito e das ideias das etapas. Três pontos dele foram substituídos em 01/01/2027:
> - **catálogo por etapa** (seções 1, 3 e 4, e a liberação por parte da extensão T9): tudo fica aberto a todos os usuários, desde a T1;
> - **lista reduzida de tônicas** (seção 4): valem as 21 combinações de nota e alteração;
> - **adiamento dos acidentes dobrados** (seção 4): entram, como "grafia menos usual".

18/12/2026 · Conceito aprovado pelo proprietário do projeto nesta data. Especificação detalhada, validação e implementação pendentes. Este documento registra a decisão transversal; não substitui fichas ou configurações vigentes.

## 1. Finalidade e decisão aprovada

Disponibilizar um ambiente opcional de exploração, prática personalizada e aplicação de escalas, separado da progressão obrigatória. O aluno poderá escolher a nota tônica, sua alteração (natural, sustenido ou bemol, quando disponível) e a modalidade de treinamento. O catálogo e as atividades crescem conforme os conhecimentos ensinados. Não criar um nível obrigatório por escala, nem exigir a participação para desbloquear etapas. Participação não comprova automaticamente domínio.

Justificativa: favorecer autonomia, prática focalizada e generalização da estrutura da escala sem ampliar artificialmente a trilha. Benefícios são hipóteses pedagógicas a validar, não resultados demonstrados.

## 2. Relação com a T8 e D18

A [ficha T8](../trilha/T8-escala-maior/FICHA.md) já prevê laboratório opcional não pontuado com cinco escalas, criação de até 12 alturas e comparação auditiva de sequências de graus. A ampliação conceitual aprovada aproveita essa base, não cria uma obrigação adicional nem altera C20, receitas, objetivos, níveis ou cobertura exigida. Preservar ausência de instrumento físico ou canto obrigatório, apoio gradual e exploração não pontuada, conforme metodologia v3.3 e [D18](../validacao/REGISTRO-APROVACAO-D18.md).

D11 e D17 permanecem vigentes; híbrido, CP e recuperação espaçada mantêm seu caráter experimental. Treino escolhido pelo aluno não equivale a amostra independente de domínio; eventual uso de evidências depende de protocolo próprio aprovado.

## 3. Evolução prevista

| Etapa | Possibilidades de exploração |
| --- | --- |
| T7 | Tons, semitons e acidentes como preparação; modo opcional detalhado na ficha T7, inativo e pendente de validação. |
| T8 | Estrutura e construção de escalas maiores, graus, teclado, pauta, escuta e aplicação. |
| T9 | Armaduras de clave, somente após aprovação do conteúdo correspondente. |
| Posteriores | Expansão conforme conhecimentos e decisões de cada etapa. |

As modalidades são possibilidades de produto, não requisitos de implementação já aprovados. Respeitar a [transição T8–T9](../trilha/T8-escala-maior/TRANSICAO-T9.md).

## 4. Catálogo proposto — pendente de aprovação detalhada

- Referências da T8: Dó, Sol, Ré, Fá e Si bemol maiores.
- Expansão sugerida: Lá, Mi, Si, Mi bemol, Lá bemol e Ré bemol maiores.
- Expansão posterior: Fá sustenido, Dó sustenido, Sol bemol e Dó bemol maiores.
- Escalas com grafias que exijam acidentes duplos: adiar até ensino e decisão específicos.

As 15 grafias convencionais correspondem a 12 classes de altura de tônica no temperamento igual. Não confundir equivalência sonora com identidade de grafia. Não liberar automaticamente todas as 21 combinações de nota e alteração. A seleção deve oferecer apenas combinações autorizadas pelo catálogo da etapa. O momento exato de liberação das escalas adicionais está pendente; não antecipar armaduras na T8.

## 5. Especificação futura

Definir catálogo por etapa, interface de seleção, modalidades e famílias reutilizáveis, parâmetros de geração, grafia e gabaritos, feedback, acessibilidade, áudio, persistência e eventual evidência de aprendizagem. Separar exploração com ajuda de resposta independente. Testar legibilidade em celulares, ausência de pistas indevidas e validade das combinações. Submeter a revisão conceitual e pedagógica e testes com usuários conforme plano vigente antes de ativação.

A arquitetura mais ampla de trilha, revisão e laboratórios musicais é proposta para discussão, não decisão de reorganização do aplicativo.

## 6. Registro e limites

Aprovação explícita do conceito e autorização para documentar: proprietário do projeto, 18/12/2026, conversa central de governança. Este registro é a fonte específica da decisão; não atribui novo identificador geral D sem harmonização futura. Nenhuma alteração de código, configuração ativa, progressão, matriz ou fichas nesta entrega. Não implica autorização de implementação, migração ou ativação. Validação humana e especificação detalhada pendentes.


### Extensão T9
Preservar T8. L01 observar armaduras nas claves (.2/.3, associação .4); L02 comparar escrita local e armadura (.1 Dó/Sol/Fá, .2 Ré, .3 Si♭); L03 construir/converter (.5); L04 ler/tocar (.6, locais após .7); L05 comparar áudio contextual (.8); L06 criar até 12 alturas, contexto métrico após .7. Lá/Mi♭ guiadas após .9. Apoio A3 demonstração, A2 parcial, A1 sob demanda, A0 sem pistas. Livre não pontuado; fora da escala não é erro salvo restrição explícita. Contexto monofônico 1–2 compassos 2/4 ou 4/4, semínimas/mínimas, ligaduras opcionais; livre sem métrica não aplica persistência ambígua. Alterar armadura reavalia estado local. Salvar criação por ação explícita, sem compartilhamento público proposto. Sem instrumento físico, canto, velocidade ou gate; treino escolhido não é evidência independente. Detalhes na ficha T9.

[Documentação T9](../trilha/T9-armaduras-de-clave/README.md)

### Integração preparatória T7 — 21/12/2026

A [ficha T7](../trilha/T7-tom-e-semitom/FICHA.md#laboratório-integrado-sem-ativação) detalha exploração opcional de passos, sinais, grafias e caminhos. Sem novo laboratório, nível, evidência automática, catálogo antecipado ou autorização de implementação/ativação. Reusar componentes existentes e avaliar V1–V5.
