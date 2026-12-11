# Clube da Harmonia

App de jogos para estudar teoria musical e harmonia no celular, **vendido para escolas de música e professores**. O aluno joga e segue uma trilha entre uma aula e outra; o professor cria a turma, passa desafios e acompanha quem estudou. O cliente é a escola ou o professor (o professor particular é uma escola de um professor só); a escola pode repassar o custo ao aluno. Aluno sem escola fica para a versão 2.

Dono do projeto: Guilherme (desenvolvedor, estuda violão e harmonia). Converse em **português do Brasil**. Ele prefere sinceridade a elogio: aponte riscos e diga quando algo é exagero de escopo.

Documentos de referência:
- **Projeto para escolas** (principal: público, trilha, jogos, painel, preço, conversas com professores; aba "Trilhas por livro"): https://claude.ai/artifact/KXJYUjDhMCefotWuLhsk94
- Versão 2 (ideias para depois: gamificação, aluno avulso, materiais): https://claude.ai/artifact/CkWbiAqMR7dxP13YuqT6oB
- Tecnologias do app: https://claude.ai/artifact/NeWnTP3Qt2vsMv9TC3ZmbL
- Ideias originais (substituído pelos dois primeiros): https://claude.ai/artifact/3Vf5SpsA47SXaudVE3ipYB

Livros de referência ficam em `referencias-trilhas/` e conversas com professores em `audios-professores/`; os dois **nunca vão para o git** (direitos autorais e dados de terceiros).

## Regras de harmonia (não negociáveis)

Um erro de harmonia derruba a credibilidade do app com professores. Toda regra nova vira teste em `packages/teoria`.

