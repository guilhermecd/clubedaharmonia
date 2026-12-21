# Relatório final da Fase 4 · T2 v2.0 (revisão de 20/12/2026)

Rodada de aperfeiçoamento depois da revisão dos relatórios 4D, 4E e 4F. Tudo está em commits locais na `feat/t2-v2`, sem push, PR ou merge. `ACTIVE_CONTENT_VERSION.T2 = '1.0'`, e não houve migração real. Fichas e YAML oficiais não foram alterados.

## 1. Ajustes realizados

| Família | Antes | Depois |
|---|---|---|
| R1 (O12, O13, O17, O18) | A tecla mais distante entrava em ~50% dos itens, sempre de um nome do início do recorte; no O12, o Dó em ~75% | O nome vem primeiro, equilibrado (O12: Dó e Sol meio a meio). Para o nome do início (3 teclas), um terço para cada: tecla mais distante, referência no meio (a direção decide) e qualquer recorte |
| R2 (O12, O13) | Acerto pelo nome: 81% e 80% | Item de resposta 2 com, em ~2 de 3, um nome que também pode ser 3: 72% e 67% |
| A1 do O15 (e O17) | 3 notas sempre repetem, 4 sempre voltam; 3 opções | 3 ou 4 notas; repetição, volta ou as duas. Opções todas do tipo da ouvida; 2 opções só quando não existe uma terceira desse tipo a partir daquela tecla |
| A3 do O15 | Lacuna só no fim ou entre iguais; 3 opções | Lacuna interna ou final; todos os nomes que cabem (2 ou 3); posição equilibrada à parte por quantidade |
| A1 do O16 (e O18) | "Mais começo em comum" e "maior extensão": 38% | Opções do mesmo tipo, a ouvida qualquer uma: 33–34% |
| A5 (O16, O18) | "A mais perto da acesa": 41%; "a mais longe": 17% | A certa é a mais perto, a do meio ou a mais longe, um terço cada, sem empate: 33% e 34% |

Também entraram:
- Teste da API para itens de 2 opções, com recusa da opção além da última.
- Fotos novas.
- Documentação atualizada.

## 2. Decisões registradas

Estão em `docs/implementacao-v2/fase-4-t2.md`, seção "Revisão de 20/12/2026":
- competências da T2.6;
- O14 com 2 opções e sua limitação;
- O15 A1 e A3;
- A4 e A5;
- áudio provisório;
- O17/O18 e ineditismo;
- migração.

## 3. Resultados dos testes

| Conferência | Resultado |
|---|---|
| `pnpm build` | ok |
| `pnpm test`: theory 51, i18n 3, games 699, web (unidade) 219, API (unidade, rotas e migração da T2, T3 e T4) 201 | tudo passou |
| Playwright completo, Chromium Linux, 390 / 360 / computador: T1, T2 1.0, T2 2.0 inteira, T3 1.0/2.0, T4 1.0/2.0, telas do professor, pré-visualização | 577 passaram, 14 pulados (condicionais antigos), 0 falhas |
| ESLint, Prettier, tipos | sem erros |
| `pnpm migration:simulate T2`, de novo, no banco local | 4 partes: 2 mantidas, 2 movidas; nada perdido; 2ª execução não move nada |
| Totais (YAML e código) | 8 partes, 18 níveis, 18 objetivos, 4 mecânicas, 27 D11, 19 piloto; modelo ativo D11 |

**Conferências pedidas:**
- **Gabarito nunca enviado antes:** o teste da API olha o payload de todos os 18 níveis (sem `correctIndex`, `targets` nem semente). V5 e A4 não mandam as notas.
- **Resposta inválida:** recusada com 400. Isso inclui seleção vazia na R3 e opção além da última num item de 2 opções.
- **Registro:** objetivo, origem (N3, e T2.8 inteira), competências, modalidade e componentes (R3, V5, A4) conferidos na API.
- **Itens inválidos:** o sorteio não grava item inválido; se não achar um válido, a rodada não abre. Falta o caminho de "rodada inconclusiva" para um item que se revele inválido depois, e isso fica pendente.
- **Pré-visualização docente:** coberta pelos testes de experimentar (`trial`) e pela T2 2.0 inteira no navegador.

Os testes de tradução (`packages/i18n`) rodaram, porque a regra grave/agudo entrou na suíte.

