# Clube da Harmonia — documentação

Índice da documentação pedagógica e dos materiais de desenvolvimento. As fichas ficam em uma pasta por etapa; ver o índice da trilha.

## Pedagogia

- [Laboratório musical — especificação](laboratorio/ESPECIFICACAO.md) (fonte oficial), sobre o [conceito de 18/12/2026](metodologia/LABORATORIO-DE-ESCALAS.md)

- [Trilha 1 — fichas por etapa](trilha/README.md)
- [Referencial metodológico](metodologia/METODOLOGIA-CLUBE-DA-HARMONIA-v3.4.md)
- [Registro de decisões e pendências](validacao/REGISTRO-DE-DECISOES-v3.4.md)
- [Matriz de competências v0.13 (C24, T12)](metodologia/MATRIZ-COMPETENCIAS-T1-T12-v0.13.md), sobre a [v0.12 (C01–C23)](metodologia/MATRIZ-COMPETENCIAS-T1-T11-v0.12.md)
- [Encerramento da Trilha 1 e transição à harmonia](trilha/T12-triades-e-cifras/ENCERRAMENTO-TRILHA-1.md)
- [Contrato dos jogos v1.3](metodologia/CONTRATO-PEDAGOGICO-DOS-JOGOS-v1.3.md)
- [Plano integrado de validação v1.4](validacao/PLANO-VALIDACAO-T1-T9-v1.4.md)
- [Pesquisa D18 (23 referências)](referencias/D18-PESQUISA-PEDAGOGICA-EXTERNA-v1.0.md)
- [Contexto e regras](planejamento/2a-contexto.md)
- [Plano T6–T12](planejamento/2b-plano-T6-a-T12.md)
- [Mapa das referências bibliográficas](referencias/2c-mapa-dos-livros.md)
- [Gamificação — v1 (única especificação a implementar)](metodologia/gamificacao/V1.md)
- [Gamificação — estudo e pesquisa](metodologia/gamificacao/README.md) (6 mecanismos e 5 recursos transversais candidatos; não validados; não substitui a metodologia pedagógica)

## Desenvolvimento e validação

- [Arquitetura do código](arquitetura.md) (referência normativa)
- [CI](ci.md)
- [Publicação](publicar.md)
- [Registro de implementação](implementacao-v2/README.md)
- [Auditoria da fase 6.1](auditoria-fase-6-1.md)
- [Roteiro de teste com professores](roteiro-teste-professores.md)

Fica aqui só a documentação vigente; versões substituídas, relatórios já consolidados e fotos de revisão ficam no histórico do Git ou anexados aos PRs (política no `CLAUDE.md`, seção Documentação). Os históricos que os documentos atuais declaram preservados continuam em `metodologia/revisoes/` e `validacao/revisoes/`.

## Organização e governança

Uma pasta por etapa, com `README.md`, `FICHA.md` e `CONFIGURACAO.yaml`; acrescentar documentos de fundamentação, objetivos, auditoria, conferência e validação conforme existirem. Documentos transversais ficam fora das etapas. Não criar arquivos vazios ou duplicar fontes de verdade. Mapas locais podem resumir e vincular a ficha completa; decisões e objetivos específicos ficam na etapa, com links nos documentos transversais. A ficha é a fonte normativa das regras pedagógicas e questões; `CONFIGURACAO.yaml` é a fonte canônica dos dados estruturados. Manter correspondência entre ambos. O histórico da separação está em [migração dos testes](trilha/MIGRACAO-TESTES-YAML.md). Os livros em PDF permanecem fora do Git. Os documentos importados são preservados; seus links ou nomes históricos podem remeter à organização anterior. Este índice indica os caminhos atuais. Propostas não equivalem a decisões aprovadas; alterações devem passar por revisão antes de integrar a branch principal. Nenhuma validação com alunos é presumida.

- [T5 — Figuras e pausas: consolidação documental](trilha/T5-figuras-e-pausas/README.md)

- [T6 — candidata v2.1](trilha/T6-compasso-simples/README.md)
- [Compatibilização T6](metodologia/COMPATIBILIZACAO-T6-v2.1.md)
