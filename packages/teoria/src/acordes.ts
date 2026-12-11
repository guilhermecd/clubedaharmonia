/**
 * Acordes: tríades e tétrades, montadas por graus, com grafia correta.
 */

import { grau, grauEntre, transpor } from './intervalos';
import { type Nota, mesmaNota, notaParaTexto } from './notas';

export type TipoAcorde =
  | 'maior'
  | 'menor'
  | 'dim'
  | 'aum'
  | '7M'
  | '7'
  | 'm7'
  | 'm7b5'
  | '6'
  | 'm6'
  | 'dim7'
  | 'm7M'
  | '7M#5'
  | '7sus4';

export interface DefinicaoTipo {
  readonly id: TipoAcorde;
  /** Graus do acorde a partir da tônica, na ordem 1, 3, 5, 7 (ou 6). */
  readonly graus: readonly string[];
}

export const TIPOS: Readonly<Record<TipoAcorde, DefinicaoTipo>> = {
  maior: { id: 'maior', graus: ['1', '3', '5'] },
  menor: { id: 'menor', graus: ['1', 'b3', '5'] },
  dim: { id: 'dim', graus: ['1', 'b3', 'b5'] },
  aum: { id: 'aum', graus: ['1', '3', '#5'] },
  '7M': { id: '7M', graus: ['1', '3', '5', '7'] },
  '7': { id: '7', graus: ['1', '3', '5', 'b7'] },
  m7: { id: 'm7', graus: ['1', 'b3', '5', 'b7'] },
  m7b5: { id: 'm7b5', graus: ['1', 'b3', 'b5', 'b7'] },
  '6': { id: '6', graus: ['1', '3', '5', '6'] },
  m6: { id: 'm6', graus: ['1', 'b3', '5', '6'] },
  dim7: { id: 'dim7', graus: ['1', 'b3', 'b5', 'bb7'] },
  m7M: { id: 'm7M', graus: ['1', 'b3', '5', '7'] },
  '7M#5': { id: '7M#5', graus: ['1', '3', '#5', '7'] },
  '7sus4': { id: '7sus4', graus: ['1', '4', '5', 'b7'] },
};

export const TRIADES: readonly TipoAcorde[] = ['maior', 'menor', 'dim', 'aum'];
export const TETRADES: readonly TipoAcorde[] = ['7M', '7', 'm7', 'm7b5', '6', 'm6', 'dim7', 'm7M', '7M#5', '7sus4'];

export interface NotaDoAcorde {
  readonly nota: Nota;
  readonly grau: string;
}

export interface Acorde {
  readonly tonica: Nota;
  readonly tipo: TipoAcorde;
  readonly notas: readonly NotaDoAcorde[];
}

/** Monta um acorde a partir da tônica e do tipo: montarAcorde(F#, '7') = F# A# C# E. */
export function montarAcorde(tonica: Nota, tipo: TipoAcorde): Acorde {
  const notas = TIPOS[tipo].graus.map((g) => ({ nota: transpor(tonica, grau(g)), grau: g }));
  return { tonica, tipo, notas };
}

/** Descobre o tipo pelos graus (ex.: ['1','b3','5','b7'] → 'm7'). Devolve null se não for um tipo conhecido. */
export function tipoPelosGraus(graus: readonly string[]): TipoAcorde | null {
  for (const def of Object.values(TIPOS)) {
    if (def.graus.length === graus.length && def.graus.every((g, i) => g === graus[i])) return def.id;
  }
  return null;
}

/** Identifica o acorde formado por uma tônica e notas empilhadas em terças. */
export function identificarAcorde(tonica: Nota, outras: readonly Nota[]): TipoAcorde | null {
  return tipoPelosGraus(['1', ...outras.map((n) => grauEntre(tonica, n))]);
}

/** O acorde contém esta nota, com esta grafia? */
export function contemNota(acorde: Acorde, n: Nota): NotaDoAcorde | undefined {
  return acorde.notas.find((x) => mesmaNota(x.nota, n));
}

/**
 * Grafia usual: o jeito como o acorde aparece em songbooks e em aula.
 * - nenhum dobrado sustenido ou dobrado bemol, exceto a sétima diminuta (𝄫7) do °7;
 * - F♭ e C♭ só como ♭5 ou ♭7 (D♭7 tem C♭; D♭m não, porque pediria F♭ como terça);
 * - E♯ e B♯ só como sétima maior (F♯7M tem E♯).
 */
export function temGrafiaUsual(acorde: Acorde): boolean {
  return acorde.notas.every(({ nota, grau: g }) => {
    const texto = notaParaTexto(nota);
    if (g === 'bb7') return nota.acidente >= -2 && !/^(C|F)bb$/.test(texto) && nota.acidente <= 0;
    if (Math.abs(nota.acidente) > 1) return false;
    if (texto === 'Fb' || texto === 'Cb') return g === 'b5' || g === 'b7';
    if (texto === 'E#' || texto === 'B#') return g === '7';
    return true;
  });
}

/** Tônicas usadas pra sortear acordes, com as grafias mais comuns. */
export const TONICAS_COMUNS: readonly string[] = [
  'C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'Bb', 'B',
];