## 4. Estratégias de acerto sem escuta (geradores reais)

São 2.000 sementes por nível, com rodadas 0–3 do aluno. O acerto conta 1 quando a estratégia escolhe só a certa e 1/n quando empata entre n opções. Resultado perto do acaso não prova que não há pista: mostra só que estas estratégias não funcionam.

| Objetivo | Família | Opções | Estratégia | Amostra | Acerto | Acaso |
|---|---|---|---|---|---|---|
| O12 | R1 | 15 teclas | tecla do nome na ponta, na direção pedida | 12000 | 81.1% | — |
| O12 | R1 | 15 teclas | a mais perto com o nome, sem olhar a direção | 12000 | 90.6% | — |
| O12 | R1 | 15 teclas | outra tecla com o nome, ao acaso | 12000 | 81.5% | — |
| O12 | R2 | 2 | pelo nome (Dó, Mi, Fá, Si = 3; no O12, Dó = 3) | 4000 | 72.0% | 50% |
| O12 | R2 | 2 | sempre 2 | 4000 | 50.0% | 50% |
| O12 | R2 | 2 | pelo nome da 1ª tecla (estrutural) | 4000 | 100.0% | 50% |
| O13 | R1 | 15 teclas | tecla do nome na ponta, na direção pedida | 8000 | 78.6% | — |
| O13 | R1 | 15 teclas | a mais perto com o nome, sem olhar a direção | 8000 | 89.3% | — |
| O13 | R1 | 15 teclas | outra tecla com o nome, ao acaso | 8000 | 78.3% | — |
| O13 | R2 | 2 | pelo nome (Dó, Mi, Fá, Si = 3; no O12, Dó = 3) | 6000 | 67.3% | 50% |
| O13 | R2 | 2 | sempre 2 | 6000 | 50.0% | 50% |
| O13 | R2 | 2 | pelo nome da 1ª tecla (estrutural) | 6000 | 100.0% | 50% |
| O14 | A1 | 2 | 1ª opção | 12000 | 50.4% | 50% |
| O14 | A1 | 2 | última opção | 12000 | 49.6% | 50% |
| O14 | A1 | 2 | mais repetições | 12000 | 50.0% | 50% |
| O14 | A1 | 2 | menos repetições | 12000 | 50.0% | 50% |
| O14 | A1 | 2 | maior extensão | 12000 | 50.0% | 50% |
| O14 | A1 | 2 | menor extensão | 12000 | 50.0% | 50% |
| O14 | A1 | 2 | termina perto do início | 12000 | 50.0% | 50% |
| O14 | A1 | 2 | a que sobe no 1º passo | 12000 | 50.0% | 50% |
| O14 | A1 | 2 | mais começo em comum com as outras | 12000 | 50.0% | 50% |
| O14 | A1 | 2 | menos começo em comum com as outras | 12000 | 50.0% | 50% |
| O14 | A1 | 2 | comprimento das opções igual ao da ouvida (pista de comprimento) | 12000 | 100.0% | — |
| O14 | A2 | 2 | 1ª opção | 8000 | 49.4% | 50% |
| O14 | A2 | 2 | o nome seguinte na ordem (supor que subiu) | 8000 | 50.0% | 50% |
| O15 | A1 | 2 | 1ª opção | 2655 | 49.4% | 50% |
| O15 | A1 | 2 | última opção | 2655 | 50.6% | 50% |
| O15 | A1 | 2 | mais repetições | 2655 | 50.0% | 50% |
| O15 | A1 | 2 | menos repetições | 2655 | 50.0% | 50% |
| O15 | A1 | 2 | maior extensão | 2655 | 49.8% | 50% |
| O15 | A1 | 2 | menor extensão | 2655 | 50.2% | 50% |
| O15 | A1 | 2 | termina perto do início | 2655 | 50.0% | 50% |
| O15 | A1 | 2 | a que sobe no 1º passo | 2655 | 49.8% | 50% |
| O15 | A1 | 2 | mais começo em comum com as outras | 2655 | 50.0% | 50% |
| O15 | A1 | 2 | menos começo em comum com as outras | 2655 | 50.0% | 50% |
| O15 | A1 | 2 | comprimento das opções igual ao da ouvida (pista de comprimento) | 2655 | 100.0% | — |
| O15 | A1 | 3 | 1ª opção | 9345 | 33.4% | 33% |
| O15 | A1 | 3 | última opção | 9345 | 33.5% | 33% |
| O15 | A1 | 3 | mais repetições | 9345 | 32.9% | 33% |
| O15 | A1 | 3 | menos repetições | 9345 | 33.6% | 33% |
| O15 | A1 | 3 | maior extensão | 9345 | 33.8% | 33% |
| O15 | A1 | 3 | menor extensão | 9345 | 32.6% | 33% |
| O15 | A1 | 3 | termina perto do início | 9345 | 32.9% | 33% |
| O15 | A1 | 3 | a que sobe no 1º passo | 9345 | 33.2% | 33% |
| O15 | A1 | 3 | mais começo em comum com as outras | 9345 | 33.3% | 33% |
| O15 | A1 | 3 | menos começo em comum com as outras | 9345 | 33.4% | 33% |
| O15 | A1 | 3 | comprimento das opções igual ao da ouvida (pista de comprimento) | 9345 | 100.0% | — |
| O15 | A3 | 2 | 1ª opção (a mais grave) | 2320 | 50.1% | 50% |
| O15 | A3 | 2 | última opção (a mais aguda) | 2320 | 49.9% | 50% |
| O15 | A3 | 2 | repetir o nome anterior | 2320 | 49.9% | 50% |
| O15 | A3 | 2 | repetir o nome seguinte | 2320 | 50.1% | 50% |
| O15 | A3 | 2 · lacuna interna | repetir o nome anterior | 2320 | 49.9% | 50% |
| O15 | A3 | 3 | 1ª opção (a mais grave) | 5680 | 33.1% | 33% |
| O15 | A3 | 3 | última opção (a mais aguda) | 5680 | 34.2% | 33% |
| O15 | A3 | 3 | opção do meio | 5680 | 32.7% | 33% |
| O15 | A3 | 3 | repetir o nome anterior | 5680 | 32.7% | 33% |
| O15 | A3 | 3 | repetir o nome seguinte | 2449 | 30.8% | 33% |
| O15 | A3 | 3 · lacuna final | repetir o nome anterior | 3231 | 34.0% | 33% |
| O15 | A3 | 3 · lacuna interna | repetir o nome anterior | 2449 | 30.8% | 33% |
| O16 | A1 | 3 | 1ª opção | 8000 | 33.5% | 33% |
| O16 | A1 | 3 | última opção | 8000 | 33.4% | 33% |
| O16 | A1 | 3 | mais repetições | 8000 | 34.0% | 33% |
| O16 | A1 | 3 | menos repetições | 8000 | 32.7% | 33% |
| O16 | A1 | 3 | maior extensão | 8000 | 33.0% | 33% |
| O16 | A1 | 3 | menor extensão | 8000 | 33.6% | 33% |
| O16 | A1 | 3 | termina perto do início | 8000 | 33.9% | 33% |
| O16 | A1 | 3 | a que sobe no 1º passo | 8000 | 33.1% | 33% |
| O16 | A1 | 3 | mais começo em comum com as outras | 8000 | 33.3% | 33% |
| O16 | A1 | 3 | menos começo em comum com as outras | 8000 | 33.4% | 33% |
| O16 | A1 | 3 | comprimento das opções igual ao da ouvida (pista de comprimento) | 8000 | 100.0% | — |
| O16 | A4 | 7 cartões | subir a partir do nome dado | 8000 | 4.4% | — |
| O16 | A4 | 7 cartões | descer a partir do nome dado | 8000 | 4.3% | — |
| O16 | A4 | 7 cartões | repetir o nome dado | 8000 | 2.1% | — |
| O16 | A5 | 3 | a mais perto da tecla acesa | 4000 | 32.6% | 33% |
| O16 | A5 | 3 | a mais longe da tecla acesa | 4000 | 33.6% | 33% |
| O16 | A5 | 3 | a do meio (número 2) | 4000 | 33.7% | 33% |
| O16 | A5 | 3 | a mais grave | 4000 | 33.1% | 33% |
| O16 | A5 | 3 | a mais aguda | 4000 | 33.2% | 33% |
| O16 | A5 | 3 | a acesa repetida (mesma tecla) | 4000 | 31.2% | 33% |
| O17 (revisão) | R1 | 15 teclas | tecla do nome na ponta, na direção pedida | 2000 | 78.8% | — |
| O17 (revisão) | R1 | 15 teclas | a mais perto com o nome, sem olhar a direção | 2000 | 89.0% | — |
| O17 (revisão) | R1 | 15 teclas | outra tecla com o nome, ao acaso | 2000 | 77.1% | — |
| O17 (revisão) | A1 | 2 | 1ª opção | 444 | 48.2% | 50% |
| O17 (revisão) | A1 | 2 | última opção | 444 | 51.8% | 50% |
| O17 (revisão) | A1 | 2 | mais repetições | 444 | 50.0% | 50% |
| O17 (revisão) | A1 | 2 | menos repetições | 444 | 50.0% | 50% |
| O17 (revisão) | A1 | 2 | maior extensão | 444 | 50.3% | 50% |
| O17 (revisão) | A1 | 2 | menor extensão | 444 | 49.7% | 50% |
| O17 (revisão) | A1 | 2 | termina perto do início | 444 | 50.0% | 50% |
| O17 (revisão) | A1 | 2 | a que sobe no 1º passo | 444 | 45.4% | 50% |
| O17 (revisão) | A1 | 2 | mais começo em comum com as outras | 444 | 50.0% | 50% |
| O17 (revisão) | A1 | 2 | menos começo em comum com as outras | 444 | 50.0% | 50% |
| O17 (revisão) | A1 | 2 | comprimento das opções igual ao da ouvida (pista de comprimento) | 444 | 100.0% | — |
| O17 (revisão) | A1 | 3 | 1ª opção | 1556 | 33.6% | 33% |
| O17 (revisão) | A1 | 3 | última opção | 1556 | 32.7% | 33% |
| O17 (revisão) | A1 | 3 | mais repetições | 1556 | 34.4% | 33% |
| O17 (revisão) | A1 | 3 | menos repetições | 1556 | 32.3% | 33% |
| O17 (revisão) | A1 | 3 | maior extensão | 1556 | 32.7% | 33% |
| O17 (revisão) | A1 | 3 | menor extensão | 1556 | 33.5% | 33% |
| O17 (revisão) | A1 | 3 | termina perto do início | 1556 | 34.4% | 33% |
| O17 (revisão) | A1 | 3 | a que sobe no 1º passo | 1556 | 34.4% | 33% |
| O17 (revisão) | A1 | 3 | mais começo em comum com as outras | 1556 | 33.5% | 33% |
| O17 (revisão) | A1 | 3 | menos começo em comum com as outras | 1556 | 33.1% | 33% |
| O17 (revisão) | A1 | 3 | comprimento das opções igual ao da ouvida (pista de comprimento) | 1556 | 100.0% | — |
| O17 (revisão) | A2 | 2 | 1ª opção | 2000 | 50.0% | 50% |
| O17 (revisão) | A2 | 2 | o nome seguinte na ordem (supor que subiu) | 2000 | 51.1% | 50% |
| O18 (revisão) | R1 | 15 teclas | tecla do nome na ponta, na direção pedida | 2000 | 78.1% | — |
| O18 (revisão) | R1 | 15 teclas | a mais perto com o nome, sem olhar a direção | 2000 | 88.5% | — |
| O18 (revisão) | R1 | 15 teclas | outra tecla com o nome, ao acaso | 2000 | 78.4% | — |
| O18 (revisão) | A1 | 3 | 1ª opção | 2000 | 37.6% | 33% |
| O18 (revisão) | A1 | 3 | última opção | 2000 | 25.7% | 33% |
| O18 (revisão) | A1 | 3 | mais repetições | 2000 | 34.0% | 33% |
| O18 (revisão) | A1 | 3 | menos repetições | 2000 | 33.1% | 33% |
| O18 (revisão) | A1 | 3 | maior extensão | 2000 | 33.0% | 33% |
| O18 (revisão) | A1 | 3 | menor extensão | 2000 | 33.3% | 33% |
| O18 (revisão) | A1 | 3 | termina perto do início | 2000 | 34.0% | 33% |
| O18 (revisão) | A1 | 3 | a que sobe no 1º passo | 2000 | 33.9% | 33% |
| O18 (revisão) | A1 | 3 | mais começo em comum com as outras | 2000 | 33.4% | 33% |
| O18 (revisão) | A1 | 3 | menos começo em comum com as outras | 2000 | 33.2% | 33% |
| O18 (revisão) | A1 | 3 | comprimento das opções igual ao da ouvida (pista de comprimento) | 2000 | 100.0% | — |
| O18 (revisão) | A4 | 7 cartões | subir a partir do nome dado | 2000 | 4.7% | — |
| O18 (revisão) | A4 | 7 cartões | descer a partir do nome dado | 2000 | 3.7% | — |
| O18 (revisão) | A4 | 7 cartões | repetir o nome dado | 2000 | 2.1% | — |
| O18 (revisão) | A5 | 3 | a mais perto da tecla acesa | 2000 | 35.5% | 33% |
| O18 (revisão) | A5 | 3 | a mais longe da tecla acesa | 2000 | 30.4% | 33% |
| O18 (revisão) | A5 | 3 | a do meio (número 2) | 2000 | 38.4% | 33% |
| O18 (revisão) | A5 | 3 | a mais grave | 2000 | 37.4% | 33% |
| O18 (revisão) | A5 | 3 | a mais aguda | 2000 | 24.3% | 33% |
| O18 (revisão) | A5 | 3 | a acesa repetida (mesma tecla) | 2000 | 33.4% | 33% |

