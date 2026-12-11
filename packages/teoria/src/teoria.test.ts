import { describe, expect, it } from 'vitest';
import {
  TONICAS_COMUNS,
  TRIADES,
  type TipoAcorde,
  armadura,
  campoHarmonico,
  contemNota,
  formatarCifra,
  formatarGrau,
  formatarNota,
  formatarNotaDupla,
  grauEntre,
  grauRomano,
  montarAcorde,
  montarEscala,
  notaParaTexto,
  parseCifra,
  parseNota,
  percorrerCiclo,
  qualidadeDoGrau,
  saoEnarmonicas,
  mesmaNota,
  temGrafiaUsual,
  tonsAte,
} from './index';

const n = parseNota;
const notasDe = (tonica: string, tipo: TipoAcorde) =>
  montarAcorde(n(tonica), tipo).notas.map((x) => notaParaTexto(x.nota)).join(' ');
const escala = (tonica: string, tipo: Parameters<typeof montarEscala>[1]) =>
  montarEscala(n(tonica), tipo).map((x) => notaParaTexto(x.nota)).join(' ');

describe('notas', () => {
  it('lê notas em texto e em unicode', () => {
    expect(n('F#')).toEqual({ letra: 'F', acidente: 1 });
    expect(n('B♭')).toEqual({ letra: 'B', acidente: -1 });
    expect(n('Ebb')).toEqual({ letra: 'E', acidente: -2 });
  });

  it('A♯ e B♭ soam igual, mas não são a mesma nota', () => {
    expect(mesmaNota(n('A#'), n('Bb'))).toBe(false);
    expect(saoEnarmonicas(n('A#'), n('Bb'))).toBe(true);
  });

  it('recusa notas inválidas', () => {
    expect(() => n('H')).toThrow();
    expect(() => n('C###')).toThrow();
  });
});

describe('intervalos e graus', () => {
  it('terça menor de C é E♭, não D♯', () => {
    expect(grauEntre(n('C'), n('Eb'))).toBe('b3');
    expect(grauEntre(n('C'), n('D#'))).toBe('#2');
  });

  it('o ♭7 de F♯7 é E', () => {
    expect(grauEntre(n('F#'), n('E'))).toBe('b7');
  });

  it('quinta justa, diminuta e aumentada', () => {
    expect(grauEntre(n('B'), n('F'))).toBe('b5');
    expect(grauEntre(n('C'), n('G#'))).toBe('#5');
    expect(grauEntre(n('Bb'), n('F'))).toBe('5');
  });

  it('classifica a qualidade dos graus', () => {
    expect(qualidadeDoGrau('5')).toBe('justo');
    expect(qualidadeDoGrau('b3')).toBe('menor');
    expect(qualidadeDoGrau('b5')).toBe('diminuto');
    expect(qualidadeDoGrau('bb7')).toBe('diminuto');
    expect(qualidadeDoGrau('#5')).toBe('aumentado');
  });
});

