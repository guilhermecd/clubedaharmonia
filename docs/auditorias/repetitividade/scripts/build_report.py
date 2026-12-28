"""Monta a planilha consolidada, o relatório visual (HTML) e as tabelas completas (Markdown)
a partir dos CSV de ../dados (ou de ../dados/PASTA). Uso: python build_report.py [PASTA]
A planilha e o HTML ficam fora do git; MATRIZ.md é a versionada."""
import csv, html, json, sys, os
from collections import defaultdict, OrderedDict
sys.path.insert(0, os.path.dirname(__file__))
from lib_crit import crit

D = os.path.join(os.path.dirname(__file__), '..', 'dados', *sys.argv[1:2])
R = os.path.join(os.path.dirname(__file__), '..')

def load(name):
    with open(os.path.join(D, name), encoding='utf8') as f:
        return list(csv.DictReader(f))

def num(v):
    try:
        x = float(v)
        return int(x) if x.is_integer() and 'e' not in str(v) and '.' not in str(v) else x
    except (TypeError, ValueError):
        return v

M = load('matriz-niveis.csv')
for r in M:
    r['criticality'] = crit(r)
    r['in_round_rep_pct'] = round(float(r['r1_pct']) + float(r['r2_pct']) + float(r['r3_pct']), 1)
ORDER = {'crítica': 0, 'alta': 1, 'média': 2, 'baixa': 3}
stage_n = lambda s: int(s[1:])
part_key = lambda p: (int(p.split('.')[0][1:]), int(p.split('.')[1]))

# ---------------- visão por parte ----------------
parts = OrderedDict()
for r in sorted(M, key=lambda r: (part_key(r['part']), int(r['level']), r['variant'])):
    parts.setdefault(r['part'], []).append(r)
P = []
for p, rs in parts.items():
    mean = lambda k: round(sum(float(r[k]) for r in rs) / len(rs), 1)
    worst = min(rs, key=lambda r: (ORDER[r['criticality']], -r['in_round_rep_pct']))
    P.append({
        'stage': rs[0]['stage'], 'part': p, 'units': len(rs),
        'unique_effective_pct_mean': mean('unique_effective_pct'), 'r1_pct_mean': mean('r1_pct'), 'r2_pct_mean': mean('r2_pct'),
        'r3_pct_mean': mean('r3_pct'), 'overlap_prev_pct_mean': mean('overlap_prev_pct'),
        'overlap_prev_pct_max': max(float(r['overlap_prev_pct']) for r in rs),
        'distinct_effective_min': min(int(r['distinct_effective']) for r in rs),
        'worst_unit': worst['unit'], 'worst_criticality': worst['criticality'],
        'levels_by_criticality': ' '.join(f"{c}:{sum(1 for r in rs if r['criticality']==c)}" for c in ORDER if any(r['criticality']==c for r in rs)),
    })

# ---------------- planilha ----------------
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule

wb = Workbook()
ws = wb.active
ws.title = 'Leia-me'
readme = [
    'Auditoria de distribuição, variedade e repetitividade das questões — Clube da Harmonia (28/12/2026)',
    'Referência: main 4de5236 (merge do PR #81, T9 final revisada = ee6213e). Geradores reais (packages/games/src), sem alteração.',
    'Amostra: 100 sequências × 10 rodadas sucessivas por nível e por variante de revisão (1.000 rodadas, 10.000 questões cada); 186 unidades.',
    'Níveis de repetição: R1 exata · R2 só arrumação (ordem de alternativas/cartões) · R3 semântica (mesmo estímulo e resposta, outros distratores ou apresentação). Ver RELATORIO.md, seção 4.',
    'Denominadores: R1/R2/R3 % = questões que repetem outra da MESMA rodada, sobre as 10 da rodada, média das 1.000 rodadas. "rodadas com..." = % de rodadas. Sobreposição = % das 10 questões da rodada cujo K3 já esteve na(s) rodada(s) anterior(es) da mesma sequência.',
    'Criticidade: limiares DIAGNÓSTICOS candidatos à discussão (scripts/lib_crit.py), não regras oficiais.',
    'Aba Consulta: escolha uma unidade (célula B2) para ver suas métricas. Todas as abas têm filtros (setas no cabeçalho): filtre por etapa, parte, nível.',
]
for i, t in enumerate(readme, 1):
    ws.cell(i, 1, t)
