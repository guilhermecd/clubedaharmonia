# T7 — Auditoria conceitual, pedagógica e de produto

Base 891cc4c75d25b4a150fe57fca0e03fc820326df8, 21/12/2026. Revisão documental, não testes do aplicativo. [Decisões](REGISTRO-DE-DECISOES.md), [conferência](CONFERENCIA.md).

| Achado / risco | Tratamento | Aceite futuro |
|---|---|---|
| Duplicação v1.1/v2.0 | Fonte única raiz, história no Git | IDs e YAML preservados, links |
| Origens T1/T6 incorretas | Reconstituir conforme receitas | 58 famílias, origens exatas |
| Grafia confundida com tecla | Separar altura, posição, sinal, 12-TET | 0/1/2/>2, quatro brancas, Si♯/Dó♭, nenhuma alternativa concorrente |
| Acidente após barra/oitava | Estado escrito, K01–K10 | Cancelamento, substituição, outra oitava, barra, ligadura sem novo ataque e sem propagação |
| Pistas na escuta | Reprodução integral, contraste/correspondência/classificação | Falha/replay, cegamento, variação de registros, calibração |
| Carga de escrita/caminho | Cartões curtos, apoio, recuperação | Tempo, estratégia, erro por componente, transferência; sem excluir por idade |
| Acessibilidade | Referência neutra, toque/foco/rolagem | 360/390px, preta/oitava extrema, alternativa não revela |
| Parcial/gabarito | Seleção ✓/✗, Pares 3/1/0, P4 componentes, Q passos relativos | Correto/parcial/errado, retorno Q4, sem duplicata Q5; spot uma violação |
| Evidência automática | Operação necessária e origem | Áudio feedback não prova escuta, MIDI não prova grafia, ajuda reveladora invalida |
| Dependência do PR #55 (integrado) | Fase 6.2, conferida na Fase 9 | Contrato, persistência, Swagger, projeção pública sem resposta, disponibilidade por ambiente (aberta na homologação, fechada em produção) |
| Laboratório | Integração opcional inativa | Sem gate, XP/CP automático ou catálogo antecipado |

## Testes requeridos Fase 9

1. Ler YAML, comparar partes, objetivos/skills, famílias, 25 receitas; 10 itens e 8 integrais, D17 acumulativa, revisão A/B/C, híbrido inativo. Cotas por jogo e aridade, alternar excedentes, evitar repetição semântica. Regenerar se não houver gabarito válido, não relaxar silenciosamente.
2. Enumerar domínio finito de naturais/alteradas nos registros, calcular MIDI sem perder grafia e oitava; filtrar posições fora de pauta/teclado, testar extremos e Q01–Q16, passos relativos após erro intermediário, repetir tecla só quando permitido.
3. Renderizar ambas claves, duas suplementares, catálogos K01–K10; comparar símbolo/estado/som, 2/4 e 4/4 completos, K07/K08 sem reataque, K09 sem ligação, K10 acidente herdado.
4. Validar cada tipo de questão interna/pública, persistência, versão/origem/resultado, gabarito protegido, resposta adulterada, histórico/idempotência. Testar gate dos áudios, interrupção, falha, substituição, rodada inconclusiva, disponibilidade por ambiente (aberta na homologação, fechada em produção).
5. Calibrar instrumento real em dispositivos e testar com alunos e professores, inclusive acessibilidade. Playback não prova atenção, passagem não prova domínio.

Não executados parser completo, gerador, renderer, suíte, calibração, migração, preview ou V1–V5 nesta revisão. O que a Fase 9 implementou e testou está em [IMPLEMENTACAO.md](IMPLEMENTACAO.md); calibração e V1–V5 continuam pendentes. YAML preservado no formato aprovado anterior a clube-trilha/1.
