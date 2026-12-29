import { describe, expect, it } from 'vitest';
import type { PrintedSign } from './accidentals';
import {
  FLAT_ORDER,
  SHARP_ORDER,
  SOUND_RANGE,
  type WrittenEvent,
  conventionalPlace,
  effectivePitches,
  isConventionalDrawing,
  isConventionalKey,
  keyAlteration,
  keyOfSymbols,
  keySignatureOf,
  keySymbols,
  minimalSign,
  writableAndPlayable,
  resolveBars,
  symbolName,
} from './key-signature';
import { type Letter, type Note, noteToText, parseNote } from './notes';
import { type Clef, midiOf, parsePitchedNote as p, staffPosition, toScientificPitch } from './staff';

const n = (text: string): Note => parseNote(text);
const keyText = (key: readonly Note[]) => key.map(noteToText).join(' ');
const G = keySignatureOf(n('G'));
const D = keySignatureOf(n('D'));
const F = keySignatureOf(n('F'));
const Bb = keySignatureOf(n('Bb'));

/**
 * Written events as the sheet's catalog writes them: "F4" no sign, "F4n" ♮, "F4#" ♯, "F4b" ♭, a
 * leading "~" a continuation tied from the note before, "r" a rest.
 */
const bar = (...events: string[]): WrittenEvent[] =>
  events.map((text) => {
    if (text === 'r') return { rest: true };
    const tied = text.startsWith('~');
    const body = tied ? text.slice(1) : text;
    const sign: PrintedSign = body.endsWith('#')
      ? 'sharp'
      : body.endsWith('b')
        ? 'flat'
        : body.endsWith('n')
          ? 'natural'
          : 'none';
    const place = sign === 'none' ? body : body.slice(0, -1);
    return {
      letter: place[0] as Letter,
      octave: Number(place.slice(1)),
      sign,
      ...(tied ? { tiedFromPrevious: true } : {}),
    };
  });
const sounds = (key: readonly Note[], ...bars: WrittenEvent[][]) =>
  resolveBars(bars, key).map((x) => (x ? toScientificPitch(x) : 'rest'));

describe('the key signatures of the five major scales, from the scale itself', () => {
  it('Dó none, Sol Fá♯, Ré Fá♯ Dó♯, Fá Si♭, Si♭ Si♭ Mi♭ (in the order they are written)', () => {
    expect(keyText(keySignatureOf(n('C')))).toBe('');
    expect(keyText(G)).toBe('F#');
    expect(keyText(D)).toBe('F# C#');
    expect(keyText(F)).toBe('Bb');
    expect(keyText(Bb)).toBe('Bb Eb');
  });
  it('the complementary ones follow the same orders (Lá, Mi♭), only as a reference', () => {
    expect(keyText(keySignatureOf(n('A')))).toBe('F# C# G#');
    expect(keyText(keySignatureOf(n('Eb')))).toBe('Bb Eb Ab');
  });
  it('the orders of the sharps and of the flats', () => {
    expect(SHARP_ORDER.join('')).toBe('FCGDAEB');
    expect(FLAT_ORDER.join('')).toBe('BEADGCF');
  });
  it('conventional keys are the first signs of one order, of one kind', () => {
    for (const key of [[], G, D, F, Bb]) expect(isConventionalKey(key)).toBe(true);
    expect(isConventionalKey([n('C#')])).toBe(false); // Dó♯ alone
    expect(isConventionalKey([n('C#'), n('F#')])).toBe(false); // inverted
    expect(isConventionalKey([n('Bb'), n('F#')])).toBe(false); // mixed
    expect(isConventionalKey([n('Eb'), n('Bb')])).toBe(false);
  });
});

describe('a key signature holds for a letter in every octave', () => {
  it('Fá under Sol maior is Fá♯ in any octave; the other letters are natural', () => {
    expect(keyAlteration(G, 'F')).toBe(1);
    expect(keyAlteration(G, 'C')).toBe(0);
    expect(keyAlteration(Bb, 'E')).toBe(-1);
    expect(keyAlteration([], 'F')).toBe(0);
    expect(sounds(G, bar('F3', 'F4', 'F5'))).toEqual(['F#3', 'F#4', 'F#5']);
  });
  it('the bar line does not clear the key signature (only the bar signs)', () => {
    expect(sounds(G, bar('F4', 'G4'), bar('F4', 'A4'))).toEqual(['F#4', 'G4', 'F#4', 'A4']);
  });
  it('an empty key signature changes nothing', () => {
    expect(sounds([], bar('F4', 'B4'))).toEqual(['F4', 'B4']);
  });
});