ws['A1'].font = Font(bold=True, size=13)
ws.column_dimensions['A'].width = 160

HEAD = Font(bold=True, color='FFFFFF')
FILL = PatternFill('solid', fgColor='1B64BE')
def sheet(title, rows, widths=None):
    w = wb.create_sheet(title)
    if not rows:
        return w
    keys = list(rows[0].keys())
    w.append(keys)
    for r in rows:
        w.append([num(r.get(k, '')) for k in keys])
    for c in range(1, len(keys) + 1):
        w.cell(1, c).font = HEAD
        w.cell(1, c).fill = FILL
        w.cell(1, c).alignment = Alignment(wrap_text=True, vertical='top')
        w.column_dimensions[get_column_letter(c)].width = (widths or {}).get(keys[c - 1], max(10, min(40, len(keys[c - 1]) + 2)))
    w.freeze_panes = 'B2'
    w.auto_filter.ref = w.dimensions
    return w

Msorted = sorted(M, key=lambda r: (part_key(r['part']), int(r['level']), r['variant']))
mcols = ['unit','stage','part','level','variant','review','objective','criticality','families','families_drawn','games','games_list','ops',
         'unique_exact_pct','unique_effective_pct','in_round_rep_pct','r1_pct','r2_pct','r3_pct','rounds_with_r1r2_pct','rounds_with_any_rep_pct','rounds_with_2plus_rep_pct',
         'max_same_q_mean','max_same_q_p95','max_same_q_max','max_same_op_mean','max_same_op_max','max_same_content_mean','max_same_content_max','max_same_game_max',
         'longest_run_op_mean','longest_run_op_max','longest_run_same_q_max',
         'overlap_prev_exact_pct','overlap_prev_shuffle_pct','overlap_prev_pct','overlap_prev3_pct','overlap_prev5_pct','new_per_round_mean','distinct_in_10_rounds_mean',
         'distinct_exact','distinct_shuffle','distinct_effective','distinct_effective_half_sample','saturated','effective_n','top1_share_pct','top10_share_pct',
         'baseline_unique_effective_pct','control_gain_pp','rounds','questions']
mat = sheet('Matriz níveis', [{k: r[k] for k in mcols} for r in Msorted], {'objective': 22, 'games_list': 26})
red = PatternFill('solid', fgColor='F4C7C3'); amber = PatternFill('solid', fgColor='FCE8B2')
col = get_column_letter(mcols.index('criticality') + 1)
mat.conditional_formatting.add(f'{col}2:{col}{len(M)+1}', CellIsRule(operator='equal', formula=['"crítica"'], fill=red))
mat.conditional_formatting.add(f'{col}2:{col}{len(M)+1}', CellIsRule(operator='equal', formula=['"alta"'], fill=amber))
sheet('Partes', P, {'worst_unit': 14, 'levels_by_criticality': 30})
for name, fn, w in [('Famílias', 'familias.csv', {'contents': 60, 'ops': 30}), ('Controle famílias', 'controle-familias.csv', {'diagnosis': 45}),
                    ('Operações', 'operacoes.csv', {'op': 34}), ('Mecânicas', 'mecanicas.csv', None), ('Conteúdos', 'conteudos.csv', {'content': 24}),
                    ('Top 10 questões', 'top10-questoes.csv', {'text': 90}), ('Chave por índice', 'chave-por-indice.csv', None),
                    ('T8 níveis', 't8-niveis.csv', None), ('T8 operações', 't8-operacoes.csv', {'category': 40}), ('T8 escalas', 't8-escalas.csv', None),
                    ('T8 jornada', 't8-jornada-construcoes.csv', {'by_scale_family': 120}),
                    ('Jornada etapas', 'jornada-etapas.csv', None), ('Jornada partes', 'jornada-partes.csv', None),
                    ('Revisões', 'jornada-revisoes.csv', None), ('Dificuldade persistente', 'jornada-dificuldade-persistente.csv', None), ('Potencial intervenções', 'potencial-intervencoes.csv', None), ('Receitas', 'receitas.csv', None), ('Estímulo pela posição', 'estimulo-por-posicao.csv', None), ('Protótipo políticas', 'prototipo-politicas.csv', None), ('Protótipo propostas', 'prototipo-propostas.csv', None)]:
    sheet(name, load(fn), w)

