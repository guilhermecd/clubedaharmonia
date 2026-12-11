"""Gera os arquivos da identidade visual do Clube da Harmonia.

Uso: python3 gerar.py <pasta_das_fontes> <pasta_de_saida>
"""
import math
import os
import subprocess
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

FONTES, SAIDA = sys.argv[1], sys.argv[2]

AZUL = "#14213D"
LARANJA = "#E07A1F"
BRANCO = "#FFFFFF"

# --- Símbolo: roda das quintas com o acorde de Dó maior -------------------
# 12 pontos num círculo (os 12 tons do ciclo das quintas). C (posição 0),
# G (1) e E (4) formam a tríade de Dó maior: o triângulo.
CX = CY = 60.0
R = 44.0
DESTAQUE = (0, 1, 4)


def pos(i):
    ang = math.radians(-90 + i * 30)
    return CX + R * math.cos(ang), CY + R * math.sin(ang)


def simbolo(pontos=AZUL, destaque=LARANJA, opacidade_tri=0.14, tx=0.0, ty=0.0, escala=1.0):
    """Grupo SVG do símbolo, num quadro de 120x120 (escalado e posicionado)."""
    tri = " ".join(f"{x:.2f},{y:.2f}" for x, y in (pos(i) for i in DESTAQUE))
    partes = [
        f'<g transform="translate({tx:.2f} {ty:.2f}) scale({escala:.4f})">',
        f'<polygon points="{tri}" fill="{destaque}" fill-opacity="{opacidade_tri}" '
        f'stroke="{destaque}" stroke-width="3" stroke-linejoin="round"/>',
    ]
    for i in range(12):
        if i in DESTAQUE:
            continue
        x, y = pos(i)
        partes.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="4.5" fill="{pontos}"/>')
    for i in DESTAQUE:
        x, y = pos(i)
        partes.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="8" fill="{destaque}"/>')
    partes.append("</g>")
    return "".join(partes)


# Caixa visível do símbolo dentro do quadro 120: dos pontos de 4.5 / 8 de raio.
def caixa_simbolo():
    xs, ys = [], []
    for i in range(12):
        x, y = pos(i)
        r = 8 if i in DESTAQUE else 4.5
        xs += [x - r, x + r]
        ys += [y - r, y + r]
    return min(xs), min(ys), max(xs), max(ys)


SX0, SY0, SX1, SY1 = caixa_simbolo()

# --- Nome em curvas (não depende da fonte instalada) -----------------------
FONT_400 = TTFont(os.path.join(FONTES, "manrope-latin-400-normal.woff"))
FONT_800 = TTFont(os.path.join(FONTES, "manrope-latin-800-normal.woff"))


def texto_em_curvas(texto, fonte, tamanho, x, baseline, espacamento_em):
    """Devolve (path d, caixa) do texto convertido em curvas."""
    upm = fonte["head"].unitsPerEm
    esc = tamanho / upm
    cmap = fonte.getBestCmap()
    glifos = fonte.getGlyphSet()
    hmtx = fonte["hmtx"]
    caneta = SVGPathPen(glifos)
    limites = BoundsPen(glifos)
    cursor = x
    for ch in texto:
        nome = cmap[ord(ch)]
        t = (esc, 0, 0, -esc, cursor, baseline)
        glifos[nome].draw(TransformPen(caneta, t))
        glifos[nome].draw(TransformPen(limites, t))
        cursor += hmtx[nome][0] * esc + espacamento_em * tamanho
    return caneta.getCommands(), limites.bounds, cursor - espacamento_em * tamanho - x


# Proporções do nome: "Clube da" (400) em cima, "Harmonia" (800) embaixo.
T1, T2 = 32.0, 56.0


