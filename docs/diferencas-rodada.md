# Rodada e Relâmpago T3: o que ficou diferente da especificação

Comparação entre o que foi construído e o prompt `prompt_claude_code_rodada.md` (13/12/2026).
Fotos das telas em `docs/telas/` (celular 390×844 e computador 1280×800): pergunta, acerto, erro, nota fora da pauta e resultado.

## De propósito, para seguir as regras do projeto

1. **Nomes em inglês.** O código usa `packages/theory` e `packages/games` (não `teoria` e `jogos`), e as peças se chamam `RoundBar` (BarraRodada), `AnswerKey` (TeclaResposta), `Staff` (Pauta), `Feedback` (Retorno), `ListenButton` (BotaoOuvir) e `RoundTemplate` (a casca da rodada). Os tokens de cor continuam em português (`--cor-*`), como já eram.
2. **A API sorteia a rodada** (`POST /games/lightning/rounds`, no Swagger), usando `packages/games`. O front dá o retorno na hora com as mesmas regras. A resposta certa vai junto para o aparelho, então um aluno que entenda de programação conseguiria trapacear. Isso se resolve quando as partidas forem gravadas: a API recalcula a nota a partir da semente da rodada.
3. **Tamanhos num arquivo próprio**, `identidade-visual/tokens/tamanhos.css`, e não no `cores.css`. O `cores.css` é gerado pelo `identidade-visual/fonte/paleta.py`: as cores novas e o cinza 700 foram mudados no script, e o CSS foi gerado de novo.
4. **No professor, o botão provisório "Jogar Relâmpago" é azul**, porque a tela dele já tem o laranja "Nova turma" (um laranja por tela). No aluno, é laranja. Os dois estão em `apps/web/src/temporary/`, com instruções para remover.
5. **O crédito do piano aparece em dois lugares:** na tela inicial e no fim da rodada. Também está no README.

## Pontos para decidir ou saber

6. **`--cor-vazio-borda` no tema claro (#9CA2AD) tem só 2,57:1 sobre branco**, abaixo do 3:1 pedido para bordas. Foi usado o valor da especificação. Sugestão: um cinza um tom mais escuro antes do Monte a sequência, que é o jogo que usa essa borda.
7. **A etiqueta "Etapa T3 · Clave de sol" tem 14px**, como pede a seção 2. A seção 6 diz "texto nunca abaixo de 16px". As duas regras se contradizem; foi seguida a seção 2.
8. **"Sair" no meio da rodada usa a caixa de confirmação padrão do navegador.** Não havia desenho para essa confirmação.
9. **A barra de tempo existe na `RoundBar`, mas sem contagem regressiva**, porque a T3 não tem cronômetro. Ela aparece só quando a tela passa o tempo restante.
10. **No computador, a pauta fica com uns 23px entre linhas**, um pouco menor que os 26px do mockup. No celular, 18px, como pedido.
11. **O VexFlow pesa uns 990 KB**, já com a fonte musical Bravura (sem buscar nada na internet). Ele só carrega quando a rodada abre, assim como o Tone.js. O build avisa do tamanho do arquivo; o aviso foi mantido.
12. **O teste automático de celular roda num Pixel 7 (412×839).** O tamanho 390×844 foi conferido à parte, com fotos: nada rola, nem na pergunta nem com o retorno aberto.
13. **As imagens PNG do manual da marca não foram geradas de novo**, porque o programa `rsvg-convert` não está instalado no Windows. Os SVG estão atualizados, mas o `identidade-visual/manual/paleta.png` ainda mostra o cinza 700 antigo.

---

# Depois da revisão (`docs/revisao-rodada.md`)

Fotos novas em `docs/telas/`, agora também em **360×800** (`celular-360-*`) e com o diálogo de sair (`*-6-sair.png`).

## Feito

- **A. Opções dentro da T3.** A janela de 4 notas desliza para dentro nas pontas: Dó4 → Dó Ré Mi Fá; Ré4 → Dó Ré Mi Fá ou Ré Mi Fá Sol; Fá5 → Ré Mi Fá Sol ou Dó Ré Mi Fá; Sol5 → Ré Mi Fá Sol. Teste em `packages/games` percorre todas as notas de Dó4 a Sol5 em 200 rodadas e confere que nenhuma opção sai do intervalo (nem a nota escolhida, como a explicação a posiciona). Ver `celular-4-fora-da-pauta.png` (Sol5).
- **Frases simples fora da pauta:** "Dó fica na linha suplementar, embaixo da pauta.", "Ré fica logo embaixo da pauta.", "Sol fica logo em cima da pauta." A frase com número ("2ª linha suplementar") continua existindo só para etapas futuras com notas mais longe.
- **6.** `--cor-vazio-borda` no claro agora é `#818895` (3,57:1). Mudado no `paleta.py`, CSS gerado de novo.
- **7.** Etiqueta da etapa em 16px.
- **8.** Diálogo próprio `ExitDialog` (o `ConfirmarSaida` do Design System): sem respostas sai direto; celular painel do pé, computador 420px centralizado; "Continuar jogando" laranja com o foco, "Sair" fantasma; `role="dialog"`, `aria-modal`, foco preso, Esc e clique fora = continuar. As teclas 1 a 4 ficam desligadas com o diálogo aberto.
- **12.** Testes de navegador também em 360×800 (18 testes: celular Pixel 7, 360×800 e computador). Nada rola, inclusive com o diálogo aberto.
- **13.** Os PNG que você gerou entraram no commit. O `paleta.py` não os refaz no Windows, então os PNG ainda mostram o vazio-borda antigo (#9CA2AD).

## Pequenas escolhas minhas

- **Fundo escurecido:** virou token `--cor-veu` (claro: azul #14213D a 50%; escuro: azul 950 a 70%, porque 50% quase não aparece sobre o fundo escuro). Confirme o valor do escuro no Design System.
- **Texto do diálogo no singular:** com 1 resposta, "Você perde a resposta desta rodada."; a partir de 2, "Você perde as N respostas desta rodada."
- **Foco ao fechar:** quando o diálogo fecha, o foco volta ao botão de sair (X).
- **A foto do computador desta vez não pegou nota fora da pauta** (o sorteio não caiu numa delas antes do erro); a regra é a mesma do celular e está coberta pelo teste.

---

# Depois da segunda revisão (`docs/revisao-rodada-2.md`)

- **A1.** `--cor-destaque-hover` no claro agora é `#DE8A4C` (laranja 400, 6,0:1 com o azul). Mudado no `paleta.py`, CSS gerado de novo.
- **A2.** Nada a mudar no código: o Tailwind 4 já coloca todo `hover:` dentro de `@media (hover: hover)`, então num celular de verdade o hover não fica preso. O marrom das fotos aparece porque o navegador de teste simula um mouse, que fica parado sobre o botão depois do clique. O toque ganhou `:active` com `scale(0.98)` nos botões e nas teclas de resposta.
- Decisões B1 a B3 confirmadas; nada mais a mudar.
