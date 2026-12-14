# Configurações: o que foi feito e o que ficou diferente do pedido

Pedido: `docs/prompt_claude_code_configuracoes.md`, com as respostas ao plano. Fotos: `docs/telas/configuracoes-*.png`.

## Como funciona

- **Tela `/settings`**, pela engrenagem no topo das telas de aluno e professor. Nunca aparece dentro de uma rodada. "Voltar" leva à tela de onde a pessoa veio.
- **API:** `PATCH /users/me/settings`, com `theme` e `soundOn`. Os dois também vêm no login e em `GET /users/me`. Migração: `20261214160000_user_theme_and_sound`.
- **Som:** tudo o que toca passa por `apps/web/src/audio/`, e é só ali que ele é desligado.
- **Quando vale a conta:** no login, ao abrir o app, ao voltar para ele e quando a internet volta. Assim, a mudança feita em outro aparelho chega.

## Combinado no plano

- Nos outros jogos, o aviso é "O som está desligado.", com o botão "Ligar o som".
- **Revisão com o som desligado:** pergunta só os outros erros e mostra "2 erros de som esperam o som ligado.". Os de som continuam na lista. Se todos são de som, aparece "Este jogo precisa de som." e a rodada não começa.
- **Sem internet:** a mudança vale no aparelho, com aviso, e fica pendente. O app tenta de novo quando a internet volta, ao reabrir e a cada 30 segundos. Enquanto há algo pendente, vale a escolha feita no aparelho.
- **"Experimentar como aluno"** fica na tela da turma, com a linha "Relâmpago · ler notas na clave de sol". Sair da rodada volta para a turma.

## Além do pedido

- **Pendência separada por conta.** Num aparelho dividido, o que um aluno mudou sem internet não vai para a conta do próximo.
- **O aviso de som vem antes de a rodada abrir.** No Desafio do dia, o aluno não gasta a tentativa única.
- **Com o som desligado, as notas e teclas continuam acendendo** na explicação do erro, em silêncio.
- **A pauta é redesenhada quando o tema muda.** Antes ficaria escura sobre escuro.
- **Controle segmentado** passou de 44px para 48px de altura, em todas as telas que o usam.

## Para saber

- Depois de "Sair", o aparelho mantém o último tema até alguém entrar.
- As revisões T2.8 e T3.8 misturam jogos e também pedem o som antes de começar.
- O professor sem turma não vê mais nenhum jogo: o botão está na tela da turma.
- Se a mesma pessoa muda a opção em dois aparelhos, um deles sem internet, vale a que estava pendente, mesmo que seja a mais antiga.
- A migração rodou só no banco local. Na homologação ainda faltam esta e a da T3.

## Próxima tarefa combinada

"Experimentar qualquer parte da trilha como professor". Hoje ele só experimenta o Relâmpago da T3.
