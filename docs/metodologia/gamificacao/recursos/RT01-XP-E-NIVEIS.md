# RT01 — XP e níveis

## Escopo integrado — candidato
**Frente:** R5 experimental

**Primeira entrega:** Nenhum XP no MVP; testar XP informativo isolado.

**Expansão:** Níveis somente após benefício incremental; curvas e limites candidatos.

**Rastreabilidade de implementação e validação:** ER01; IG05/IG11. Fontes: G7.8/G8.6/G10.8.

## Contrato de leitura integrado
A especificação de origem e os aprofundamentos abaixo permanecem como memória técnica integral. Os extratos B foram preservados no pacote integrado anterior e são evidência de rastreabilidade, não requisitos adicionais. Em conflito: metodologia oficial e YAML para domínio; G8 para elegibilidade, calendário e balanceamento; G9 para apresentação; G10 para experimentos; G12 para dependências técnicas. G13/G14 qualificam confiança científica, não ativam funcionalidades. Nenhuma regra candidata é aprovação de produção. Regras comuns em REGRAS-TRANSVERSAIS.md; segurança em ETICA-E-SEGURANCA.md; testes em PLANO-DE-VALIDACAO.md. Ausência de dados não implica ausência de competência ou prática.


**Prioridade proposta:** experimental. Especificação candidata; não validada.

## Como utilizar
A seção A preserva integralmente a especificação de origem e os aprofundamentos diretamente associados. A seção B do pacote integrado anterior recupera seções relacionadas do histórico, inclusive restrições, fundamentos, UX, validação e implementação. São extratos rastreáveis, não novas regras. Textos compartilhados podem aparecer em mais de uma ficha; as regras transversais e o roadmap definem a precedência. G10.6–10.10 prevalecem para desenho experimental; metodologia oficial para domínio; G12 para planejamento técnico, sem comprovar implementação. Parâmetros numéricos continuam candidatos.

## Síntese operacional e pontos de controle
R5 experimental: XP não gastável, sem ranking, sem equivalência pedagógica. Testar XP isolado antes de níveis. 20 XP, limites e curvas são parâmetros candidatos, não configuração de produção. ER01.

Consultar [regras transversais](../REGRAS-TRANSVERSAIS.md), [roadmap](../ROADMAP.md), [validação](../PLANO-DE-VALIDACAO.md) e o índice de extração (`INDICE-DE-EXTRACAO.csv`, no pacote arquivado, fora do repositório). Os textos integrais abaixo são especificações candidatas históricas; pendências antigas devem ser lidas à luz dos aprofundamentos posteriores.

## A — Especificações e aprofundamentos integrais


### Fonte: `gamificacao/G7.8-XP-E-NIVEIS-DE-EXPERIENCIA.md`

# G7.8 — XP e níveis de experiência
RT01 · P3 · Especificação candidata 1.0, não validada.

## Propósito e fundamentação
Representar participação acumulada, não competência, talento, domínio, progressão curricular ou constância. Consultados G3.5, G5.7, G6.6, G7.7 e catálogo G13. REF-023 Mekler et al. (2017), https://doi.org/10.1016/j.chb.2015.08.048: quantidade de ações aumentou em tarefa de classificação de imagens, sem efeito significativo em motivação intrínseca ou competência percebida. REF-024 Kivetz et al. (2006), https://doi.org/10.1509/jmkr.43.1.39: gradiente de meta em contexto comercial, transferência educacional não demonstrada. REF-006 Deci et al. (1999), REF-005 Hanus e Fox (2015), REF-040 Ryan e Deci (2020): cautela com recompensas controladoras e efeitos longitudinais. Benchmark Duolingo: https://blog.duolingo.com/time-spent-learning-well/ (referência de produto previamente catalogada, não evidência causal). Sem nova busca ou leitura integral.

## Modelos e elegibilidade
A sem XP; B XP informativo sem níveis; C XP com níveis. Testar A/B antes de B/C. Unidade candidata: experiência significativa completa, não clique, resposta, minuto ou login. Rodada válida, revisão, aplicação e prática guiada elegíveis conforme critérios; laboratório e Acervo em investigação. Erros e assistência não excluem participação legítima, mas não certificam domínio. Sem bônus por velocidade, acertos, dificuldade, compras, medalhas, reconhecimento social ou volume excessivo. Sem conversão, transferência, compra ou consumo. Sem vantagem curricular, ranking, multiplicadores ou loja. Ocultação reversível sem prejuízo curricular; tratamento de dados e exclusão distintos.

