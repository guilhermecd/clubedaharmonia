import type { FindPrompt, KeyAnswer, KeyChoiceQuestion, NameStimulus } from '@clube/games';
import {
  type Clef,
  type Letter,
  type PitchedNote,
  diatonicIndex,
  formatNote,
  keyboard,
  midiOf,
  whiteKeyNote,
} from '@clube/theory';
import type { TFunction } from 'i18next';
import { pitchFindFeedback, pitchFindText } from './pitch-text';
import { scaleFindFeedback, scaleFindText } from './scale-text';
import { keysigFindFeedback, keysigFindText } from './keysig-text';
import { degreeFindFeedback, degreeFindText } from './minor-scale-text';
import { chordFindFeedback, chordFindText } from './chord-text';
import { intervalFindFeedback, intervalFindText } from './interval-text';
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

/** T3.6 with two notes: the one to tap, the higher or the lower. */
export function noteToTap(prompt: FindPrompt): PitchedNote | undefined {
  if (prompt.type === 'staff') return prompt.note;
  if (prompt.type !== 'staffPair') return undefined;
  const [low, high] = [...prompt.notes].sort((a, b) => diatonicIndex(a) - diatonicIndex(b));
  return prompt.direction === 'up' ? high : low;
}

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
    case 'inside':
      return {
        title: prompt.size === 3 ? t('find.inside3', gapOf(prompt.gap)) : t('find.inside', { size: prompt.size }),
        hint: t('find.hintNeighbor', { size: prompt.size }),
      };
    case 'step': {
      const note = letterName(prompt.letter);
      return {
        title: t(prompt.direction === 'up' ? 'find.stepUp' : 'find.stepDown', { note }),
        hint: t('find.hintStep', { note }),
      };
    }
    case 'between':
      return { title: t('find.between', { low: letterName(prompt.low), high: letterName(prompt.high) }) };
    case 'note':
      return {
        title: t('find.note', { note: letterName(prompt.letter) }),
        hint: t('CDE'.includes(prompt.letter) ? 'find.hintAround2' : 'find.hintAround3'),
      };
    case 'allNotes':
      // T2 v2.0 (R3, multiSelect): `taps` is 0 here, and nothing says how many
      if (taps === 0)
        return { title: t('find.selectAll', { note: letterName(prompt.letter) }), hint: t('find.hintSelect') };
      return {
        title: t('find.allNotes', { note: letterName(prompt.letter) }),
        hint: t('find.hintAll', { count: taps }),
      };
    case 'octave':
      if (prompt.nearest) {
        return {
          title: t(prompt.direction === 'up' ? 'find.octaveNearestUp' : 'find.octaveNearestDown', {
            note: letterName(prompt.letter),
          }),
          hint: t(prompt.direction === 'up' ? 'find.hintUp' : 'find.hintDown', { note: letterName(prompt.letter) }),
        };
      }
      return {
        title: t(prompt.direction === 'up' ? 'find.octaveUp' : 'find.octaveDown', { note: letterName(prompt.letter) }),
        hint: t(prompt.direction === 'up' ? 'find.hintUp' : 'find.hintDown', { note: letterName(prompt.letter) }),
      };
    case 'staff':
      return { title: t('find.staff') };
    case 'staffPair':
      return { title: t(prompt.direction === 'up' ? 'find.staffHigher' : 'find.staffLower') };
    // T7: the lit keys are not known here (the Revisão): "Toque o Mi♭" without them
    case 'move':
    case 'spelled':
    case 'cancel':
    case 'path':
    case 'measure':
      return pitchFindText(t, prompt, []);
    // T8: a scale built on the keys, any note of a scale in a stretch
    case 'scalePath':
    case 'inScale':
      return scaleFindText(t, prompt, []);
    // T9: notes read under a key signature
    case 'keyStaff':
      return keysigFindText(t, prompt);
    case 'semitones':
    case 'interval':
    case 'heard':
      return intervalFindText(t, prompt);
    // T11: a degree of a scale, from its lit tonic
    case 'scaleDegree':
      return degreeFindText(t, prompt);
    case 'chord':
    case 'heardChord':
      return chordFindText(t, prompt);
  }
}

/** T2 v2.0: the two black keys of the group of 3 a white key sits between (1st and 2nd, 2nd and 3rd). */
const gapOf = (gap: 1 | 2) => ({ first: gap, second: gap + 1 });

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

/** T4 v2.0: the right name on a key of another octave (~). */
const otherOctave = (t: TFunction, asked: PitchedNote) => ({
  title: t('staff.write.almost'),
  line: t('staff.touch.otherOctave', { note: letterName(asked.note.letter) }),
});

