import { type Note, parseNote } from '@clube/theory';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { degreeText } from '../lab/degree-text';
import { arrivalFrom, findInterval, hintOf } from '../lab/intervals-state';
import { CLEAN_SCALES, askScale } from '../lab/scales-state';
import {
  intervalHint,
  labIntervalName,
  labNoteName,
  labScaleName,
  lessUsualText,
  scaleHint,
  shortIntervalName,
  spokenNoteName,
} from './lab-text';

const t = i18n.t;
type Quality = Parameters<typeof findInterval>[0]['quality'];

describe('the words of the Laboratório', () => {
  it('a double sharp is ×, and is read in words', () => {
    const fa: Note = { letter: 'F', accidental: 2 };
    const si: Note = { letter: 'B', accidental: -2 };
    expect([fa, si, parseNote('C#')].map(labNoteName)).toEqual(['Fá×', 'Si♭♭', 'Dó♯']);
    expect([fa, si, parseNote('C#')].map((n) => spokenNoteName(t, n))).toEqual([
      'Fá dobrado sustenido',
      'Si dobrado bemol',
      'Dó♯',
    ]);
  });

  it('a degree: Roman under the staff, a number on the key, never a sign', () => {
    const places = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(places.map((d) => degreeText(d, 'staff')).join(' ')).toBe('I II III IV V VI VII VIII');
    expect(places.map((d) => degreeText(d, 'key')).join(' ')).toBe('1 2 3 4 5 6 7 8');
  });

  it('a scale: its name, and what it is', () => {
    expect(labScaleName(t, { tonic: parseNote('Eb'), type: 'harmonicMinor' })).toBe('Mi♭ menor harmônica');
    expect(scaleHint(t, { tonic: parseNote('D'), type: 'dorian' })).toBe(
      'É a menor natural com a 6ª maior: Si, no contorno laranja. Usa as mesmas notas de Dó maior, começando no Ré.',
    );
    expect(scaleHint(t, { tonic: parseNote('B'), type: 'locrian' })).toContain('Dó e Fá, no contorno laranja');
    expect(scaleHint(t, { tonic: parseNote('C'), type: 'ionian' })).toBe(
      'É a própria escala de Dó maior, com outro nome.',
    );
  });

  it('why a scale is less usual', () => {
    const why = (tonic: string, type: 'major' | 'melodicMinor' | 'naturalMinor') => {
      const { aside } = askScale(CLEAN_SCALES, { tonic: parseNote(tonic), type }, 'sign');
      if (aside?.kind !== 'lessUsual') throw new Error('usual');
      return lessUsualText(t, aside);
    };
    expect(why('D#', 'major')).toBe(
      'Ré♯ maior teria 2 dobrados sustenidos: Fá× e Dó×. É uma grafia menos usual. Na prática, usamos Mi♭ maior, que tem as mesmas teclas.',
    );
    // going up it has no double sign, going down it has one
    expect(why('Db', 'melodicMinor')).toBe(
      'Ré♭ menor melódica teria um dobrado bemol: Si♭♭. É uma grafia menos usual. Na prática, usamos Dó♯ menor melódica, que tem as mesmas teclas.',
    );
  });

  it('an interval: its names, and what it is', () => {
    const say = (number: number, quality: Quality, from = 'C') => {
      const interval = findInterval({ number, quality });
      const start = parseNote(from);
      const hint = intervalHint(t, hintOf(interval), number, start, arrivalFrom(start, interval)!.note);
      return [labIntervalName(t, interval), shortIntervalName(t, interval), hint];
    };
    expect(say(3, 'major')).toEqual(['3ª maior', '3M', 'Conte os nomes, de Dó até Mi: são 3. Por isso é uma 3ª.']);
    expect(say(1, 'perfect')).toEqual(['Uníssono justo', '1J', 'É a mesma nota, na mesma altura.']);
    expect(say(1, 'augmented')[2]).toBe(
      'Tem um semitom a mais que o justo. Soa como a 2ª menor, mas de Dó até Dó♯ contamos 1 nome.',
    );
    expect(say(2, 'diminished')[2]).toBe(
      'Tem um semitom a menos que a menor. Soa como o uníssono, mas de Dó até Ré♭♭ contamos 2 nomes.',
    );
    expect(say(5, 'augmented')[2]).toBe(
      'Tem um semitom a mais que a justa. Soa como a 6ª menor, mas de Dó até Sol♯ contamos 5 nomes.',
    );
    expect(say(10, 'minor')[2]).toBe('É a 3ª menor uma oitava acima.');
  });
});
