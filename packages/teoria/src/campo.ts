/**
 * Campo harmônico: os acordes de cada grau de uma escala, em tríades ou tétrades.
 */

import { type Acorde, type TipoAcorde, identificarAcorde, montarAcorde } from './acordes';
import { type NotaDaEscala, type TipoEscala, montarEscala } from './escalas';
import { formatarGrau, type Simbolos } from './formatacao';
import { qualidadeDoGrau } from './intervalos';
import { sufixoCifra, type EstiloCifra } from './cifra';
import type { Nota } from './notas';

export interface GrauDoCampo {
  /** Posição na escala, de 1 a 7. */
  readonly posicao: number;
  /** Grau da tônica do acorde em relação à tônica do tom: "1", "b3", "5"... */
  readonly grauDaTonica: string;
  readonly acorde: Acorde;
}

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;

/**
 * Campo harmônico de um tom: empilha terças dentro da escala.
 * campoHarmonico(C, 'maior', 4) = C7M Dm7 Em7 F7M G7 Am7 Bm7(b5).
 */
export function campoHarmonico(tonica: Nota, escala: TipoEscala = 'maior', tamanho: 3 | 4 = 4): readonly GrauDoCampo[] {
  const notas: readonly NotaDaEscala[] = montarEscala(tonica, escala);
  return notas.map((base, i) => {
    const empilhadas = [2, 4, 6].slice(0, tamanho - 1).map((salto) => notas[(i + salto) % 7]!.nota);
    const tipo = identificarAcorde(base.nota, empilhadas);
    if (!tipo) throw new Error(`Acorde sem tipo conhecido no grau ${i + 1} de ${escala}`);
    return { posicao: i + 1, grauDaTonica: base.grau, acorde: montarAcorde(base.nota, tipo) };
  });
}

export interface OpcoesGrauRomano {
  readonly estilo?: EstiloCifra;
  readonly simbolos?: Simbolos;
}

/**
 * Grau em algarismo romano, como se escreve na análise: I7M, IIm7, V7, VIIm7(♭5), ♭III7M, VII°.
 * O acidente na frente compara com a escala maior: em Lá menor, o Dó é ♭III.
 */
export function grauRomano(g: GrauDoCampo, opcoes: OpcoesGrauRomano = {}): string {
  const romano = ROMANOS[g.posicao - 1] ?? '?';
  const q = qualidadeDoGrau(g.grauDaTonica);
  const prefixo = q === 'menor' || q === 'diminuto' ? formatarGrau('b', opcoes.simbolos) : q === 'aumentado' ? formatarGrau('#', opcoes.simbolos) : '';
  return prefixo + romano + sufixoCifra(g.acorde.tipo as TipoAcorde, opcoes);
}