## Balanceamento candidato
Valor ilustrativo 20 XP por experiência equivalente. Curvas lineares 0/100/200/300/400/500 e moderadamente progressivas 0/100/250/450/700/1000; não são limites oficiais. Com 5 experiências semanais por 8 semanas: 800 XP, nível 9 linear (corrigido em 23/12/2026: o texto dizia "nível 6"; ver G8.6 neste arquivo) ou 5 progressivo. XP continua acumulando após último marco simulado. Evitar curva exponencial agressiva, títulos que impliquem competência e pressão por completar barra. G8 define valores, famílias, limites, intervalos e tratamento de mudanças de versão. Não penalizar ausência nem reduzir XP legítimo; correção auditável de crédito indevido e direitos de exclusão. Sem retroatividade automática; política de migração a definir.

## Integração e prevenção de farming
Origem única, deduplicação, critérios independentes de Pulso, Mosaico, Passaporte e conquistas. Liberação docente isolada não gera XP. Revisão legítima não é farming; distinguir repetição produtiva, improdutiva e duplicação técnica. Limites candidatos por família e janela, sem impedir prática ou feedback após limite. Não inferir intenção de fraude apenas por frequência. Feedback pedagógico antes da síntese motivacional, apresentação discreta, dispensável e sem resgate obrigatório. Falha motivacional não bloqueia currículo. Sincronização tardia não deve duplicar crédito; fuso, janela, migração e correção a especificar G8. Privado por padrão, sem comparação pública.

## Regras candidatas
| ID | Regra |
|---|---|
| RT01-R01 | XP experimental e currículo independente. |
| RT01-R02 | Participação distinta de competência e progressão. |
| RT01-R03 | Experiência significativa como unidade elegível. |
| RT01-R04 | Sem bônus por acerto, velocidade, tempo ou compra. |
| RT01-R05 | Erros e assistência legítima não excluem participação. |
| RT01-R06 | Deduplicação e limites sem bloquear prática. |
| RT01-R07 | XP não consumível, transferível ou comprável. |
| RT01-R08 | Sem cascata de recompensas ou vantagem curricular. |
| RT01-R09 | Níveis condicionados a benefício incremental. |
| RT01-R10 | Privacidade, ocultação e celebrações dispensáveis. |
| RT01-R11 | Ausência sem perda; correções auditáveis e direitos de exclusão. |
| RT01-R12 | Ativação condicionada a evidência, segurança e balanceamento. |

## Critérios de aceitação (18)
1. Currículo integral sem XP.
2. XP não certifica domínio.
3. Liberação docente isolada não gera XP.
4. Prática elegível com erros pode gerar crédito.
5. Prática guiada elegível pode gerar crédito sem evidência independente.
6. Login não gera XP.
7. Tempo de tela isolado não gera XP.
8. Sem bônus por velocidade ou acertos.
9. Duplicação não gera crédito.
10. Limite não impede prática.
11. Medalhas e reconhecimento social não geram XP automaticamente.
12. Sem compra, transferência ou consumo.
13. Sem vantagem curricular.
14. Ausência não apaga XP legítimo.
15. Correções auditáveis e direitos de exclusão.
16. XP privado e ocultável.
17. Feedback pedagógico precede celebração.
18. Falha de XP não bloqueia currículo.

## Validação
A: base sem XP versus XP informativo, mesmos conteúdos e demais recursos. B: XP informativo versus XP com níveis, somente após A favorável. C: curva linear versus progressiva, somente após B favorável. 6–8 semanas +4 acompanhamento, candidato. IG05 prática significativa como primário candidato A; IG11 interesse como primário candidato B; definir um por experimento G10. IG01–04 guardrails, IG12 autonomia, IG18 carga docente. CM01 pressão, CM02 repetição improdutiva, CM03 tela, CM05 comparação, CM06 autonomia, CM08 carga cognitiva, CM09 carga docente, CM10 segurança. Medir prática e retenção, não XP como desfecho de sucesso. Mesmas oportunidades de aprendizagem, análise ITT, intervalos de confiança, margens e amostra G10. Não confundir não significância com equivalência. Se sem benefício relevante ou com prejuízo, não ativar/retirar XP. Consentimento/assentimento e revisão jurídica pendentes.

## Decisões e limites
GMEC36–40. Valores, curvas e modelos são propostas próprias; G8 balanceamento, G9 UX, G10 validação. Sem consulta atual à main, auditoria YAML, nova pesquisa, testes com alunos ou alteração GitHub. Arte 45 síntese estática, não reprodução interativa.


### Fonte: `gamificacao/G8.6-BALANCEAMENTO-XP-E-CURVAS.md`

# G8.6 — Balanceamento de XP e curvas de experiência
RT01 · P3 experimental · Especificação candidata 1.0.

## Autoridade e fundamentação
Consultados G7.8, G8.1, G8.2 e registro de decisões. Retomadas REF-023 Mekler et al. (2017), REF-024 Kivetz et al. (2006), REF-005 Hanus e Fox (2015), REF-006 Deci et al. (1999), REF-040 Ryan e Deci (2020). Evidência indireta, não valida parâmetros. A sem XP é base; B XP informativo; C níveis somente após benefício incremental. XP representa participação, nunca domínio, talento, constância ou currículo. D11/D17 e CP experimental preservados.