- **Notas valem pelo nome, não pelo som.** A♯ e B♭ são notas diferentes. Compare sempre a grafia (`mesmaNota`), nunca a altura (`alturaDe` é só para som).
- **Grafia vem do intervalo:** um intervalo tem passos (letras) e semitons. De C, terça menor é E♭, nunca D♯.
- **Graus na notação brasileira:** `1 3 5 7`, `b3`, `b5`, `#5`, `b7`, `bb7`, `6`. Exibição com ♭ ♯ 𝄫 via `formatarGrau`.
- **Cifra sempre em letras** (Cm7, F♯7M), mesmo com o usuário vendo as notas em Dó-Ré-Mi. Estilo configurável: brasileiro (`7M`, `m7(b5)`, `°7`, `7(4)`) ou americano (`maj7`, `m7b5`, `dim7`).
- **Grafia usual** (`temGrafiaUsual`) para acordes sorteados: sem dobrados, exceto o 𝄫7 do °7; F♭/C♭ só como ♭5 ou ♭7; E♯/B♯ só como 7ª maior. Por isso aparece C♯m e não D♭m, G♯m e não A♭m.
- **Jogo "Acordei"** (adivinhe o acorde): verde = mesma nota **e exatamente** o mesmo grau (5 ≠ #5); listrado = mesma nota, outro grau; cinza = nota fora do acorde. Tônica escolhida por letra + acidente. Botão Dica mostra quantos acordes ainda batem com as pistas; aviso quando o chute contradiz uma pista. Protótipo antigo (HTML único): https://claude.ai/artifact/6Jh1uDnkssYj9imsWYQmi5

## Produto

- Do início saem 4 caminhos do aluno, todos levando à mesma rodada de jogo e ao mesmo resultado: **Trilha**, **Treino livre** (assunto + tipo de jogo), **Desafio do dia** (igual para todos, resultado para colar no WhatsApp) e **Revisão dos erros**. O professor vai para o **Painel do professor** (turmas, desafios, relatórios).
- **Trilha em 4 fases:** 1. teoria elementar; 2. vocabulário harmônico; 3. harmonia funcional e progressão; 4. modalismo (depois). A espinha das fases 2 a 4 é *Harmonia: método prático*, de Ian Guest (etapas 5 a 29); a fase 1 mistura Osvaldo Lacerda, Marisa Ramires e Ian Guest. Usar só a sequência de assuntos; **nunca copiar textos ou exercícios dos livros**. O conteúdo da fase 1 ainda está **em definição** com os professores.
- **Teoria, não violão:** referências e jogos servem a qualquer instrumento. Teclado é o padrão; violão é opção. Cada assunto pode aparecer em três formas: no instrumento, na pauta e de ouvido.
- **Jogos planejados:** Relâmpago, Monte a sequência, Acordei (protótipo antigo), Dominó de cadências, Qual é o tom?, O intruso, Transponha, Ache no instrumento, Ouça e responda, Cruzadinha, Labirinto de modulação, Condução de vozes.
- **Primeira versão enxuta:** fase 1 (teoria elementar), Relâmpago e Monte a sequência, Desafio do dia, login (professor por e-mail; aluno por código da turma + apelido) e painel simples do professor (turma e relatório). Ligas, medalhas e loja ficam para depois.
- **Concorrente a ter em mente:** Musicca (grátis, com turma e painel de professor, sem cifra nem harmonia popular).
- **Configurações da 1ª versão:** tons liberados (até N acidentes, `tonsAte`), modo daltônico (símbolo além da cor) e estilo da cifra. Nome das notas: padrão Dó-Ré-Mi, com "Dó (C)" nos níveis iniciais (`formatarNotaDupla`).
- **Sem anúncios** (app usado em escolas, por crianças).

## Identidade visual

Tudo em `identidade-visual/` (veja `identidade-visual/MANUAL.md`). Logos em SVG e PNG, fonte Manrope, animação do símbolo.
- **Cores no código:** importe `identidade-visual/tokens/cores.css` e use só os nomes por função (`--cor-texto`, `--cor-destaque`, `--cor-acerto`, `--cor-parcial`, `--cor-fora`...), nunca códigos de cor soltos. O tema escuro vem pronto.
- Laranja `#E07A1F` nunca em texto pequeno sobre branco (contraste 3:1); em botão laranja, o texto é azul.
- Cores do jogo: acerto = verde, parcial = âmbar, fora = cinza. O laranja da marca não é cor de resposta.

## Padrões de arquitetura (decididos pelo Guilherme)

- **Backend e frontend separados.** O backend é uma API; o frontend só consome a API.
- **O backend faz os cálculos e o processamento:** sorteio das rodadas, correção, pontuação, progresso e relatórios. O front exibe e envia; nenhuma regra de negócio vive só no front.
- **Swagger com todas as rotas**, atualizado a cada rota nova.
- **DTO de entrada e de saída em toda rota**, com validação, e organização em módulos e camadas (controller, service, acesso a dados).
- **Frontend em Atomic Design** (átomos, moléculas, organismos, templates, páginas): componentes reutilizáveis e interface responsiva (celular primeiro).

## Tecnologia

> Em reavaliação (2026-12-11): a lista abaixo era a ideia inicial. Vale o que for decidido na revisão de tecnologias.

- TypeScript em tudo; React + Vite; Tailwind CSS; app web instalável (PWA) primeiro, lojas depois com Capacitor.
- Supabase (Postgres, login, arquivos, regras de acesso): o professor só vê os alunos das turmas dele, garantido no banco.
- Som: Web Audio/Tone.js (piano e violão).
- Traduções: i18next. **Nenhum texto de interface escrito direto no código**; tudo em arquivos de tradução, começando por pt-BR. Nomes de notas e estilo de cifra ficam no módulo `teoria` (`formatarNota`, `formatarCifra`).
- Testes: Vitest (regras) e Playwright (ponta a ponta). Métricas: PostHog; erros: Sentry.
- Ambientes: desenvolvimento (Supabase local), homologação (prévia a cada mudança + projeto Supabase de teste) e produção. Dados reais de alunos, muitos menores de idade, só em produção (LGPD).

## Banco de dados

Um banco só (monolito), Postgres no Supabase. Detalhes em `supabase/README.md`.
- **Nomes do banco em inglês** (o código TypeScript continua em português). Tabelas no plural; chave estrangeira `<tabela>_id` (`schools_id`), ou pelo papel (`teacher_id`, `student_id`); ligação `x_has_y`.
- **Toda tabela** tem `created_at`, `updated_at` (trigger) e `deleted_at`. Dados de aluno (menores, LGPD) se apagam de verdade quando pedido.
- **RLS em toda tabela**, com teste pgTAP para cada regra nova em `supabase/tests/database/`. Criar escola e entrar na turma só pelas funções `create_school` e `join_classroom`.
- **Conteúdo da trilha fica no código**, não no banco: o banco guarda só chaves de texto (`stage = 'T4'`, `game = 'relampago'`). O Desafio do dia usa a data como semente.
- Supabase na nuvem (homologação): projeto `kytuojtcrcweanruehma`. Senhas e a chave `service_role` nunca no código, no git ou no chat.

## Estrutura

```
apps/web/            app do aluno e painel do professor (a criar)
packages/teoria/     regras de música: notas, graus, acordes, cifra, escalas, campo harmônico, ciclo
packages/jogos/      lógica de cada jogo, separada das telas (a criar)
packages/i18n/       arquivos de tradução (a criar)
supabase/            migrações, regras de acesso (RLS) e testes pgTAP
```

O código usa nomes em português (`montarAcorde`, `campoHarmonico`, `grauEntre`). Mantenha esse padrão.

## Comandos

```bash
pnpm install
pnpm test               # testes de todos os pacotes
pnpm typecheck          # checagem de tipos
npx supabase start      # Supabase local no Docker (aplica as migrações)
npx supabase test db    # testes das regras de acesso
npx supabase db reset   # recria o banco local do zero
```

Se `pnpm` não estiver no PATH, use `npx -y pnpm@10.28.0 <comando>`.

## Próximos passos

1. Criar `apps/web` (React + Vite + Tailwind + i18next), ligado ao Supabase local e com as cores da identidade visual.
2. Login: professor (e-mail, cria escola e turma, vê o código de convite) e aluno (código da turma + apelido; decidir como volta num celular novo).
3. Criar `packages/jogos` e o primeiro jogo, o Relâmpago, gravando partidas e respostas no banco.
4. Painel simples do professor. Encaixar as etapas da fase 1 quando o conteúdo for fechado com os professores.

Trabalhe em pedaços pequenos e só avance quando o anterior estiver funcionando e testado.
