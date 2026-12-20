# T11 — Conferência documental

Proposta v1.1. Conferência local da especificação, não testes do aplicativo, certificação de software ou validação pedagógica.

| Verificação | Resultado efetivamente obtido |
|---|---|
| YAML | Carregamento com parser YAML concluído; 23 IDs de nível e 23 skills distintos. |
| Arquitetura | 10 partes, 23 níveis/objetivos, 48 famílias; todas utilizadas, 25 receitas. |
| D11 e híbrido | 34/24 rodadas e 340/240 itens mínimos; D17 acumulativa, híbrido inativo. |
| Receitas | 22 regulares de 10 itens, 3 famílias; sequência viável sem 4 consecutivas construída para cada uma. A/B/C cada 10 famílias, nove origens, duas escutas; todas referências resolvidas no nível de origem e tônica elegível. |
| Catálogo | 42 combinações tônica/forma/sentido enumeradas: 7 tônicas × 3 formas × 2 direções. Oito ocorrências, sete nomes-base consecutivos, tônica repetida, diferenças de altura iguais ao vetor esperado, sem acidentes duplos. Cinco obrigatórias e duas opcionais. |
| Registro | 84 combinações tônica/forma/sentido/clave verificadas contra limites de posição escrita e MIDI; não é renderização de pauta. |
| Relativas e armaduras | As sete relativas conferidas por diferença de 3 ST e a armadura comparada aos sinais da natural. A assinatura convencional em cada clave é especificação, renderização ainda pendente. |
| Modelos EMN44 | Seis modelos Q01–Q06 enumerados: Q01=1, Q02=3, Q03=1, Q04=2, Q05=1, Q06=2 soluções nominais por tônica/forma elegível, antes de registro e grafia; todas têm solução. |
| Casos EMN34 | Cinco modelos, soma de durações 4 tempos por compasso e número de ataques consistente; altura contextual revisada conceitualmente. |
| CP | Cotas somam 42 por momento; mínimo ceil(0,8×42)=34, 4/5 h auditivos. Cobertura complementar necessária em c/d, sem declaração de domínio pleno. |
| Documentos e imagens | 48 famílias presentes na ficha; referências locais verificadas; 8 PNGs abrem corretamente. |

## Cotas por parte

| Parte | Níveis | D11 | Híbrido |
|---|---:|---:|---:|
| T11.1 | 2 | 3 | 2 |
| T11.2 | 3 | 4 | 3 |
| T11.3 | 2 | 3 | 2 |
| T11.4 | 2 | 3 | 2 |
| T11.5 | 3 | 4 | 3 |
| T11.6 | 3 | 4 | 3 |
| T11.7 | 2 | 3 | 2 |
| T11.8 | 3 | 4 | 3 |
| T11.9 | 2 | 3 | 2 |
| T11.10 | 1 | 3 | 2 |
| Total | 23 | 34 | 24 |

## Limitações

Verificação aritmética e nominal não prova que todo sorteio real produza alternativas únicas, equilíbrio por aridade, cobertura, ausência de pistas, janelas, forma válida ou renderização de notação. Não foi implementado gerador, áudio, motor de jogo, relatório, teste de consumidores YAML ou integração. Os exemplos de referência não constituem banco de 340 questões. Cotas locais de tônicas, claves, direções e exceções devem ser testadas em V2; CP e V1–V5 são candidatos, não resultados. Compatibilização curricular T10/C22 realizada nesta revisão; validação técnica pendente. Consulte [AUDITORIA](AUDITORIA.md).

## Rechecagem v1.1

YAML carregado novamente; versão e bloco de transferência conferidos. As receitas e o catálogo não foram alterados. A conferência histórica acima não equivale a nova execução de todos os testes. V2 deve verificar as novas variantes e cotas.