describe('where each sign is written (YAML posicoes_convencionais)', () => {
  const where = (name: string, clef: Clef) => {
    const place = conventionalPlace(n(name), clef);
    const position = staffPosition(place, clef);
    return `${toScientificPitch(place)} ${position.kind} ${position.number}${position.region === 'inside' ? '' : ` ${position.region}`}`;
  };
  it('treble clef', () => {
    expect(where('F#', 'treble')).toBe('F5 line 5');
    expect(where('C#', 'treble')).toBe('C5 space 3');
    expect(where('Bb', 'treble')).toBe('B4 line 3');
    expect(where('Eb', 'treble')).toBe('E5 space 4');
    // the third ones, a reference only: Sol♯ in the space above the staff, Lá♭ in the 2nd space
    expect(where('G#', 'treble')).toBe('G5 space 0 above');
    expect(where('Ab', 'treble')).toBe('A4 space 2');
  });
  it('bass clef', () => {
    expect(where('F#', 'bass')).toBe('F3 line 4');
    expect(where('C#', 'bass')).toBe('C3 space 2');
    expect(where('Bb', 'bass')).toBe('B2 line 2');
    expect(where('Eb', 'bass')).toBe('E3 space 3');
    expect(where('G#', 'bass')).toBe('G3 space 4');
    expect(where('Ab', 'bass')).toBe('A2 space 1');
  });
  it('the drawn signs give back their names on their own clef; the empty one has no sign', () => {
    for (const clef of ['treble', 'bass'] as const) {
      for (const key of [[], G, D, F, Bb]) {
        const drawn = keySymbols(key, clef);
        expect(drawn).toHaveLength(key.length);
        expect(keyText(keyOfSymbols(drawn, clef))).toBe(keyText(key));
        expect(isConventionalDrawing(drawn, clef)).toBe(true);
      }
    }
  });
  it('a drawing copied to the same places of the other clef is not the same key signature', () => {
    for (const key of [G, D, F, Bb]) {
      const copied = keySymbols(key, 'treble');
      expect(keyText(keyOfSymbols(copied, 'bass'))).not.toBe(keyText(key));
      expect(isConventionalDrawing(copied, 'bass')).toBe(false);
    }
  });
  it('a sign on another place of its letter, or in another order, is not conventional', () => {
    // Fá♯ on the 1st space of the treble clef (Fá4): the name is right, the place is not
    const low = { sign: 'sharp' as const, step: staffPosition(p('F4'), 'treble').step };
    expect(noteToText(symbolName(low, 'treble'))).toBe('F#');
    expect(isConventionalDrawing([low], 'treble')).toBe(false);
    expect(isConventionalDrawing([...keySymbols(D, 'treble')].reverse(), 'treble')).toBe(false);
  });
});

