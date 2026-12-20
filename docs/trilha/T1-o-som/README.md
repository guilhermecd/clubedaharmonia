# T1 — O som

**Situação:** versão 2.0 oficial desde a Fase 6 (20/12/2026). Especificação aprovada em 17/12/2026 (T1-D01–D11 e T1-P01–P09; REV-01–07). 7 partes, 22 níveis; 30 rodadas mínimas pela D11 e 23 no modelo híbrido experimental. D11 vigente; o modelo híbrido segue experimental, só por turma e com autorização. Validações humanas (V1–V5 com professores e alunos) e calibração auditiva em aparelhos reais **pendentes**.

- [Ficha](FICHA.md)
- [Configuração estruturada (YAML)](CONFIGURACAO.yaml)
- [Conferência](CONFERENCIA.md)
- [Registro de decisões da etapa](REGISTRO-DE-DECISOES.md)
- [Matriz v0.2 (marco da T1)](../../metodologia/revisoes/MATRIZ-COMPETENCIAS-T1-T6-v0.2.md)
- [Metodologia v2.0 (marco da T1)](../../metodologia/revisoes/METODOLOGIA-CLUBE-DA-HARMONIA-v2.0.md)
- [Registro geral v2.0 (marco da T1)](../../validacao/revisoes/REGISTRO-DE-DECISOES-v2.0.md)

`CONFIGURACAO.yaml` é a fonte dos dados estruturados; o teste `packages/games/src/trail/versions.test.ts` confere que partes, níveis, objetivos e rodadas mínimas do código batem com ele.

**Versão 1.0 (histórica):** a ficha e o YAML da 1.0 saíram desta pasta e continuam no histórico do Git (tag `v1.0-final`). Rodadas, respostas e conclusões feitas na 1.0 ficam gravadas com `content_version = '1.0'` e não viram evidência da 2.0. Mapa de níveis da 1.0 para a 2.0: T1.2 N6 → N5; T1.4 N1/N2 → N1, N3 → N2, N4 → N3; T1.6 N2/N3 → N2, N4 → N3 (registro, "Versões e mapeamento de níveis").

[Índice da trilha](../README.md) · [Metodologia](../../metodologia/METODOLOGIA-CLUBE-DA-HARMONIA.md) · [Registro geral de decisões](../../validacao/REGISTRO-DE-DECISOES.md)

Adicionar fundamentação, objetivos, auditoria e validação em arquivos próprios quando houver conteúdo efetivo; enquanto estiverem na ficha, não duplicá-los.
