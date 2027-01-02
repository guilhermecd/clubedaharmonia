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

## Documentação

- [Índice da documentação](docs/README.md): pedagogia, trilha, arquitetura, CI e publicação.
- [Gamificação](docs/metodologia/gamificacao/README.md): a [v1](docs/metodologia/gamificacao/V1.md) é a única especificação a implementar; o resto é pesquisa, não validada.

## Regras do módulo de teoria

- As notas valem **pelo nome**: A♯ e B♭ soam igual, mas são notas diferentes.
- Graus na notação brasileira: `3`, `b3`, `5`, `b5`, `#5`, `b7`, `7`, `bb7`.
- Cifra no estilo brasileiro (`7M`, `m7(b5)`, `°7`) ou americano (`maj7`, `m7b5`, `dim7`).
- Nomes das notas em letras (C), solfejo (Dó) ou alemão (H, Fis), pra permitir outros idiomas.
- "Grafia usual" filtra acordes que não aparecem em songbooks (ex.: D♭m, que pediria F♭).

## Créditos

- **Som de piano:** [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3), de Alexander Holm, licença [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/). Uma nota a cada 3 semitons, de Dó2 a Dó7 (acima de Dó6, só no Laboratório), em `apps/web/public/audio/piano`.
- **Flauta, violino, violão e xilofone:** [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments), de Nicholaus Brosowsky, amostras em CC-BY 3.0.
- **Voz:** [vocobox human-voice-dataset](https://github.com/vocobox/human-voice-dataset), licença MIT (aviso em `apps/web/public/audio/CREDITS.md`).
- **Barulhos (palmas, reco-reco, chocalho, mar, catraca, tambor e bumbo):** [VCSL](https://github.com/sgossner/VCSL), CC0.
- Os créditos também aparecem no próprio app (início e fim de rodada).
- **Pauta:** desenhada com [VexFlow](https://www.vexflow.com/) (licença MIT) e a fonte musical Bravura (SIL OFL 1.1), que vem junto do pacote. Os sinais ♯, ♭ e ♮ dos nomes das notas no Laboratório são dela, num arquivo à parte (`apps/web/src/assets/fonts`).
- **Fonte:** Manrope (SIL OFL 1.1).

## Como rodar

Precisa de Node 20+ e pnpm.

```bash
pnpm install
pnpm test        # roda os testes de todos os pacotes
pnpm typecheck   # confere os tipos
```

## Teste no celular (mesma rede Wi-Fi)

Para alguém testar o app no próprio celular, ligado ao mesmo Wi-Fi do computador onde o app roda. Só para teste: o app fica aberto a quem estiver nessa rede, sem https.

1. **No computador**, suba o banco, a API e o app:
   ```bash
   pnpm db:up
   pnpm dev:api     # num terminal
   pnpm dev:web     # em outro terminal
   ```
   O `pnpm dev:web` já aceita conexões da rede e mostra o endereço na linha `Network:` (por exemplo `http://192.168.0.10:5173/`). Também dá para achar o número com `ipconfig`, em "Endereço IPv4" do Wi-Fi.
2. **Liberar o Windows** (uma vez, num PowerShell como administrador):
   - a rede Wi-Fi precisa estar como **Rede privada** (Configurações › Rede e Internet › Wi-Fi › nome da rede);
   - libere as portas do app e da API só em redes privadas:
     ```powershell
     New-NetFirewallRule -DisplayName "Clube da Harmonia (teste na rede)" -Direction Inbound -Protocol TCP -LocalPort 3000,5173 -Profile Private -Action Allow
     ```
     Para tirar depois: `Remove-NetFirewallRule -DisplayName "Clube da Harmonia (teste na rede)"`.
3. **Turma limpa para o teste:** `pnpm seed:pilot` (em `apps/api`) cria a turma "Teste com professores" do professor demo, com 3 alunos sem progresso (Ana, Beto e Cris, PIN 1234) e mostra o código. Rode de novo para recomeçar do zero. Para abrir etapas para os 3 alunos, use a Trilha da turma no painel do professor.
4. **No celular**, abra no navegador o endereço da linha `Network:` (com `:5173`). Toque em **Sou aluno › Já entrei antes** e use o código da turma, o apelido e o PIN. Use fone ou deixe o som ligado.

O app descobre sozinho a API no mesmo computador (porta 3000). Fora de produção, a API aceita páginas abertas de endereços da rede local (`192.168.x.x`, `10.x.x.x`, `172.16–31.x.x`) na porta 5173.
