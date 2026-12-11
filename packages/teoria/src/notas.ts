/**
 * Notas com grafia.
 *
 * Uma nota é uma letra mais um acidente. Duas notas enarmônicas (A♯ e B♭)
 * soam igual, mas são notas diferentes: o app sempre compara pelo nome.
 */

export const LETRAS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type Letra = (typeof LETRAS)[number];

/** Semitons de cada letra natural a partir de C. */
const NATURAL: Record<Letra, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Acidente em semitons: -2 = dobrado bemol, -1 = bemol, 0 = natural, 1 = sustenido, 2 = dobrado sustenido. */
export type Acidente = -2 | -1 | 0 | 1 | 2;

export interface Nota {
  readonly letra: Letra;
  readonly acidente: Acidente;
}

export function nota(letra: Letra, acidente: Acidente = 0): Nota {
  return { letra, acidente };
}

/** Converte texto como "C", "F#", "Bb", "Ebb", "G##", "F♯" ou "B♭" numa nota. */
export function parseNota(texto: string): Nota {
  const limpo = normalizarAcidentes(texto.trim());
  const m = /^([A-G])(##|#|bb|b)?$/.exec(limpo);
  if (!m) throw new Error(`Nota inválida: "${texto}"`);
  const letra = m[1] as Letra;
  const acidente = ACIDENTE_DE_TEXTO[m[2] ?? ''];
  if (acidente === undefined) throw new Error(`Nota inválida: "${texto}"`);
  return { letra, acidente };
}

const ACIDENTE_DE_TEXTO: Record<string, Acidente> = { '': 0, '#': 1, '##': 2, b: -1, bb: -2 };

/** Troca os símbolos unicode de acidente pelos equivalentes em texto simples. */
export function normalizarAcidentes(texto: string): string {
  return texto
    .replace(/𝄪/g, '##')
    .replace(/𝄫/g, 'bb')
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/♮/g, '');
}

/** Classe de altura, de 0 (C) a 11 (B). Use só pra som: pra regras, compare a grafia. */
export function alturaDe(n: Nota): number {
  return mod(NATURAL[n.letra] + n.acidente, 12);
}

/** Mesma grafia: mesma letra e mesmo acidente. A♯ e B♭ não são iguais. */
export function mesmaNota(a: Nota, b: Nota): boolean {
  return a.letra === b.letra && a.acidente === b.acidente;
}

/** Notas diferentes que soam igual, como A♯ e B♭. */
export function saoEnarmonicas(a: Nota, b: Nota): boolean {
  return !mesmaNota(a, b) && alturaDe(a) === alturaDe(b);
}

/** Índice da letra na sequência C D E F G A B. */
export function indiceLetra(letra: Letra): number {
  return LETRAS.indexOf(letra);
}

/** Semitons da letra natural a partir de C. */
export function semitonsDaLetra(letra: Letra): number {
  return NATURAL[letra];
}

/** Texto simples da nota: "F#", "Bb", "Bbb". */
export function notaParaTexto(n: Nota): string {
  return n.letra + acidenteParaTexto(n.acidente);
}

export function acidenteParaTexto(a: number): string {
  return a > 0 ? '#'.repeat(a) : 'b'.repeat(-a);
}

export function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}
