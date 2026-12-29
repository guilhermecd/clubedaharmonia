# T11 — Registro de decisões e pendências

> Proposta documental v1.1, 20/12/2026; aguardando aprovação do proprietário. Não implementada, não ativa; V1–V5 pendentes. Base main confirmada `472e788ba39fea88eab6e9f5e05ec1dcc8c66123` (árvore `d58b865c02e76dba39307de32638a082deff347a`). T10 aprovada e integrada; C22 oficial. Compatibilização curricular realizada nesta revisão.

Diretrizes consolidadas mantidas: D01 nomes pt-BR até T11; D11/D17 progressão; D12 separação ficha/YAML, aprovação antes de publicar; D13 percepção; D15 grafia; D18 fundamentos; D19 escopo local; D20/D21 organização documental. A nova diretriz do proprietário remove idade como restrição curricular apenas para novas propostas, sem revisão retroativa. IDs abaixo são propostas locais, não novas decisões gerais D.

| ID | Decisão de autoria | Justificativa / impacto |
|---|---|---|
| T11-P01 | Três formas obrigatórias, melódica clássica nos dois sentidos | Plano main e instrução atual; não omitir conteúdo por idade. |
| T11-P02 | Cinco menores obrigatórias Lá, Mi, Si, Ré, Sol | Correspondência direta com T8/T9, sem cobrar armaduras adicionais. |
| T11-P03 | Fá♯ e Dó opcionais após revisão, com armadura fornecida | Relativas das complementares T9; expansão do laboratório sujeita a aprovação local. |
| T11-P04 | Homônimas antes das relativas, terça 3 ST vs 4 | Evitar apresentar menor como mera derivação da maior. |
| T11-P05 | Relativas após estrutura natural, depois armaduras | Atalho após compreensão; modo indicado em pergunta de armadura. |
| T11-P06 | Sensível/subtônica, 3 ST entre 6/7 harmônica | Classificação obrigatória de 2A em EMN20, com grafia explícita. |
| T11-P07 | Melódica clássica assimétrica; variante simétrica informativa | Precisão histórica e musical; não transformar direção em regra universal. |
| T11-P08 | Sete mecânicas, nenhuma nova independente | Adaptações de sequência por ocorrência e pitch_path, place T9, áudio T8 suficientes. |
| T11-P09 | 10 partes, 23 níveis, 48 famílias, 25 receitas, 34 D11 | Cada nível tem novidade; sem limite artificial. |
| T11-P10 | Revisão A/B/C com nove origens + segunda escuta | Exceção 10 famílias já utilizada em T7/T8, origem inequívoca. |
| T11-P11 | D11/D17, híbrido 24 não ativo | Preserva comparador; piloto depende aprovação e V4. |
| T11-P12 | C23 proposta, C22 oficial da T10 | Preservar C22 oficial; C23 aguarda aprovação. |
| T11-P13 | CP experimental, 2×42, 34/42 e h 4/5 | Amostra prospectiva, cobertura essencial e limites; não gate. |
| T11-P14 | Audio T8, contrastes controlados, sem classificação emocional | Separar escuta, grafia, modo e tonalidade; teste de som e replay. |
| T11-P15 | Escrita local com armadura invariável e cancelamentos | Reaplicar T7/T9, não ensinar sinais como meras operações. |
| T11-P16 | Laboratório opcional, apoio A0–A3 | Reaproveitar conceito aprovado, sem CP automático. |
| T11-P17 | T12 recebe 1/3/5 isolados, sem acordes/cifras | Prepara sem antecipar classificação de tríades. |
| T11-P18 | Sem ciclo completo, acidentes duplos ou expansão formal de armaduras | Escopo dependente de T9/T10; não limitação por idade. |
| T11-P19 | Convenções de notação e registros conforme T8/T9 | Sem impor novos registros; validar renderizador e janelas. |
| T11-P20 | YAML separado com catálogo explícito e origem por família | Proposta documental; nenhuma alteração de consumidores existentes. |
| T11-P21 | Teste V1–V5 por perfil musical, não idade como corte | Preservar proteção e consentimento dos menores; parâmetros amostrais experimentais. |

