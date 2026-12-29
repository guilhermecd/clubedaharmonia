import { type ListenOption, type ListenQuestion, type TextAnswer, optionKey } from '@clube/games';
import { clefName } from './clef-text';
import { type Letter, type PitchedNote, diatonicIndex, staffPosition } from '@clube/theory';
import type { TFunction } from 'i18next';
import { keyName, letterName } from './keyboard-text';
import { staffNoteWithPlace } from './staff-game-text';
import { isT6Listen, t6ListenLine, t6ListenText, t6OptionLabel } from './meter-text';
import { isT7Listen, leapLabel, t7ListenLine, t7ListenText } from './pitch-text';
import { heardKeysLabel, heardStepsLabel, isT8Listen, t8ListenLine } from './scale-text';
import { isT9Listen, keyStaffLabel, keyWords, t9ListenText } from './keysig-text';
import { isT10Listen, t10ListenLine, t10ListenOption, t10ListenText } from './interval-text';
import { isT5Listen, t5ListenLine, t5ListenTitle, t5OptionLabel } from './rhythm-text';
import { positionText } from './staff-text';
import { barsLabel, movesOf, pathFeedback, t1Feedback, withReview } from './t1-text';
import { substageTitle } from './trail-text';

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

/** i18n with keys built at run time (the typed `t` only takes literal keys). */
type Translate = (key: string, values?: Record<string, unknown>) => string;

const names = (letters: readonly Letter[]) => letters.map(letterName).join(', ');
/** "Dó, Ré, Mi": the notes by name. */
const noteNames = (notes: readonly PitchedNote[]) => names(notes.map((n) => n.note.letter));
/** The number of an option on the screen ("Opção 2"). */
const optionNumber = (q: PublicListen, option: ListenOption) =>
  q.options.findIndex((o) => optionKey(o) === optionKey(option)) + 1;

/** T3 v2.0: what a staff of the answers shows, place by place ("1ª linha, 1º espaço, 2ª linha"), never the names. */
export function staffPlacesLabel(t: TFunction, notes: readonly PitchedNote[]): string {
  const places = notes.map((n) => positionText(t, staffPosition(n))).join(', ');
  return (t as unknown as Translate)(notes.length === 1 ? 'listen.staffPlace' : 'listen.staffPlaces', {
    position: places,
  });
}

/** The words of an option (also what screen readers say for a figure or a drawing). */
export function optionLabel(t: TFunction, option: ListenOption): string {
  const tr = t as unknown as Translate;
  switch (option.kind) {
    case 'text':
    case 'arrow':
      return tr(`listen.answers.${option.value}`);
    case 'instrument':
      return tr(`listen.instruments.${option.value}`);
    case 'contour':
      return tr('listen.contourLabel', { shape: tr(`listen.contour.${contourShape(option.value)}`) });
    case 'bars':
      return barsLabel(t, option.value);
    case 'names':
      return names(option.value);
    // T2 v2.0 (A5): the number under the key, never its name (`keyOptionLabel`)
    case 'key':
      return '';
    // what the drawing shows, never the name of the note
    case 'staff': {
      if (option.value.length === 1) {
        return tr('listen.staffPlace', { position: positionText(t, staffPosition(option.value[0]!)) });
      }
      const shape = tr(`listen.contour.${staffShape(option.value)}`);
      // T4.8: the staves may be on either clef
      return option.clefSign
        ? tr('listen.staffGoesOn', { clef: clefName(t, option.clefSign), shape })
        : tr('listen.staffGoes', { shape });
    }
    // T5: a length, a figure or a line (its number is added where the options are listed)
    case 'beats':
    case 'figure':
    case 'rhythm':
      return t5OptionLabel(t, option);
    // T6: a number, a time signature, marks of the pulse or a written bar
    case 'number':
    case 'meter':
    case 'pulses':
    case 'score':
      return t6OptionLabel(t, option, 0);
    // T7: a short or a long way up, drawn
    case 'leap':
      return leapLabel(t, option);
    // T8: a diagram of steps, a keyboard with keys lit (what it shows, never a name)
    case 'steps':
      return heardStepsLabel(t, option.value);
    case 'keys':
      return heardKeysLabel(t, option.value.lit);
    // T9: a staff or a key signature, said by what is drawn
    case 'keyStaff':
      return keyStaffLabel(t, option.value);
    case 'keySignature':
      return keyWords(t, option.value.signs);
    // T10: a distance, or a still drawing of two notes in a row or together
    case 'semitones':
    case 'timeline':
      return t10ListenOption(t, option);
  }
}

