# Segunda revisão da rodada e do Relâmpago T3

Resposta a `C:\Users\castr\Downloads\clubedaharmonia\docs\prompt_revisao_rodada_2.md` (13/12/2026), a partir das fotos de `docs\telas\` em 390×844, 360×800 e 1280×800.

**Resumo:** as correções da primeira revisão ficaram certas. Falta **um ajuste pequeno, o botão laranja quando tocado**. Feito esse ajuste, a rodada está fechada e você pode seguir para gravar as partidas e o relatório do professor.

## Corrigir

### A. Botão laranja tocado: contraste baixo e cor que fica presa no celular
Fotos: `celular-4-fora-da-pauta.png` e `celular-360-3-erro.png`. O "Continuar" aparece marrom (#A65605, `--cor-destaque-hover`) com texto azul.
- **Contraste:** azul sobre #A65605 dá 3,0:1, abaixo dos 4,5:1 exigidos para texto de 18px.
- **Cor presa:** no celular, o hover fica ativo depois do toque, então a criança vê o botão "apagado" na próxima tela.

Correção:
1. `--cor-destaque-hover` no tema claro: trocar #A65605 por **#DE8A4C** (laranja-400, 6,0:1 com o azul). O escuro continua #EDAE82. Ajuste no `paleta.py` e gere o CSS de novo.
2. Todo estilo de `:hover` dentro de `@media (hover: hover)`. Assim ele só vale com mouse. Para o toque, use `:active` (por exemplo, `transform: scale(0.98)`).

## Decisões (itens B)

1. **Fundo escurecido a 70% no tema escuro: confirmado.** `--cor-veu`: claro #14213D a 50%, escuro #0F1C37 a 70%. Já está no Design System.
2. **Singular com 1 resposta: confirmado.** "Você perde a resposta desta rodada." / "Você perde as N respostas desta rodada."
3. **Foco volta para o X ao fechar: confirmado.** É o padrão para diálogos (volta a quem abriu). Se a criança escolher "Sair", o foco vai para o primeiro elemento da tela de destino.

## PNG do manual (item C): nada a refazer
Gerei `paleta.png` e `cores-do-jogo.png` de novo a partir dos SVG atuais (de 19h20) e saíram **idênticos** aos que estão no repositório. Os dois SVG não mostram `--cor-vazio-borda`:
- a paleta mostra as escalas, e #818895 já é o cinza-500 dela;
- `cores-do-jogo` mostra só acerto, parcial e fora.

Quando a troca do hover (item A) mudar o `paleta.py`, a paleta continua igual, porque #DE8A4C já é o laranja-400. Não é preciso gerar PNG novo.

## Conferido e certo
- **Opções dentro da T3:** Sol5 com Ré, Mi, Fá e Sol (`celular-4`, `celular-360-4`); Sol4 com Ré, Mi, Fá e Sol (`computador-3`).
- **Explicações conferidas nota a nota:**
  - "Ré fica na 4ª linha. Sol está três degraus acima."
  - "Sol fica na 2ª linha. Fá é o espaço logo abaixo."
  - "Ré fica logo embaixo da pauta. Sol está três degraus acima."
  - "Sol fica logo em cima da pauta."
- **Etiqueta da etapa em 16px.**
- **Diálogo de sair** no celular (painel do pé) e no computador (420px no centro). No computador, os botões ficaram um embaixo do outro, e não lado a lado como no Design System; pode manter, é mais simples para a criança. Atualizei o Design System.
- **360×800:** nada rola, nem com o retorno aberto, nem com o diálogo.
