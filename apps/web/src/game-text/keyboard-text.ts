import type { FindPrompt, NameStimulus } from '@clube/games';
import { type Letter, diatonicIndex, formatNote, whiteKeyNote } from '@clube/theory';
import type { TFunction } from 'i18next';
import { staffTouchFeedback, touchNames } from './staff-game-text';

/** Dó-Ré-Mi name of a letter (stage 1 has no letters on screen). */
export const letterName = (letter: Letter) => formatNote({ letter, accidental: 0 }, { naming: 'solfege' });

/** Name of the white key with this MIDI number, or undefined for a black key. */
export const keyName = (midi: number) => {
  const note = whiteKeyNote(midi);
  return note ? letterName(note.note.letter) : undefined;
};

/** Where a white key sits by the black keys: "a última branca antes do grupo de 3". */
export const placeOf = (t: TFunction, letter: Letter) => t(`keyboard.places.${letter}`);

/** The question and its help line, for "Ache no instrumento". */
export function findPromptText(t: TFunction, prompt: FindPrompt, taps: number): { title: string; hint?: string } {
  switch (prompt.type) {
    case 'group':
      return { title: t('find.group', { size: prompt.size }), hint: t('find.hintGroup') };
    case 'neighbor':
      return {
        title: t(prompt.side === 'left' ? 'find.neighborLeft' : 'find.neighborRight', { size: prompt.size }),
        hint: t('find.hintNeighbor', { size: prompt.size }),
      };
    case 'note':
      return {
        title: t('find.note', { note: letterName(prompt.letter) }),
        hint: t('CDE'.includes(prompt.letter) ? 'find.hintAround2' : 'find.hintAround3'),
      };
    case 'allNotes':
      return {
        title: t('find.allNotes', { note: letterName(prompt.letter) }),
        hint: t('find.hintAll', { count: taps }),
      };
    case 'octave':
      return {
        title: t(prompt.direction === 'up' ? 'find.octaveUp' : 'find.octaveDown', { note: letterName(prompt.letter) }),
        hint: t(prompt.direction === 'up' ? 'find.hintUp' : 'find.hintDown', { note: letterName(prompt.letter) }),
      };
    case 'staff':
      return { title: t('find.staff') };
  }
}

/** How far the tapped white key is from the right one, in words. */
function distanceLine(t: TFunction, tapped: number, right: number): string {
  const chosen = whiteKeyNote(tapped)!;
  const target = whiteKeyNote(right)!;
  const steps = diatonicIndex(target) - diatonicIndex(chosen);
  const names = { chosen: letterName(chosen.note.letter), note: letterName(target.note.letter) };
  if (steps === -1) return t('find.justBefore', names);
  if (steps === 1) return t('find.justAfter', names);
  return t(steps < 0 ? 'find.keysLeft' : 'find.keysRight', { ...names, count: Math.abs(steps) });
}

/**
 * Title and line of the feedback for "Ache no instrumento", from the question, the keys
 * tapped and the grade. Follows the sheet of T2 ("Isso! Mi, a última branca antes do grupo de 3.").
 */
export function findFeedback(
  t: TFunction,
  prompt: FindPrompt,
  tapped: readonly number[],
  result: 'correct' | 'partial' | 'wrong',
  correctKeys: readonly number[],
): { title: string; line: string } {
  const first = tapped[0]!;
  const tappedBlack = !keyName(first);
  switch (prompt.type) {
    case 'group':
      if (result === 'correct') return { title: t(`find.groupCorrect_${prompt.size}`), line: t('find.groupLit') };
      return {
        title: t('find.groupWrongTitle', { size: prompt.size }),
        line: tappedBlack ? t(`find.groupWrong_${prompt.size}`) : t('find.groupWrongWhite'),
      };
    case 'neighbor': {
      const side = prompt.side === 'left' ? 'Left' : 'Right';
      if (result === 'correct')
        return { title: t('find.correct'), line: t(`find.neighborLine${side}`, { size: prompt.size }) };
      return { title: t('find.neighborWrongTitle'), line: t(`find.neighborWrong${side}`, { size: prompt.size }) };
    }
    case 'note': {
      const note = letterName(prompt.letter);
      if (result === 'correct') {
        return {
          title: t('find.noteCorrect', { note }),
          line: t('find.notePlace', { note, place: placeOf(t, prompt.letter) }),
        };
      }
      return {
        title: t('find.noteWrong', { note }),
        line: tappedBlack ? t('find.blackNoName') : distanceLine(t, first, correctKeys[0]!),
      };
    }
    case 'allNotes': {
      const note = letterName(prompt.letter);
      const title = { correct: 'find.allCorrect', partial: 'find.allPartial', wrong: 'find.allWrong' } as const;
      return { title: t(title[result], { note }), line: t('find.allLine', { note, place: placeOf(t, prompt.letter) }) };
    }
    case 'octave': {
      const note = letterName(prompt.letter);
      const up = prompt.direction === 'up';
      if (result === 'correct') {
        return {
          title: t(up ? 'find.octaveCorrectUp' : 'find.octaveCorrectDown'),
          line: t('find.octaveLine', { note }),
        };
      }
      return {
        title: t('find.octaveWrong', { note }),
        line: tappedBlack
          ? t('find.blackNoName')
          : t(up ? 'find.octaveWrongUp' : 'find.octaveWrongDown', { note, chosen: keyName(first)! }),
      };
    }
    case 'staff':
      return staffTouchFeedback(t, prompt.note, first, result === 'correct');
  }
}