describe('acordes', () => {
  it('monta tríades com a grafia certa', () => {
    expect(notasDe('Eb', 'maior')).toBe('Eb G Bb');
    expect(notasDe('D', 'aum')).toBe('D F# A#');
    expect(notasDe('B', 'dim')).toBe('B D F');
    expect(notasDe('C#', 'menor')).toBe('C# E G#');
  });

  it('monta tétrades com a grafia certa', () => {
    expect(notasDe('F#', '7')).toBe('F# A# C# E');
    expect(notasDe('C', '7M')).toBe('C E G B');
    expect(notasDe('F#', 'm7b5')).toBe('F# A C E');
    expect(notasDe('C', 'dim7')).toBe('C Eb Gb Bbb');
    expect(notasDe('Gb', '7')).toBe('Gb Bb Db Fb');
    expect(notasDe('C', '6')).toBe('C E G A');
  });

  it('o E♭ maior tem B♭ como quinta, e não A♯', () => {
    const eb = montarAcorde(n('Eb'), 'maior');
    expect(contemNota(eb, n('Bb'))?.grau).toBe('5');
    expect(contemNota(eb, n('A#'))).toBeUndefined();
  });

  it('reconhece grafias usuais e estranhas', () => {
    expect(temGrafiaUsual(montarAcorde(n('Db'), '7'))).toBe(true); // C♭ como ♭7
    expect(temGrafiaUsual(montarAcorde(n('F#'), '7M'))).toBe(true); // E♯ como 7
    expect(temGrafiaUsual(montarAcorde(n('C'), 'dim7'))).toBe(true); // B𝄫 como 𝄫7
    expect(temGrafiaUsual(montarAcorde(n('Db'), 'menor'))).toBe(false); // pediria F♭
    expect(temGrafiaUsual(montarAcorde(n('C#'), 'maior'))).toBe(false); // pediria E♯ como terça
    expect(temGrafiaUsual(montarAcorde(n('Eb'), 'dim7'))).toBe(false); // pediria B𝄫 como ♭5
  });

  it('mantém o mesmo sorteio do protótipo Acordei', () => {
    const conta = (tipos: readonly TipoAcorde[]) =>
      TONICAS_COMUNS.flatMap((t) => tipos.map((tipo) => montarAcorde(n(t), tipo))).filter(temGrafiaUsual).length;
    expect(conta(['maior', 'menor'])).toBe(25);
    expect(conta(TRIADES)).toBe(45);
    expect(conta(['7M', '7', 'm7', 'm7b5'])).toBe(49);
    expect(conta(['7M', '7', 'm7', 'm7b5', '6', 'm6', 'dim7'])).toBe(84);
  });
});

describe('cifra', () => {
  it('escreve no estilo brasileiro e no americano', () => {
    const a = montarAcorde(n('F#'), 'm7b5');
    expect(formatarCifra(a)).toBe('F♯m7(♭5)');
    expect(formatarCifra(a, { simbolos: 'texto' })).toBe('F#m7(b5)');
    expect(formatarCifra(a, { estilo: 'us', simbolos: 'texto' })).toBe('F#m7b5');
    expect(formatarCifra(montarAcorde(n('Bb'), '7M'), { estilo: 'us' })).toBe('B♭maj7');
    expect(formatarCifra(montarAcorde(n('Bb'), '7M'))).toBe('B♭7M');
  });

  it('lê cifras em vários estilos', () => {
    expect(parseCifra('F#m7(b5)').tipo).toBe('m7b5');
    expect(parseCifra('F♯m7♭5').tipo).toBe('m7b5');
    expect(parseCifra('Gø').tipo).toBe('m7b5');
    expect(parseCifra('Cmaj7').tipo).toBe('7M');
    expect(parseCifra('Bb7M').tipo).toBe('7M');
    expect(parseCifra('C°7').tipo).toBe('dim7');
    expect(parseCifra('G7(4)').tipo).toBe('7sus4');
    expect(parseCifra('A').tipo).toBe('maior');
    expect(notaParaTexto(parseCifra('Ebm7').tonica)).toBe('Eb');
  });

  it('recusa cifras desconhecidas', () => {
    expect(() => parseCifra('Cxyz')).toThrow();
  });
});

describe('escalas', () => {
  it('monta escalas maiores com a grafia certa', () => {
    expect(escala('Eb', 'maior')).toBe('Eb F G Ab Bb C D');
    expect(escala('F#', 'maior')).toBe('F# G# A# B C# D# E#');
  });

  it('monta as escalas menores', () => {
    expect(escala('A', 'menorNatural')).toBe('A B C D E F G');
    expect(escala('A', 'menorHarmonica')).toBe('A B C D E F G#');
    expect(escala('A', 'menorMelodica')).toBe('A B C D E F# G#');
  });

  it('monta modos', () => {
    expect(escala('D', 'dorico')).toBe('D E F G A B C');
    expect(escala('F', 'lidio')).toBe('F G A B C D E');
  });
});