## Unidade, limites e integridade
20 XP ilustrativos por unidade EA01–04 completa e elegível, incluindo erros e assistência legítima; EA05–07 em estudo, EA08–09 sem XP inicial. Sem bônus por acerto, dificuldade, velocidade, tempo, compra, medalha, gesto, contexto ou liberação docente. Comparar sem limite (simulação), 3/5/8 unidades por dia; hipótese 5 e até 2 por família, comparar limite simples antes de adoção. Família definida previamente na ficha, não por variação de item; verificar equidade por etapa e acessibilidade. Limites não são metas, não bloqueiam prática, feedback ou evidência. Sem saldo diário acumulável. Repetição legítima não é fraude. Uma origem, deduplicação, conclusão válida e data civil de referência conforme G8.2. Para unidades de mesmo valor, total diário = 20 × min(L, soma_f min(Lf,nf)); sem limite familiar, soma simples. Recalcular por data original após registro tardio ou correção; resultado independente da ordem de recepção. Sem limite semanal adicional inicial. Sem retroatividade automática antes da ativação; não exigir repetição curricular. Versão da regra vinculada à origem; mudança prospectiva, preservar créditos legítimos, corrigir erros auditavelmente e respeitar exclusão. Sem compra, consumo, transferência, ranking, cascata ou vantagem curricular.

## Curvas
Nível inicial 1 em zero. Para k=L-1 transições, linear T(k)=100k; moderada T(k)=100k+25k(k-1); alternativa limitada T(k)=soma de min(100+50j,300), j=0..k-1. Exponencial T(k)=100(1.5^k-1)/0.5 apenas contraste, não recomendada. Todos parâmetros ilustrativos. Com 5 unidades/semana, 100 XP/semana, 800 em 8 semanas: linear nível 9, moderada nível 5, limitada nível 5. Corrige exemplo aritmético anterior G7.8 (800 XP linear não é nível 6); registrar sem alterar fonte histórica. Nível 11: 1000/3250/2500 XP respectivamente (10/32,5/25 semanas); exponencial ~11333 XP. Não usar títulos de competência, barra urgente ou recompensa por nível. Se níveis forem úteis, testar linear primeiro; limite de custo marginal só se progressiva mostrar benefício. Não definir teto vitalício ou curva infinita como compromisso de produto.

## Regras candidatas
| ID | Regra |
|---|---|
| XP-R01 | Base funcional sem XP; ativação incremental |
| XP-R02 | Participação distinta de domínio |
| XP-R03 | Unidade EA elegível completa e valor uniforme |
| XP-R04 | Sem bônus de desempenho ou compra |
| XP-R05 | Limites protetivos sem bloquear aprendizagem |
| XP-R06 | Famílias prévias e auditoria de equidade |
| XP-R07 | Deduplicação e data original |
| XP-R08 | Correções determinísticas e versão prospectiva |
| XP-R09 | Sem economia, ranking ou cascata |
| XP-R10 | Níveis opcionais, sem títulos de competência |
| XP-R11 | Privacidade, ocultação e ausência sem perda |
| XP-R12 | Feedback primeiro e validação incremental |

## Aceitação (não executada no aplicativo)
1. Currículo sem XP. 2. Erros elegíveis. 3. Assistência não certifica domínio. 4. Login zero. 5. Medalha zero. 6. Liberação zero. 7. Contexto não duplica. 8. EA05–07 sem crédito inicial. 9. Limite diário correto. 10. Limite familiar correto. 11. Prática após limite preservada. 12. Reenvio não duplica. 13. Sincronização tardia usa data original. 14. Ordem de recepção não altera total. 15. Correção recalcula derivados. 16. Ausência não apaga crédito legítimo. 17. Sem retroatividade automática. 18. Nível não desbloqueia currículo. 19. XP privado e ocultável. 20. Feedback antes da síntese.

## Validação
A: sem XP versus XP informativo (IG05 primário candidato); B: XP versus XP com níveis (IG11); C: limite simples versus familiar (CM02, com auditoria de equidade CM07); D: linear versus moderada somente após B favorável. 6–8 semanas +4 acompanhamento, G10 define amostra, margens, instrumentos e um desfecho primário por experimento. IG01–04 salvaguardas, IG12/18 e CM01/02/03/05/06/07/08/09/10. Não medir sucesso pelo próprio XP. Sem benefício relevante ou com dano, não ativar. Fichamentos integrais, proteção infantil, revisão jurídica, mapeamento YAML e auditoria de oportunidades pendentes. Sem nova pesquisa externa, consulta atual main ou testes com alunos. Parâmetros próprios, GB26–30. Arte 55 estática.