# Consulta: escolher uma unidade
cq = wb.create_sheet('Consulta', 1)
cq['A1'] = 'Escolha a unidade (parte, nível e variante) na célula B2; as métricas vêm da aba "Matriz níveis". Para famílias, operações e questões, filtre as abas correspondentes pela mesma unidade.'
cq['A2'] = 'Unidade'; cq['B2'] = Msorted[0]['unit']
cq['A2'].font = Font(bold=True); cq['B2'].font = Font(bold=True, color='1B64BE', size=12)
lists = wb.create_sheet('_listas');
for i, r in enumerate(Msorted, 1): lists.cell(i, 1, r['unit'])
lists.sheet_state = 'hidden'
dv = DataValidation(type='list', formula1=f"=_listas!$A$1:$A${len(Msorted)}", allow_blank=False)
cq.add_data_validation(dv); dv.add('B2')
LABELS = {'criticality':'Criticidade (diagnóstica)','objective':'Objetivo','families':'Famílias na receita','games_list':'Mecânicas','unique_effective_pct':'Questões efetivamente diferentes na rodada (%)',
          'r1_pct':'R1 exata (%)','r2_pct':'R2 embaralhamento (%)','r3_pct':'R3 semântica (%)','rounds_with_any_rep_pct':'Rodadas com alguma repetição (%)','rounds_with_2plus_rep_pct':'Rodadas com 2+ repetições (%)',
          'max_same_q_max':'Maior concentração da mesma questão (máx.)','max_same_op_max':'Maior concentração da mesma operação (máx.)','longest_run_op_max':'Maior sequência da mesma operação (máx.)',
          'overlap_prev_pct':'Sobreposição com a rodada anterior (%)','overlap_prev_exact_pct':'… idênticas à anterior (%)','overlap_prev3_pct':'Sobreposição com as 3 anteriores (%)','overlap_prev5_pct':'Sobreposição com as 5 anteriores (%)',
          'new_per_round_mean':'Questões novas por rodada (média)','distinct_effective':'Questões efetivamente diferentes no nível (10.000 sorteios)','saturated':'Espaço esgotado na metade da amostra',
          'top10_share_pct':'Peso das 10 mais sorteadas (%)','control_gain_pp':'Ganho do controle sobre sorteio independente (p.p.)'}
for i, (k, lab) in enumerate(LABELS.items(), 4):
    c = get_column_letter(mcols.index(k) + 1)
    cq.cell(i, 1, lab)
    cq.cell(i, 2, f"=INDEX('Matriz níveis'!${c}:${c},MATCH($B$2,'Matriz níveis'!$A:$A,0))")
cq.column_dimensions['A'].width = 62; cq.column_dimensions['B'].width = 30
wb.save(os.path.join(R, 'planilha-auditoria.xlsx'))

# ---------------- Markdown: matriz completa e partes ----------------
def mdtable(rows, cols, heads):
    out = ['| ' + ' | '.join(heads) + ' |', '|' + '---|' * len(heads)]
    for r in rows:
        out.append('| ' + ' | '.join(str(r[c]) for c in cols) + ' |')
    return '\n'.join(out)
