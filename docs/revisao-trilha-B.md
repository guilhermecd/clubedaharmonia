# Revisão da parte B (T2 no teclado)

Revisei as 17 fotos `docs\telas\trilha-B-*.png` e a seção da parte B do `docs\diferencas-trilha.md`. Os 4 ajustes da parte A também estão certos.

A parte B está boa:
- o teclado sem nomes;
- o erro na tecla preta, com a explicação;
- o grupo que acende no acerto;
- o Relâmpago com tecla acesa e só com texto;
- o teclado que aparece no erro da T2.5.

Faça os ajustes abaixo e siga para a **parte C**.

## Ajustar

1. **No retorno, mostrar as duas teclas.** Na T2.6, depois do acerto, o Sol de partida (laranja) saiu da tela com a rolagem, e a criança não vê os dois Sols juntos (`trilha-B-T2-6-acerto-390.png`), que é justamente o assunto da parte.
   - Durante o retorno o teclado não recebe toque. Então, quando o painel de retorno abrir, **encolha o teclado para caber inteiro** (as 14 teclas na largura da tela, sem rolar), com as duas teclas marcadas.
   - O mínimo de 44px vale para tocar, não para olhar.
2. **"Todos os Dós" com 1 oitava e o Dó de cima.** Na T2.2 nível 3, com 2 oitavas e rolagem, um dos Dós pode estar fora da tela. A criança de 8 anos pode achar que só existe um, e a resposta vai no 2º toque.
   - Troque, **em todo tamanho de tela**, para **1 oitava + o Dó de cima** (8 teclas brancas, cabe sem rolar, sempre 2 Dós).
   - Mantenha o início deslocado só no nível 2.
   - As 2 oitavas com rolagem ficam só na T2.6, onde há uma tecla acesa no meio e a pergunta diz para que lado ir.
   - Atualize a ficha `docs\trilha\T2-notas-no-teclado.md` nesse ponto.
3. **Mostrar o Dó que faltou.** No retorno parcial (~) da T2.2, marque também o Dó que faltou, com contorno verde e ✓ pequeno. Hoje só aparecem o tocado certo e o errado.
4. **A T2.4 toca a tecla sozinha a partir da 2ª pergunta.** Na 1ª, o navegador bloqueia o som. Depois do primeiro toque, já pode: a tecla acesa soa quando a pergunta aparece, como o Relâmpago toca a nota depois da resposta.

## Respostas ("Para você decidir")

1. **Duas oitavas no celular:** a rolagem fica, com as 44px e o "Arraste o teclado para os lados". Mas só na T2.6 (item 2 acima).
2. **Tecla preta é erro:** de acordo, siga o prompt. Vou alinhar a ficha.
3. **Nome da nota em laranja escuro:** sim. Crie `--cor-destaque-texto` no `paleta.py` com o valor `#A65605`, que dá contraste de cerca de 5:1 no branco, e regenere o `cores.css`. Use só no nome da nota pedida ("Toque o **Sol**").

## Sobre as diferenças

- **4** (teclado em vez da roda das 7 notas), **6**, **7**, **8**, **9**, **10**, **12**: de acordo.
- **5:** resolvido pelo ajuste 4.
- **11:** sim. Na parte C, guarde também do Salamander o **Dó3, Ré♯3, Fá♯3 e Lá3** (o Salamander tem uma gravação a cada 3 semitons). Assim nada abaixo do Dó4 fica esticado, e a T1 também precisa do Sol3–Si3.
- **13:** de acordo por agora. Na parte E, o "Onde a turma trava" passa a incluir as notas no teclado da T2 (por exemplo, "Lá no teclado · 35% de erro").

## Próximo passo

Com os 4 ajustes feitos, siga para a **parte C** do `docs\prompt_claude_code_trilha.md`:
- Ouça e responda, para a T1 e a T2.7;
- os sons novos, baixados do GitHub conforme a lista;
- o teste de volume.

Lembre dos 3 exemplos de voz em áudio, em `docs\telas\`, antes de ligar a T1.6.
