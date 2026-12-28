"""Ganho máximo estimado de duas intervenções, a partir do tamanho observado de cada família (K3).
I1 sem repetição dentro da rodada quando o banco permite: mínimo inevitável = Σ max(0, cota − banco) / 10.
I2 evitar o que saiu na rodada anterior quando o banco permite: mínimo inevitável de sobreposição por
   família = max(0, cota − (banco − cota)) limitado à cota; soma / 10. Banco = formas K3 vistas em 10.000 sorteios."""
import csv, os, sys
sys.path.insert(0, os.path.dirname(__file__))
D = os.path.join(os.path.dirname(__file__), '..', 'dados')
F = list(csv.DictReader(open(os.path.join(D, 'familias.csv'), encoding='utf8')))
M = {r['unit']: r for r in csv.DictReader(open(os.path.join(D, 'matriz-niveis.csv'), encoding='utf8'))}
agg = {}
for f in F:
    u = f['unit']; c = int(f['per_round']); d = int(f['distinct_effective'])
    a = agg.setdefault(u, [0, 0])
    a[0] += max(0, c - d)
    a[1] += min(c, max(0, c - (d - c)))
rows = []
for u, (inr, ov) in agg.items():
    m = M[u]
    rows.append({'unit': u, 'stage': m['stage'], 'part': m['part'],
                 'in_round_rep_observed_pct': round(float(m['r1_pct']) + float(m['r2_pct']) + float(m['r3_pct']), 1),
                 'in_round_rep_floor_pct': inr * 10,
                 'overlap_prev_observed_pct': float(m['overlap_prev_pct']), 'overlap_prev_floor_pct': ov * 10})
with open(os.path.join(D, 'potencial-intervencoes.csv'), 'w', encoding='utf8', newline='') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
mean = lambda k: round(sum(r[k] for r in rows) / len(rows), 1)
print('rep obs', mean('in_round_rep_observed_pct'), 'floor', mean('in_round_rep_floor_pct'))
print('ov obs', mean('overlap_prev_observed_pct'), 'floor', mean('overlap_prev_floor_pct'))
print('levels with floor>0 in round:', [(r['unit'], r['in_round_rep_floor_pct']) for r in rows if r['in_round_rep_floor_pct'] > 0])
print('levels ov>=50 obs:', sum(1 for r in rows if r['overlap_prev_observed_pct'] >= 50), 'floor>=50:', [(r['unit'], r['overlap_prev_floor_pct']) for r in rows if r['overlap_prev_floor_pct'] >= 50])
print('levels in-round obs>=10:', sum(1 for r in rows if r['in_round_rep_observed_pct'] >= 10), 'floor>=10:', sum(1 for r in rows if r['in_round_rep_floor_pct'] >= 10))