- O16, A5, distância da certa à tecla acesa (semitons): 0: 21%, 1: 5%, 2: 25%, 3: 11%, 4: 17%, 5: 14%, 6: 5%, 7: 3% (amostra 4000).
- O18 (revisão), A5, distância da certa à tecla acesa (semitons): 0: 23%, 1: 6%, 2: 24%, 3: 11%, 4: 16%, 5: 12%, 6: 5%, 7: 3% (amostra 2000).
- O15, A3, itens por tipo de lacuna: 3 · lacuna interna: 2449, 3 · lacuna final: 3231, 2 · lacuna interna: 2320.

**Como ler a tabela:**
- **Comprimento:** as opções de A1 têm sempre o comprimento da ouvida, então o comprimento nunca é pista.
- **Posição no O17/O18:** com 1 ou 2 itens por rodada, o equilíbrio fecha em ciclos de 3 rodadas. A amostra usa as rodadas 0–3, e por isso a 3ª posição aparece menos (24–26%). É efeito da amostra, não do sorteio.
- **R1:** com 2 teclas de um nome, a outra é a resposta, um limite dos recortes de 15 brancas. Por isso "a mais perto com o nome, sem olhar a direção" acerta ~90%, e "outra tecla com o nome ao acaso", ~80%. Antes da revisão, a primeira acertava 98%: a direção decidia em ~1 de 33 itens, e agora decide em ~1 de 5. A troca fez "a tecla na ponta" subir de ~70% para ~80%.
- **R2:** "pelo nome da 1ª tecla" acerta 100%. É estrutural e válido (decisão de 20/12), mas não mostra cada ocorrência.
- **A5:** a distância da certa à acesa ainda se concentra em 0 e 2 semitons, porque o fim real de uma melodia de vizinhas fica perto do começo. As distratoras foram escolhidas para que a distância relativa não indique a certa.