/** "o violão", "a flauta": an instrument inside a sentence. */
const theInstrument = (t: TFunction, instrument: unknown) =>
  instrument ? (t as unknown as Translate)(`listen.theInstrument.${String(instrument)}`) : '';

/** T2 v2.0 (A5): "Tecla 2", the number under the key on the keyboard. */
export const keyOptionLabel = (t: TFunction, index: number) =>
  (t as unknown as Translate)('listen.keyOption', { number: index + 1 });

/** T2 v2.0 (A3): "Mi, Fá, ___, Fá"; the hidden name filled in after the answer. */
export function gapLine(t: TFunction, gap: readonly (Letter | null)[], filled?: Letter): string {
  const tr = t as unknown as Translate;
  return gap.map((l) => (l ? letterName(l) : filled ? letterName(filled) : tr('listen.gapMark'))).join(', ');
}

/** T2 v2.0 (T2.7): the questions that say the first name ("Começa no Ré."). */
const T2_HEARD = ['whichNames', 'lastName', 'missingName', 'lastKey'] as const;
const isT2Heard = (prompt: string): prompt is (typeof T2_HEARD)[number] =>
  (T2_HEARD as readonly string[]).includes(prompt);

/** The question and its help line. */
export function listenQuestionText(t: TFunction, q: PublicListen): { title: string; hint?: string } {
  const tr = t as unknown as Translate;
  // T5: the pulse of the 4 clicks first (REG has no count-in: its clicks are the question)
  if (isT5Listen(q)) {
    return {
      title: t5ListenTitle(t, q),
      hint: tr(q.prompt === 't5Regular' ? 'rhythm.hints.regular' : 'rhythm.hints.listen'),
    };
  }
  if (isT6Listen(q)) return t6ListenText(t, q);
  if (isT7Listen(q)) return t7ListenText(t, q);
  // T8: the question, and what to listen for (the steps, never the first or the last note)
  if (isT8Listen(q)) return { title: tr(`listen.questions.${q.prompt}`), hint: tr('scale.hints.listen') };
  if (isT9Listen(q)) return t9ListenText(t, q);
  if (isT10Listen(q)) return t10ListenText(t, q);
  if (isT2Heard(q.prompt)) {
    const note = letterName(q.startLetter ?? 'C');
    const title = tr(`listen.questions.${q.prompt}`, { note });
    return q.prompt === 'lastKey' ? { title, hint: tr('listen.lastKeyHint', { note }) } : { title };
  }
  const title = tr(`listen.questions.${q.prompt}`, {
    instrument: theInstrument(t, q.instrument),
    // T1 v2.0 (BC): "feito pelo piano"
    by: q.instrument ? tr(`listen.byInstrument.${q.instrument}`) : '',
  });
  if (q.prompt === 'middleOne') return { title, hint: tr('listen.notTheEnds') };
  // T1 v2.0: choose, then "Pronto"
  if (q.confirm) return { title, hint: tr('listen.confirmHint') };
  if (q.prompt === 'staffNote') return { title, hint: tr('listen.reference') };
  // T3 v2.0: what the staves have in common, never what tells them apart
  if (q.prompt === 'lastNote' || q.prompt === 'nextNote') return { title, hint: tr(`listen.${q.prompt}Hint`) };
  if (q.prompt === 'staffMelody' && q.replayAfterAnswer) return { title, hint: tr('listen.sameStartHint') };
  if (q.prompt === 'clefMelody' || q.prompt === 'soundOfStaff' || q.prompt === 'secondToWritten') {
    return { title, hint: tr(`listen.${q.prompt}Hint`) };
  }
  return q.startLetter ? { title, hint: tr('listen.startsOn', { note: letterName(q.startLetter) }) } : { title };
}

/** The sentences (`...Line`, `...Again`) about the right sound of "Qual som é...?". */
const ABOUT_SOUND = {
  whichNoise: 'noise',
  whichMusical: 'musical',
  onlyNoise: 'noise',
  lower: 'lower',
  higher: 'higher',
  lowest: 'lower',
  middleOne: 'middleOne',
  highest: 'higher',
  whichMiddle: 'whichMiddle',
  shorter: 'shorter',
  longer: 'longer',
  shortest: 'shorter',
  longest: 'longer',
  louder: 'louder',
  softer: 'softer',
  whichGrew: 'grew',
  whichFaded: 'faded',
} as const;

