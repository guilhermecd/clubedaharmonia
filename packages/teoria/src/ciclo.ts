/**
 * Ciclo das quintas, armaduras e tons.
 */

import { grau, transpor } from './intervalos';
import { type Nota, parseNota } from './notas';

export interface TomMaior {
  readonly tonica: Nota;
  /** Positivo = sustenidos, negativo = bemóis. */
  readonly acidentes: number;
}

/** Tons maiores na ordem do ciclo, de 7 bemóis a 7 sustenidos. */
export const TONS_MAIORES: readonly TomMaior[] = [
  ['Cb', -7], ['Gb', -6], ['Db', -5], ['Ab', -4], ['Eb', -3], ['Bb', -2], ['F', -1],
  ['C', 0],
  ['G', 1], ['D', 2], ['A', 3], ['E', 4], ['B', 5], ['F#', 6], ['C#', 7],
].map(([t, a]) => ({ tonica: parseNota(t as string), acidentes: a as number }));

const ORDEM_SUSTENIDOS = ['F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'B#'];
const ORDEM_BEMOIS = ['Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Fb'];

/** Notas alteradas da armadura, na ordem em que aparecem na pauta. */
export function armadura(acidentes: number): readonly Nota[] {
  const lista = acidentes >= 0 ? ORDEM_SUSTENIDOS : ORDEM_BEMOIS;
  return lista.slice(0, Math.abs(acidentes)).map(parseNota);
}

/**
 * Tons maiores com até tantos acidentes na armadura.
 * Serve pra configuração "tons liberados": tonsAte(2) = B♭ F C G D.
 */
export function tonsAte(maxAcidentes: number): readonly TomMaior[] {
  return TONS_MAIORES.filter((t) => Math.abs(t.acidentes) <= maxAcidentes);
}

/** Próxima nota no ciclo das quintas (sobe uma quinta justa): C → G → D... */
export function proximaQuinta(n: Nota): Nota {
  return transpor(n, grau('5'));
}

/** Próxima nota no ciclo das quartas (sobe uma quarta justa): C → F → B♭... */
export function proximaQuarta(n: Nota): Nota {
  return transpor(n, grau('4'));
}

/** Sequência de n notas pelo ciclo, a partir de uma nota. */
export function percorrerCiclo(inicio: Nota, quantidade: number, sentido: 'quintas' | 'quartas' = 'quintas'): readonly Nota[] {
  const passo = sentido === 'quintas' ? proximaQuinta : proximaQuarta;
  const lista: Nota[] = [inicio];
  for (let i = 1; i < quantidade; i++) lista.push(passo(lista[i - 1]!));
  return lista;
}
