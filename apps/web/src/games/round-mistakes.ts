import { type PublicQuestion, type TrailAnswer, missedCard, missedNote } from '@clube/games';
import { type Letter, noteAtStep } from '@clube/theory';
import type { TFunction } from 'i18next';
import type { AnswerResultDto } from '../api/generated';
import type { Mistake } from '../components/organisms';
import { findMistake, keyChoiceMistake, letterName } from '../game-text/keyboard-text';
import { listenQuestionText, optionLabel } from '../game-text/listen-text';
import { meterOptionWords } from '../game-text/meter-text';
import { optionWords } from '../game-text/option-words';
import { rhythmOptionWords } from '../game-text/rhythm-text';
import { noteOfStaffText } from '../game-text/staff-game-text';
import { gameName, substageTitle } from '../game-text/trail-text';
import { noteName } from '../game-text/note-name';
import { isPitchFind, pitchOptionText } from '../game-text/pitch-text';
import { isKeysigFind } from '../game-text/keysig-text';
import { intervalOptionText, isDrawnInterval, isIntervalFind, isIntervalPlace } from '../game-text/interval-text';
import { chordOptionText, isChordFind, isChordSequence, isDrawnChord } from '../game-text/chord-text';
import { nearestStep } from '../game-text/write-text';

/** An answer already graded by the API. */
export interface Graded {
  answer: TrailAnswer;
  result: AnswerResultDto;
}

/**
 * The end of a round: what was asked and what the student answered in each mistake ("Era Lá.
 * Você respondeu Sol."), or the subject when the two names alone say nothing. A new kind of
 * question says its mistake here.
 */