/**
 * Title and line of the feedback for "Ache no instrumento", from the question, the keys
 * tapped and the grade. Follows the sheet of T2 ("Isso! Mi, a última branca antes do grupo de 3.").
 * `clef`: in the parts that read both clefs (T4), the text says which one.
 */
/** "o Dó central", "o Sol da 2ª linha", "o Dó do 3º espaço": the reference of register of a keyboard (T3 v2.0). */
export function referenceName(t: TFunction, midi: number): string {
  if (midi === 67) return t('keyboard.reference.sol');
  if (midi === 72) return t('keyboard.reference.highC');
  return t('keyboard.reference.middleC');
}

export function findFeedback(
  t: TFunction,
  prompt: FindPrompt,
  tapped: readonly number[],
  result: 'correct' | 'partial' | 'wrong',
  correctKeys: readonly number[],
  clef?: Clef,
  naturalOnly = false,
  multi = false,
): { title: string; line: string } {
  const first = tapped[0]!;
  const tappedBlack = !keyName(first);
  const feedback = promptFeedback(t, prompt, tapped, result, correctKeys, clef, multi);
  // T2 v2.0: a natural note was asked; the black keys have names too, seen later (sheet §3)
  return naturalOnly && tappedBlack && result !== 'correct' ? { ...feedback, line: t('find.blackNatural') } : feedback;
}