## 5. Divergências remanescentes

Estão em `docs/diferencas-T2-v2.md`. As principais:
- A1 do O14 com 2 opções (a direção pode bastar).
- R1 com 2 ocorrências na maioria dos itens.
- R2 com a estratégia estrutural pelo nome do início.
- A5 sempre com 3 teclas.
- O18 "inédito" por sorteio.
- Os títulos e cartões da 2.0 aparecem só na pré-visualização.

## 6. Pendências antes da ativação

Lista completa em `fase-4-t2.md`, "Pendências antes da ativação da T2 2.0":
1. Validação V1–V5.
2. Calibração auditiva, obrigatória.
3. Substituição de itens e rodada inconclusiva.
4. Marcação transversal das competências preparatórias.
5. Harmonização da matriz (C07 na A5; C06 na R2/R3).
6. Limitações da R2, do O14 e da R1.
7. Ineditismo controlado.
8. Usabilidade: 44 px × 40 px; toque direto × Pronto.
9. Laboratório e atividades guiadas, adiados.
10. Esquema canônico YAML.
11. Títulos e cartões ao ativar.
12. Ativação e migração real com backup.
13. CI duplicado, depois da integração.

## 7. Estado do Git

- Branch `feat/t2-v2`, só local, com 21 commits à frente da `main` (contando o deste ajuste) e nenhum atrás. A `origin/main` não mudou.
- Fora do Git, de propósito: `docs/trilha/T5-figuras-e-pausas.md` (seu) e os `docs/prompt_*.md`.

