# Clube da Harmonia

Jogos para estudar harmonia no celular, feitos para escolas de música e professores. O aluno joga e segue uma trilha de harmonia; o professor cria a turma, passa desafios e acompanha quem estudou.

## Estrutura

```
apps/api/            API (NestJS + Prisma): rotas, Swagger em /docs, sorteio e correção das rodadas
apps/web/            app do aluno e painel do professor (React)
packages/theory/     regras de música: notas, graus, acordes, escalas, campos harmônicos, pauta
packages/games/      regras de cada jogo, sem telas: sortear, conferir, explicar, contar acertos
packages/i18n/       textos de interface (pt-BR)
identidade-visual/   marca, cores e tamanhos (tokens)
```

## Regras do módulo de teoria

- As notas valem **pelo nome**: A♯ e B♭ soam igual, mas são notas diferentes.
- Graus na notação brasileira: `3`, `b3`, `5`, `b5`, `#5`, `b7`, `7`, `bb7`.
- Cifra no estilo brasileiro (`7M`, `m7(b5)`, `°7`) ou americano (`maj7`, `m7b5`, `dim7`).
- Nomes das notas em letras (C), solfejo (Dó) ou alemão (H, Fis), pra permitir outros idiomas.
- "Grafia usual" filtra acordes que não aparecem em songbooks (ex.: D♭m, que pediria F♭).

## Créditos

- **Som de piano:** [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3), de Alexander Holm, licença [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/). Uma nota a cada 3 semitons, de Dó3 a Dó6, em `apps/web/public/audio/piano`.
- **Flauta, violino, violão e xilofone:** [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments), de Nicholaus Brosowsky, amostras em CC-BY 3.0.
- **Voz:** [vocobox human-voice-dataset](https://github.com/vocobox/human-voice-dataset), licença MIT (aviso em `apps/web/public/audio/CREDITS.md`).
- **Barulhos (palmas, reco-reco, chocalho, mar, catraca, tambor e bumbo):** [VCSL](https://github.com/sgossner/VCSL), CC0.
- Os créditos também aparecem no próprio app (início e fim de rodada).
- **Pauta:** desenhada com [VexFlow](https://www.vexflow.com/) (licença MIT) e a fonte musical Bravura (SIL OFL 1.1), que vem junto do pacote.
- **Fonte:** Manrope (SIL OFL 1.1).

## Como rodar

Precisa de Node 20+ e pnpm.

```bash
pnpm install
pnpm test        # roda os testes de todos os pacotes
pnpm typecheck   # confere os tipos
```
