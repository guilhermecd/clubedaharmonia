# T6 — Registro de decisões v2.1 candidata

## Histórico preservado da v2.0

18/12/2026. T6-D01–D08 da ficha anterior preservadas no [registro predecessor](https://github.com/guilhermecd/clubedaharmonia/blob/e41f1e8401ee95915b83c2fbbc04cc25287c6db2/docs/trilha/T6-compasso-simples/REGISTRO-DE-DECISOES.md). D07: ficha pedagógica revisada aprovada, validação pendente; D03 hastes T5.2 N3; D17 acumulativas. CT-D04/P02: F6 denominador, padrões controlados, escopo; CT-D08/P01: quatro revisões; CT-D09: piloto 18 vs 27; CT-D10/P05: feedback experimental; CT-D05/06/P03: gabaritos e balanceamento. CT-D03/P02: C14 e IDs preservados. CT-D13/P07: YAML não ativo.

Escolhas editoriais: nomes de campos da configuração, catálogo em unidades inteiras, remissões à ficha e matriz. Não são alterações de comportamento implantado. Nenhuma modificação T1–T5, código ou YAML vigente. Pendentes V1–V5, licenças, compatibilização, D18 e decisões futuras D19. Ver [registro geral](../../validacao/REGISTRO-DE-DECISOES-v3.4.md).


## Consolidação candidata de 20/12/2026
Base 89852b0805978bf788da076716678987d1c35b72; PR #48 integrado, #47 aberto; T7 #29/#32, T9 #36, T10 #44, T11 #45 e T12 #46. Autorização de autoria/publicação não valida empiricamente.

| ID | Decisão de autoria | Justificativa/impacto |
|---|---|---|
| T6-C01 | Promover base v2.0 à pasta principal como candidata v2.1 | Histórico Git; 17 IDs mantidos |
| T6-C02 | F7–F9, outras UT/UC, C e C cortado | Corrige restrição conceitual de T6-D02; núcleo aritmético /4 preservado |
| T6-C03 | E4–E6, barra, agrupamento e pausa integral | Altera T6-D04 só em função contextual; não penalizar grafia equivalente em fill |
| T6-C04 | O4–O6, escuta contextual e sequence | Reutiliza T5; produção não motora |
| T6-C05 | 20 níveis, 22 receitas, 30 D11/21 híbrido candidato | D11/D17 mantidos, híbrido inativo e extensão não aprovada para ativação |
| T6-C06 | C14 a–f preservadas, mapa condicional, soundRequired | Não criar ID ou gate |
| T6-C07 | Laboratório extensão da T5 | Opcional, sem pontuar |
| T6-C08 | Anacruse e composto introdutórios; síncope/contratempo posteriores | Evitar falsa generalização; não limitar por idade |
| T6-C09 | Feedback completo comparador; enxuto histórico experimental | Separar efeito de progressão; falha de áudio não é erro |
| T6-C10 | Revisões A/B/C recebem amostras novas, oito partes e duas escutas | Preservar origem e cobertura, aridades atualizadas |
| T6-C11 | Preservar 34 pedidos de fill, equivalências e limites de soma | Escrita explícita separada E5 |
| T6-C12 | Não alterar etapas anteriores/posteriores ou código | Fase 6 ainda aberta; consumidores YAML/CI a verificar |

T6-D01/D03/D05–D08, CT-D/P, D11/D17 e D18 preservadas salvo alterações explicitadas. D03 haste T5.2 N3. Pendentes: aprovação das extensões, V1–V5, licenças, áudio e implementação. Sem migração, ativação ou merge.

## Implementação (fase 8, 26/12/2026)

Decisões tomadas na implementação ([IMPLEMENTACAO.md](IMPLEMENTACAO.md)), sem alterar a especificação candidata.

| ID | Decisão | Justificativa |
|---|---|---|
| T6-I01 | F5 registra só `C14.c`; `C14.e` fica como possibilidade pendente de avaliação pedagógica, sem registro ativo | A ficha diz "F1–F5 C14.c"; só o quadro de evidências dizia C14.c/e. O objetivo da F5 (`relacionar_compasso_e_subdivisao`) não lista C14.e. Harmonizados YAML (`familyContracts.F5`), quadro de evidências e código. Ampliar exige decisão pedagógica |
| T6-I02 | T6.8.N2 só com percussão (clique e nota lá 4); a melodia original sobre o pulso não foi implementada | A ficha permite a melodia ("podendo incluir"), não a exige. Estímulos melódicos podem entrar depois da V3, com o clique métrico identificável e sem timbre ligado a um compasso |

## Fase 11.3: diversidade das receitas (Frente C, 28/12/2026)

Decisões do Guilherme sobre a [auditoria de repetitividade](../../auditorias/repetitividade/DECISOES-PEDAGOGICAS.md), com os números do motor real depois das Frentes A e B ([comparativo](../../auditorias/repetitividade/COMPARATIVO-FASE-11-3.md)). Repetição na rodada = % das 10 questões que repetem outra da mesma rodada; sobreposição = % das questões que já estavam na rodada anterior do mesmo aluno no nível.

| ID | Decisão | Justificativa |
|---|---|---|
| T6-FC1 | T6.2 N1: A1×4 · A2×5 · A3×1 (era A1×4 · A2×4 · A3×2). | A A3 ("qual desenho começa forte?") só tem uma questão possível: as duas da rodada eram a mesma, com os desenhos em outra ordem. A A2 (comparar intensidade, 36 formas) é do mesmo objetivo (`localizar_acento`). Variar a A3 pediria compassos da T6.3. Repetição na rodada 10% → 0; sobreposição com a anterior 29% → 18%. |
| T6-FC2 | T6.7 N1: Repetição aceita como fluência (sem mudar a receita). P1 e P2 têm 2 formas cada (mínima e semínima pontuadas). | São as duas figuras pontuadas estudadas. |

## Correções de consistência (28/12/2026)

Autorizadas pelo Guilherme depois do encerramento da Frente C ([análise e números](../../auditorias/repetitividade/DECISOES-PEDAGOGICAS.md#6-correções-de-consistência-28122026)). Não mudam cotas, objetivos, andamento, timbres disponíveis nem correção.

| ID | Decisão | Justificativa |
|---|---|---|
| T6-CS1 | T6.8 N1 e N2: o timbre de O1 e O2 segue o compasso da pergunta (cada compasso com o seu rodízio; a segunda pergunta do mesmo compasso na mesma família leva o outro timbre), em vez de alternar pela rodada inteira. | A ficha diz que o banco tem "10 itens distintos", mas o rodízio da rodada às vezes dava o mesmo timbre a duas perguntas do mesmo compasso na mesma família: a mesma questão, repetida (7% das questões do N1). Agora as 10 são distintas em toda rodada, e cada compasso é ouvido nos dois timbres em toda rodada (antes falhava em 0,8% das rodadas do N2), como pede "nunca fazer um timbre corresponder sempre a um compasso". Acento, andamento (80), timbres (`tick`, `wood`) e cotas iguais. |
