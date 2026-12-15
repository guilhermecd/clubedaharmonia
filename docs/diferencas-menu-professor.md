# Menu do professor: o que ficou diferente do pedido

Pedido: `docs/prompt_claude_code_menu_professor.md`.

## Parte 1: menu lateral e conta

Fotos em `docs/telas/menu-professor-*.png`: `fechado`, `aberto`, `conta`, `turmas`, `relatorios`, `trilha`, `escuro-fechado`, `escuro`, `escuro-conta` (1280×800); `celular`, `gaveta`, `celular-conta`, `gaveta-escuro` (390×844; as `-360` são 360×800); `tablet-768`.

### Diferenças

1. **O cartão de exemplo e a rodada do "Experimentar" não têm o menu.** Eles ficam sob `/teacher`, mas mostram a tela do aluno como ela é, e a rodada ocupa a tela inteira do celular. A escolha do nível, antes deles, tem o menu.
2. **Configurações também usa o menu novo**, embora fique em `/settings`, fora de `/teacher` (decidido pelo Guilherme). O cabeçalho antigo do professor (`SignedInTemplate`) saiu do código. Nenhum item fica marcado no menu, e "Voltar" leva à tela anterior.
3. **O clique do mouse não prende o menu aberto.** Com `:focus-within`, quem clicasse num item e tirasse o mouse continuaria com o menu aberto. Usei o foco do teclado (`:focus-visible`): com Tab ele abre e fica aberto; com o mouse, fecha quando o mouse sai.
4. **Cor nova na paleta:** `--cor-item-ativo` (azul 100 no claro, azul 700 no escuro), feita pelo `paleta.py`. Não havia um azul-claro com essa função.
5. **Qual item fica ativo** quando a tela não está na tabela:
   - página da turma: Turmas (ou Relatórios, quando se chega por ele);
   - relatório de um aluno: Relatórios;
   - Experimentar: Trilha;
   - Nova turma: Turmas.
6. **Links "voltar" que ficaram:** só onde levam a outro lugar que não a turma, ou seja, no relatório do aluno e no nível do Experimentar (voltam para a Trilha da turma). "← Suas turmas" saiu, porque Turmas está no menu.
7. **O nome da turma na barra é um link** para a página da turma. Ele aparece também no Início e em Turmas, com a última turma aberta.
8. **Turma que não existe mais** (ou de outro professor que usou o mesmo aparelho): a API recusa, e o app esquece o id guardado.
9. **Trocar de tela pelo menu leva ao topo da página nova.** Como o menu está sempre à mão, dava para sair do fim de uma página comprida e cair no meio da outra.
10. **768px exatos** (tablet em pé) usa a gaveta, como pedido ("até 768px"). Num tablet mais largo, sem mouse, o menu lateral mostra só os ícones: tocar leva direto à tela.
11. **A logo leva ao Início** (no menu e na gaveta). Não estava no pedido; o Guilherme pediu ao testar.
12. **Tarefas leva à lista de tarefas da turma** desde a parte 5 da tabela (veja `diferencas-tabela-busca.md`).
13. **O nome da turma some da barra na página da própria turma**, onde já é o título (decidido pelo Guilherme).

## Atualização de 15/12/2026

O item "Trilha" virou "Trilhas", só de consulta, e a Trilha da turma se abre dentro da turma. Veja `docs/diferencas-trilha-tabela.md`.
