/**
 * Intervalos e graus.
 *
 * Um intervalo tem dois números: quantas letras ele anda (passos) e quantos
 * semitons ele tem. É isso que garante a grafia certa: de C, uma terça menor
 * anda 2 letras e 3 semitons, e por isso é E♭, nunca D♯.
 *
 * Os graus seguem a notação brasileira de cifra: "3" é terça maior, "b3" é
 * terça menor, "5" é quinta justa, "#5" é quinta aumentada, "b7" é sétima
 * menor, "7" é sétima maior, "bb7" é sétima diminuta.
 */

import {
  type Acidente,
  type Nota,
  LETRAS,
  indiceLetra,
  mod,
  semitonsDaLetra,
} from './notas';

export interface Intervalo {
  /** Quantas letras o intervalo anda: 0 = uníssono, 2 = terça, 4 = quinta... */
  readonly passos: number;
  /** Quantos semitons o intervalo tem. */
  readonly semitons: number;
}

/** Semitons do intervalo maior ou justo de cada número (1 a 13). */
const BASE: Record<number, number> = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12, 9: 14, 10: 16, 11: 17, 12: 19, 13: 21 };

/** Números cujo intervalo de referência é justo (os outros são maiores). */
const JUSTOS = new Set([1, 4, 5, 8, 11, 12]);

/** Converte um grau como "b3", "#5", "bb7", "9" ou "#11" num intervalo. */
export function grau(rotulo: string): Intervalo {
  const m = /^(bb|b|##|#)?(\d{1,2})$/.exec(rotulo.replace(/♭/g, 'b').replace(/♯/g, '#'));
  if (!m) throw new Error(`Grau inválido: "${rotulo}"`);
  const numero = Number(m[2]);
  const base = BASE[numero];
  if (base === undefined) throw new Error(`Grau inválido: "${rotulo}"`);
  const ajuste = { '': 0, b: -1, bb: -2, '#': 1, '##': 2 }[m[1] ?? ''] ?? 0;
  return { passos: numero - 1, semitons: base + ajuste };
}

/** Rótulo do grau de um intervalo, até a sétima: "b3", "5", "#5", "b7"... */
export function rotuloDoIntervalo(i: Intervalo): string {
  const passos = mod(i.passos, 7);
  const numero = passos + 1;
  const base = BASE[numero] ?? 0;
  let diff = mod(i.semitons, 12) - base;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;
  return (diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff)) + numero;
}

/** A nota que fica a um intervalo acima da nota dada, com a grafia certa. */
export function transpor(n: Nota, i: Intervalo): Nota {
  const letra = LETRAS[mod(indiceLetra(n.letra) + i.passos, 7)]!;
  const alvo = semitonsDaLetra(n.letra) + n.acidente + i.semitons;
  let acidente = mod(alvo - semitonsDaLetra(letra), 12);
  if (acidente > 6) acidente -= 12;
  if (acidente < -2 || acidente > 2) {
    throw new Error(`Grafia impossível: ${n.letra}${n.acidente} + ${i.passos}/${i.semitons}`);
  }
  return { letra, acidente: acidente as Acidente };
}

/** Intervalo de uma nota até outra, sempre subindo, dentro de uma oitava. */
export function intervaloEntre(de: Nota, ate: Nota): Intervalo {
  const passos = mod(indiceLetra(ate.letra) - indiceLetra(de.letra), 7);
  const semitons = mod(
    semitonsDaLetra(ate.letra) + ate.acidente - (semitonsDaLetra(de.letra) + de.acidente),
    12,
  );
  return { passos, semitons };
}

/** Grau de uma nota em relação a outra: grauEntre(C, Eb) === "b3". */
export function grauEntre(de: Nota, ate: Nota): string {
  return rotuloDoIntervalo(intervaloEntre(de, ate));
}

export type Qualidade = 'justo' | 'maior' | 'menor' | 'aumentado' | 'diminuto';

/**
 * Qualidade de um grau, pra nomear o intervalo ("terça menor", "quinta justa").
 * Os nomes por extenso ficam nos arquivos de tradução; aqui só a classificação.
 */
export function qualidadeDoGrau(rotulo: string): Qualidade {
  const m = /^(bb|b|##|#)?(\d{1,2})$/.exec(rotulo);
  if (!m) throw new Error(`Grau inválido: "${rotulo}"`);
  const acid = m[1] ?? '';
  const numero = Number(m[2]);
  const justo = JUSTOS.has(numero);
  if (acid === '') return justo ? 'justo' : 'maior';
  if (acid === 'b') return justo ? 'diminuto' : 'menor';
  if (acid === 'bb') return 'diminuto';
  return 'aumentado';
}
