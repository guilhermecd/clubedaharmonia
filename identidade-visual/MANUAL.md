# Clube da Harmonia: manual de identidade visual

![Logo do Clube da Harmonia em fundo claro e escuro](manual/capa.png)

Este manual mostra como usar a marca do Clube da Harmonia: as versões da logo, as cores, a tipografia, os espaços mínimos e o que evitar. Todos os arquivos estão na pasta `logos/`, em SVG (para web e impressão) e PNG (para uso rápido).

## 1. Conceito

O símbolo é uma **roda com os 12 tons do ciclo das quintas**. Três pontos se destacam e se ligam num triângulo: são **Dó, Sol e Mi**, as notas do acorde de **Dó maior**, na posição em que aparecem no ciclo.

- A roda lembra **turma, grupo e clube**: gente estudando junto.
- O triângulo é a **harmonia**: notas que, juntas, formam um acorde.
- O nome vem escrito em duas linhas, com **"Clube da"** leve em cima e **"Harmonia"** forte embaixo, pra dar peso à palavra principal.

O símbolo e o nome são peças separadas. Eles podem aparecer juntos (logo completa) ou sozinhos (símbolo como ícone, nome em textos).

## 2. Versões da logo

| Versão | Quando usar | Arquivos |
| --- | --- | --- |
| **Horizontal** (principal) | Site, cabeçalhos, apresentações, documentos | `logo-horizontal-*.svg` |
| **Vertical** | Espaços quadrados ou altos: cartazes, capas, camisetas | `logo-vertical-*.svg` |
| **Símbolo** | Ícone do app, favicon, foto de perfil, carimbos, espaços pequenos | `simbolo-*.svg` |
| **Nome** | Quando o símbolo já aparece por perto, ou em rodapés | `nome-*.svg` |

Cada versão existe em quatro cores:

| Sufixo | Uso |
| --- | --- |
| `-cor` | Padrão, sobre fundos claros |
| `-branco` | Sobre o azul da marca ou fundos escuros |
| `-mono-azul` | Impressão em uma cor só, sobre fundo claro |
| `-mono-branco` | Uma cor só sobre fundos escuros ou fotos |

| Horizontal | Vertical | Símbolo |
| --- | --- | --- |
| ![Logo horizontal](logos/png/logo-horizontal-cor-1200.png) | ![Logo vertical](logos/png/logo-vertical-cor-800.png) | ![Símbolo](logos/png/simbolo-cor-512.png) |

### Aplicações prontas

| Arquivo | Uso |
| --- | --- |
| `icone-app.svg` | Ícone do app, com cantos arredondados |
| `icone-app-quadrado.svg` | Ícone para as lojas (Apple e Google aplicam a máscara) |
| `perfil-redes.svg` / `perfil-redes-escuro.svg` | Foto de perfil no Instagram, TikTok, YouTube (as redes recortam em círculo) |
| `favicon.svg` | Ícone da aba do navegador, com pontos maiores pra ler em 16 a 32 px |

## 3. Cores

A marca tem duas cores principais, o **azul** e o **laranja**, e uma família de apoio para o app: cinzas neutros e as cores de resposta dos jogos. Tudo está pronto para o código em `tokens/cores.css` e `tokens/cores.json`.

### Cores da marca

| Cor | Papel | HEX | RGB | CMYK (aproximado) |
| --- | --- | --- | --- | --- |
| **Azul Harmonia** | Primária: textos, pontos do símbolo, fundos escuros | `#14213D` | 20, 33, 61 | 67, 46, 0, 76 |
| **Laranja Acorde** | Destaque: o acorde do símbolo, botões principais, detalhes | `#E07A1F` | 224, 122, 31 | 0, 46, 86, 12 |
| **Branco** | Fundos e versão sobre azul | `#FFFFFF` | 255, 255, 255 | 0, 0, 0, 0 |
| **Cinza Texto** | Textos secundários | `#4A5468` | 74, 84, 104 | 29, 19, 0, 59 |
| **Cinza Linha** | Bordas e divisórias | `#E3E6EC` | 227, 230, 236 | 4, 3, 0, 7 |

Os valores CMYK são uma conversão aproximada. Para impressão, confirme com a gráfica ou use a referência Pantone que ela indicar.

**Proporção:** o azul domina, o branco dá respiro e o laranja aparece pouco, só onde precisa chamar atenção. Um botão principal por tela, não vários.

### Escalas

Cada cor tem uma escala de 50 (mais clara) a 950 (mais escura). O **Azul Harmonia** é o azul 900, o **Laranja Acorde** é o laranja 500, e os cinzas da marca são o cinza 200 e o 600.

![Escalas de cor](manual/paleta.png)

- **Azul, laranja e cinza:** interface, fundos, bordas, estados de botão.
- **Verde, âmbar e vermelho:** só para respostas e mensagens (acerto, atenção, erro). Nunca como decoração.

### Cores por função

No código, use sempre os nomes por função (`--cor-texto`, `--cor-acerto`), e não o valor da escala. Assim o tema escuro e futuras mudanças funcionam sozinhos.