### Decisões da implementação (29/12/2026)

Aprovadas pelo Guilherme na revisão do PR #90. Nenhuma muda objetivo, receita, cota ou critério de passagem.

| ID | Decisão | Alcance e condição |
|---|---|---|
| T11-I01 | A repetição **entre rodadas** que vem do universo curricular limitado é aceita **provisoriamente**. | Sujeita à V3, que verifica se o aluno entende ou decora. Números em [IMPLEMENTACAO](IMPLEMENTACAO.md#diversidade). Dentro da rodada, o limite continua zero. |
| T11-I02 | T11.5 N1 continua **só em Lá menor**, como na ficha. | A validação avalia especialmente a transferência para Mi, Si, Ré e Sol na T11.5 N2. |
| T11-I03 | A revisão T11.10 mantém as **tônicas fixas** da ficha. A repetição das famílias abaixo, quando a mesma forma é refeita, é **exceção formal e inevitável**. | É incompatibilidade entre "novos itens" e o universo da família com uma tônica, não fluência (como a T9-CS1). Vale só para estas famílias, nestas formas. |
| T11-I04 | Os **modelos dos cartões** podem ser usados quando a ficha os prevê expressamente. | Lá menor natural (T11.2 N1), Sol → Sol♯ (T11.5 N1) e Lá harmônica (T11.5 N3). |
| T11-I05 | A EMN44 aceita **todas as soluções musicalmente válidas**. | Válida é a que cumpre os graus, a grafia da forma e a ordem pedida em cada casa. |
| T11-I06 | A EMN32 aceita o **sinal de precaução** quando musicalmente correto. | O sinal repete o que já vale naquele ponto. Sinal que muda a nota pedida continua errado ou `~`. |

**Exceções da T11-I03.** Questões possíveis por família (assinatura musical), medidas em 3.000 rodadas de cada forma. "Volta" é quanto a questão reaparece quando a mesma forma é refeita cinco vezes seguidas, com a memória de três rodadas:

| Forma | Família (origem, tônica) | Questões | Volta |
|---|---|---:|---:|
| A | EMN02 (T11.1.N1, Ré) | 1 | 100% |
| A | EMN07 (T11.2.N2, Mi) | 1 | 100% |
| A | EMN29 (T11.6.N3, Sol) | 1 | 100% |
| C | EMN25 (T11.6.N1, Ré) | 1 | 100% |
| A | EMN16 (T11.4.N2, Ré) | 2 | 74% |
| A | EMN21 (T11.5.N3, Lá) | 2 | 75% |
| B | EMN27 (T11.6.N2, Ré) | 2 | 75% |
| C | EMN34 (T11.7.N2, Ré) | 2 | 75% |
| A | EMN47 (T11.9.N2, Si) | 3 | 49% |
| B | EMN15 (T11.4.N1, Sol) | 3 | 48% |

Com até três questões e três rodadas de memória, alguma volta é forçada. As demais famílias da revisão têm quatro ou mais.

### Pendências e impedimentos à integração

- Compatibilização T10 realizada em 20/12/2026; C22 oficial, C23 candidata. V2 e V5 permanecem pendentes.
- Confirmar aprovação do proprietário para T11-P01–P21 e integração de C23, novo catálogo e totais; não abrir branch antes disso.
- Conferir schema clube-trilha/1, consumidores YAML, IDs e compatibilidade das variantes; testes reais, geradores e renderizador ainda não executados.
- V1–V5 pendentes, incluindo cobertura CP, duração de áudio e montagem, leitura com sinais locais, validade de distratores e independência auditiva; sem resultados inventados.
- Revisar catálogo adicional, dia 30 e experiência de laboratório antes de ativar; não presumir que a autorização conceitual do laboratório equivale a autorização de todas as atividades.


## Atualização v1.1

T11-R01: exigir 2A/2m em EMN20; T11-R02: variantes intervalares EMN04; T11-R03: reutilizar aba Intervalos e recuperação oficial; T11-R04: preservar 23 níveis, 48 famílias e 25 receitas. Decisões de autoria aguardam aprovação consolidada.
