# T12 — Auditoria crítica de autoria

Não é parecer independente, validação de professores/alunos ou teste do app. Main consultada a5efb05bd03ee4a119e6f0b91533c57b89ea64c7 (árvore c4dc4ab761ca073d1fe123d885a012018adbfd23); PRs #29, #32, #33, #34, #35, #37, #43, #44 e #45. Registro de implementação mostra Fase 6 aguardando; PR #43 já integrado, embora índice de implementação ainda diga fase 5 em revisão. Não corrigir esse estado transversal sem tarefa específica. Metodologia v3.4, contrato v1.3, decisões v3.4 e matriz v0.12; T7–T11 consultadas seletivamente, especialmente transições e ficha/configuração T11.

| ID | Achado / risco | Correção ou requisito residual |
|---|---|---|
| A01 | Plano histórico limitava maiores/menores; T10 já ensina 5d/5A | Incluir quatro qualidades com dois níveis por qualidade e comparação; D19 registrado. |
| A02 | “Todo acorde de três sons é tríade” | Delimitar tríade tertiana, distinguir ataques e classes, arpejo e duplicações. |
| A03 | ° ambíguo com diminuta de sétima | Cifra explícita m(♭5), (♯5), contexto de três sons; não aceitar m7(♭5) ou °7. |
| A04 | Raiz confundida com tônica/baixo | Parte própria de inversões; disposição aberta não altera inversão se baixo fica. |
| A05 | Aumentada simétrica | Sem raiz/inversão por áudio isolado; referências explícitas em toda avaliação de inversão. |
| A06 | Enarmonia confundida com grafia | Teclado altura; pauta e nome grafia; filtro auditivo de equivalências; excluir dobrados no catálogo. |
| A07 | Cifra fixa realização | Barra só para baixo membro no escopo; aceitar toda disposição superior válida quando liberdade indicada. |
| A08 | Alterar maior para menor por emoção ou registro | Comparações controladas, sem rótulo emocional; V2 teste de estratégias sem som, balanço e calibração. |
| A09 | Cotas fixas de fórmulas geram repetição de estímulo | Famílias estruturais contextualizadas com raízes/grafias variadas; não contar embaralhamento como item. V2 deve demonstrar variedade real. |
| A10 | Repetições da revisão não cobrem todas as famílias | Uma origem por parte, A/B/C, duas escutas e produção; CP separado, cobertura complementar quando insuficiente; não declarar domínio cruzado. |
| A11 | Construção por sequência poderia pontuar ordem de toque | `find` conjunto não ordenado, `sequence` ordem nominal, `place` grafia e simultaneidade; parcial não pontua. |
| A12 | Áudio de feedback confundido com escuta independente | soundRequired, reprodução integral, sem teclado sonoro durante reconstrução, invalidação/substituição; modalidades distintas. |
| A13 | Novas mecânicas sem infraestrutura disponível | Extensões locais de find/place, contrato pedagógico; V2 verifica viabilidade, sem código ou arquitetura imposta. |
| A14 | C24 e CP poderiam sobrescrever C21–23 | C24 proposta e dimensões a–j; complementar por operação; sem alterações retroativas. |
| A15 | Revisão final vira repetição integral T1–T11 | Encerramento integrador opcional e contextual, não nova etapa nem gate. |
| A16 | Páginas ilegíveis ou sumário tratado como leitura | Fundamentação distingue imagens de capítulos, índice e limitações (Ramires Harmonia parcialmente negra, CDs indisponíveis). |
| A17 | Excesso de afirmações sobre testes | Conferência local enumera catálogo, IDs, YAML e receitas; V1–V5, áudio, rendering do app, seeds, esquema, consumidores pendentes. |

## Limites residuais e prontidão

A ficha contém operações e gabaritos por família e exemplos de referência, mas não gerador executável ou banco exaustivo. Alguns exemplos de seleção gráfica descrevem as mutações em vez de materializar quatro partituras: especificação suficiente para autoria do gerador, não aprovação de seus estímulos concretos. A inspeção do repositório foi seletiva, não leitura integral de todas as versões históricas, dos PRs e da matriz; Fase 6 não tinha documento próprio disponível. Não há ensaio de áudio, acessibilidade, dispositivos, pilotos ou licença de amostras. As figuras são originais esquemáticas; não são renderização de um motor musical real. C24, catálogo, inclusão de quatro qualidades e inversões, parâmetros, 69 famílias, laboratório e encerramento opcional são decisões autônomas registradas. Conclusão da autoria não equivale a certificação de prontidão para ativar. Revisor deve resolver V1 e V2 antes de implementar. A documentação candidata não altera versões em produção.

## Auditoria da candidata 2.1 (continuidade da revisão 2.0)

| Famílias | Risco / decisão | Pendência |
|---|---|---|
| TR01–06 | Simultaneidade não determina qualidade; componente por grafia. | Pistas de ataque/áudio em V2. |
| TR07–12 | Letras finitas; enarmonia não substitui grafia. | Medir repetição real. |
| TR13–36 | Quatro partes graduadas mantidas; intervalos com contrastes, não resposta fixa. | Gerador e cotas. |
| TR37–45 | Síntese por intervalos e representações; TR39 quatro vetores, TR41 poucas operações. | Não contar reordenação como novidade. |
| TR46–54 | Raiz, baixo e disposição independentes; duas notas móveis. | Enumerar soluções elegíveis. |
| TR55–63 | Escuta com referência; simetria da aumentada; todos estados. | Ganho, pistas, alturas, replays. |
| TR64–69 | Graus alternados, sem antecipar função. | Catálogo, ritmo e acidentes. |
| TR70–73 | Variantes contextuais e quatro jogos existentes em T12.7.N3 (O25). Mesma fundamental em Pares; legenda sem resposta; três casos de ambiguidade/leitura; exposição antes da avaliação. | Legenda clara, M/m, variantes reais, bijeção, distratores, cotas por caso e qualidade. |

Expor variantes nos cartões das quatro qualidades não antecipa sua avaliação; esta começa na síntese T12.7.N3 (O25). A escrita na pauta (O15) encerra a parte em T12.7.N4, com duas boas por ser central. Nova parte fragmentaria a síntese e deslocaria IDs. Uma questão conta uma vez. Auditoria estrutural em CONFERENCIA; sem checkout, execução local de pnpm sheets, renderizador, áudio, interface ou pipeline. Revisão independente por especialistas e testes reais V1–V5 pendentes.

### Pontos de controle 2.1

TR70 não permite resolver pela letra da fundamental nem duplicar qualidade; TR71 mantém a alternativa de ambiguidade nos três casos para não entregar a resposta pela sua mera presença; TR72 exige interpretação realmente incorreta; TR73 alterna diminuta e aumentada com/sem legenda. V2 deverá verificar que a identidade persistida inclui cifra exibida/legenda nas quatro famílias e não cria novidade artificial nas demais. Preservar o filtro de grafia do Acordei; catálogo T12 não depende dele. Baixo indicado é separado da fundamental. A revisão é somente documental; nenhum teste de gerador, UI ou aluno foi realizado.
