/**
 * Cifra: como o acorde é escrito.
 *
 * A cifra sempre usa letras (Cm7, F#7M), como nos songbooks. O que muda é o
 * estilo dos sufixos: no Brasil se escreve 7M e m7(b5); nos Estados Unidos,
 * maj7 e m7b5. O estilo vem das configurações do usuário.
 */

import { type Acorde, type TipoAcorde, TIPOS, montarAcorde } from './acordes';
import { type Nota, normalizarAcidentes, parseNota } from './notas';
import { formatarAcidente, type Simbolos } from './formatacao';

export type EstiloCifra = 'br' | 'us';

const SUFIXOS: Readonly<Record<EstiloCifra, Record<TipoAcorde, string>>> = {
  br: {
    maior: '',
    menor: 'm',
    dim: '°',
    aum: '+',
    '7M': '7M',
    '7': '7',
    m7: 'm7',
    m7b5: 'm7(b5)',
    '6': '6',
    m6: 'm6',
    dim7: '°7',
    m7M: 'm(7M)',
    '7M#5': '7M(#5)',
    '7sus4': '7(4)',
  },
  us: {
    maior: '',
    menor: 'm',
    dim: 'dim',
    aum: 'aug',
    '7M': 'maj7',
    '7': '7',
    m7: 'm7',
    m7b5: 'm7b5',
    '6': '6',
    m6: 'm6',
    dim7: 'dim7',
    m7M: 'm(maj7)',
    '7M#5': 'maj7(#5)',
    '7sus4': '7sus4',
  },
};

/** Outras grafias aceitas na leitura de cifras. */
const APELIDOS: Readonly<Record<string, TipoAcorde>> = {
  M: 'maior',
  min: 'menor',
  '-': 'menor',
  'º': 'dim',
  o: 'dim',
  '#5': 'aum',
  '(#5)': 'aum',
  Δ: '7M',
  maj7: '7M',
  M7: '7M',
  ø: 'm7b5',
  'ø7': 'm7b5',
  'm7(b5)': 'm7b5',
  m7b5: 'm7b5',
  'º7': 'dim7',
  o7: 'dim7',
  'm7M': 'm7M',
  'm(7M)': 'm7M',
  'm(maj7)': 'm7M',
  '7sus4': '7sus4',
  '7(4)': '7sus4',
  '7(sus4)': '7sus4',
  '74': '7sus4',
};

export interface OpcoesCifra {
  readonly estilo?: EstiloCifra;
  readonly simbolos?: Simbolos;
}

/** Sufixo do tipo de acorde no estilo pedido: sufixoCifra('m7b5') = 'm7(b5)'. */
export function sufixoCifra(tipo: TipoAcorde, opcoes: OpcoesCifra = {}): string {
  const s = SUFIXOS[opcoes.estilo ?? 'br'][tipo];
  return (opcoes.simbolos ?? 'unicode') === 'unicode' ? s.replace(/b/g, '♭').replace(/#/g, '♯') : s;
}

/** Cifra completa: formatarCifra(F#m7(b5)) = 'F♯m7(♭5)'. A tônica fica sempre em letras. */
export function formatarCifra(acorde: Pick<Acorde, 'tonica' | 'tipo'>, opcoes: OpcoesCifra = {}): string {
  const simbolos = opcoes.simbolos ?? 'unicode';
  return acorde.tonica.letra + formatarAcidente(acorde.tonica.acidente, simbolos) + sufixoCifra(acorde.tipo, opcoes);
}

/** Lê uma cifra em qualquer estilo: "F#m7(b5)", "F♯m7b5", "Gø", "Cmaj7", "Bb7M". */
export function parseCifra(texto: string): Acorde {
  const limpo = normalizarAcidentes(texto.trim()).replace(/\s+/g, '');
  const m = /^([A-G](?:##|#|bb|b)?)(.*)$/.exec(limpo);
  if (!m) throw new Error(`Cifra inválida: "${texto}"`);
  const tonica: Nota = parseNota(m[1]!);
  const resto = m[2] ?? '';
  const tipo = tipoDoSufixo(resto);
  if (!tipo) throw new Error(`Tipo de acorde desconhecido: "${texto}"`);
  return montarAcorde(tonica, tipo);
}

function tipoDoSufixo(sufixo: string): TipoAcorde | null {
  for (const estilo of ['br', 'us'] as const) {
    for (const tipo of Object.keys(TIPOS) as TipoAcorde[]) {
      if (SUFIXOS[estilo][tipo] === sufixo) return tipo;
    }
  }
  return APELIDOS[sufixo] ?? null;
}
