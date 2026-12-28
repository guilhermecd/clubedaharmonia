"""Antes × depois entre duas pastas de dados/ (cada simulação na sua). Uso: python compare.py [ANTES] [DEPOIS]
Padrão: dados/antes e dados (Fase 11.1). Os resultados vão para a pasta DEPOIS."""
import csv, os, statistics as S, sys
D = os.path.join(os.path.dirname(__file__), '..', 'dados')
def load(sub, name):
    with open(os.path.join(D, sub, name), encoding='utf8') as f:
        return {r['unit']: r for r in csv.DictReader(f)}
BEFORE, AFTER = (sys.argv[1], sys.argv[2]) if len(sys.argv) > 2 else ('antes', '')
A, B = load(BEFORE, 'matriz-niveis.csv'), load(AFTER, 'matriz-niveis.csv')
assert list(A) == list(B), 'as duas pastas precisam ter as mesmas unidades'
units = list(A)
f = lambda rows, k: [float(rows[u][k]) for u in units]
rep = lambda r: 100 - float(r['unique_effective_pct'])
def stats(vals):
    v = sorted(vals); return dict(media=S.mean(v), mediana=S.median(v), p95=v[int(.95 * (len(v) - 1))], max=v[-1])
out = []
def line(name, a, b):
    sa, sb = stats(a), stats(b)
    out.append([name] + [round(sa[k], 2) for k in sa] + [round(sb[k], 2) for k in sb])
line('repetição na rodada (100 - únicas efetivas) %', [rep(A[u]) for u in units], [rep(B[u]) for u in units])
for k, n in [('r1_pct', 'R1 exata %'), ('r2_pct', 'R2 embaralhamento %'), ('r3_pct', 'R3 semântica %'),
             ('rounds_with_r1r2_pct', 'rodadas com R1/R2 %'), ('rounds_with_any_rep_pct', 'rodadas com alguma repetição %'),
             ('rounds_with_2plus_rep_pct', 'rodadas com 2+ repetições %'), ('max_same_q_max', 'maior concentração da mesma questão'),
             ('longest_run_same_q_max', 'maior sequência da mesma questão'), ('overlap_prev_pct', 'sobreposição com a anterior %'),
             ('overlap_prev3_pct', 'sobreposição com as 3 anteriores %'), ('distinct_effective', 'questões distintas (efetivas)'),
             ('top1_share_pct', 'participação da questão mais sorteada %'), ('families_drawn', 'famílias sorteadas')]:
    line(n, f(A, k), f(B, k))
for th in (5, 10, 20):
    out.append([f'unidades com repetição ≥ {th}%', sum(rep(A[u]) >= th for u in units), '', '', '', sum(rep(B[u]) >= th for u in units)])
w = csv.writer(sys.stdout); w.writerow(['indicador', 'antes_media', 'antes_mediana', 'antes_p95', 'antes_max', 'depois_media', 'depois_mediana', 'depois_p95', 'depois_max'])
w.writerows(out)
# per unit
rows = [['unit', 'rep_antes', 'rep_depois', 'r1_antes', 'r1_depois', 'r2_antes', 'r2_depois', 'r3_antes', 'r3_depois', 'overlap_antes', 'overlap_depois', 'distintas_antes', 'distintas_depois', 'familias_antes', 'familias_depois']]
for u in units:
    a, b = A[u], B[u]
    rows.append([u, round(rep(a), 2), round(rep(b), 2), a['r1_pct'], b['r1_pct'], a['r2_pct'], b['r2_pct'], a['r3_pct'], b['r3_pct'],
                 a['overlap_prev_pct'], b['overlap_prev_pct'], a['distinct_effective'], b['distinct_effective'], a['families_drawn'], b['families_drawn']])
with open(os.path.join(D, AFTER, 'comparativo-unidades.csv'), 'w', newline='', encoding='utf8') as fo: csv.writer(fo).writerows(rows)
# Markdown: per level and per part (dados/comparativo-tabelas.md)
from lib_crit import crit
rep12 = lambda r: float(r['r1_pct']) + float(r['r2_pct'])
fmt = lambda x: f'{x:.1f}'.replace('.0', '') if isinstance(x, float) else str(x)
md = ['| Etapa | Parte | Nível | Repetição % antes → depois | R1 % | R2 % | R3 % | Sobrep. anterior % | Sobrep. 3 anteriores % | Maior concentração | Criticidade antes → depois |',
      '|---|---|---|---|---|---|---|---|---|---|---|']
for u in units:
    a, b = A[u], B[u]
    arrow = lambda k: f"{fmt(float(a[k]))} → {fmt(float(b[k]))}"
    md.append(f"| {b['stage']} | {b['part']} | {u} | {fmt(rep(a))} → {fmt(rep(b))} | {arrow('r1_pct')} | {arrow('r2_pct')} | {arrow('r3_pct')} | {arrow('overlap_prev_pct')} | {arrow('overlap_prev3_pct')} | {a['max_same_q_max']} → {b['max_same_q_max']} | {crit(a)} → {crit(b)} |")
parts = {}
for u in units: parts.setdefault(B[u]['part'], []).append(u)
pmd = ['| Parte | Unidades | Repetição % antes → depois (média) | Pior unidade depois | Sobrep. anterior % antes → depois (média) | Sobrep. 3 anteriores % antes → depois (média) |', '|---|---|---|---|---|---|']
for p, us in parts.items():
    ra = S.mean(rep(A[u]) for u in us); rb = S.mean(rep(B[u]) for u in us)
    worst = max(us, key=lambda u: rep(B[u]))
    oa = S.mean(float(A[u]['overlap_prev_pct']) for u in us); ob = S.mean(float(B[u]['overlap_prev_pct']) for u in us)
    o3a = S.mean(float(A[u]['overlap_prev3_pct']) for u in us); o3b = S.mean(float(B[u]['overlap_prev3_pct']) for u in us)
    pmd.append(f"| {p} | {len(us)} | {fmt(round(ra, 1))} → {fmt(round(rb, 1))} | {worst} ({fmt(round(rep(B[worst]), 1))}) | {fmt(round(oa, 1))} → {fmt(round(ob, 1))} | {fmt(round(o3a, 1))} → {fmt(round(o3b, 1))} |")
cnt = lambda rows: {c: sum(crit(rows[u]) == c for u in units) for c in ('crítica', 'alta', 'média', 'baixa')}
with open(os.path.join(D, AFTER, 'comparativo-tabelas.md'), 'w', encoding='utf8') as fo:
    fo.write(f"criticidade antes {cnt(A)} depois {cnt(B)}\n\n" + '\n'.join(pmd) + '\n\n' + '\n'.join(md) + '\n')
