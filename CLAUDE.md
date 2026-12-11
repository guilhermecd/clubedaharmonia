# Clube da Harmonia

App de jogos para estudar harmonia no celular, **vendido para escolas de música e professores**. O aluno joga e segue uma trilha de harmonia entre uma aula e outra; o professor cria a turma, passa desafios e acompanha quem estudou. Aluno sem escola usa uma versão grátis.

Dono do projeto: Guilherme (desenvolvedor, estuda violão e harmonia). Converse em **português do Brasil**. Ele prefere sinceridade a elogio: aponte riscos e diga quando algo é exagero de escopo.

Documentos de referência (decisões de produto e de tecnologia):
- Ideias para o app de harmonia: https://claude.ai/artifact/3Vf5SpsA47SXaudVE3ipYB
- Tecnologias do app de harmonia: https://claude.ai/artifact/NeWnTP3Qt2vsMv9TC3ZmbL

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
- **Trilha:** etapa 0 (nomes das notas e cifra) + 29 etapas seguindo a ordem dos 3 volumes de *Harmonia: método prático*, de Ian Guest. Usar só a sequência de assuntos; nunca copiar textos ou exercícios dos livros.
- **Jogos planejados:** Acordei (pronto como protótipo), Monte a sequência, Dominó de cadências (próximo depois do Acordei; aparece em 11 das 29 etapas), Qual é o tom?, O intruso, Transponha, Relâmpago, Ache no braço, Ouça e responda, Cruzadinha, Labirinto de modulação, Condução de vozes.
- **Primeira versão enxuta:** trilha até a etapa 9, dois jogos, Desafio do dia e painel simples do professor (turma e relatório). Ligas, medalhas e loja ficam para depois.
- **Configurações da 1ª versão:** tons liberados (até N acidentes, `tonsAte`), modo daltônico (símbolo além da cor) e estilo da cifra. Nome das notas: padrão Dó-Ré-Mi, com "Dó (C)" nos níveis iniciais (`formatarNotaDupla`).
- **Sem anúncios** (app usado em escolas, por crianças).

## Identidade visual

Tudo em `identidade-visual/` (veja `identidade-visual/MANUAL.md`). Logos em SVG e PNG, fonte Manrope, animação do símbolo.
- **Cores no código:** importe `identidade-visual/tokens/cores.css` e use só os nomes por função (`--cor-texto`, `--cor-destaque`, `--cor-acerto`, `--cor-parcial`, `--cor-fora`...), nunca códigos de cor soltos. O tema escuro vem pronto.
- Laranja `#E07A1F` nunca em texto pequeno sobre branco (contraste 3:1); em botão laranja, o texto é azul.
- Cores do jogo: acerto = verde, parcial = âmbar, fora = cinza. O laranja da marca não é cor de resposta.

## Tecnologia

- TypeScript em tudo; React + Vite; Tailwind CSS; app web instalável (PWA) primeiro, lojas depois com Capacitor.
- Supabase (Postgres, login, arquivos, regras de acesso): o professor só vê os alunos das turmas dele, garantido no banco.
- Som: Web Audio/Tone.js, com gravações reais de violão no futuro.
- Traduções: i18next. **Nenhum texto de interface escrito direto no código**; tudo em arquivos de tradução, começando por pt-BR. Nomes de notas e estilo de cifra ficam no módulo `teoria` (`formatarNota`, `formatarCifra`).
- Testes: Vitest (regras) e Playwright (ponta a ponta). Métricas: PostHog; erros: Sentry.
- Ambientes: desenvolvimento (Supabase local), homologação (prévia a cada mudança + projeto Supabase de teste) e produção. Dados reais de alunos, muitos menores de idade, só em produção (LGPD).

## Estrutura

```
apps/web/            app do aluno e painel do professor (a criar)
packages/teoria/     regras de música: notas, graus, acordes, cifra, escalas, campo harmônico, ciclo
packages/jogos/      lógica de cada jogo, separada das telas (a criar)
packages/i18n/       arquivos de tradução (a criar)
supabase/            migrações e regras de acesso (a criar)
```

O código usa nomes em português (`montarAcorde`, `campoHarmonico`, `grauEntre`). Mantenha esse padrão.

## Comandos

```bash
pnpm install
pnpm test        # testes de todos os pacotes
pnpm typecheck   # checagem de tipos
```

## Próximos passos

1. Criar `apps/web` (React + Vite + Tailwind + i18next) e `packages/jogos`.
2. Reescrever o Acordei sobre `@clube/teoria`, com níveis da trilha, Dica, aviso de chute incoerente, Desafio do dia e configurações (notação, estilo de cifra, tons liberados, daltônico).
3. Depois: Supabase (login, turmas) e o painel simples do professor.

Trabalhe em pedaços pequenos e só avance quando o anterior estiver funcionando e testado.
