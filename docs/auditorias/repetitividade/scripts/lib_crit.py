"""Criticidade diagnóstica (limiares candidatos, NÃO regras oficiais).
Repetição na rodada = R1+R2+R3 (questões que repetem outra da mesma rodada).
- crítica: R1+R2 >= 10%  (em média 1 questão em 10 é idêntica ou só reembaralhada)
           ou sobreposição com a rodada anterior >= 60% com <= 20 questões efetivamente diferentes no nível
- alta:    repetição na rodada >= 10%  ou  sobreposição >= 50%
- média:   repetição na rodada >= 5%   ou  sobreposição >= 30%  ou  >= 50% das rodadas com alguma repetição
- baixa:   o restante
"""
def crit(r):
    f = lambda k: float(r[k])
    rep = f('r1_pct') + f('r2_pct') + f('r3_pct')
    r12 = f('r1_pct') + f('r2_pct')
    ov = f('overlap_prev_pct')
    if r12 >= 10 or (ov >= 60 and f('distinct_effective') <= 20): return 'crítica'
    if rep >= 10 or ov >= 50: return 'alta'
    if rep >= 5 or ov >= 30 or f('rounds_with_any_rep_pct') >= 50: return 'média'
    return 'baixa'
