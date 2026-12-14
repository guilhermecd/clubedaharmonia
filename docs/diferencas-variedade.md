# Variedade nas rodadas: o que ficou diferente do pedido

Pedido: `docs/prompt_claude_code_variedade.md`, com as decisões aprovadas depois (T1.3 com texto, setas e desenho). As três fichas em `docs/trilha/` já trazem tudo isto.

## Fotos

Em `docs/telas/variedade-*.png`, uma por tipo novo, em 390×844, antes e depois da resposta (`-resposta`). As de computador (1280×800) terminam em `-computador`. Foram tiradas pelo "Experimentar", por isso aparece "Modo professor"; para o aluno a tela é a mesma, sem essa linha.

| Tipo | Foto |
| --- | --- |
| Qual é barulho / único barulho | `T1-qual-e-barulho`, `T1-unico-barulho` |
| O segundo som é… | `T1-segundo-som`, `T1-dura-menos-ou-mais` |
| Três sons: o do meio; o som médio | `T1-qual-do-meio`, `T1-som-medio` |
| Setas e as duas linhas | `T1-setas`, `T1-duas-linhas`, `T1-caminho-setas`, `T2-melodia-setas` |
| Qual foi ficando mais forte | `T1-foi-ficando` |
| Instrumentos em dois sons | `T1-qual-instrumento`, `T1-mesmo-instrumento` |
| Contar pretas, contar Dós | `T2-quantas-pretas`, `T2-quantos-dos` |
| Duas teclas acesas | `T2-qual-delas` |
| Esta tecla é… | `T2-esta-tecla` |
| Vizinhas e "mora entre" | `T2-entre-as-pretas`, `T2-vizinha-do-do`, `T2-toque-entre`, `T2-nome-entre` |
| Duas notas na pauta | `T3-qual-esta-na`, `T3-nota-2-mais-grave-ou-aguda`, `T3-qual-delas`, `T3-toque-a-mais-aguda` |
| Esta nota é… | `T3-esta-nota` |

## Diferenças

1. **Começo do teclado.** O pedido dizia "de Ré a Si". Ficou só Mi, Fá ou Si (na T2.1, também Dó): os outros começos cortam um grupo de 3 pretas, que fica parecendo um grupo de 2.
2. **Duas oitavas são 15 teclas brancas**, não 14: com 14 nunca caberiam 3 Dós.
3. **"Entre" na T2.3 não pede Dó nem Si.** Eles ficam nas pontas do teclado, sem as duas vizinhas. Na T2.5 nível 2, sem teclado, "entre o Si e o Ré" existe.
4. **"Dá / Não dá" conta como Sim / Não**: no máximo 2 por rodada.
5. **Níveis com 2 tipos só** (T1.2 nível 6, T1.3 nível 4, T1.4 nível 4, T2.7, T3.7 nível 2): não havia um terceiro tipo que fosse do mesmo assunto. A regra de 3 seguidas vale neles também.
6. **Setas depois da resposta.** Com 4 respostas (T2.7 nível 2), as setas encolhem e vão para o lado da palavra, para nada ficar embaixo do retorno em 360×800.
7. **Nome do jogo na barra** (T2.1: "Ache no instrumento") agora é o da parte e não muda no meio da rodada, mesmo quando a pergunta é de botão.
8. **Lista de erros.** "Era a Tecla 2" não diz nada fora da tela. Na lista aparecem os nomes: "Era Mi. Você respondeu Ré." Nas perguntas de som e de lugar na pauta, continua agrupado pela parte: "Curto e longo: 4 erros."
9. **A vizinha do Dó, na T2.2, não ganha nome** na pergunta nem no retorno dela: os nomes vêm na T2.3.
10. **Textos dos níveis** (tela Experimentar, trilha da turma e relatório) atualizados nas partes que mudaram. Exemplos: T2.5 nível 1, "a nota antes, depois ou entre"; T3.1 nível 1, "linha ou espaço, e qual linha".
11. **Correção achada no caminho:** o retorno dos instrumentos dizia "É o Flauta" e "Era o Voz". Agora é "É a flauta", "Era a voz".

## Progresso de quem já jogou

- Uma migração ajusta quem estava num nível que deixou de existir (por exemplo, T2.2 nível 3): a pessoa fica no último nível que existe, **sem perder rodada boa nem parte concluída**.
- Uma rodada aberta no momento da publicação, sem as perguntas gravadas, não pode mais ser corrigida: aparece o aviso geral de que a resposta não foi corrigida, e é preciso sair e começar outra. Só acontece uma vez, nesta publicação.
- Na Revisão, o erro passa a ser do assunto ("Mi"), não da pergunta exata: errar o Mi em dois tipos de pergunta é um item só, e a rodada de revisão varia o tipo.

## Ficou para a próxima entrega

- **Celular deitado** (T2.6 e T3.6), em branch separada. A dica "vire o celular" não aparece em lugar nenhum até lá.

## A ver no celular, com criança

- "Qual é o do meio?" (T1.2 nível 5) e "Qual é o som médio?" (nível 6) parecem a mesma pergunta para um adulto; para uma criança de 8 anos podem confundir.
- "O segundo som é mais grave ou mais agudo que o primeiro?" ocupa 3 linhas em 390 px. Cabe, mas é a pergunta mais longa do app.
