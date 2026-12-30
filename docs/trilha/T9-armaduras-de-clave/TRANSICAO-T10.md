# Transição T10

> Documentação pedagógica aprovada para integração; etapa implementada na Fase 11 ([registro](IMPLEMENTACAO.md)), aberta só na homologação; validação V1–V5 pendente.

Dependências C01/C02, C06–C09, C17–C21. Fá4–Sol4 = 2 ST; Fá♯4–Sol4 = 1 ST. Mesma relação escrita, distância distinta. Dó–Dó♯ e Dó–Ré♭: mesma distância, grafias distintas. Recuperação opcional de 1–3 itens sem prova de entrada. T10 deverá discutir uníssono, aumentados/diminutos, melódicos/harmônicos e percepção; C22 provisória. Não antecipar classificação na T9. Laboratório e CP não são condições de passagem.

## T10–T12
T10 distingue magnitude efetiva e número escrito: Fá–Sol sob Sol maior = Fá♯–Sol, 1 ST; com bequadro = 2 ST, mesma distância de nomes. Não antecipar classificação ou círculo. T11 recebe Dó/Lá menor, Sol/Mi menor, Ré/Si menor, Fá/Ré menor, Si♭/Sol menor; lista docente, não alvo T9. T11 formaliza relativas/homônimas e três formas menores, graus variáveis locais sem trocar armadura natural. Lá/Fá♯ menor e Mi♭/Dó menor opcionais. T12 recebe grafia, leitura, altura, não pressupõe todas as armaduras homônimas; letras somente T12. Recuperação opcional 1–3 itens Fá sob Sol, bequadro e enarmonia; novo item independente, sem gate. Nenhum objetivo posterior alterado.

## Implementação da T10 em diante
Feita na Fase 12, integrada no PR #88 ([registro](../T10-intervalos/IMPLEMENTACAO.md)). Toda atividade com som segue a diretriz "som conferido contra a música" ([arquitetura.md](../../arquitetura.md), seção 3): teste das alturas que chegam ao player, com registro, alteração, tempo, ligadura e quantidade de ataques, contra o resultado musical esperado. Na T10, isso inclui os intervalos melódicos e harmônicos tocados sob armadura e com acidentes locais, usando `resolveBars`/`effectivePitches` de `packages/theory` ([IMPLEMENTACAO](IMPLEMENTACAO.md#arquitetura-musical)).
