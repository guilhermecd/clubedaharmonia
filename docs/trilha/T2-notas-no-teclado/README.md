# T2 — Notas no teclado

**Situação:** versão 2.0 oficial desde a Fase 6 (20/12/2026). Especificação aprovada em 17/12/2026 (T2-D01–D12 e T2-P01–P05). 8 partes, 18 níveis, 18 objetivos, 4 jogos; 27 rodadas mínimas pela D11 e 19 no modelo híbrido experimental. D11 vigente; o modelo híbrido segue experimental, só por turma e com autorização. Validações humanas (V1–V5 com professores e alunos) e calibração auditiva em aparelhos reais **pendentes**.

- [Ficha](FICHA.md)
- [Configuração estruturada (YAML)](CONFIGURACAO.yaml)
- [Conferência](CONFERENCIA.md)
- [Registro de decisões da etapa](REGISTRO-DE-DECISOES.md)
- [Matriz v0.3 (marco da T2)](../../metodologia/revisoes/MATRIZ-COMPETENCIAS-T1-T6-v0.3.md)
- [Metodologia v2.1 (marco da T2)](../../metodologia/revisoes/METODOLOGIA-CLUBE-DA-HARMONIA-v2.1.md)
- [Registro geral v2.1 (marco da T2)](../../validacao/revisoes/REGISTRO-DE-DECISOES-v2.1.md)

`CONFIGURACAO.yaml` é a fonte dos dados estruturados; o teste `packages/games/src/trail/versions.test.ts` confere que partes, níveis, objetivos e rodadas mínimas do código batem com ele.

**Versão 1.0 (histórica):** a ficha e o YAML da 1.0 saíram desta pasta e continuam no histórico do Git (tag `v1.0-final`). Rodadas, respostas e conclusões feitas na 1.0 ficam gravadas com `content_version = '1.0'` e não viram evidência da 2.0. A estrutura de partes e níveis é a mesma da 1.0; a T2.7 mudou de conteúdo mantendo o código.

[Índice da trilha](../README.md) · [Metodologia](../../metodologia/METODOLOGIA-CLUBE-DA-HARMONIA.md) · [Registro geral de decisões](../../validacao/REGISTRO-DE-DECISOES.md)

Adicionar fundamentação, objetivos, auditoria e validação em arquivos próprios quando houver conteúdo efetivo; enquanto estiverem na ficha, não duplicá-los.
