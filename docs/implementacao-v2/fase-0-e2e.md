# Fase 0 · Estabilização do E2E da T4

18/12/2026 · Branch `fix/e2e-t4` · Índice: `docs/implementacao-v2/README.md` (branch `docs/adequacao-v2-diagnostico`).

## Requisito

Os testes de ponta a ponta da T4 passam de forma estável, sem desativar testes nem aumentar tolerâncias. Regra de produto verificada por `fits()`: no celular nada rola e nenhuma resposta fica sob o feedback.

## Duas falhas, duas causas

| Falha | Causa | Correção |
|---|---|---|
| `POST /auth/teachers/register: 409` (reproduzida localmente: 2 de 16 em paralelo) | Três testes da T4.7 no mesmo projeto geravam o mesmo e-mail (`Date.now()`) quando começavam no mesmo milissegundo | `uniqueTag(info)`: projeto, `testId`, repetição, nova tentativa e hora no e-mail (`apps/web/e2e/t4.spec.ts`) |
| CI: `fits()` recebeu **25,609375** (T4.7 nível 2, phone-360, repetida no retry) | **Do app, não do teste.** Só no Linux (fontes como no CI) e só num caso: nota pedida **Si5 na clave de sol** com resposta errada. A pauta mostra a pedida (acima, com suplementar) e a tocada (abaixo, com suplementar): +23 px; a explicação ocupa 3 linhas: +27 px. O título já tem 2 linhas em 360 px. A folga normal era 16 px, e o feedback cobria 25,6 px do teclado, onde ficam as marcas ✓/✗. Para o aluno (sem a linha "Modo professor") sobravam só 2,4 px | Estende o modo `tight` da `RoundTemplate`, que já escondia a etiqueta da etapa no celular depois da resposta: esconde também a linha "Modo professor" e reduz o espaço mínimo acima das respostas de 16 para 8 px (`apps/web/src/components/templates/RoundTemplate.tsx`) |

O trace original do Actions não foi baixado (sem `gh` nesta máquina e repositório privado). O valor foi reproduzido igual, **25,6 px**, com o Chromium Linux do Playwright 1.66 (imagem `mcr.microsoft.com/playwright:v1.66.0-noble`) ligado ao app local. No Windows, o mesmo caso ficava a −1,4 px, por isso não aparecia.

## Medições (sondagem temporária, não versionada)

Rodadas de T4.7 nível 2 em 360×800, medindo os mesmos três valores de `fits()` antes e depois de cada resposta:

| Situação | Medições | Pior caso (professor) | Pior caso (aluno) |
|---|---:|---:|---:|
| Linux, antes | 599 respostas no teclado | **+25,6** (Si5 errado) | **−2,4** |
| Linux, depois | 1.600 medições, 80 rodadas | **−10,4** (Si5 errado) | **−10,4** |

Nenhum outro caso passou de −16 px antes ou depois (clave de fá, outras notas, sequências, pares de notas: −8,4 no pior).

Fotos: `docs/telas/t4-7-n2-si5-errado-360-antes.png` e `docs/telas/t4-7-n2-si5-errado-360-depois.png`.

## Testes executados

| Teste | Resultado |
|---|---|
| E2E completo com Chromium Linux (3 projetos) | 99 passaram, 12 pulados por projeto (previsto nos próprios testes) |
| "Leia e toque" da T4, phone e phone-360, 10 repetições, 6 em paralelo, Linux | 60 de 60 |
| Vitest do front | 178 de 178 |
| ESLint, Prettier e typecheck nos arquivos mudados | sem erros |

## Reaproveitado

O modo `tight` já existente (mesma regra: "o feedback não cobre nada"); nenhuma mudança em textos, tamanhos de fonte, teclado ou pauta.

## Pendências e riscos

- **Não há teste determinístico do Si5 errado:** a rodada de experimentar sorteia a semente no servidor. Proposta para a Fase 1: aceitar uma semente fixa nas rodadas de experimentar só com `PREVIEW_PARTS`, para testes; até lá, o caso fica coberto por amostragem.
- A folga de −10,4 px vale para as fontes do Chromium Linux. Aparelhos com fonte do sistema aumentada podem ter menos; vale conferir no teste com o César e o Renan.
- A falha mostrou que o CI (Linux) e o Windows medem diferente. Para reproduzir falhas de layout do CI, usar o navegador Linux, como aqui.