def nome(cor, x=0.0, topo=0.0, centralizar=None):
    """Nome em duas linhas. Se centralizar for uma largura, centraliza as linhas nela."""
    asc = FONT_800["hhea"].ascent / FONT_800["head"].unitsPerEm
    _, _, w1 = texto_em_curvas("Clube da", FONT_400, T1, 0, 0, -0.01)
    _, _, w2 = texto_em_curvas("Harmonia", FONT_800, T2, 0, 0, -0.03)
    x1 = x + ((centralizar - w1) / 2 if centralizar else 0)
    x2 = x + ((centralizar - w2) / 2 if centralizar else 0)
    b1 = topo + asc * T1 * 0.86
    b2 = b1 + T2 * 0.98
    d1, c1, _ = texto_em_curvas("Clube da", FONT_400, T1, x1, b1, -0.01)
    d2, c2, _ = texto_em_curvas("Harmonia", FONT_800, T2, x2, b2, -0.03)
    caixa = (min(c1[0], c2[0]), min(c1[1], c2[1]), max(c1[2], c2[2]), max(c1[3], c2[3]))
    g = f'<path d="{d1}" fill="{cor}"/><path d="{d2}" fill="{cor}"/>'
    return g, caixa, max(w1, w2)


def svg(w, h, corpo, titulo, fundo=None, raio=0):
    bg = ""
    if fundo:
        bg = f'<rect width="{w:.2f}" height="{h:.2f}" rx="{raio}" fill="{fundo}"/>'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w:.0f}" height="{h:.0f}" '
        f'viewBox="0 0 {w:.2f} {h:.2f}" role="img" aria-label="{titulo}">'
        f"<title>{titulo}</title>{bg}{corpo}</svg>\n"
    )


def salvar(caminho, conteudo):
    caminho = os.path.join(SAIDA, caminho)
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, "w", encoding="utf-8") as f:
        f.write(conteudo)
    return caminho


VARIANTES = {
    "cor": dict(pontos=AZUL, destaque=LARANJA, texto=AZUL, tri=0.14, fundo=None),
    "branco": dict(pontos=BRANCO, destaque=LARANJA, texto=BRANCO, tri=0.22, fundo=None),
    "mono-azul": dict(pontos=AZUL, destaque=AZUL, texto=AZUL, tri=0.12, fundo=None),
    "mono-branco": dict(pontos=BRANCO, destaque=BRANCO, texto=BRANCO, tri=0.2, fundo=None),
}

arquivos = []

# Símbolo sozinho: quadro justo nos pontos.
for nome_v, v in VARIANTES.items():
    w, h = SX1 - SX0, SY1 - SY0
    corpo = simbolo(v["pontos"], v["destaque"], v["tri"], -SX0, -SY0)
    arquivos.append(salvar(f"logos/svg/simbolo-{nome_v}.svg", svg(w, h, corpo, "Clube da Harmonia")))

# Nome sozinho.
for nome_v, v in VARIANTES.items():
    g, (x0, y0, x1, y1), _ = nome(v["texto"])
    corpo = f'<g transform="translate({-x0:.2f} {-y0:.2f})">{g}</g>'
    arquivos.append(salvar(f"logos/svg/nome-{nome_v}.svg", svg(x1 - x0, y1 - y0, corpo, "Clube da Harmonia")))

# Logo horizontal: símbolo à esquerda, nome à direita, centralizados na altura.
for nome_v, v in VARIANTES.items():
    g, (x0, y0, x1, y1), _ = nome(v["texto"])
    alt_nome = y1 - y0
    alt_simb = alt_nome * 1.55
    esc = alt_simb / (SY1 - SY0)
    larg_simb = (SX1 - SX0) * esc
    vao = alt_simb * 0.24
    H = alt_simb
    corpo = simbolo(v["pontos"], v["destaque"], v["tri"], -SX0 * esc, -SY0 * esc, esc)
    corpo += f'<g transform="translate({larg_simb + vao - x0:.2f} {(H - alt_nome) / 2 - y0:.2f})">{g}</g>'
    W = larg_simb + vao + (x1 - x0)
    arquivos.append(salvar(f"logos/svg/logo-horizontal-{nome_v}.svg", svg(W, H, corpo, "Clube da Harmonia")))

# Logo vertical: símbolo em cima, nome centralizado embaixo.
for nome_v, v in VARIANTES.items():
    _, _, larg = nome(v["texto"])
    g, (x0, y0, x1, y1), _ = nome(v["texto"], centralizar=larg)
    alt_simb = (y1 - y0) * 1.5
    esc = alt_simb / (SY1 - SY0)
    larg_simb = (SX1 - SX0) * esc
    W = max(larg_simb, x1 - x0)
    vao = alt_simb * 0.2
    corpo = simbolo(v["pontos"], v["destaque"], v["tri"], (W - larg_simb) / 2 - SX0 * esc, -SY0 * esc, esc)
    corpo += f'<g transform="translate({(W - (x1 - x0)) / 2 - x0:.2f} {alt_simb + vao - y0:.2f})">{g}</g>'
    H = alt_simb + vao + (y1 - y0)
    arquivos.append(salvar(f"logos/svg/logo-vertical-{nome_v}.svg", svg(W, H, corpo, "Clube da Harmonia")))

