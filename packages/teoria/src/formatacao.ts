/**
 * Como notas e graus aparecem na tela.
 *
 * Esta é a camada que permite trocar o nome das notas (Dó ou C) e, no futuro,
 * o idioma, sem mexer nas regras de harmonia.
 */

import type { Nota } from './notas';

/** Símbolos de acidente: unicode (F♯, B♭) pra tela, texto (F#, Bb) pra arquivos. */
export type Simbolos = 'unicode' | 'texto';

/** Sistema de nomes das notas. */
export type Notacao = 'letras' | 'solfejo' | 'alemao';

export interface OpcoesNota {
  readonly notacao?: Notacao;
  readonly simbolos?: Simbolos;
}

const SOLFEJO: Readonly<Record<Nota['letra'], string>> = {
  C: 'Dó',
  D: 'Ré',
  E: 'Mi',
  F: 'Fá',
  G: 'Sol',
  A: 'Lá',
  B: 'Si',
};

export function formatarAcidente(acidente: number, simbolos: Simbolos = 'unicode'): string {
  if (simbolos === 'texto') return acidente > 0 ? '#'.repeat(acidente) : 'b'.repeat(-acidente);
  switch (acidente) {
    case 2:
      return '𝄪';
    case 1:
      return '♯';
    case -1:
      return '♭';
    case -2:
      return '𝄫';
    default:
      return '';
  }
}

/**
 * Nome da nota pra exibir.
 * - letras: F♯, B♭
 * - solfejo: Fá♯, Si♭
 * - alemao: Fis, B (B♭), H (B natural), Es (E♭), As (A♭)
 */
export function formatarNota(n: Nota, opcoes: OpcoesNota = {}): string {
  const notacao = opcoes.notacao ?? 'letras';
  const simbolos = opcoes.simbolos ?? 'unicode';
  if (notacao === 'solfejo') return SOLFEJO[n.letra] + formatarAcidente(n.acidente, simbolos);
  if (notacao === 'alemao') return nomeAlemao(n);
  return n.letra + formatarAcidente(n.acidente, simbolos);
}

/** Os dois nomes juntos, pros níveis iniciais: "Dó (C)", "Fá♯ (F♯)". */
export function formatarNotaDupla(n: Nota, simbolos: Simbolos = 'unicode'): string {
  return `${formatarNota(n, { notacao: 'solfejo', simbolos })} (${formatarNota(n, { notacao: 'letras', simbolos })})`;
}

/** Grau pra exibir: "b7" → "♭7", "#5" → "♯5", "bb7" → "𝄫7". */
export function formatarGrau(rotulo: string, simbolos: Simbolos = 'unicode'): string {
  if (simbolos === 'texto') return rotulo;
  return rotulo.replace(/^bb/, '𝄫').replace(/^##/, '𝄪').replace(/^b/, '♭').replace(/^#/, '♯');
}

function nomeAlemao(n: Nota): string {
  const { letra, acidente } = n;
  if (letra === 'B') {
    if (acidente === 0) return 'H';
    if (acidente === -1) return 'B';
    if (acidente === -2) return 'Heses';
    return 'H' + 'is'.repeat(acidente);
  }
  if (acidente > 0) return letra + 'is'.repeat(acidente);
  if (acidente < 0) {
    // E e A são vogais: Es, As (não Ees, Aes); Eses, Ases nos dobrados.
    const vogal = letra === 'E' || letra === 'A';
    return letra + (vogal ? 's' : 'es') + 'es'.repeat(-acidente - 1);
  }
  return letra;
}