function promptFeedback(
  t: TFunction,
  prompt: FindPrompt,
  tapped: readonly number[],
  result: 'correct' | 'partial' | 'wrong',
  correctKeys: readonly number[],
  clef?: Clef,
  /** T2 v2.0 (R3): a selection sent with "Pronto". */
  multi = false,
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
    case 'inside':
      if (prompt.size === 3) {
        return result === 'correct'
          ? { title: t('find.correct'), line: t('find.insideLine3', gapOf(prompt.gap)) }
          : { title: t('find.neighborWrongTitle'), line: t('find.insideWrong3', gapOf(prompt.gap)) };
      }
      return result === 'correct'
        ? { title: t('find.correct'), line: t('find.insideLine', { size: prompt.size }) }
        : { title: t('find.neighborWrongTitle'), line: t('find.insideWrong', { size: prompt.size }) };
    case 'step': {
      const note = letterName(prompt.letter);
      const up = prompt.direction === 'up';
      // the name of the key itself only comes in T2.3
      return result === 'correct'
        ? { title: t('find.correct'), line: t(up ? 'find.stepLineUp' : 'find.stepLineDown', { note }) }
        : {
            title: t('find.neighborWrongTitle'),
            line: t(up ? 'find.stepWrongUp' : 'find.stepWrongDown', { note, place: placeOf(t, prompt.letter) }),
          };
    }
    case 'between': {
      const note = keyName(correctKeys[0]!) ?? '';
      const names = { note, low: letterName(prompt.low), high: letterName(prompt.high) };
      if (result === 'correct') return { title: t('find.noteCorrect', { note }), line: t('find.betweenLine', names) };
      return {
        title: t('find.noteWrong', { note }),
        line: tappedBlack ? t('find.blackNoName') : t('find.betweenLine', names),
      };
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
      const count = correctKeys.length;
      const missing = correctKeys.filter((k) => !tapped.includes(k)).length;
      const title =
        result === 'correct'
          ? t('find.allCorrect', { note, count })
          : result === 'partial'
            ? t('find.allPartial', { note, count: missing })
            : t('find.allWrong', { note, count });
      // T2 v2.0 (R3): what went wrong, never more than the keys say
      if (multi && result === 'partial') return { title, line: t('find.selectPartialLine') };
      if (multi && result === 'wrong') return { title, line: t('find.selectWrongLine', { note }) };
      return { title, line: t('find.allLine', { note, place: placeOf(t, prompt.letter) }) };
    }
    case 'octave': {
      const note = letterName(prompt.letter);
      const up = prompt.direction === 'up';
      if (result === 'correct') {
        return {
          title: t(up ? 'find.octaveCorrectUp' : 'find.octaveCorrectDown'),
          line: t(prompt.nearest ? 'find.octaveNearestLine' : 'find.octaveLine', { note }),
        };
      }
      // T2 v2.0 (R1): a key with the name, but farther than the next one
      if (prompt.nearest && keyName(first) && whiteKeyNote(first)?.note.letter === prompt.letter) {
        return {
          title: t('find.octaveWrong', { note }),
          line: t(up ? 'find.octaveFartherUp' : 'find.octaveFartherDown', { note }),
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
      if (result === 'partial') return otherOctave(t, prompt.note);
      // T7.5: an altered note said with its sign ("O Lá♭ é a tecla marcada em verde.")
      if (prompt.note.note.accidental !== 0)
        return pitchFindFeedback(t, { type: 'spelled', note: prompt.note }, result, tapped, undefined);
      return staffTouchFeedback(t, prompt.note, first, result === 'correct', clef);
    case 'staffPair': {
      const asked = noteToTap(prompt)!;
      if (result === 'partial') return otherOctave(t, asked);
      const feedback = staffTouchFeedback(t, asked, first, result === 'correct', clef);
      // the other note of the two: read right, but it is not the one asked for
      const theOther = result !== 'correct' && prompt.notes.some((n) => midiOf(n) === first);
      if (!theOther) return feedback;
      return { ...feedback, line: t(prompt.direction === 'up' ? 'staff.touch.pairHigher' : 'staff.touch.pairLower') };
    }
    case 'move':
    case 'spelled':
    case 'cancel':
    case 'path':
    case 'measure':
      return pitchFindFeedback(t, prompt, result, tapped, undefined);
    case 'scalePath':
    case 'inScale':
      return scaleFindFeedback(t, prompt, result, tapped, undefined, correctKeys);
    case 'keyStaff':
      return keysigFindFeedback(t, prompt, result, tapped, correctKeys);
    case 'semitones':
    case 'interval':
    case 'heard':
      return intervalFindFeedback(t, prompt, result, correctKeys[0]!);
    case 'scaleDegree':
      return degreeFindFeedback(t, prompt, result);
    case 'chord':
    case 'heardChord':
      return chordFindFeedback(t, prompt, result, tapped, midiOf(prompt.from), correctKeys);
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
      return {
        right: t('keyChoice.mistakeNotes', { note, count: correctKeys.length }),
        chosen: hits > 0 ? t('find.mistakeSomeOf', { note, count: hits }) : tapped.map(tappedName).join(', '),
      };
    }
    case 'inside':
      return {
        right:
          prompt.size === 3
            ? t('find.mistakeInside3', gapOf(prompt.gap))
            : t('find.mistakeInside', { size: prompt.size }),
        chosen: tappedName(tapped[0]!),
      };
    case 'step':
      return {
        right: t(prompt.direction === 'up' ? 'find.mistakeStepUp' : 'find.mistakeStepDown', {
          note: letterName(prompt.letter),
        }),
        chosen: tappedName(tapped[0]!),
      };
    case 'staff':
    case 'staffPair': {
      const { note, chosen } = touchNames(t, noteToTap(prompt)!, tapped[0]!);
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
      return t(stimulus.inOrder ? 'names.afterInOrder' : 'names.after', { note: letterName(stimulus.letter) });
    case 'before':
      return t(stimulus.inOrder ? 'names.beforeInOrder' : 'names.before', { note: letterName(stimulus.letter) });
    case 'between': {
      const names = { low: letterName(stimulus.low), high: letterName(stimulus.high) };
      if (!stimulus.direction) return t('names.between', names);
      return t(stimulus.direction === 'up' ? 'names.betweenUp' : 'names.betweenDown', names);
    }
    case 'gap':
      return !stimulus.direction ? t('names.gap') : t(stimulus.direction === 'up' ? 'names.gapUp' : 'names.gapDown');
  }
}

/** "agudo" or "grave", for the way a run of names goes. */
export const wayName = (t: TFunction, direction: 'up' | 'down') =>
  t(direction === 'up' ? 'names.wayUp' : 'names.wayDown');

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
      if (stimulus.inOrder) {
        const given = letterName(stimulus.letter);
        return { title, line: t(wrap ? 'names.afterInOrderWrap' : 'names.afterInOrderLine', { given, note }) };
      }
      return {
        title,
        line: t(wrap ? 'names.afterWrap' : 'names.afterLine', { given: letterName(stimulus.letter), note }),
      };
    }
    case 'before': {
      const wrap = stimulus.letter === 'C';
      if (stimulus.inOrder) {
        const given = letterName(stimulus.letter);
        return { title, line: t(wrap ? 'names.beforeInOrderWrap' : 'names.beforeInOrderLine', { given, note }) };
      }
      return {
        title,
        line: t(wrap ? 'names.beforeWrap' : 'names.beforeLine', { given: letterName(stimulus.letter), note }),
      };
    }
    case 'between': {
      const names = { low: letterName(stimulus.low), high: letterName(stimulus.high), note };
      if (stimulus.direction) {
        const run = [names.low, note, names.high];
        const sequence = (stimulus.direction === 'up' ? run : run.reverse()).join(', ');
        return { title, line: t('names.betweenWayLine', { way: wayName(t, stimulus.direction), sequence }) };
      }
      return { title, line: t('names.betweenLine', names) };
    }
    case 'gap': {
      const sequence = gapText(stimulus.sequence, right);
      if (stimulus.direction) {
        return { title, line: t('names.gapWayLine', { way: wayName(t, stimulus.direction), sequence }) };
      }
      return { title, line: t('names.gapLine', { sequence }) };
    }
  }
}