mcols_md = ['stage','part','unit','families','games','unique_effective_pct','r1_pct','r2_pct','r3_pct','overlap_prev_pct','distinct_effective','max_same_q_max','criticality']
mheads = ['Etapa','Parte','Nível','Famílias','Mecânicas','Questões únicas %','R1 %','R2 %','R3 %','Sobrep. rodada anterior %','Diferentes no nível','Maior concentração','Criticidade']
with open(os.path.join(R, 'MATRIZ.md'), 'w', encoding='utf8') as f:
    f.write('# Matriz consolidada — todos os níveis\n\nFonte: `dados/' + (sys.argv[1] + '/' if len(sys.argv) > 1 else '') + 'matriz-niveis.csv` (186 unidades; revisões em variantes, uma linha por variante). '
            '"Questões únicas %" = questões efetivamente diferentes (K3) na rodada, média de 1.000 rodadas. R1/R2/R3 = % das 10 questões que repetem outra da mesma rodada. '
            '"Sobreposição" = % das questões cuja forma K3 já esteve na rodada anterior. "Diferentes no nível" = formas K3 distintas em 10.000 sorteios. '
            '"Maior concentração" = máximo de vezes que uma mesma questão (K3) apareceu numa rodada. Criticidade: limiares diagnósticos (scripts/lib_crit.py).\n\n')
    f.write(mdtable(Msorted, mcols_md, mheads))
    f.write('\n\n# Visão por parte\n\n')
    f.write(mdtable(P, ['stage','part','units','unique_effective_pct_mean','r1_pct_mean','r2_pct_mean','r3_pct_mean','overlap_prev_pct_mean','overlap_prev_pct_max','distinct_effective_min','worst_unit','levels_by_criticality'],
                    ['Etapa','Parte','Unidades','Únicas % (média)','R1 %','R2 %','R3 %','Sobrep. % (média)','Sobrep. % (máx.)','Menor nº de diferentes','Pior nível','Níveis por criticidade']))
    f.write('\n')

# ---------------- HTML ----------------
CAT = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647']
SEQ = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e']
esc = html.escape

def seq_color(v, vmax):
    i = min(len(SEQ) - 1, int((v / vmax) * (len(SEQ) - 1) + 0.5)) if vmax else 0
    return SEQ[i], ('#ffffff' if i >= 3 else '#191919')

