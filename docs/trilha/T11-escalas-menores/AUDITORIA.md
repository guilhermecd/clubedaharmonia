# T11 — Auditoria crítica de autoria

Proposta v1.1, não parecer independente de especialista. Base de consulta final: main `472e788ba39fea88eab6e9f5e05ec1dcc8c66123`, metodologia v3.4, contrato v1.3, matriz v0.11, T7 v2.0, T8 e T9. O planejamento confirma T11 Escalas menores. T10 integrada na main, com aprovação de 20/12/2026 e matriz v0.11. PR #43 (T1 v2) não integrado na consulta; não tratado como norma. Reconsultar antes de publicar.

## Achados e correções realizadas

| ID | Risco | Tratamento na entrega |
|---|---|---|
| CC01 | Menor como derivação subordinada da maior ou como emoção | Contraste homônimo primeiro; menor natural estudada por estrutura, relativas depois. Escuta por terça e padrão, não por tristeza/alegria. |
| CC02 | Omitir a melódica por dificuldade etária | Incluída integralmente; apoio gradual, retorno por grau e variação musical. |
| CC03 | Equivalência sonora entre natural e melódica clássica descendente | EMN26 combina equivalentes na descida; EMN37/40 excluem alternativa acusticamente indistinguível, EMN41 usa percurso completo. |
| CC04 | Mesmo vetor 2,2,1 no trecho superior melódico de ida e de volta | EMN30 corrigida: responder altura do grau e distância à vizinha, não memorizar vetor constante. |
| CC05 | Elevação representada como sempre colocar ♯ | Catálogo e questões incorporam bequadro em Ré/Sol; restauração de bemol no mesmo compasso, altura efetiva e escrita separadas. |
| CC06 | Confundir intervalo de 3 ST com terça menor | 6–7 da harmônica: segunda aumentada, classificação obrigatória em EMN20. |
| CC07 | Inferir tonalidade pela armadura | Perguntas indicam modo quando armadura isolada; sem inferência de tonalidade real por notas ou primeira/última. |
| CC08 | Exigência de grafia impossível ou acidentes duplos | Enumeração de 42 combinações, nomes-base e alturas; cinco obrigatórias e duas opcionais. Conferência em 84 combinações de clave. |
| CC09 | Escalas ou cartas duplicadas em Ache o erro | Estímulos válidos distintos por posição/trecho, tônica ou registro, rejeição de duplicata; motor ainda precisa demonstrar unicidade em V2. |
| CC10 | Produção parcial contada como integral, ou solução equivalente rejeitada | Critérios locais, Q01–Q06 enumerados, parcial sem crédito. Grafia enarmônica não integral em tarefa nominal. |
| CC11 | Mistura de aprendizagem guiada, passagem, CP, retenção | D11/D17 preservadas, ajuda reveladora substitui item, CP e híbrido inativos, origem por revisão, recuperação opcional. |
| CC12 | Superestimar cobertura das cinco tonalidades, direções e claves | CP tem amostra h separada; c/d requerem bloco complementar; nenhum domínio cruzado automático; registrar insuficiência. |
| CC13 | Desalinhamento T10 e C22 | C22 oficial; C23 proposta local; compatibilização curricular realizada. |
| CC14 | Antecipação de T12 | Graus 1/3/5 isolados, sem acorde, simultaneidade ou cifra. Transição distingue fundamental e tônica. |
| CC15 | Prancha interpretada como partitura, ou cartão revelador | Figura 07 explicitamente esquema, figura 08 pauta original revisada visualmente; uso só ensino/feedback. |

## Limites, decisões autônomas e testes pendentes

- As seis obras musicais pertinentes foram consultadas diretamente nas páginas registradas; não foi reproduzido material dos livros. O áudio dos CDs não foi consultado. Não se leu integralmente cada obra. A inspeção do repositório cobriu os documentos da T7 solicitados, com leitura seletiva das seções das fichas extensas e da configuração, não uma auditoria linha por linha de todos os arquivos históricos. As decisões v2.0 e posteriores relevantes foram incorporadas, mas não se afirma equivalência estrutural perfeita de esquema ou nível de detalhe.
- Autoria local decidiu 10 partes, cinco tônicas obrigatórias, duas opcionais, C23, 48 famílias, protocolo CP e adaptação de jogos; estão registrados em T11-P01–P21 e aguardam aprovação. Não confundir autorização de elaboração autônoma com aprovação final.
- A revisão estrutural automatizada passou (ver CONFERENCIA); não foram executados geradores reais, testes de UI, áudio, renderizador musical, desempenho, testes de migração ou consumidores YAML do repositório. O YAML local é válido sintaticamente e consistente nos campos verificados; a integração com o esquema canônico e software permanece pendente. A especificação pode orientar implementação posterior, não garante integração sem ajustes.
- V2 deve testar especialmente balanceamento por aridade e sequência de receitas, quotas de clave/tonalidade, igualdade sonora de distratores, casos de persistência, alcance de janelas, respostas parciais e validade de alternativas. O material de referência é exemplo de famílias, não banco completo. Sem aprovação/validação humana ou resultados empíricos.
- Revisão final do pacote deverá ocorrer após aprovação da T11. Nenhuma alteração feita no GitHub, nenhuma branch, PR, migração ou ativação.