| Função | Tema claro | Tema escuro |
| --- | --- | --- |
| Fundo da tela | `#FFFFFF` | `#0F1C37` (azul 950) |
| Superfície (cartões, painéis) | `#F6F7F8` (cinza 50) | `#14213D` (azul 900) |
| Superfície elevada (menus, janelas) | `#FFFFFF` | `#2E4169` (azul 800) |
| Borda | `#E3E6EC` (cinza 200) | `#415785` (azul 700) |
| Texto | `#14213D` (azul 900) | `#F6F7F8` (cinza 50) |
| Texto secundário | `#4A5468` (cinza 600) | `#B9BEC6` (cinza 300) |
| Destaque (botão principal, foco) | `#E07A1F` (laranja 500) | `#DE8A4C` (laranja 400) |
| Item ativo do menu | `#E7EDF9` (azul 100) | `#415785` (azul 700) |
| Link | `#415785` (azul 700) | `#EDAE82` (laranja 300) |
| Erro | `#C13234` (vermelho 600) | `#F07972` (vermelho 400) |
| Aviso | `#906604` (âmbar 600) | `#C9983B` (âmbar 400) |

O tema escuro entra sozinho quando o celular está no modo escuro, ou quando o app marca `data-tema="escuro"`.

### Cores dos jogos

As respostas do Acordei e dos outros jogos usam três cores fixas:

| Situação | Cor | Tema claro | Tema escuro |
| --- | --- | --- | --- |
| **Acerto:** nota e grau certos | Verde | `#0B853D` (verde 600), texto branco | `#30A054` (verde 500), texto azul |
| **Parcial:** nota certa, grau diferente | Âmbar | `#C9983B` (âmbar 400), texto azul | o mesmo |
| **Fora:** nota que não está no acorde | Cinza | `#4A5468` (cinza 600), texto branco | o mesmo |

![Quadradinhos do jogo nos temas claro e escuro](manual/cores-do-jogo.png)

O laranja da marca **não** é usado como resposta de jogo, para não confundir "destaque" com "parcialmente certo".

O ✓ e o ✗ aparecem **sempre** junto da cor, não só no modo daltônico: o verde do acerto e o cinza do fora diferem pouco em claridade.

**Resposta errada é vermelha** (`--cor-erro`, texto `--cor-texto-sobre-erro`), sempre com o ✗: a tecla, o cartão ou o lugar errado, o aviso depois da resposta, a barra das 10 perguntas e as marcas do resultado. O cinza do "fora" fica só para o Acordei (nota que não está no acorde), onde não quer dizer erro.

Peças dos jogos (tokens `--cor-*` em `tokens/cores.css`):

| Função | Token | Tema claro | Tema escuro |
| --- | --- | --- | --- |
| Borda do "fora" | `--cor-fora-borda` | `#4A5468` (cinza 600) | `#9CA2AD` (cinza 400): sem ela, o cinza some no fundo escuro |
| Borda do "parcial" | `--cor-parcial-borda` | `#906604` (âmbar 600): o âmbar sozinho tem só 2,6:1 sobre branco | `#C9983B` (âmbar 400) |
| Casa vazia (tracejada) | `--cor-vazio-borda` | `#818895` (cinza 500, 3,6:1 sobre branco) | `#556EA0` (azul 600, 3,3:1) |
| Fundo escurecido atrás de diálogos | `--cor-veu` | azul `#14213D` a 50% | azul `#0F1C37` a 70% |
| Pauta (linhas, clave, nota) | `--cor-pauta` | `#14213D` (azul 900) | `#F6F7F8` (cinza 50) |
| Tecla branca do teclado | `--cor-tecla-branca` | `#FFFFFF` | `#F6F7F8` (cinza 50) |
| Tecla preta do teclado | `--cor-tecla-preta` | `#14213D` (azul 900) | `#0F1C37` (azul 950) |

No botão laranja, a cor de hover é o laranja 400 (`#DE8A4C`, 6,0:1 com o texto azul); o laranja 600 dava só 3,0:1. O hover só vale com mouse; no toque, o botão encolhe um pouco (`:active`).

Os tamanhos das peças (tecla de resposta 64 px, tecla do piano 44 px, espaço da pauta 18 px, botão ouvir 88 px, barra 12 px, toque mínimo 48 px) estão em `tokens/tamanhos.css`.

Em 13/12/2026 o cinza 700 passou de `#525864` para `#434A59`: o valor gerado saía mais claro que o cinza 600.

### Contraste

Todos os pares de texto acima foram conferidos e passam de 4,5:1, o mínimo para leitura confortável. Os principais:

- Azul sobre branco: 16:1.
- Cinza Texto sobre branco: 7,6:1.
- Azul sobre laranja (texto de botão): 5,3:1.
- Branco sobre verde de acerto: 4,7:1.
- Azul sobre âmbar parcial: 6,1:1.
- **Laranja sobre branco: 3:1, no limite.** Serve só para elementos gráficos e textos grandes (24 px ou mais, em negrito). Nunca use laranja em texto pequeno sobre fundo branco; em botão laranja, o texto é azul.

