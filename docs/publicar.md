# Publicar a homologação (DigitalOcean + Supabase)

**A homologação é o único ambiente publicado.** A produção ainda não foi publicada, e nenhuma etapa está autorizada para ela ([etapas por ambiente](arquitetura.md#etapas-abertas-por-ambiente)).

Um endereço só: o site em `/` e a API em `/api`. O arquivo `.do/app.yaml` descreve tudo, menos os dois segredos, que são preenchidos no painel. **Nunca cole senha ou endereço do banco no chat, no código ou no git.**

Cada merge na `main` publica uma versão nova. As migrações rodam sozinhas antes de a API ligar; se uma falhar, a versão anterior continua no ar.

## 1. Levar o código para a `main`

Abra o Pull Request da sua branch para a `main`, espere o CI ficar verde e faça o merge.

## 2. Supabase

1. **Desligar a Data API.** No painel do projeto, procure **Integrations › Data API** e desligue **Enable Data API**. O app não usa essa porta, e deixá-la aberta expõe as tabelas a quem tiver a chave pública do projeto.
2. Clique em **Connect** e copie o endereço do **Session pooler** (porta **5432**). Os outros não servem: a conexão direta do plano grátis só funciona em IPv6.
3. Troque `[YOUR-PASSWORD]` pela senha do banco. Se ela tiver símbolos como `@`, `#`, `/` ou `:`, o endereço quebra: gere uma senha nova só com letras e números em **Database › Settings**.

## 3. DigitalOcean

A região é escolhida na criação do app. O banco está no Oregon, então a API fica em **São Francisco**.

1. Se o app de teste já criado não estiver em São Francisco, apague-o e crie outro: **Create › App Platform › GitHub**, repositório `clubedaharmonia`, branch `main`. Remova qualquer componente do tipo **Function** e não adicione banco.
2. No app, abra **Settings › App Spec › Edit** e troque todo o conteúdo pelo de `.do/app.yaml`. Antes de salvar:
   - mantenha o `name` que o app já tem;
   - confira se `region` é igual ao que o painel mostrava (esperado: `sfo`).
3. Salve. Esta primeira publicação da API **vai falhar**: os segredos ainda são textos de exemplo.
4. No componente **api**, em **Settings › Environment Variables**, preencha e marque como secretas (**Encrypt**):
   - `DATABASE_URL`: o endereço do passo 2;
   - `JWT_SECRET`: um texto aleatório, gerado no seu terminal com
     ```
     node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
     ```
5. Salve e espere a publicação.

Depois disso, **não cole o `app.yaml` inteiro de novo**: os textos de exemplo apagariam os segredos. Para mudar algo, edite só a linha no painel e repita a mudança no arquivo.

**Etapas abertas por ambiente** (a API decide; o site só mostra o que ela diz): no componente **api**, a variável `STAGE_AVAILABILITY`, em Run time.
- **Homologação:** `implemented`. Toda etapa construída (hoje T1 a T12) funciona como as outras em todos os fluxos: trilha, liberação, tarefas, Treino livre, Desafio do dia, Revisão e relatórios.
- **Produção (quando existir):** `authorized`, que também é o valor quando a variável falta. Com `implemented` num site que não é o da homologação, a API se recusa a subir e a versão anterior continua no ar. Só abrem as etapas autorizadas pelo dono, listadas em `AUTHORIZED_STAGES` (`packages/games/src/trail/stages.ts`), hoje nenhuma.
- O componente **web** não tem variável para as etapas. Se existirem `PREVIEW_PARTS` (api) ou `VITE_PREVIEW_PARTS` (web), de uma versão anterior, apague as duas.

**Laboratório musical** (o site decide, na hora do build): no componente **web**, a variável `VITE_LAB_ENABLED`.
1. No painel, abra o app e clique no componente **web**.
2. Em **Settings › Environment Variables › Edit**, crie `VITE_LAB_ENABLED` com o valor `true`, tudo em minúsculas.
3. Em **Scope**, escolha **Build time**. Não precisa marcar **Encrypt**: não é segredo.
4. Salve. Como o valor entra no build, ele só vale depois de uma nova publicação do **web** (**Actions › Force rebuild and deploy**, se ela não começar sozinha).

Para desligar, apague a variável e publique de novo. **Em produção, não crie.**

## 4. Conferir

1. `https://<endereço do app>/api/health` mostra `{"status":"ok","database":"ok"}`.
2. O endereço do app abre a tela de entrada, e recarregar uma página interna não dá erro 404.
3. Criar conta de professor, escola e turma; abrir uma etapa; entrar como aluno pelo celular, fora do Wi-Fi de casa; jogar uma rodada com som.

## 5. Domínio

O endereço da homologação é `https://teste.clubedaharmonia.com.br`; a API só abre todas as etapas nele. Para refazer: em **Settings › Domains**, adicione `teste.` + o domínio do projeto e crie, onde o domínio foi registrado, o registro CNAME que o painel mostrar.

## Se der errado

| O que aparece no log da API | Causa |
| --- | --- |
| `P1013` ou `scheme is not recognized` | `DATABASE_URL` ainda é o texto de exemplo ou foi colado errado |
| `JWT_SECRET` ... `32 characters` | o segredo não foi preenchido |
| `P1000` | senha do banco errada |
| `P1001` | endereço errado; confira se é o Session pooler |
| `"database":"down"` em `/api/health` | o projeto do Supabase está pausado (plano grátis, cerca de 7 dias com pouco uso): reative no painel |

## Cuidados

- **Só professores convidados, sem alunos reais.** Antes de crianças usarem: política de privacidade, consentimento dos responsáveis e a questão dos dados guardados fora do Brasil (LGPD).
- Não existe "esqueci minha senha".
- Confirme no plano do Supabase se há cópia de segurança; até lá, trate os dados daqui como descartáveis.
- O Swagger abre só aqui na homologação, em `https://teste.clubedaharmonia.com.br/api/docs` (JSON em `/api/docs-json`; o "Try it out" chama pela própria `/api`). A API reconhece a homologação pelo `WEB_ORIGIN`; numa futura produção, com outro site, o Swagger fica fechado.
- Com `NODE_ENV=production` (aqui e numa futura produção), as tentativas de entrar são limitadas: 300 a cada 15 minutos por endereço de internet (uma escola inteira usa o mesmo) e 20 contas novas de professor.
- A conexão com o banco é sempre criptografada. Para também conferir a identidade do servidor, baixe o certificado em **Database › Settings › SSL** e cole o texto em `DATABASE_CA_CERT`.

## Medido na imagem, com 512 MB e 1 processador

Liga em cerca de 3 segundos. Com 60 alunos entrando no mesmo instante, o último esperou 4,7 segundos, e a memória chegou a 198 MB. No servidor compartilhado da DigitalOcean pode ser mais lento.
