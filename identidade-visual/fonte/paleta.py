"""Gera a paleta completa do Clube da Harmonia: escalas, cores dos jogos, tema escuro e tokens.

Uso: python3 paleta.py <pasta_identidade_visual>
Saída: tokens/cores.json, tokens/cores.css, manual/paleta.svg e manual/paleta.png
"""
import json
import math
import os
import subprocess
import sys

SAIDA = sys.argv[1]

# --- Conversões sRGB <-> OKLCH -------------------------------------------------
def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _gam(c):
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def hex_para_oklch(h):
    r, g, b = (_lin(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l, m, s = (x ** (1 / 3) for x in (l, m, s))
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
    a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return L, math.hypot(a, bb), math.degrees(math.atan2(bb, a)) % 360


def oklch_para_rgb(L, C, H):
    a, b = C * math.cos(math.radians(H)), C * math.sin(math.radians(H))
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return r, g, bl


def oklch_para_hex(L, C, H):
    # reduz o croma até caber no sRGB
    while True:
        rgb = oklch_para_rgb(L, C, H)
        if all(-0.0005 <= x <= 1.0005 for x in rgb) or C < 0.001:
            break
        C *= 0.97
    return "#" + "".join(f"{round(max(0, min(1, _gam(max(0, min(1, x))))) * 255):02X}" for x in rgb)


def luminancia(h):
    r, g, b = (_lin(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contraste(a, b):
    la, lb = sorted((luminancia(a), luminancia(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


# --- Escalas --------------------------------------------------------------------
PASSOS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
LUZ = dict(zip(PASSOS, [0.975, 0.945, 0.885, 0.80, 0.71, 0.625, 0.54, 0.46, 0.38, 0.30, 0.23]))
# croma relativo por passo (mais fraco nas pontas claras)
CROMA = dict(zip(PASSOS, [0.10, 0.20, 0.38, 0.60, 0.82, 1.0, 1.0, 0.95, 0.85, 0.75, 0.65]))


def escala(hue, croma_max, fixos=None):
    out = {}
    for p in PASSOS:
        out[p] = oklch_para_hex(LUZ[p], croma_max * CROMA[p], hue)
    for p, h in (fixos or {}).items():
        out[p] = h
    return out


AZUL_BASE, LARANJA_BASE = "#14213D", "#E07A1F"
_, c_az, h_az = hex_para_oklch(AZUL_BASE)
_, c_la, h_la = hex_para_oklch(LARANJA_BASE)

ESCALAS = {
    "azul": escala(h_az, 0.085, {900: AZUL_BASE}),
    "laranja": escala(h_la, c_la, {500: LARANJA_BASE}),
    # 700 fixo: o gerado (#525864) saía mais claro que o 600
    "cinza": escala(h_az, 0.022, {200: "#E3E6EC", 600: "#4A5468", 700: "#434A59"}),
    "verde": escala(150, 0.15),
    "ambar": escala(80, 0.15),
    "vermelho": escala(25, 0.18),
}

# --- Papéis (tokens semânticos) ---------------------------------------------------
E = ESCALAS
CLARO = {
    "fundo": "#FFFFFF",
    "superficie": E["cinza"][50],
    "superficie-elevada": "#FFFFFF",
    "borda": E["cinza"][200],
    "texto": E["azul"][900],
    "texto-secundario": E["cinza"][600],
    "texto-desabilitado": E["cinza"][400],
    "primaria": E["azul"][900],
    "primaria-hover": E["azul"][800],
    "texto-sobre-primaria": "#FFFFFF",
    "destaque": E["laranja"][500],
    "destaque-hover": E["laranja"][400],  # 6,0:1 com o texto azul (o 600 dava 3,0:1)
    "texto-sobre-destaque": E["azul"][900],
    # nome da nota pedida na pergunta ("Toque o Sol"): o laranja 500 não serve para texto
    "destaque-texto": "#A65605",
    "link": E["azul"][700],
    "foco": E["laranja"][500],
    "selecao": E["laranja"][100],
    # item do menu da tela atual (menu do professor)
    "item-ativo": E["azul"][100],
    # jogos: quadradinhos e mensagens
    "acerto": E["verde"][600],
    "texto-sobre-acerto": "#FFFFFF",
    "acerto-fundo": E["verde"][50],
    "parcial": E["ambar"][400],
    "texto-sobre-parcial": E["azul"][900],
    "parcial-fundo": E["ambar"][50],
    "fora": E["cinza"][600],
    "texto-sobre-fora": "#FFFFFF",
    "erro": E["vermelho"][600],
    "texto-sobre-erro": "#FFFFFF",
    "erro-fundo": E["vermelho"][50],
    "aviso": E["ambar"][600],
    "aviso-fundo": E["ambar"][50],
    # bordas das respostas: o âmbar sobre branco tem só 2,6:1; casa vazia tracejada
    "fora-borda": E["cinza"][600],
    "parcial-borda": E["ambar"][600],
    "vazio-borda": E["cinza"][500],  # 3,6:1 sobre branco (o 400 tinha 2,6:1)
    # pauta e teclado
    "pauta": E["azul"][900],
    # Ponha na pauta: a nota que o aluno move, e a que ele deu por engano
    "nota-movel": E["azul"][600],
    "tecla-branca": "#FFFFFF",
    "tecla-preta": E["azul"][900],
    # fundo escurecido atrás de diálogos: azul da marca a 50%
    "veu": "rgba(20, 33, 61, 0.5)",
}
ESCURO = {
    "fundo": E["azul"][950],
    "superficie": E["azul"][900],
    "superficie-elevada": E["azul"][800],
    "borda": E["azul"][700],
    "texto": E["cinza"][50],
    "texto-secundario": E["cinza"][300],
    "texto-desabilitado": E["cinza"][500],
    "primaria": E["cinza"][50],
    "primaria-hover": "#FFFFFF",
    "texto-sobre-primaria": E["azul"][900],
    "destaque": E["laranja"][400],
    "destaque-hover": E["laranja"][300],
    "texto-sobre-destaque": E["azul"][950],
    "destaque-texto": E["laranja"][300],
    "link": E["laranja"][300],
    "foco": E["laranja"][400],
    "selecao": E["azul"][700],
    "item-ativo": E["azul"][700],
    "acerto": E["verde"][500],
    "texto-sobre-acerto": E["azul"][950],
    "acerto-fundo": E["verde"][900],
    "parcial": E["ambar"][400],
    "texto-sobre-parcial": E["azul"][950],
    "parcial-fundo": E["ambar"][900],
    "fora": E["cinza"][600],
    "texto-sobre-fora": "#FFFFFF",
    "erro": E["vermelho"][400],
    "texto-sobre-erro": E["azul"][950],
    "erro-fundo": E["vermelho"][900],
    "aviso": E["ambar"][400],
    "aviso-fundo": E["ambar"][900],
    # no escuro o cinza do "fora" some no fundo: a borda clara o separa
    "fora-borda": E["cinza"][400],
    "parcial-borda": E["ambar"][400],
    "vazio-borda": E["azul"][600],
    "pauta": E["cinza"][50],
    "nota-movel": E["azul"][300],
    "tecla-branca": E["cinza"][50],
    "tecla-preta": E["azul"][950],
    "veu": "rgba(15, 28, 55, 0.7)",
}

# --- Figurinhas do Meu álbum musical (Fase 9.2) ------------------------------------
# A figurinha é um objeto colado no álbum: as mesmas cores nos dois temas, como as teclas do piano.
# O acabamento diz o tamanho da conquista (parte, etapa, trilha, formação), nunca o desempenho;
# cada etapa tem seu papel (fundo) e sua tinta (desenho), da mesma família de luz e croma.
METAIS = {
    "bronze": ("#F6DDC2", "#B8733A", "#7A4420"),
    "prata": ("#F1F4F8", "#A7B3C4", "#56657B"),
    "ouro": ("#FFF1B8", "#E2B13C", "#8A5D0E"),
    "diamante": ("#EAF6FF", "#8FC8EE", "#2F6C99"),
}
# um tom por etapa, da T1 à T12, espalhados pelo círculo para as páginas vizinhas não se repetirem
TONS_ETAPAS = [25, 150, 300, 245, 350, 80, 275, 190, 50, 125, 325, 215]
FIGURINHAS = {}
for nome, (claro, medio, escuro) in METAIS.items():
    FIGURINHAS[f"figurinha-{nome}-claro"] = claro
    FIGURINHAS[f"figurinha-{nome}"] = medio
    FIGURINHAS[f"figurinha-{nome}-escuro"] = escuro
for i, tom in enumerate(TONS_ETAPAS, start=1):
    FIGURINHAS[f"figurinha-t{i}-papel"] = oklch_para_hex(0.95, 0.035, tom)
    FIGURINHAS[f"figurinha-t{i}-tinta"] = oklch_para_hex(0.42, 0.11, tom)
CLARO.update(FIGURINHAS)
ESCURO.update(FIGURINHAS)

# Conferência de contraste dos pares de texto
PARES = [
    ("texto", "fundo"), ("texto-secundario", "fundo"), ("link", "fundo"), ("texto", "item-ativo"),
    ("texto-sobre-primaria", "primaria"), ("texto-sobre-destaque", "destaque"), ("destaque-texto", "fundo"),
    ("texto-sobre-acerto", "acerto"), ("texto-sobre-parcial", "parcial"), ("texto-sobre-fora", "fora"), ("texto-sobre-erro", "erro"),
    ("erro", "fundo"), ("aviso", "fundo"),
    ("pauta", "superficie"), ("nota-movel", "superficie"), ("fora-borda", "fundo"), ("parcial-borda", "fundo"), ("vazio-borda", "fundo"),
    # figurinhas: o desenho sobre o papel da etapa, e o código em branco sobre o metal escuro
    *[(f"figurinha-t{i}-tinta", f"figurinha-t{i}-papel") for i in range(1, 13)],
    *[(f"figurinha-{m}-claro", f"figurinha-{m}-escuro") for m in ("bronze", "prata", "ouro", "diamante")],
]
relatorio = []
for nome_tema, tema in (("claro", CLARO), ("escuro", ESCURO)):
    for t, f in PARES:
        relatorio.append((nome_tema, t, f, round(contraste(tema[t], tema[f]), 2)))

# --- Arquivos -----------------------------------------------------------------
os.makedirs(os.path.join(SAIDA, "tokens"), exist_ok=True)
dados = {
    "escalas": {n: {str(k): v for k, v in sorted(s.items())} for n, s in ESCALAS.items()},
    "tema": {"claro": CLARO, "escuro": ESCURO},
}
with open(os.path.join(SAIDA, "tokens/cores.json"), "w", encoding="utf-8", newline="\n") as f:
    json.dump(dados, f, indent=2, ensure_ascii=False)
    f.write("\n")

linhas = ["/* Cores do Clube da Harmonia. Gerado por fonte/paleta.py: não edite à mão. */", ":root {"]
for n, s in ESCALAS.items():
    for k, v in sorted(s.items()):
        if k == 0:
            continue
        linhas.append(f"  --{n}-{k}: {v};")
linhas.append("")
for k, v in CLARO.items():
    linhas.append(f"  --cor-{k}: {v};")
linhas.append("}")
escuro = [f"  --cor-{k}: {v};" for k, v in ESCURO.items()]
linhas += ["", '[data-tema="escuro"] {', *escuro, "}", "",
           "@media (prefers-color-scheme: dark) {", '  :root:not([data-tema="claro"]) {',
           *["  " + l for l in escuro], "  }", "}", ""]
with open(os.path.join(SAIDA, "tokens/cores.css"), "w", encoding="utf-8", newline="\n") as f:
    f.write("\n".join(linhas))

def para_png(nome):
    """Converte manual/<nome>.svg em PNG com rsvg-convert; sem ele, mantém o PNG anterior."""
    try:
        subprocess.run(["rsvg-convert", "-o", os.path.join(SAIDA, f"manual/{nome}.png"),
                        os.path.join(SAIDA, f"manual/{nome}.svg")], check=True)
    except FileNotFoundError:
        print(f"rsvg-convert não encontrado: manual/{nome}.png não foi atualizado")


# --- Imagem da paleta pro manual -------------------------------------------------
ROTULOS = {"azul": "Azul", "laranja": "Laranja", "cinza": "Cinza", "verde": "Verde", "ambar": "Âmbar", "vermelho": "Vermelho"}


def legivel(h):
    return "#FFFFFF" if contraste(h, "#FFFFFF") >= contraste(h, "#14213D") else "#14213D"


W, cel, alt, topo, esq = 1400, 108, 72, 40, 150
partes = []
y = topo
for nome in ["azul", "laranja", "cinza", "verde", "ambar", "vermelho"]:
    partes.append(f'<text x="24" y="{y + alt / 2 + 6}" font-size="18" font-weight="700" fill="#14213D">{ROTULOS[nome]}</text>')
    for i, p in enumerate(PASSOS):
        h = ESCALAS[nome][p]
        x = esq + i * (cel + 4)
        partes.append(f'<rect x="{x}" y="{y}" width="{cel}" height="{alt}" rx="8" fill="{h}"/>')
        partes.append(f'<text x="{x + 10}" y="{y + 26}" font-size="14" font-weight="700" fill="{legivel(h)}">{p}</text>')
        partes.append(f'<text x="{x + 10}" y="{y + 56}" font-size="12" fill="{legivel(h)}">{h}</text>')
    y += alt + 14
H = y + 20
paleta_svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" '
    f'font-family="Manrope, DejaVu Sans, sans-serif"><rect width="{W}" height="{H}" fill="#FFFFFF"/>'
    + "".join(partes) + "</svg>\n"
)
os.makedirs(os.path.join(SAIDA, "manual"), exist_ok=True)
with open(os.path.join(SAIDA, "manual/paleta.svg"), "w", encoding="utf-8", newline="\n") as f:
    f.write(paleta_svg)
para_png("paleta")

# Amostra dos quadradinhos do jogo nos dois temas
def amostra(tema, fundo_nome):
    t = tema
    cards = [("acerto", "texto-sobre-acerto", "E♭", "5"), ("parcial", "texto-sobre-parcial", "G", "3"), ("fora", "texto-sobre-fora", "A", "♭7")]
    out = [f'<rect width="460" height="160" fill="{t[fundo_nome]}"/>']
    for i, (bg, tx, nota, grau) in enumerate(cards):
        x = 30 + i * 140
        out.append(f'<rect x="{x}" y="30" width="120" height="100" rx="14" fill="{t[bg]}"/>')
        out.append(f'<text x="{x + 60}" y="80" text-anchor="middle" font-size="34" font-weight="800" fill="{t[tx]}">{nota}</text>')
        out.append(f'<text x="{x + 60}" y="112" text-anchor="middle" font-size="18" font-weight="600" fill="{t[tx]}">{grau}</text>')
    return "".join(out)


jogo = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="920" height="160" font-family="Manrope, DejaVu Sans, sans-serif">'
    + amostra(CLARO, "superficie")
    + f'<g transform="translate(460 0)">{amostra(ESCURO, "fundo")}</g></svg>\n'
)
with open(os.path.join(SAIDA, "manual/cores-do-jogo.svg"), "w", encoding="utf-8", newline="\n") as f:
    f.write(jogo)
para_png("cores-do-jogo")

for linha in relatorio:
    print(*linha)
print(json.dumps(dados["escalas"], indent=1))
