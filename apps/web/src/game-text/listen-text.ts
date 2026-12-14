import type { ListenOption, ListenQuestion, TextAnswer } from '@clube/games';
import { type Letter, type PitchedNote, diatonicIndex, staffPosition } from '@clube/theory';
import type { TFunction } from 'i18next';
import { keyName, letterName } from './keyboard-text';
import { staffNoteName } from './staff-game-text';
import { positionText } from './staff-text';

type Shape = 'up' | 'down' | 'upDown' | 'downUp';
type PublicListen = Omit<ListenQuestion, 'correctIndex'>;

/** The shape of a line drawing: up, down, up and down, down and up. */
export function contourShape(heights: readonly number[]): Shape {
  const first = heights[1]! > heights[0]! ? 'up' : 'down';
  const last = heights.at(-1)! > heights.at(-2)! ? 'up' : 'down';
  if (first === last) return first;
  return first === 'up' ? 'upDown' : 'downUp';
}

/** The shape of the notes on a staff. */
const staffShape = (notes: readonly PitchedNote[]) => contourShape(notes.map(diatonicIndex));

/** Direction of a melody by its keys. */
export function melodyShape(keys: readonly number[]): Shape {
  return contourShape(keys);
}

/** i18n with keys built at run time (the typed `t` only takes literal keys). */
type Translate = (key: string, values?: Record<string, unknown>) => string;

const names = (letters: readonly Letter[]) => letters.map(letterName).join(', ');

/** The words of an option (also what screen readers say for a figure or a drawing). */
export function optionLabel(t: TFunction, option: ListenOption): string {
  const tr = t as unknown as Translate;
  switch (option.kind) {
    case 'text':
      return tr(`listen.answers.${option.value}`);
    case 'instrument':
      return tr(`listen.instruments.${option.value}`);
    case 'contour':
      return tr('listen.contourLabel', { shape: tr(`listen.contour.${contourShape(option.value)}`) });
    case 'names':
      return names(option.value);
    // what the drawing shows, never the name of the note
    case 'staff':
      return option.value.length === 1
        ? tr('listen.staffPlace', { position: positionText(t, staffPosition(option.value[0]!)) })
        : tr('listen.staffGoes', { shape: tr(`listen.contour.${staffShape(option.value)}`) });
  }
}

/** The question and its help line. */
export function listenQuestionText(t: TFunction, q: PublicListen): { title: string; hint?: string } {
  const tr = t as unknown as Translate;
  const title = tr(`listen.questions.${q.prompt}`);
  if (q.prompt === 'staffNote') return { title, hint: tr('listen.reference') };
  return q.startLetter ? { title, hint: tr('listen.startsOn', { note: letterName(q.startLetter) }) } : { title };
}

const soundNumber = (option: ListenOption) => Number(String(option.value).replace('sound', ''));

/**
 * Title and line of the feedback, from the sheets: "Isso! O Som 2 é mais agudo: mais fino." /
 * "Era o Som 1." "Ouça de novo: ele é mais fino."
 */
export function listenFeedback(
  t: TFunction,
  q: PublicListen,
  right: ListenOption,
  chosen: ListenOption,
  correct: boolean,
): { title: string; line: string } {
  const tr = t as unknown as Translate;
  const yes = tr('listen.feedback.correct');
  const f = (key: string, values: Record<string, unknown> = {}) => tr(`listen.feedback.${key}`, values);
  const value = right.value as TextAnswer;
  switch (q.prompt) {
    case 'singable': {
      const line = f(value === 'yes' ? 'singableYes' : 'singableNo');
      return correct ? { title: yes, line } : { title: f(value === 'yes' ? 'wasMusical' : 'wasNoise'), line };
    }
    case 'higher':
    case 'highest':
    case 'lower': {
      const number = soundNumber(right);
      const high = q.prompt !== 'lower';
      return correct
        ? { title: yes, line: f(high ? 'higherLine' : 'lowerLine', { number }) }
        : { title: f('wasSound', { number }), line: f(high ? 'higherAgain' : 'lowerAgain') };
    }
    case 'region': {
      const region = tr(`listen.answers.${value}`).toLowerCase();
      const line = f(`regionLines.${value}`);
      return { title: correct ? `${yes} ${f('regionIs', { region })}` : f('regionWas', { region }), line };
    }
    case 'direction': {
      const line = f(`directionLines.${value}`);
      return correct ? { title: yes, line } : { title: tr(`listen.answers.${value}`) + '.', line };
    }
    case 'contour': {
      const shape = tr(`listen.contour.${contourShape(right.value as number[])}`);
      return correct
        ? { title: yes, line: f('contourIs', { shape }) }
        : { title: f('contourWas', { shape }), line: f('contourAgain') };
    }
    case 'longer':
    case 'longest': {
      const number = soundNumber(right);
      return correct
        ? { title: yes, line: f('longerLine', { number }) }
        : { title: f('wasSound', { number }), line: f('longerAgain') };
    }
    case 'louder': {
      const number = soundNumber(right);
      return correct
        ? { title: yes, line: f('louderLine', { number }) }
        : { title: f('wasSound', { number }), line: f('louderAgain') };
    }
    case 'dynamicsChange': {
      const line = f(`dynamicsLines.${value}`);
      return correct ? { title: yes, line } : { title: tr(`listen.answers.${value}`) + '.', line };
    }
    case 'instrument': {
      const name = (v: unknown) => tr(`listen.instruments.${String(v)}`);
      const clue = (v: unknown) => f('clue', { instrument: name(v), clue: tr(`listen.clues.${String(v)}`) });
      if (correct)
        return { title: `${yes} ${f('instrumentIs', { instrument: name(right.value) })}`, line: clue(right.value) };
      return {
        title: f('instrumentWas', { instrument: name(right.value) }),
        line: `${clue(right.value)} ${clue(chosen.value)}`,
      };
    }
    case 'whatChanged': {
      const title = f('changedOnly', { what: f(`changedWhat.${value}`) });
      return { title: correct ? `${yes} ${title}` : title, line: f(`keptLines.${value}`) };
    }
    case 'staffMelody': {
      const shape = staffShape(right.value as readonly PitchedNote[]);
      return correct
        ? { title: yes, line: f(shape === 'up' ? 'staffMelodyUp' : 'staffMelodyDown') }
        : { title: f('staffMelodyWas', { shape: tr(`listen.contour.${shape}`) }), line: f('staffMelodyAgain') };
    }
    case 'staffNote': {
      const note = (right.value as readonly PitchedNote[])[0]!;
      const name = staffNoteName(t, note);
      return correct
        ? {
            title: tr('staff.names.right', { note: name }),
            line: tr('staff.names.sits', { note: name, position: positionText(t, staffPosition(note)) }),
          }
        : { title: tr('staff.names.wrong', { note: name }), line: f('staffNoteAgain') };
    }
    case 'melodyDirection':
    case 'whichMelody': {
      const keys = q.melodyKeys ?? [];
      const direction = f(`directions.${melodyShape(keys)}`);
      if (correct) return { title: yes, line: f('melodyLine', { names: keys.map(keyName).join(', '), direction }) };
      return { title: f('melodyWas', { direction }), line: f('melodyAgain') };
    }
  }
}
