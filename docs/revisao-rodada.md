# Revisão da rodada e do Relâmpago T3

Resposta a `C:\Users\castr\Downloads\clubedaharmonia\docs\diferencas-rodada.md`, a partir das fotos em `C:\Users\castr\Downloads\clubedaharmonia\docs\telas\` (13/12/2026).

## Corrigir

### A. Opções fora do intervalo da T3 (erro de música)
Nas pontas do intervalo, as 4 opções saem da T3:
- `celular-4-fora-da-pauta.png`: a nota é Sol5 e as opções são Sol, **Lá, Si, Dó** (Lá5, Si5 e Dó6). A explicação fala em "1ª linha suplementar de cima".
- `computador-4-fora-da-pauta.png`: a nota é Dó4 e as opções são **Sol, Lá, Si**, Dó (Sol3, Lá3 e Si3). A explicação fala em "2ª linha suplementar de baixo", o que confunde uma criança de 8 anos.

Regra: **toda opção tem que estar dentro do intervalo da etapa** (T3: Dó4 a Sol5). A janela de 4 notas vizinhas desliza para dentro nas pontas:
- Dó4 → Dó, Ré, Mi, Fá
- Ré4 → Dó, Ré, Mi, Fá
- Fá5 → Ré, Mi, Fá, Sol
- Sol5 → Ré, Mi, Fá, Sol

Escreva um teste em `packages\games` que percorra todas as notas do intervalo e confira que nenhuma opção sai dele.

Com isso, a explicação de erro só compara notas da T3. Use linguagem simples para as notas fora da pauta:
- Dó4: "Dó fica na linha suplementar, embaixo da pauta."
- Ré4: "Ré fica logo embaixo da pauta."
- Sol5: "Sol fica logo em cima da pauta."

## Decisões sobre os pontos da lista

1 a 5, 9, 10 e 11: **de acordo**, pode manter.

6. **`--cor-vazio-borda` no claro: trocar para #818895** (cinza-500, 3,6:1 sobre branco). O escuro continua #556EA0 (3,3:1). Já atualizado no Design System. Ajuste no `paleta.py` e gere o CSS de novo.

7. **Etiqueta da etapa: usar 16px.** Para o aluno vale a regra da seção 6: nada abaixo de 16px. 14px fica só para o painel do professor.

8. **Confirmação de sair: não usar a caixa do navegador.** Ela assusta e quebra o visual no celular. Use um diálogo do próprio app (componente `ConfirmarSaida` no Design System):
   - Só aparece se a rodada já tiver pelo menos uma resposta. Sem respostas, sai direto.
   - Celular: painel que sobe do pé, igual ao Retorno. Computador: diálogo centralizado, 420px de largura, fundo escurecido (#14213D a 50%).
   - Título "Sair da rodada?" (24px, 700). Texto: "Você perde as 4 respostas desta rodada." (18px, com o número real).
   - Botões, um embaixo do outro no celular: **"Continuar jogando"** (laranja, texto azul, recebe o foco) e **"Sair"** (fantasma).
   - `role="dialog"` com `aria-modal` e foco preso no diálogo. Esc e clique fora equivalem a "Continuar jogando".

12. **Testes de celular:** além do Pixel 7, inclua **360×800**, a tela mais comum nos Androids baratos que muitas crianças usam. Nada pode rolar nesse tamanho também.

13. **PNG do manual: já gerados de novo.** `identidade-visual\manual\paleta.png` e `cores-do-jogo.png` foram refeitos a partir dos SVG atuais, agora em Manrope. Os antigos tinham saído numa fonte reserva.

## Nada a mudar
- O resultado com "Você acertou / 6 de 10" em duas linhas ficou bom.
- As explicações dentro da pauta estão certas (por exemplo, "Fá fica no 1º espaço. Si está três degraus acima").