describe('campo harmônico', () => {
  const cifras = (tonica: string, tipo: Parameters<typeof campoHarmonico>[1], tamanho: 3 | 4) =>
    campoHarmonico(n(tonica), tipo, tamanho).map((g) => formatarCifra(g.acorde, { simbolos: 'texto' })).join(' ');
  const romanos = (tonica: string, tipo: Parameters<typeof campoHarmonico>[1], tamanho: 3 | 4) =>
    campoHarmonico(n(tonica), tipo, tamanho).map((g) => grauRomano(g, { simbolos: 'texto' })).join(' ');

  it('campo de Dó maior em tétrades', () => {
    expect(cifras('C', 'maior', 4)).toBe('C7M Dm7 Em7 F7M G7 Am7 Bm7(b5)');
    expect(romanos('C', 'maior', 4)).toBe('I7M IIm7 IIIm7 IV7M V7 VIm7 VIIm7(b5)');
  });

  it('campo de Mi♭ maior em tríades', () => {
    expect(cifras('Eb', 'maior', 3)).toBe('Eb Fm Gm Ab Bb Cm D°');
    expect(romanos('Eb', 'maior', 3)).toBe('I IIm IIIm IV V VIm VII°');
  });

  it('campo de Lá menor harmônico em tétrades', () => {
    expect(cifras('A', 'menorHarmonica', 4)).toBe('Am(7M) Bm7(b5) C7M(#5) Dm7 E7 F7M G#°7');
    expect(romanos('A', 'menorHarmonica', 4)).toBe('Im(7M) IIm7(b5) bIII7M(#5) IVm7 V7 bVI7M VII°7');
  });

  it('campo de Lá menor natural usa ♭III, ♭VI e ♭VII', () => {
    expect(romanos('A', 'menorNatural', 4)).toBe('Im7 IIm7(b5) bIII7M IVm7 Vm7 bVI7M bVII7');
  });
});

describe('ciclo das quintas', () => {
  it('percorre quintas e quartas', () => {
    expect(percorrerCiclo(n('C'), 7).map(notaParaTexto).join(' ')).toBe('C G D A E B F#');
    expect(percorrerCiclo(n('C'), 7, 'quartas').map(notaParaTexto).join(' ')).toBe('C F Bb Eb Ab Db Gb');
  });

  it('armaduras na ordem certa', () => {
    expect(armadura(3).map(notaParaTexto).join(' ')).toBe('F# C# G#');
    expect(armadura(-2).map(notaParaTexto).join(' ')).toBe('Bb Eb');
  });

  it('tons liberados por número de acidentes', () => {
    expect(tonsAte(2).map((t) => notaParaTexto(t.tonica)).join(' ')).toBe('Bb F C G D');
  });
});

describe('formatação e nomes das notas', () => {
  it('letras, solfejo e alemão', () => {
    expect(formatarNota(n('F#'))).toBe('F♯');
    expect(formatarNota(n('F#'), { notacao: 'solfejo' })).toBe('Fá♯');
    expect(formatarNota(n('C'), { notacao: 'solfejo' })).toBe('Dó');
    expect(formatarNota(n('B'), { notacao: 'alemao' })).toBe('H');
    expect(formatarNota(n('Bb'), { notacao: 'alemao' })).toBe('B');
    expect(formatarNota(n('F#'), { notacao: 'alemao' })).toBe('Fis');
    expect(formatarNota(n('Eb'), { notacao: 'alemao' })).toBe('Es');
    expect(formatarNota(n('Ab'), { notacao: 'alemao' })).toBe('As');
    expect(formatarNota(n('Db'), { notacao: 'alemao' })).toBe('Des');
  });

  it('os dois nomes juntos pros níveis iniciais', () => {
    expect(formatarNotaDupla(n('C'))).toBe('Dó (C)');
    expect(formatarNotaDupla(n('Bb'))).toBe('Si♭ (B♭)');
  });

  it('graus com símbolos', () => {
    expect(formatarGrau('b7')).toBe('♭7');
    expect(formatarGrau('#5')).toBe('♯5');
    expect(formatarGrau('bb7')).toBe('𝄫7');
  });
});
