"""EXEMPLOS.md: rodadas reais (sequência 1, rodadas 1 a 3) de unidades escolhidas, com as repetições marcadas."""
import json, os
D = os.path.join(os.path.dirname(__file__), '..', 'dados'); R = os.path.join(os.path.dirname(__file__), '..')
ex = json.load(open(os.path.join(D, 'exemplos-rodadas.json'), encoding='utf8'))
UNITS = ['T8.1 N2', 'T8.1 N1', 'T8.4 N1', 'T6.2 N1', 'T9.2 N2', 'T5.3 N1', 'T3.4 N1', 'T2.2 N1', 'T9.5 N1', 'T6.7 N1', 'T4.7 N1', 'T7.10 N2']
out = ['# Exemplos reais de rodadas geradas pelo aplicativo\n',
       'Rodadas 1, 2 e 3 da primeira sequência de cada unidade, geradas por `drawEvidencedRound` (o mesmo sorteio de `plannedTrailRound` na API) com a semente indicada e `round` = rodadas já feitas no nível. '
       'Texto = forma K3 (estímulo e resposta certa, sem distratores nem arrumação). Marcas: **=R1** idêntica a uma anterior da rodada; **=R2** mesma questão, outra arrumação; **=R3** mesmo estímulo e resposta; '
       '**↺** a mesma forma K3 estava na rodada anterior. A validação manual está no RELATORIO.md, seção 4.3.\n']
for u in UNITS:
    out.append(f'\n## {u}\n')
    prev = set()
    for rd in ex[u]:
        out.append(f"\n**Rodada {rd['round'] + 1}** (semente {rd['seed']}, round={rd['round']})\n")
        s1, s2, s3 = set(), set(), set()
        for i, q in enumerate(rd['questions'], 1):
            mark = '=R1' if q['k1'] in s1 else '=R2' if q['k2'] in s2 else '=R3' if q['k3'] in s3 else ''
            back = ' ↺' if q['k3'] in prev else ''
            out.append(f"{i}. `{q['family']}` {q['game']} · {q['op']}{(' **' + mark + '**') if mark else ''}{(' **' + back.strip() + '**') if back else ''} — {q['text'][:230]}")
            s1.add(q['k1']); s2.add(q['k2']); s3.add(q['k3'])
        prev = s3
open(os.path.join(R, 'EXEMPLOS.md'), 'w', encoding='utf8').write('\n'.join(out) + '\n')
print('ok')