const soundNumber = (option: ListenOption) => Number(String(option.value).replace('sound', ''));

type T1Prompt = Exclude<Extract<PublicListen['prompt'], `t1${string}`>, `t10${string}`>;
/** True for a question of T1 v2.0 (its prompts are `t1` and a word; the ones of T10 start with `t10`). */
export const isT1Prompt = (prompt: PublicListen['prompt']): prompt is T1Prompt => /^t1[A-Z]/.test(prompt);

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
  // T1 v2.0: the sheet's lines of each family
  if (isT1Prompt(q.prompt)) return t1Feedback(t, q, right, correct);
  // T2 v2.0 (T2.7): the melody by name, then what to listen for
  if (isT2Heard(q.prompt)) {
    const keys = q.melodyKeys ?? [];
    const heard = keys.map(keyName);
    const all = heard.join(', ');
    const moves = keys.slice(1).map((k, i) => Math.sign(k - keys[i]!));
    const straight = keys.length === 3 && moves.every((m) => m === moves[0] && m !== 0);
    const melody = straight
      ? f(moves[0]! > 0 ? 'namesUp' : 'namesDown', { first: heard[0], names: all })
      : f('namesHeard', { names: all });
    const again = moves.includes(0) ? f('namesRepeat') : f('namesMoves');
    const line = correct || straight ? melody : `${melody} ${again}`;
    switch (q.prompt) {
      case 'lastName':
        return { title: correct ? yes : f('lastNameWas', { note: heard.at(-1) }), line };
      case 'missingName': {
        const missing = (right as Extract<ListenOption, { kind: 'names' }>).value[0]!;
        return { title: correct ? yes : f('missingWas', { note: letterName(missing) }), line };
      }
      case 'lastKey':
        return {
          title: correct ? yes : f('keyWas', { number: optionNumber(q, right) }),
          line: `${melody} ${f('lastKeyIs', { note: heard.at(-1) })}`,
        };
      default:
        return { title: correct ? yes : f('optionWas', { number: optionNumber(q, right) }), line };
    }
  }
  // T3 v2.0 (T3.7): the notes heard, by name, and the right staff lighting as they sound again
  if (q.replayAfterAnswer || q.prompt === 'lastNote' || q.prompt === 'nextNote') {
    const was = correct ? yes : f('optionWas', { number: optionNumber(q, right) });
    const heard = right.kind === 'staff' ? right.value : [];
    if (q.prompt === 'lastNote') {
      const melody = q.written ?? [];
      return { title: was, line: f('lastNoteIs', { names: noteNames(melody), last: noteNames(melody.slice(-1)) }) };
    }
    if (q.prompt === 'nextNote') {
      const [first, second] = heard;
      const relation = diatonicIndex(second!) - diatonicIndex(first!);
      return {
        title: was,
        line: f('nextNoteIs', {
          first: noteNames([first!]),
          second: noteNames([second!]),
          relation: f(`relations.${relation < 0 ? 'secondLower' : relation > 0 ? 'secondHigher' : 'equal'}`),
        }),
      };
    }
    return { title: was, line: f('melodyHeard', { names: noteNames(heard) }) };
  }
  switch (q.prompt) {
    case 'singable': {
      const line = f(value === 'yes' ? 'singableYes' : 'singableNo');
      return correct ? { title: yes, line } : { title: f(value === 'yes' ? 'wasMusical' : 'wasNoise'), line };
    }
    // "Som 1", "Som 2" or "Som 3": what the right one is, and how to hear it after a mistake
    case 'whichNoise':
    case 'whichMusical':
    case 'onlyNoise':
    case 'lower':
    case 'higher':
    case 'lowest':
    case 'middleOne':
    case 'highest':
    case 'whichMiddle':
    case 'shorter':
    case 'longer':
    case 'shortest':
    case 'longest':
    case 'louder':
    case 'softer':
    case 'whichGrew':
    case 'whichFaded': {
      const number = soundNumber(right);
      const about = ABOUT_SOUND[q.prompt];
      return correct
        ? { title: yes, line: f(`${about}Line`, { number }) }
        : { title: f('wasSound', { number }), line: f(`${about}Again`) };
    }
    // T5: how long it lasted, or which sound or line it was
    case 't5CountBeats':
    case 't5WhichLasts':
    case 't5CompareLength':
    case 't5Regular':
    case 't5WhichFigure':
    case 't5WhichSound':
    case 't5WhichLine':
    case 't5SoundOfLine': {
      const line = t5ListenLine(t, q, q.options.indexOf(right));
      return correct
        ? { title: yes, line }
        : { title: tr('rhythm.feedback.wrong'), line: `${line} ${tr('rhythm.feedback.listenAgain')}` };
    }
    // T6: the pulse, the bar and ties by ear
    case 't6LoudestBeat':
    case 't6Louder':
    case 't6Softer':
    case 't6AccentEvery':
    case 't6WhichDiagram':
    case 't6CountingBy':
    case 't6WhichMeter':
    case 't6TiedSound':
    case 't6TwoAttacks':
    case 't6NoReattack':
    case 't6NoAttackAtBar':
    case 't6DottedSound':
    case 't6SilentBeat':
    case 't6WhichNotation': {
      const line = t6ListenLine(t, q, q.options.indexOf(right));
      return correct
        ? { title: yes, line }
        : { title: tr('rhythm.feedback.wrong'), line: `${line} ${tr('rhythm.feedback.listenAgain')}` };
    }
    case 't7SmallerLeap':
    case 't7LargerLeap':
    case 't7WhichLeap':
    case 't7LessChange':
    case 't7MoreChange':
    case 't7WhichTone':
    case 't7WhichSemitone':
    case 't7SameSize':
    case 't7ToneOrSemitone': {
      const line = t7ListenLine(t, q, q.options.indexOf(right));
      return correct
        ? { title: yes, line }
        : { title: tr('rhythm.feedback.wrong'), line: `${line} ${tr('rhythm.feedback.listenAgain')}` };
    }
    case 't8SameStructure':
    case 't8DifferentStructure':
    case 't8SameSegment':
    case 't8WhichSteps':
    case 't8WhichKeys':
    case 't8WhichStaff':
    case 't8IsMajorUp':
    case 't8IsMajorDown':
    case 't8WhichMajor': {
      const line = t8ListenLine(t, q, q.options.indexOf(right));
      return correct
        ? { title: yes, line }
        : { title: tr('rhythm.feedback.wrong'), line: `${line} ${tr('rhythm.feedback.listenAgain')}` };
    }
    // T9: the right answer, then what to listen for
    case 't9SameOrDifferent':
    case 't9MatchReference':
    case 't9WhichStaff':
    case 't9WhichKey':
    case 't9WhichSign':
    case 't9CheckPlay':
    case 't9WhichPlay': {
      const index = q.options.indexOf(right);
      const drawn = right.kind === 'keyStaff' || right.kind === 'keySignature';
      const answer = drawn ? tr('pitch.labels.card', { number: index + 1 }) : optionLabel(t, right);
      const line = tr('keysig.listen.line', { answer });
      return correct
        ? { title: yes, line }
        : { title: tr('rhythm.feedback.wrong'), line: `${line} ${tr('rhythm.feedback.listenAgain')}` };
    }
    // T10: the distance heard in semitones, never a class
    case 't10Presentation':
    case 't10WhichTimeline':
    case 't10Movement':
    case 't10Wider':
    case 't10Narrower':
    case 't10SameDistance':
    case 't10Widest':
    case 't10Distance':
    case 't10WhichDistance':
    case 't10BetweenAttacks': {
      const line = t10ListenLine(t, q, q.options.indexOf(right));
      return correct
        ? { title: yes, line }
        : { title: tr('interval.feedback.wrong'), line: `${line} ${tr('interval.feedback.listenAgain')}` };
    }
    case 'secondPitch':
    case 'secondLength':
    case 'secondForce':
      return correct
        ? { title: yes, line: f(`secondLines.${value}`) }
        : { title: f(`secondWas.${value}`), line: f(`secondAgain.${value}`) };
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
    case 'path': {
      const shape = tr(`listen.contour.${value}`);
      return correct
        ? { title: yes, line: f('contourIs', { shape }) }
        : { title: tr(`listen.answers.${value}`) + '.', line: f('pathAgain', { shape }) };
    }
    case 'dynamicsChange': {
      const line = f(`dynamicsLines.${value}`);
      return correct ? { title: yes, line } : { title: tr(`listen.answers.${value}`) + '.', line };
    }
    case 'instrument': {
      const name = (v: unknown) => tr(`listen.instruments.${String(v)}`);
      const clue = (v: unknown) => f('clue', { instrument: name(v), clue: tr(`listen.clues.${String(v)}`) });
      const instrument = theInstrument(t, right.value);
      if (correct) return { title: `${yes} ${f('instrumentIs', { instrument })}`, line: clue(right.value) };
      return { title: f('instrumentWas', { instrument }), line: `${clue(right.value)} ${clue(chosen.value)}` };
    }
    case 'whichInstrument': {
      const instrument = tr(`listen.instruments.${String(q.instrument)}`);
      const line = f('clue', { instrument, clue: tr(`listen.clues.${String(q.instrument)}`) });
      return { title: correct ? yes : f('wasSound', { number: soundNumber(right) }), line };
    }
    case 'sameInstrument': {
      const [a, b] = q.sounds.map((s) => theInstrument(t, s.events[0]?.instrument));
      const same = value === 'isSame';
      return {
        title: correct ? yes : f(same ? 'wasSame' : 'wasOther'),
        line: same ? f('sameLine', { instrument: a }) : f('otherLine', { a, b }),
      };
    }
    case 'whatChanged': {
      const title = f('changedOnly', { what: f(`changedWhat.${value}`) });
      return { title: correct ? `${yes} ${title}` : title, line: f(`keptLines.${value}`) };
    }
    case 'staffMelody': {
      const shape = staffShape(right.value as readonly PitchedNote[]);
      return correct
        ? {
            title: yes,
            line: f(shape === 'up' ? 'staffMelodyUp' : shape === 'down' ? 'staffMelodyDown' : 'staffMelodyUpDown'),
          }
        : { title: f('staffMelodyWas', { shape: tr(`listen.contour.${shape}`) }), line: f('staffMelodyAgain') };
    }
    case 'staffNote': {
      const note = (right.value as readonly PitchedNote[])[0]!;
      const name = staffNoteWithPlace(t, note);
      return correct
        ? { title: yes, line: tr('staff.names.isNote', { note: name }) }
        : { title: tr('staff.names.wrong', { note: name }), line: f('staffNoteAgain') };
    }
    case 'clefMelody': {
      const staff = right as Extract<ListenOption, { kind: 'staff' }>;
      const line = f('melodyNotes', { names: noteNames(staff.value), clef: clefName(t, staff.clefSign ?? 'treble') });
      return correct
        ? { title: yes, line }
        : { title: f('optionWas', { number: optionNumber(q, right) }), line: `${line} ${f('staffMelodyAgain')}` };
    }
    case 'soundOfStaff': {
      const line = f('melodyNotes', { names: noteNames(q.written ?? []), clef: clefName(t, q.clefSign ?? 'treble') });
      return { title: correct ? yes : f('wasSound', { number: soundNumber(right) }), line };
    }
    case 'secondToWritten': {
      const [first, second] = q.written ?? [];
      const line = f('secondIs', {
        first: noteNames([first!]),
        second: noteNames([second!]),
        relation: f(`relations.${value}`),
      });
      return { title: correct ? yes : tr(`listen.answers.${value}`) + '.', line };
    }
  }
}

/**
 * The feedback of an Ouça e responda answer, as shown: T1 v2.0 (DC) counts the moves of the
 * drawing chosen against the right ones (a choice is still ✓ or ✗, never ~); in the reviews of
 * T1.7, a mistake says the part to take up again.
 */
export function listenAnswerFeedback(
  t: TFunction,
  q: PublicListen,
  right: ListenOption,
  chosen: ListenOption,
  correct: boolean,
): { title: string; line: string } {
  const feedback =
    q.prompt === 't1PathAll' && right.kind === 'contour' && chosen.kind === 'contour'
      ? {
          ...pathFeedback(t, movesOf(right.value), movesOf(chosen.value)),
          ...(correct ? {} : { title: t('listen.t1.listenAgain') }),
        }
      : listenFeedback(t, q, right, chosen, correct);
  return withReview(t, feedback, q.reviewOf, correct, (p) => substageTitle(t, p));
}