## 8. Commits

| Commit | O quê |
|---|---|
| `4ba477a` | plano da fase 4 e decisões de 18/12 |
| `1db5af3` | 4A: T2.1 e T2.2 |
| `138bd1f`, `9b739b0` | 4B: T2.3 e T2.4, docs e fotos |
| `da34713`, `1a213ec`, `65e90d4`, `b520e8a` | 4C: T2.5, telas, ajuste do teclado, docs e fotos |
| `18820ac`, `e395a9f`, `11f702f` | 4D: T2.6, telas, docs e fotos |
| `61e85be`, `86dd32c`, `7c5efb8`, `d5d7124` | 4E: T2.7, telas, título e teclado do retorno, docs e fotos |
| `085e18b`, `87c0269`, `6fcd501` | 4F: T2.8 e migração simulada, ordem grave/agudo, docs |
| `7307b02` | revisão de 20/12: R1, R2, O15, A1 do O16, A5 |
| `4aed562` | docs da revisão, relatório final e fotos |

## 9. Proposta de texto do PR

**Título:** T2 v2.0: revisão pedagógica da T2 (Fase 4), desligada para os alunos

**Descrição:**

> Implementa a versão 2.0 da T2 (Notas no teclado), conforme `docs/trilha/T2-notas-no-teclado/revisao-v2.0/` e as decisões registradas em `docs/implementacao-v2/fase-4-t2.md`. **A 1.0 continua ativa para os alunos** (`ACTIVE_CONTENT_VERSION.T2 = '1.0'`); a 2.0 só abre na pré-visualização do professor (`?version=2.0`).
>
> **O que entra**
> - 8 partes, 18 níveis, 18 objetivos (O01–O18), 4 mecânicas (find, lightning, sequence, listen); 27 rodadas D11 (modelo ativo) e 19 no piloto híbrido (não ativado).
> - T2.1–T2.2: grupos de pretas, com área de toque ampliada, e o Dó.
> - T2.3–T2.4: localizar e nomear as 7 notas, com cartões guiados.
> - T2.5: antes, depois e entre; travessia Si–Dó; lacunas; montagem com a 1ª nota fixa.
> - T2.6: oitavas em 15 brancas. R1 próxima repetição; R2 contagem; R3 seleção múltipla com Pronto e ✓/~/✗.
> - T2.7: percepção melódica em Dó4–Si5 (provisória). Ouvir até o fim antes de responder, replay livre, falha de som sem penalização, A4 reconstrução e A5 áudio–teclado.
> - T2.8: revisão O17/O18, cada questão com a origem, competências e modalidade da família de origem.
> - Registro por item: objetivo, origem, competências (tabela aprovada em 18/12 e 20/12), modalidade e componentes.
> - Migração só simulada (`pnpm migration:simulate T2`): mapa de identidade, nada perdido, idempotente e reversível. Nenhuma resposta antiga ganha evidência nova; as conclusões da T2.7 1.0 valem para a progressão, nunca como evidência do O16.
>
> **Testes:** `pnpm test` (theory 51, i18n 3, games 699, web 219, API 201); Playwright completo em 390, 360 e computador (577 passaram, 14 pulados); lint, formatação e tipos limpos. As estratégias de acerto sem escuta foram medidas nos geradores reais (relatório em `docs/implementacao-v2/relatorios-fase-4/revisao-final.md`).
>
> **Fica para antes da ativação:** validação V1–V5 com professores e alunos, calibração auditiva, substituição de itens e rodada inconclusiva, harmonização da matriz, usabilidade (44 px × 40 px; toque direto × Pronto), esquema canônico YAML e migração real com backup, só com autorização.
>
> **Não inclui:** ativação, migração real e a correção do CI duplicado (PR separado).
>
> 🤖 Generated with [Claude Code](https://claude.com/claude-code)