export function roundMistakes(
  t: TFunction,
  questions: readonly PublicQuestion[],
  graded: readonly Graded[],
  /** The part of each question (mixed rounds); `substage` for a round of one part. */
  parts: readonly (string | undefined)[],
  substage: string | undefined,
): Mistake[] {
  return graded.flatMap((g, i) => {
    if (g.result.isCorrect) return [];
    const q = questions[i]!;
    const part = parts[i] ?? substage;
    // T7: a name, a word or a pair says what was missed; keys, cards, paths and drawings do not
    if (q.kind === 'pitch') {
      const right = q.options[g.result.correctIndex ?? -1];
      const chosenAt = 'optionIndex' in g.answer ? g.answer.optionIndex : -1;
      const chosen = q.options[chosenAt];
      const subject = part ? substageTitle(t, part) : gameName(t, q.spot ? 'spot' : 'lightning');
      if (!right || !chosen || !['word', 'name', 'pair', 'degreeChange', 'noteStep'].includes(right.kind))
        return [{ right: '', chosen: '', subject }];
      return [
        {
          right: pitchOptionText(t, right, g.result.correctIndex ?? -1),
          chosen: pitchOptionText(t, chosen, chosenAt),
          subject,
        },
      ];
    }
    // T10: a word, a number, a class or a distance says what was missed; cards, staves and keys do not
    if (q.kind === 'noteInterval') {
      const rightAt = g.result.correctIndex ?? -1;
      const chosenAt = 'optionIndex' in g.answer ? g.answer.optionIndex : -1;
      const right = q.options[rightAt];
      const chosen = q.options[chosenAt];
      const subject = part ? substageTitle(t, part) : gameName(t, q.spot ? 'spot' : 'lightning');
      if (!right || !chosen || isDrawnInterval(right)) return [{ right: '', chosen: '', subject }];
      return [
        { right: intervalOptionText(t, right, rightAt), chosen: intervalOptionText(t, chosen, chosenAt), subject },
      ];
    }
    // a word, a name, a letter or a symbol says what was missed; cards, staves and bars do not
    if (q.kind === 'chord') {
      const rightAt = g.result.correctIndex ?? -1;
      const chosenAt = 'optionIndex' in g.answer ? g.answer.optionIndex : -1;
      const right = q.options[rightAt];
      const chosen = q.options[chosenAt];
      const subject = part ? substageTitle(t, part) : gameName(t, q.spot ? 'spot' : 'lightning');
      if (!right || !chosen || isDrawnChord(right)) return [{ right: '', chosen: '', subject }];
      return [{ right: chordOptionText(t, right, rightAt), chosen: chordOptionText(t, chosen, chosenAt), subject }];
    }
    // two notes over a root, tapped or written, and a row of them: grouped by part
    if (q.kind === 'scaleSequence' && isChordSequence(q)) {
      return [{ right: '', chosen: '', subject: part ? substageTitle(t, part) : gameName(t, 'sequence') }];
    }
    if ((q.kind === 'find' && isChordFind(q.prompt)) || (q.kind === 'place' && q.prompt.type === 'chord')) {
      return [{ right: '', chosen: '', subject: part ? substageTitle(t, part) : gameName(t, q.kind) }];
    }
    if ((q.kind === 'find' && isIntervalFind(q.prompt)) || (q.kind === 'place' && isIntervalPlace(q.prompt))) {
      return [{ right: '', chosen: '', subject: part ? substageTitle(t, part) : gameName(t, q.kind) }];
    }
    if (q.kind === 'notePairs') return [{ right: '', chosen: '', subject: gameName(t, 'pairs') }];
    if (q.kind === 'pathSequence') return [{ right: '', chosen: '', subject: gameName(t, 'sequence') }];
    // T9: a key signature written or linked, notes read under one: grouped by part, like the drawings
    if (
      q.kind === 'keySignature' ||
      q.kind === 'keyPairs' ||
      (q.kind === 'place' && q.key !== undefined) ||
      (q.kind === 'find' && isKeysigFind(q.prompt))
    ) {
      return [{ right: '', chosen: '', subject: part ? substageTitle(t, part) : gameName(t, gameOfT9(q.kind)) }];
    }
    if (q.kind === 'find' && isPitchFind(q.prompt)) {
      return [{ right: '', chosen: '', subject: part ? substageTitle(t, part) : gameName(t, 'find') }];
    }
    if (q.kind === 'place' && q.signs && q.prompt.type === 'spelled') {
      // the note asked for, written on the staff with its sign: grouped by part, like the drawings
      return [{ right: '', chosen: '', subject: part ? substageTitle(t, part) : gameName(t, 'place') }];
    }
    // T11: a degree of a scale on the keys, a minor scale built: grouped by part
    if (
      (q.kind === 'scaleSequence' && q.mode !== undefined) ||
      (q.kind === 'find' && q.prompt.type === 'scaleDegree')
    ) {
      return [
        {
          right: '',
          chosen: '',
          subject: part ? substageTitle(t, part) : gameName(t, q.kind === 'find' ? 'find' : 'sequence'),
        },
      ];
    }
    if (q.kind === 'find' && 'keys' in g.answer) {
      return [findMistake(t, q.prompt, g.answer.keys, g.result.correctKeys ?? [])];
    }
    if (q.kind === 'listen' && 'optionIndex' in g.answer) {
      const right = q.options[g.result.correctIndex ?? -1];
      const chosen = q.options[g.answer.optionIndex];
      const subject = part ? substageTitle(t, part) : listenQuestionText(t, q).title;
      // T6: a drawing heard (marks of the pulse, a written bar) says nothing in words: the subject alone
      if (right?.kind === 'pulses' || right?.kind === 'score') return [{ right: '', chosen: '', subject }];
      // T9: a staff or a key signature heard says nothing in words either
      // (T10: nor two notes in a row or together)
      if (
        right?.kind === 'keyStaff' ||
        right?.kind === 'keySignature' ||
        right?.kind === 'timeline' ||
        right?.kind === 'attacks'
      )
        return [{ right: '', chosen: '', subject }];
      return right && chosen ? [{ right: optionLabel(t, right), chosen: optionLabel(t, chosen), subject }] : [];
    }
    if (q.kind === 'spot') return [{ right: '', chosen: '', subject: gameName(t, 'spot') }];
    if (q.kind === 'sameNote') {
      const chosen = 'optionIndex' in g.answer ? q.options[g.answer.optionIndex]! : q.note;
      // the same name an octave lower would say "Era Lá. Você respondeu Lá."
      const same = chosen.note.letter === q.note.note.letter;
      const names = { right: letterName(q.note.note.letter), chosen: letterName(chosen.note.letter) };
      return [{ ...names, ...(same ? { subject: substageTitle(t, parts[i] ?? 'T4.5') } : {}) }];
    }
    if (q.kind === 'place') {
      const step = 'step' in g.answer ? g.answer.step : 0;
      const nameAt = (at: number) => letterName(noteAtStep(at, q.clefSign ?? 'treble').note.letter);
      const right = nameAt(nearestStep(g.result.correctSteps ?? [step], step));
      const chosen = nameAt(step);
      // in another octave, "Era Lá. Você respondeu Lá." would say nothing
      return [{ right, chosen, ...(right === chosen ? { subject: gameName(t, 'place') } : {}) }];
    }
    if (q.kind === 'pairs') {
      const card = missedCard(g.result.correctPairs ?? [], g.answer);
      const linked = 'pairs' in g.answer ? (g.answer.pairs[card] ?? 0) : 0;
      return [
        {
          right: letterName(q.cards[card]!.note.note.letter),
          chosen: letterName(q.partners?.[linked]?.note.note.letter ?? q.names[linked]!),
        },
      ];
    }
    if (q.kind === 'sequence') {
      const names = (g.result.correctNames ?? []) as Letter[];
      const at = missedNote(names, g.answer);
      const given = 'names' in g.answer ? g.answer.names[at] : undefined;
      return names[at] && given ? [{ right: letterName(names[at]), chosen: letterName(given) }] : [];
    }
    if (q.kind === 'find') return [];
    // T5: a figure, a name or a length says what was missed; a card, a board or a line built does not
    if (q.kind === 'rhythm') {
      const right = q.options[g.result.correctIndex ?? -1];
      const chosen = 'optionIndex' in g.answer ? q.options[g.answer.optionIndex] : undefined;
      if (!right || !chosen) return [];
      const words = { right: rhythmOptionWords(t, right), chosen: rhythmOptionWords(t, chosen) };
      return [{ ...words, ...(part ? { subject: substageTitle(t, part) } : {}) }];
    }
    // T6: a word, a number, a length or a time signature says what was missed; a card or a drawing does not
    if (q.kind === 'meter') {
      const rightAt = g.result.correctIndex ?? -1;
      const right = q.options[rightAt];
      const chosenAt = 'optionIndex' in g.answer ? g.answer.optionIndex : -1;
      const chosen = q.options[chosenAt];
      const subject = part ? substageTitle(t, part) : gameName(t, q.spot ? 'spot' : 'lightning');
      if (!right || !chosen || ['score', 'pulses', 'symbol'].includes(right.kind)) {
        return [{ right: '', chosen: '', subject }];
      }
      return [{ right: meterOptionWords(t, right, rightAt), chosen: meterOptionWords(t, chosen, chosenAt), subject }];
    }
    if (q.kind === 'rhythmSpot') return [{ right: '', chosen: '', subject: gameName(t, 'spot') }];
    if (q.kind === 'rhythmPairs') return [{ right: '', chosen: '', subject: gameName(t, 'pairs') }];
    if (q.kind === 'fill') return [{ right: '', chosen: '', subject: gameName(t, 'fill') }];
    if (q.kind === 'rhythmSequence') return [{ right: '', chosen: '', subject: gameName(t, 'sequence') }];
    const rightAt = g.result.correctIndex ?? -1;
    const chosenAt = 'optionIndex' in g.answer ? g.answer.optionIndex : -1;
    if (q.kind === 'keyChoice') return [keyChoiceMistake(t, q, q.options[rightAt]!, q.options[chosenAt]!)];
    const chosen = optionWords(t, q, chosenAt);
    const right = optionWords(t, q, rightAt);
    if (!right || !chosen) return [];
    if (q.kind !== 'staffText') return [{ right, chosen }];
    // "Nota 2" is a note with a name; "Esta nota é o Mi?": the name of the note shown
    const name = noteName(noteOfStaffText(q, rightAt).note);
    if (q.ask === 'whichNote') return [{ right: name, chosen: noteName(noteOfStaffText(q, chosenAt).note) }];
    if (q.ask === 'isNote' || q.ask === 'isG') {
      // "Esta nota é o Mi?" — "Sim" means the student took it for a Mi
      const asked = noteName({ letter: q.letter ?? 'G', accidental: 0 });
      return [{ right: name, chosen: q.options[chosenAt] === 'yes' ? asked : t('keyChoice.otherNote') }];
    }
    // "Nota 2" and "Linha" say nothing alone: grouped by part, like the sounds
    return [{ right, chosen, ...(part ? { subject: substageTitle(t, part) } : {}) }];
  });
}

/** The game of a T9 question without its part (a mixed round with no part told). */
function gameOfT9(kind: 'keySignature' | 'keyPairs' | 'place' | 'find') {
  return kind === 'keyPairs' ? 'pairs' : kind === 'find' ? 'find' : 'place';
}