/** The right answer and the student's one, in a few words, for the list of mistakes. */
export function findMistake(
  t: TFunction,
  prompt: FindPrompt,
  tapped: readonly number[],
  correctKeys: readonly number[],
): { right: string; chosen: string } {
  const tappedName = (midi: number) => keyName(midi) ?? t('find.mistakeBlackKey');
  switch (prompt.type) {
    case 'group':
      return {
        right: t('find.mistakeGroup', { size: prompt.size }),
        chosen: keyName(tapped[0]!)
          ? t('find.mistakeWhiteKey')
          : t('find.mistakeGroup', { size: prompt.size === 2 ? 3 : 2 }),
      };
    case 'neighbor':
      return { right: t('find.mistakeNeighbor', { size: prompt.size }), chosen: tappedName(tapped[0]!) };
    case 'allNotes': {
      const note = letterName(prompt.letter);
      const hits = tapped.filter((k) => correctKeys.includes(k)).length;
      return { right: note, chosen: hits > 0 ? t('find.mistakeOneOf', { note }) : tapped.map(tappedName).join(', ') };
    }
    case 'staff': {
      const { note, chosen } = touchNames(t, prompt.note, tapped[0]!);
      return { right: note, chosen: chosen ?? t('find.mistakeBlackKey') };
    }
    default:
      return { right: keyName(correctKeys[0]!) ?? '', chosen: tappedName(tapped[0]!) };
  }
}

/** The question of a name question (Relâmpago without a staff). */
export function nameQuestionText(t: TFunction, stimulus: NameStimulus): string {
  switch (stimulus.type) {
    case 'key':
      return t('names.questionKey');
    case 'after':
      return t('names.after', { note: letterName(stimulus.letter) });
    case 'before':
      return t('names.before', { note: letterName(stimulus.letter) });
    case 'gap':
      return t('names.gap');
  }
}

/** "Dó, Ré, __, Fá", or with the gap filled in. */
export function gapText(sequence: readonly (Letter | null)[], fill?: Letter): string {
  return sequence.map((l) => (l ? letterName(l) : fill ? letterName(fill) : '__')).join(', ');
}

/** Feedback of a name question: "Isso! É o Sol." / "Sol é a primeira branca dentro do grupo de 3." */
export function nameFeedback(
  t: TFunction,
  stimulus: NameStimulus,
  right: Letter,
  correct: boolean,
): { title: string; line: string } {
  const note = letterName(right);
  const title = t(correct ? 'names.correct' : 'names.wrong', { note });
  switch (stimulus.type) {
    case 'key':
      return { title, line: t('find.notePlace', { note, place: placeOf(t, right) }) };
    case 'after': {
      const wrap = stimulus.letter === 'B';
      return {
        title,
        line: t(wrap ? 'names.afterWrap' : 'names.afterLine', { given: letterName(stimulus.letter), note }),
      };
    }
    case 'before': {
      const wrap = stimulus.letter === 'C';
      return {
        title,
        line: t(wrap ? 'names.beforeWrap' : 'names.beforeLine', { given: letterName(stimulus.letter), note }),
      };
    }
    case 'gap':
      return { title, line: t('names.gapLine', { sequence: gapText(stimulus.sequence, right) }) };
  }
}