## 4. Tipografia

A fonte da marca é a **Manrope**, gratuita e aberta (licença SIL Open Font License 1.1), disponível no Google Fonts.

| Uso | Peso | Exemplo |
| --- | --- | --- |
| "Harmonia", na logo | ExtraBold (800), espaçamento -3% | **Harmonia** |
| "Clube da", na logo | Regular (400), espaçamento -1% | Clube da |
| Títulos | ExtraBold (800) ou Bold (700) | **Campo harmônico de Mi♭** |
| Subtítulos e botões | SemiBold (600) | Próxima etapa |
| Texto corrido | Regular (400) ou Medium (500) | O acorde tem três notas empilhadas em terças. |

- Quando a Manrope não estiver disponível, use a fonte do sistema (`system-ui`, `Segoe UI`, `Roboto`, `Helvetica`).
- Nos arquivos da logo, o nome já está **convertido em curvas**, então aparece certo mesmo sem a fonte instalada.
- Cifras (Cm7, F♯7M) usam a mesma Manrope. Os acidentes sempre com os símbolos ♭ e ♯, nunca "b" e "#".

## 5. Área de proteção

Deixe um espaço livre em volta da logo, sem texto, imagem ou borda.

- **Logo completa:** espaço mínimo igual à altura da letra **H** de "Harmonia", em todos os lados.
- **Símbolo sozinho:** espaço mínimo igual a **¼ da largura do símbolo**, em todos os lados.

## 6. Tamanho mínimo

| Versão | Digital | Impresso |
| --- | --- | --- |
| Logo horizontal | 140 px de largura | 35 mm |
| Logo vertical | 90 px de largura | 22 mm |
| Símbolo | 24 px | 8 mm |
| Favicon (versão simplificada) | 16 px | — |

Abaixo de 24 px, use sempre o `favicon.svg`, que tem os pontos maiores.

## 7. Fundos

- **Fundo branco ou claro:** versão `-cor`.
- **Fundo azul da marca ou escuro:** versão `-branco`.
- **Fotos:** coloque a logo sobre uma área calma da foto e use `-mono-branco` ou `-branco`. Se a foto for clara e movimentada, use uma faixa azul por trás.
- **Fundo laranja:** evite. Se for inevitável, use `-mono-azul` ou `-mono-branco`, porque o acorde laranja desaparece.

## 8. Usos incorretos

![Exemplos de uso incorreto da logo](manual/usos-incorretos.png)

1. **Não distorça.** Mude o tamanho sempre na proporção.
2. **Não gire nem incline** a logo.
3. **Não troque as cores** por outras fora da paleta.
4. **Não use a versão em cor sobre laranja** ou sobre fundos que apaguem o acorde.

E também:

- Não mude a posição dos três pontos laranja: eles são o acorde de Dó maior.
- Não troque a fonte do nome nem escreva o nome em uma linha só dentro da logo.
- Não adicione sombra, brilho, contorno ou degradê.
- Não coloque o símbolo dentro de outra forma além das previstas (ícone do app e foto de perfil).

## 9. Animação

O símbolo tem uma animação curta (cerca de 3,5 segundos): os 12 tons acendem em roda, o triângulo se desenha e os três pontos do acorde de Dó maior aparecem por último.

| Arquivo | Uso |
| --- | --- |
| `animacao/simbolo-animado.svg` | Site e app (tela de abertura, carregamento). Respeita a opção "reduzir movimento" do sistema |
| `animacao/simbolo-animado-escuro.svg` | O mesmo, sobre fundo azul |
| `animacao/simbolo-animado-claro.mp4` / `-escuro.mp4` | Vídeo 1080 × 1080 para Instagram, TikTok, vinhetas e apresentações |
| `animacao/simbolo-animado-claro.gif` / `-escuro.gif` | Assinatura de e-mail e mensagens |

![Animação do símbolo](animacao/simbolo-animado-escuro.gif)

## 10. Arquivos

```
identidade-visual/
  MANUAL.md                  este manual
  logos/
    svg/                     vetores: logo horizontal, vertical, símbolo, nome, ícones
    png/                     os mesmos em PNG, com a largura em pixels no nome do arquivo
  animacao/                  símbolo animado em SVG, MP4 e GIF
  tokens/                    cores para o código (cores.css e cores.json)
  manual/                    imagens deste manual
  fonte/                     scripts que geram todos os arquivos
```

### Gerar os arquivos de novo

Os arquivos são gerados por três scripts em Python, a partir da fonte Manrope. Se mudar uma cor ou uma proporção, ajuste o script e gere tudo de novo:

```bash
pip install fonttools
npm pack @fontsource/manrope && tar xzf fontsource-manrope-*.tgz
python3 fonte/gerar.py package/files .
python3 fonte/animar.py .
python3 fonte/paleta.py .
```

É preciso ter `rsvg-convert` (pacote librsvg) e `ffmpeg` instalados.
