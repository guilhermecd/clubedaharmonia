"""Animação do símbolo: os 12 tons acendem em roda, depois o acorde de Dó maior se forma.

Gera um SVG animado (CSS, pra web), um MP4 1080x1080 e um GIF 480x480.
Uso: python3 animar.py <pasta_de_saida>
"""
import math
import os
import shutil
import subprocess
import sys
import tempfile

SAIDA = sys.argv[1]
AZUL, LARANJA, BRANCO = "#14213D", "#E07A1F", "#FFFFFF"
CX = CY = 60.0
R = 44.0
DESTAQUE = (0, 1, 4)


def pos(i):
    a = math.radians(-90 + i * 30)
    return CX + R * math.cos(a), CY + R * math.sin(a)


PONTOS = [pos(i) for i in range(12)]
TRI = [PONTOS[i] for i in DESTAQUE]
PERIMETRO = sum(math.dist(TRI[k], TRI[(k + 1) % 3]) for k in range(3))

# Linha do tempo (segundos)
T_PONTO, PASSO, DUR_PONTO = 0.15, 0.09, 0.3
T_LINHA, DUR_LINHA = 1.35, 0.7
T_PREENCHE, DUR_PREENCHE = 2.0, 0.35
T_ACORDE, DUR_ACORDE = 2.0, 0.45
DURACAO = 3.6

# --- SVG animado com CSS -----------------------------------------------------
def svg_css(pontos_cor, fundo):
    css = f"""
.p{{transform-box:fill-box;transform-origin:center;opacity:0;animation:aparece {DUR_PONTO}s cubic-bezier(.2,.9,.3,1.4) forwards}}
.a{{transform-box:fill-box;transform-origin:center;opacity:0;animation:acorde {DUR_ACORDE}s cubic-bezier(.2,.9,.3,1.4) {T_ACORDE}s forwards}}
.t{{fill-opacity:0;stroke-dasharray:{PERIMETRO:.2f};stroke-dashoffset:{PERIMETRO:.2f};animation:linha {DUR_LINHA}s ease-in-out {T_LINHA}s forwards,preenche {DUR_PREENCHE}s ease {T_PREENCHE}s forwards}}
@keyframes aparece{{from{{opacity:0;transform:scale(0)}}to{{opacity:1;transform:scale(1)}}}}
@keyframes acorde{{0%{{opacity:0;transform:scale(0)}}70%{{opacity:1;transform:scale(1.25)}}100%{{opacity:1;transform:scale(1)}}}}
@keyframes linha{{to{{stroke-dashoffset:0}}}}
@keyframes preenche{{to{{fill-opacity:.16}}}}
@media (prefers-reduced-motion:reduce){{.p,.a,.t{{animation:none;opacity:1;stroke-dashoffset:0;fill-opacity:.16}}}}
"""
    partes = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="Clube da Harmonia">',
        "<title>Clube da Harmonia</title>",
        f"<style>{css}</style>",
    ]
    if fundo:
        partes.append(f'<rect width="120" height="120" fill="{fundo}"/>')
    pts = " ".join(f"{x:.2f},{y:.2f}" for x, y in TRI)
    partes.append(f'<polygon class="t" points="{pts}" fill="{LARANJA}" stroke="{LARANJA}" stroke-width="3" stroke-linejoin="round"/>')
    for i, (x, y) in enumerate(PONTOS):
        atraso = T_PONTO + i * PASSO
        cor = pontos_cor
        partes.append(f'<circle class="p" style="animation-delay:{atraso:.2f}s" cx="{x:.2f}" cy="{y:.2f}" r="4.5" fill="{cor}"/>')
    for i in DESTAQUE:
        x, y = PONTOS[i]
        partes.append(f'<circle class="a" cx="{x:.2f}" cy="{y:.2f}" r="8" fill="{LARANJA}"/>')
    partes.append("</svg>\n")
    return "".join(partes)


os.makedirs(os.path.join(SAIDA, "animacao"), exist_ok=True)
with open(os.path.join(SAIDA, "animacao/simbolo-animado.svg"), "w") as f:
    f.write(svg_css(AZUL, None))
with open(os.path.join(SAIDA, "animacao/simbolo-animado-escuro.svg"), "w") as f:
    f.write(svg_css(BRANCO, AZUL))


# --- Quadros pra vídeo ---------------------------------------------------------
def suave(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def mola(t, pico=1.25):
    """Sobe até o pico e assenta em 1 (como o cubic-bezier do CSS)."""
    t = max(0.0, min(1.0, t))
    if t < 0.7:
        return pico * suave(t / 0.7)
    return pico + (1 - pico) * suave((t - 0.7) / 0.3)


def quadro(t, pontos_cor, fundo):
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 160 160"><rect x="-20" y="-20" width="160" height="160" fill="{fundo}"/>']
    # triângulo: linha desenhada e depois o preenchimento
    prog = suave((t - T_LINHA) / DUR_LINHA)
    fill = 0.16 * suave((t - T_PREENCHE) / DUR_PREENCHE)
    if prog > 0:
        pts = " ".join(f"{x:.2f},{y:.2f}" for x, y in TRI)
        out.append(
            f'<polygon points="{pts}" fill="{LARANJA}" fill-opacity="{fill:.3f}" stroke="{LARANJA}" stroke-width="3" '
            f'stroke-linejoin="round" stroke-dasharray="{PERIMETRO:.2f}" stroke-dashoffset="{PERIMETRO * (1 - prog):.2f}"/>'
        )
    for i, (x, y) in enumerate(PONTOS):
        s = mola((t - (T_PONTO + i * PASSO)) / DUR_PONTO, 1.12)
        if s > 0:
            out.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{4.5 * s:.3f}" fill="{pontos_cor}"/>')
    for i in DESTAQUE:
        x, y = PONTOS[i]
        s = mola((t - T_ACORDE) / DUR_ACORDE)
        if s > 0:
            out.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{8 * s:.3f}" fill="{LARANJA}"/>')
    out.append("</svg>")
    return "".join(out)


def video(pontos_cor, fundo, nome, fps=30, segura=1.4):
    tmp = tempfile.mkdtemp()
    total = int((DURACAO + segura) * fps)
    for n in range(total):
        caminho = os.path.join(tmp, f"q{n:04d}.svg")
        with open(caminho, "w") as f:
            f.write(quadro(n / fps, pontos_cor, fundo))
        subprocess.run(["rsvg-convert", "-w", "1080", "-h", "1080", "-o", caminho[:-4] + ".png", caminho], check=True)
    mp4 = os.path.join(SAIDA, f"animacao/{nome}.mp4")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", os.path.join(tmp, "q%04d.png"),
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "18", "-movflags", "+faststart", mp4],
        check=True,
    )
    gif = os.path.join(SAIDA, f"animacao/{nome}.gif")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", mp4, "-vf",
         "fps=24,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse", gif],
        check=True,
    )
    shutil.rmtree(tmp)
    return mp4, gif


print(video(AZUL, BRANCO, "simbolo-animado-claro"))
print(video(BRANCO, AZUL, "simbolo-animado-escuro"))