type PublicKeyChoice = Omit<KeyChoiceQuestion, 'correctIndex'>;

/** "Qual delas é o Mi?", "Quantas pretas tem este grupo?" */
export function keyChoiceText(t: TFunction, q: PublicKeyChoice): string {
  return t(`keyChoice.${q.ask}`, { note: q.letter ? letterName(q.letter) : '' });
}

/** "Tecla 1", "Sim", "3". */
export function keyAnswerText(t: TFunction, answer: KeyAnswer): string {
  if (answer === '2' || answer === '3') return answer;
  if (answer === 'key1' || answer === 'key2') return t('keyChoice.key', { number: answer === 'key1' ? 1 : 2 });
  return t(`keyChoice.${answer}`);
}

/** Keys of the keyboard of a question with the name it asks for. */
export function keysAsked(q: PublicKeyChoice): number[] {
  return keyboard(q.keyboard.first, q.keyboard.whiteKeys)
    .filter((k) => k.note?.note.letter === q.letter)
    .map((k) => k.midi);
}

/** Feedback of a question about lit keys. */
export function keyChoiceFeedback(
  t: TFunction,
  q: PublicKeyChoice,
  right: KeyAnswer,
  correct: boolean,
): { title: string; line: string } {
  const place = (letter: Letter) => t('find.notePlace', { note: letterName(letter), place: placeOf(t, letter) });
  switch (q.ask) {
    case 'countBlacks': {
      const size = right === '2' ? 2 : 3;
      return correct
        ? { title: t(`find.groupCorrect_${size}`), line: t('keyChoice.blacksGroup', { size }) }
        : {
            title: t('keyChoice.blacksWrong', { count: size }),
            line: t('keyChoice.blacksLine', { numbers: size === 2 ? '1, 2' : '1, 2, 3' }),
          };
    }
    case 'countNotes': {
      const note = letterName(q.letter!);
      return {
        title: t(correct ? 'keyChoice.notesRight' : 'keyChoice.notesWrong', { count: Number(right), note }),
        line: t('find.allLine', { note, place: placeOf(t, q.letter!) }),
      };
    }
    case 'whichKey':
      return {
        title: t(correct ? 'keyChoice.keyRight' : 'keyChoice.keyWrong', { number: right === 'key1' ? 1 : 2 }),
        line: place(q.letter!),
      };
    case 'isKey': {
      const shown = whiteKeyNote(q.keyboard.lit[0]!)!.note.letter;
      return {
        title: t(correct ? 'keyChoice.isRight' : 'keyChoice.isWrong', { note: letterName(shown) }),
        line: place(shown),
      };
    }
  }
}

/** The right answer and the student's one, for the list of mistakes: names, never "Tecla 2". */
export function keyChoiceMistake(
  t: TFunction,
  q: PublicKeyChoice,
  right: KeyAnswer,
  chosen: KeyAnswer,
): { right: string; chosen: string } {
  const lit = q.keyboard.lit;
  if (q.ask === 'countNotes') {
    const note = letterName(q.letter!);
    return {
      right: t('keyChoice.mistakeNotes', { count: Number(right), note }),
      chosen: t('keyChoice.mistakeCount', { count: Number(chosen), note }),
    };
  }
  const words = (answer: KeyAnswer): string => {
    if (q.ask === 'countBlacks') return t('find.mistakeGroup', { size: answer });
    if (q.ask === 'whichKey') return keyName(lit[answer === 'key1' ? 0 : 1]!) ?? '';
    return keyAnswerText(t, answer);
  };
  if (q.ask !== 'isKey') return { right: words(right), chosen: words(chosen) };
  // "Esta tecla é o Dó?" — "Sim" means the student took it for a Dó
  const said = chosen === 'yes' ? letterName(q.letter!) : t('keyChoice.otherNote');
  return { right: keyName(lit[0]!) ?? '', chosen: said };
}

/** Monte a sequência no teclado (T4 v2.0): how many keys were exact, and the notes by name. */
export function keySequenceFeedback(
  t: TFunction,
  notes: readonly PitchedNote[],
  { exact, named }: { exact: number; named: number },
  result: 'correct' | 'partial' | 'wrong',
): { title: string; line: string } {
  const total = notes.length;
  if (result === 'correct') return { title: t('staff.correct'), line: t('keySequence.rightLine', { count: total }) };
  const names = notes.map((n) => letterName(n.note.letter)).join(', ');
  const line = t('keySequence.notes', { names });
  return {
    title: result === 'partial' ? t('keySequence.partial', { count: exact, total }) : t('keySequence.wrong'),
    line: named > exact ? `${line} ${t('keySequence.otherOctave')}` : line,
  };
}
