/**
 * Escalas e modos, montados por graus (a grafia sai certa sozinha).
 */

import { grau, transpor } from './intervalos';
import type { Nota } from './notas';

export type TipoEscala =
  | 'maior'
  | 'menorNatural'
  | 'menorHarmonica'
  | 'menorMelodica'
  | 'jonio'
  | 'dorico'
  | 'frigio'
  | 'lidio'
  | 'mixolidio'
  | 'eolio'
  | 'locrio';

export const ESCALAS: Readonly<Record<TipoEscala, readonly string[]>> = {
  maior: ['1', '2', '3', '4', '5', '6', '7'],
  menorNatural: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
  menorHarmonica: ['1', '2', 'b3', '4', '5', 'b6', '7'],
  menorMelodica: ['1', '2', 'b3', '4', '5', '6', '7'],
  jonio: ['1', '2', '3', '4', '5', '6', '7'],
  dorico: ['1', '2', 'b3', '4', '5', '6', 'b7'],
  frigio: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'],
  lidio: ['1', '2', '3', '#4', '5', '6', '7'],
  mixolidio: ['1', '2', '3', '4', '5', '6', 'b7'],
  eolio: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
  locrio: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'],
};

export interface NotaDaEscala {
  readonly nota: Nota;
  readonly grau: string;
}

/** Monta a escala: montarEscala(Eb, 'maior') = Eb F G Ab Bb C D. */
export function montarEscala(tonica: Nota, tipo: TipoEscala): readonly NotaDaEscala[] {
  return ESCALAS[tipo].map((g) => ({ nota: transpor(tonica, grau(g)), grau: g }));
}