# Ícone do app: quadrado azul com cantos arredondados (o sistema recorta a máscara final).
LADO = 1024
esc = LADO * 0.62 / (SY1 - SY0)
corpo = simbolo(BRANCO, LARANJA, 0.22, (LADO - (SX1 - SX0) * esc) / 2 - SX0 * esc, (LADO - (SY1 - SY0) * esc) / 2 - SY0 * esc, esc)
arquivos.append(salvar("logos/svg/icone-app.svg", svg(LADO, LADO, corpo, "Clube da Harmonia", fundo=AZUL, raio=224)))
arquivos.append(salvar("logos/svg/icone-app-quadrado.svg", svg(LADO, LADO, corpo, "Clube da Harmonia", fundo=AZUL)))

# Perfil de redes sociais: fundo branco, símbolo em cor (as redes recortam em círculo).
esc = LADO * 0.58 / (SY1 - SY0)
corpo = simbolo(AZUL, LARANJA, 0.14, (LADO - (SX1 - SX0) * esc) / 2 - SX0 * esc, (LADO - (SY1 - SY0) * esc) / 2 - SY0 * esc, esc)
arquivos.append(salvar("logos/svg/perfil-redes.svg", svg(LADO, LADO, corpo, "Clube da Harmonia", fundo=BRANCO)))
esc2 = LADO * 0.58 / (SY1 - SY0)
corpo2 = simbolo(BRANCO, LARANJA, 0.22, (LADO - (SX1 - SX0) * esc2) / 2 - SX0 * esc2, (LADO - (SY1 - SY0) * esc2) / 2 - SY0 * esc2, esc2)
arquivos.append(salvar("logos/svg/perfil-redes-escuro.svg", svg(LADO, LADO, corpo2, "Clube da Harmonia", fundo=AZUL)))

# Favicon: símbolo simplificado, com pontos maiores pra ler em 16-32 px.
def favicon():
    partes = []
    tri = " ".join(f"{x:.2f},{y:.2f}" for x, y in (pos(i) for i in DESTAQUE))
    partes.append(f'<polygon points="{tri}" fill="{LARANJA}" fill-opacity="0.2" stroke="{LARANJA}" stroke-width="5" stroke-linejoin="round"/>')
    for i in range(12):
        x, y = pos(i)
        if i in DESTAQUE:
            partes.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="11" fill="{LARANJA}"/>')
        else:
            partes.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="6.5" fill="{AZUL}"/>')
    return "".join(partes)


arquivos.append(salvar("logos/svg/favicon.svg", '<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 2 116 116"><title>Clube da Harmonia</title>' + favicon() + "</svg>\n"))

# --- PNGs ------------------------------------------------------------------
PNG = {
    "simbolo-cor": [256, 512, 1024],
    "simbolo-branco": [512, 1024],
    "simbolo-mono-azul": [512],
    "simbolo-mono-branco": [512],
    "nome-cor": [1200],
    "nome-branco": [1200],
    "logo-horizontal-cor": [1200, 2400],
    "logo-horizontal-branco": [1200, 2400],
    "logo-horizontal-mono-azul": [1200],
    "logo-horizontal-mono-branco": [1200],
    "logo-vertical-cor": [800, 1600],
    "logo-vertical-branco": [800, 1600],
    "icone-app": [180, 192, 512, 1024],
    "icone-app-quadrado": [1024],
    "perfil-redes": [1080],
    "perfil-redes-escuro": [1080],
    "favicon": [32, 48, 64],
}
for base, larguras in PNG.items():
    origem = os.path.join(SAIDA, f"logos/svg/{base}.svg")
    for largura in larguras:
        destino = os.path.join(SAIDA, f"logos/png/{base}-{largura}.png")
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        subprocess.run(["rsvg-convert", "-w", str(largura), "-o", destino, origem], check=True)
        arquivos.append(destino)

print(len(arquivos), "arquivos gerados")