describe('the sounds of written bars under a key signature (sheet, "Estado local")', () => {
  it('the example of the phase: Sol maior, Fá♮, the same bar, another octave, the bar line, the tie', () => {
    // Fá4 with no sign sounds Fá♯4
    expect(sounds(G, bar('F4'))).toEqual(['F#4']);
    // Fá♮4 sounds Fá4; another Fá4 in the same bar stays natural; Fá5 stays Fá♯5
    expect(sounds(G, bar('F4n', 'F4', 'F5', 'G4'))).toEqual(['F4', 'F4', 'F#5', 'G4']);
    // after the bar line a new Fá4 is Fá♯4 again
    expect(sounds(G, bar('F4n', 'G4'), bar('F4', 'A4'))).toEqual(['F4', 'G4', 'F#4', 'A4']);
    // a continuation tied across the bar keeps the natural; the new attack after it reads the key
    expect(sounds(G, bar('F4n'), bar('~F4', 'F4'))).toEqual(['F4', 'F4', 'F#4']);
  });
  it('K01–K10 of the sheet', () => {
    expect(sounds(G, bar('F4'))).toEqual(['F#4']); // K01
    expect(sounds(G, bar('F4n'))).toEqual(['F4']); // K02
    expect(sounds(G, bar('F4b'))).toEqual(['Fb4']); // K03: absolute, never added
    expect(sounds(G, bar('F4n', 'F4'))).toEqual(['F4', 'F4']); // K04
    expect(sounds(G, bar('F4n', 'F5'))).toEqual(['F4', 'F#5']); // K05
    expect(sounds(G, bar('F4n'), bar('F4'))).toEqual(['F4', 'F#4']); // K06
    expect(sounds(G, bar('F4n'), bar('~F4'))).toEqual(['F4', 'F4']); // K07
    expect(sounds(G, bar('F4n'), bar('~F4', 'F4'))).toEqual(['F4', 'F4', 'F#4']); // K08
    expect(sounds(F, bar('B4n'))).toEqual(['B4']); // K09
    expect(sounds(F, bar('B4#'))).toEqual(['B#4']); // K10
  });
  it('K11–K14: a sign replaces the state; the extremes; the rest clears nothing', () => {
    // K11: Fá♯4 then an explicit Fá♭4 (sounds as Mi4, another spelling)
    const k11 = resolveBars([bar('F4#', 'F4b')], G);
    expect(k11.map((x) => (x ? toScientificPitch(x) : ''))).toEqual(['F#4', 'Fb4']);
    expect(midiOf(k11[1]!)).toBe(midiOf(p('E4')));
    // K14: Fá♮4, a rest, Fá4, Sol4 in 4/4 under Sol: both Fás natural
    expect(sounds(G, bar('F4n', 'r', 'F4', 'G4'))).toEqual(['F4', 'rest', 'F4', 'G4']);
  });
  it('substitution by ♯ or ♭ in the same bar holds until another sign or the bar line', () => {
    expect(sounds(G, bar('F4n', 'F4#', 'F4'), bar('F4'))).toEqual(['F4', 'F#4', 'F#4', 'F#4']);
    expect(sounds(Bb, bar('B4n', 'B4b', 'B4', 'E4n', 'E4'))).toEqual(['B4', 'Bb4', 'Bb4', 'E4', 'E4']);
    expect(sounds(D, bar('C5n', 'C5#', 'C5n', 'C5'))).toEqual(['C5', 'C#5', 'C5', 'C5']);
  });
  it('the catalog CT-K01–K13 and the transfers TR-A, TR-B, TR-C', () => {
    expect(sounds(F, bar('B3n', 'B3'))).toEqual(['B3', 'B3']); // CT-K02
    expect(sounds(G, bar('F4n', 'G4', 'F4', 'A4'))).toEqual(['F4', 'G4', 'F4', 'A4']); // CT-K03
    expect(sounds(G, bar('F4n', 'F4#', 'F4', 'G4'))).toEqual(['F4', 'F#4', 'F#4', 'G4']); // CT-K04
    expect(sounds(F, bar('B3n', 'B2'))).toEqual(['B3', 'Bb2']); // CT-K06
    expect(sounds(F, bar('B3n', 'B3'), bar('B3', 'A3'))).toEqual(['B3', 'B3', 'Bb3', 'A3']); // CT-K08
    expect(sounds(F, bar('B3n'), bar('~B3', 'B3'))).toEqual(['B3', 'B3', 'Bb3']); // CT-K10
    expect(sounds(G, bar('G4#', 'G4'), bar('G4', 'A4'))).toEqual(['G#4', 'G#4', 'G4', 'A4']); // CT-K11
    expect(sounds(G, bar('F4n'), bar('~F4', 'F4n'))).toEqual(['F4', 'F4', 'F4']); // CT-K12
    expect(sounds(G, bar('F3b'))).toEqual(['Fb3']); // CT-K13
    expect(sounds(D, bar('F4n', 'F4', 'F4#', 'C5'))).toEqual(['F4', 'F4', 'F#4', 'C#5']); // TR-A
    expect(sounds(Bb, bar('B3n', 'B2'), bar('B3', 'E3'))).toEqual(['B3', 'Bb2', 'Bb3', 'Eb3']); // TR-B
    expect(sounds(Bb, bar('E4', 'B4n'), bar('~B4', 'B4', 'E4'))).toEqual(['Eb4', 'B4', 'B4', 'Bb4', 'Eb4']); // TR-C
  });
  it('a tie joins only the same place and has no sign of its own; the T7 convention is the empty key', () => {
    expect(() => resolveBars([bar('F4n'), bar('~G4')], G)).toThrow();
    expect(() => resolveBars([bar('F4n'), bar('~F4n')], G)).toThrow();
    expect(() => resolveBars([bar('r', '~F4')], G)).toThrow();
    expect(effectivePitches([bar('F4#', 'F4') as never, bar('F4') as never]).map(toScientificPitch)).toEqual([
      'F#4',
      'F#4',
      'F4',
    ]);
  });
});

describe('the sign to write (minimal writing under a key signature)', () => {
  it('no sign when the key signature already gives it; ♮, ♯ or ♭ otherwise', () => {
    expect(minimalSign(p('F#4'), G)).toBe('none');
    expect(minimalSign(p('F4'), G)).toBe('natural');
    expect(minimalSign(p('Bb3'), F)).toBe('none');
    expect(minimalSign(p('B3'), F)).toBe('natural');
    expect(minimalSign(p('C#5'), G)).toBe('sharp');
    expect(minimalSign(p('Fb4'), G)).toBe('flat');
    // with a sign already in force at the place, the state wins over the key signature
    expect(minimalSign(p('F4'), G, 0)).toBe('none');
    expect(minimalSign(p('F#4'), G, 0)).toBe('sharp');
  });
});

describe('the ranges of T9 (treble Lá3–Dó6, bass Dó2–Mi4, sound 36–84)', () => {
  it('refuses the extremes that fall outside by their sound (K12) or their place', () => {
    expect(SOUND_RANGE).toEqual({ low: 36, high: 84 });
    expect(writableAndPlayable(p('Cb2'), 'bass')).toBe(false); // 35
    expect(writableAndPlayable(p('C#6'), 'treble')).toBe(false); // 85
    expect(writableAndPlayable(p('C2'), 'bass')).toBe(true);
    expect(writableAndPlayable(p('C6'), 'treble')).toBe(true);
    expect(writableAndPlayable(p('A3'), 'treble')).toBe(true);
    expect(writableAndPlayable(p('G3'), 'treble')).toBe(false);
    expect(writableAndPlayable(p('E4'), 'bass')).toBe(true);
    expect(writableAndPlayable(p('F4'), 'bass')).toBe(false);
  });
});