def heatmap(metric, title, vmax, note):
    cols = ['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'A', 'B', 'C']
    used = set()
    grid = defaultdict(dict)
    for r in M:
        c = r['variant'] or f"N{r['level']}"
        used.add(c); grid[r['part']][c] = r
    cols = [c for c in cols if c in used]
    cw, ch, lw, top = 46, 17, 52, 22
    plist = sorted(grid, key=part_key)
    W = lw + cw * len(cols) + 10; H = top + ch * len(plist) + 10
    s = [f'<svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{esc(title)}">']
    for j, c in enumerate(cols):
        s.append(f'<text x="{lw + j*cw + cw/2}" y="14" text-anchor="middle" class="ax">{c}</text>')
    for i, p in enumerate(plist):
        y = top + i * ch
        s.append(f'<text x="{lw-6}" y="{y+12}" text-anchor="end" class="ax">{p}</text>')
        for j, c in enumerate(cols):
            r = grid[p].get(c)
            if not r: continue
            v = float(r[metric]); fill, ink = seq_color(v, vmax)
            tip = f"{r['unit']} · {title}: {v:g}% · R1 {r['r1_pct']} R2 {r['r2_pct']} R3 {r['r3_pct']} · sobreposição {r['overlap_prev_pct']}% · {r['distinct_effective']} diferentes · {r['criticality']}"
            s.append(f'<g class="cell"><title>{esc(tip)}</title><rect x="{lw + j*cw + 1}" y="{y+1}" width="{cw-2}" height="{ch-2}" rx="2" fill="{fill}"/>'
                     f'<text x="{lw + j*cw + cw/2}" y="{y+12}" text-anchor="middle" fill="{ink}" class="v">{v:g}</text></g>')
    s.append('</svg>')
    legend = ''.join(f'<span class="sw" style="background:{c}"></span>' for c in SEQ)
    return f'<figure><figcaption><b>{esc(title)}</b> — {esc(note)}<div class="leg">0 {legend} {vmax:g}+</div></figcaption><div class="scroll">{"".join(s)}</div></figure>'

def hbars(items, title, unit='%', color=CAT[0], note='', maxv=None):
    lw, bh, gap, W = 120, 16, 4, 560
    maxv = maxv or max(v for _, v, _ in items) or 1
    H = len(items) * (bh + gap) + 10
    s = [f'<svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{esc(title)}">']
    for i, (lab, v, tip) in enumerate(items):
        y = i * (bh + gap)
        w = max(2, (W - lw - 70) * v / maxv)
        s.append(f'<g class="cell"><title>{esc(tip or f"{lab}: {v:g}{unit}")}</title><text x="{lw-6}" y="{y+12}" text-anchor="end" class="ax">{esc(lab)}</text>'
                 f'<rect x="{lw}" y="{y}" width="{w}" height="{bh}" rx="3" fill="{color}"/><text x="{lw+w+6}" y="{y+12}" class="ax">{v:g}{unit}</text></g>')
    s.append('</svg>')
    return f'<figure><figcaption><b>{esc(title)}</b>{(" — " + esc(note)) if note else ""}</figcaption>{"".join(s)}</figure>'

def stacked(items, keys, labels, title, note=''):
    lw, bh, gap, W = 120, 16, 4, 620
    maxv = max(sum(v for v in vals) for _, vals in items) or 1
    H = len(items) * (bh + gap) + 10
    s = [f'<svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{esc(title)}">']
    for i, (lab, vals) in enumerate(items):
        y = i * (bh + gap); x = lw
        s.append(f'<text x="{lw-6}" y="{y+12}" text-anchor="end" class="ax">{esc(lab)}</text>')
        for k, v in enumerate(vals):
            w = (W - lw - 60) * v / maxv
            if w <= 0: continue
            s.append(f'<g class="cell"><title>{esc(f"{lab} · {labels[k]}: {v:g}%")}</title><rect x="{x}" y="{y}" width="{max(0, w-2)}" height="{bh}" rx="2" fill="{CAT[k]}"/></g>')
            x += w
        s.append(f'<text x="{x+6}" y="{y+12}" class="ax">{sum(vals):.1f}%</text>')
    s.append('</svg>')
    leg = ' '.join(f'<span class="sw" style="background:{CAT[k]}"></span>{esc(labels[k])}' for k in range(len(labels)))
    return f'<figure><figcaption><b>{esc(title)}</b>{(" — " + esc(note)) if note else ""}<div class="leg">{leg}</div></figcaption>{"".join(s)}</figure>'

def table(rows, cols, heads):
    h = ''.join(f'<th>{esc(x)}</th>' for x in heads)
    b = ''.join('<tr>' + ''.join(f'<td>{esc(str(r[c]))}</td>' for c in cols) + '</tr>' for r in rows)
    return f'<div class="scroll"><table><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table></div>'

stages = sorted({r['stage'] for r in M}, key=stage_n)
smean = lambda s, k: round(sum(float(r[k]) for r in M if r['stage'] == s) / sum(1 for r in M if r['stage'] == s), 1)
G = load('mecanicas.csv')
GAMES = ['lightning', 'listen', 'find', 'sequence', 'spot', 'place', 'pairs', 'fill']
GNAMES = {'lightning': 'Relâmpago', 'listen': 'Ouça e responda', 'find': 'Ache no instrumento', 'sequence': 'Monte a sequência', 'spot': 'Ache o erro', 'place': 'Ponha na pauta', 'pairs': 'Pares', 'fill': 'Complete os tempos'}
gshare = {s: [round(sum(float(x['share_pct']) for x in G if x['stage'] == s and x['game'] == g) / sum(1 for r in M if r['stage'] == s), 1) for g in GAMES] for s in stages}

crit_rows = sorted(M, key=lambda r: (ORDER[r['criticality']], -(r['in_round_rep_pct'] + float(r['overlap_prev_pct']) / 2)))
best_rows = sorted(M, key=lambda r: (float(r['overlap_prev_pct']) + r['in_round_rep_pct']))[:15]
top_rep = sorted(M, key=lambda r: -r['in_round_rep_pct'])[:30]
top_ov = sorted(M, key=lambda r: -float(r['overlap_prev_pct']))[:30]
small = sorted(M, key=lambda r: int(r['distinct_effective']))[:40]
J = load('jornada-etapas.csv'); RV = load('jornada-revisoes.csv'); T8J = load('t8-jornada-construcoes.csv'); T8N = load('t8-niveis.csv')
cc = {c: sum(1 for r in M if r['criticality'] == c) for c in ORDER}

body = []
body.append(f'<h1>Auditoria de distribuição, variedade e repetitividade das questões</h1><p class="sub">Clube da Harmonia · 28/12/2026 · main 4de5236 (T9 final do PR #81) · 186 unidades (176 níveis; revisões em A/B/C) · 1.000 rodadas e 10.000 questões por unidade · geradores reais, sem alteração do produto</p>')
body.append('<div class="tiles">' + ''.join(f'<div class="tile"><div class="n">{v}</div><div>{esc(l)}</div></div>' for v, l in [
    (cc['crítica'], 'unidades críticas'), (cc['alta'], 'altas'), (cc['média'], 'médias'), (cc['baixa'], 'baixas'),
    (f"{round(sum(float(r['overlap_prev_pct']) for r in M)/len(M),1)}%", 'sobreposição média com a rodada anterior'),
    ('7×', 'Dó maior montada igual (EM04) na jornada mínima da T8')]) + '</div>')
body.append('<p>Criticidade com limiares <b>diagnósticos</b>, candidatos à discussão (não são regras oficiais). Passe o mouse sobre uma célula ou barra para ver os números. O texto completo está em <code>RELATORIO.md</code>; os dados, em <code>dados/</code> e em <code>planilha-auditoria.xlsx</code>.</p>')
body.append('<h2>1. Mapas de calor por parte e nível</h2><div class="row">')
body.append(heatmap('in_round_rep_pct', 'Repetição dentro da rodada (R1+R2+R3, %)', 25, 'questões que repetem outra da mesma rodada; média de 1.000 rodadas'))
body.append(heatmap('overlap_prev_pct', 'Sobreposição com a rodada anterior (%)', 80, 'questões (K3) que já estavam na rodada anterior, no mesmo nível'))
body.append('</div>')
body.append('<h2>2. Comparação entre as nove etapas</h2><div class="row">')
body.append(stacked([(s, [smean(s, 'r1_pct'), smean(s, 'r2_pct'), smean(s, 'r3_pct')]) for s in stages], [0, 1, 2], ['R1 exata', 'R2 embaralhamento', 'R3 semântica'], 'Repetição dentro da rodada, média dos níveis da etapa'))
body.append(hbars([(s, smean(s, 'overlap_prev_pct'), '') for s in stages], 'Sobreposição com a rodada anterior, média dos níveis', maxv=60))
body.append(hbars([(s, round(100 * sum(1 for r in M if r['stage'] == s and r['criticality'] in ('crítica', 'alta')) / sum(1 for r in M if r['stage'] == s), 1), '') for s in stages], 'Unidades críticas ou altas na etapa', maxv=50))
body.append(hbars([(f"{x['stage']} {x['scenario']}", float(x['seen_before_effective_pct']), f"{x['stage']} {x['scenario']}: {x['rounds_mean']} rodadas, {x['distinct_effective_mean']} questões diferentes de {x['questions_mean']}; já vista (exata) {x['seen_before_exact_pct']}%, (embaralhada) {x['seen_before_shuffle_pct']}%, (semântica) {x['seen_before_effective_pct']}%") for x in J], 'Jornada: questões que o aluno já tinha visto na etapa (K3)', note='S1 mínimo de rodadas · S3 passa 60% das rodadas', maxv=50))
body.append('</div>')
body.append('<h2>3. Distribuição de mecânicas</h2>')
body.append(stacked([(s, gshare[s]) for s in stages], list(range(8)), [GNAMES[g] for g in GAMES], 'Participação de cada mecânica, média dos níveis da etapa'))
body.append('<h2>4. Repetição exata, por embaralhamento e semântica — 30 piores unidades</h2>')
body.append(stacked([(r['unit'], [float(r['r1_pct']), float(r['r2_pct']), float(r['r3_pct'])]) for r in top_rep], [0, 1, 2], ['R1 exata', 'R2 embaralhamento', 'R3 semântica'], 'Questões que repetem outra da mesma rodada (%)'))
body.append('<h2>5. Sobreposição entre rodadas — 30 piores unidades</h2><div class="row">')
body.append(hbars([(r['unit'], float(r['overlap_prev_pct']), f"{r['unit']}: anterior {r['overlap_prev_pct']}% · 3 anteriores {r['overlap_prev3_pct']}% · 5 anteriores {r['overlap_prev5_pct']}% · idênticas {r['overlap_prev_exact_pct']}%") for r in top_ov], 'Questões já presentes na rodada anterior (%)', maxv=100))
body.append(hbars([(r['unit'], int(r['distinct_effective']), f"{r['unit']}: {r['distinct_effective']} questões efetivamente diferentes em 10.000 sorteios; {r['distinct_exact']} exatas") for r in small], 'Diversidade observada dos geradores — 40 menores espaços (questões K3 diferentes no nível)', unit='', color=CAT[1]))
body.append('</div>')
body.append('<h2>6. T8 — construções da escala inteira</h2>')
body.append(table(T8N, list(T8N[0].keys()), ['Nível', 'Construções inteiras/rodada', 'Diferentes/rodada', 'Idênticas na rodada (% das 10)', 'Mesma escala (máx.)', 'Mesma escala na rodada (média)', 'Mesma escala (máx.)', 'Repete a da rodada anterior, embaralhada (%)', 'Repete idêntica (%)']))
body.append(table(T8J, list(T8J[0].keys()), ['Cenário', 'Construções inteiras', 'Diferentes', 'Iguais só reembaralhadas', 'Idênticas', 'Mesma construção (média do máx.)', 'Mesma construção (máx.)', 'Por escala e família (média por aluno)']))
body.append('<h2>7. Níveis mais críticos</h2>')
body.append(table([r for r in crit_rows if r['criticality'] in ('crítica', 'alta')], mcols_md, mheads))
body.append('<h2>8. Níveis com melhor diversidade</h2>')
body.append(table(best_rows, mcols_md, mheads))
body.append('<h2>9. Revisões: o que o aluno já tinha visto</h2>')
body.append(table(RV, list(RV[0].keys()), list(RV[0].keys())))
body.append('<h2>10. Tabela completa (visão de tabela dos gráficos)</h2>')
body.append(table(Msorted, mcols_md, mheads))

page = f'''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Auditoria de repetitividade das questões</title><style>
:root{{color-scheme:light;--s:#ffffff;--t:#191919;--t2:#666666;--g:#e6e6e6}}
@media (prefers-color-scheme:dark){{:root{{color-scheme:dark;--s:#191919;--t:#efefef;--t2:#9c9c9c;--g:#333}}}}
body{{font-family:Manrope,system-ui,sans-serif;background:var(--s);color:var(--t);margin:24px;line-height:1.45;max-width:1500px}}
h1{{font-size:24px;margin:0}} h2{{font-size:19px;margin-top:36px;border-bottom:1px solid var(--g);padding-bottom:4px}}
.sub{{color:var(--t2)}} .ax{{font-size:11px;fill:var(--t2)}} .v{{font-size:10px}} svg text{{font-family:inherit}}
.cell:hover rect{{stroke:var(--t);stroke-width:1.5}} figure{{margin:12px 24px 12px 0}} figcaption{{margin-bottom:6px;max-width:620px}}
.leg{{font-size:12px;color:var(--t2);margin-top:4px}} .sw{{display:inline-block;width:14px;height:10px;margin:0 3px 0 8px;border-radius:2px;vertical-align:middle}}
.row{{display:flex;flex-wrap:wrap;align-items:flex-start}} .scroll{{overflow-x:auto}}
table{{border-collapse:collapse;font-size:12px;margin:8px 0}} th,td{{border:1px solid var(--g);padding:3px 6px;text-align:left}} th{{position:sticky;top:0;background:var(--s)}}
.tiles{{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0}} .tile{{border:1px solid var(--g);border-radius:8px;padding:10px 14px;min-width:150px;max-width:220px}} .tile .n{{font-size:26px;font-weight:700}}
</style></head><body>{"".join(body)}</body></html>'''
with open(os.path.join(R, 'relatorio-visual.html'), 'w', encoding='utf8') as f:
    f.write(page)
print('ok', cc)
