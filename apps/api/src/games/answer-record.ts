import {
  type TrailAnswer,
  type TrailGrade,
  type TrailQuestion,
  chordKeysRight,
  keySequenceCounts,
  pathStepsRightOf,
  missedCard,
  scaleSequenceRight,
  missedNote,
  optionSetRight,
  soundSequenceRight,
  writtenNotesRight,
} from '@clube/games';
import { type PitchedNote, accidentalOfSign, noteAtStep, pitchedNote, totalUnits } from '@clube/theory';
import type { Prisma } from '../generated/prisma/client.js';
import type { AnswerResultDto, SubmitAnswerDto } from './dto/answer.dto.js';
import type { StoredQuestion } from './stored-question.js';

/*
 * What an answer records: the answer read from the request, the question with the note it asked
 * (the weekly report counts it) and the evidence of learning (objective, family, competencies,
 * and the parts right of an answer with several parts).
 */

/** The answer in a request; undefined without one. */
export function trailAnswer({
  keys,
  optionIndex,
  step,
  sign,
  pairs,
  names,
  order,
  optionIndexes,
  steps,
  keySigns,
  notes,
}: SubmitAnswerDto): TrailAnswer | undefined {
  if (keySigns !== undefined) return { keySigns: keySigns.map(({ sign, step }) => ({ sign, step })) };
  if (notes !== undefined) return { notes: notes.map(({ step, sign }) => ({ step, sign })) };
  if (steps !== undefined) return { steps };
  if (order !== undefined) return { order };
  if (optionIndexes !== undefined) return { optionIndexes };
  if (keys !== undefined) return { keys };
  if (optionIndex !== undefined) return { optionIndex };
  if (step !== undefined) return sign !== undefined ? { step, sign } : { step };
  if (pairs !== undefined) return { pairs };
  return names !== undefined ? { names } : undefined;
}

/**
 * The grade of an answer as the device gets it: ✓ ~ ✗, what was right, whether the round ended
 * and the right answers so far. The same for an answer graded now and for one sent again.
 */
export function answerResult(grade: TrailGrade, finished: boolean, correctCount: number): AnswerResultDto {
  return {
    isCorrect: grade.result === 'correct',
    result: grade.result,
    ...(grade.correctIndex !== undefined ? { correctIndex: grade.correctIndex } : {}),
    ...(grade.correctKeys ? { correctKeys: [...grade.correctKeys] } : {}),
    ...(grade.correctSteps ? { correctSteps: [...grade.correctSteps] } : {}),
    ...(grade.correctPairs ? { correctPairs: [...grade.correctPairs] } : {}),
    ...(grade.correctNames ? { correctNames: [...grade.correctNames] } : {}),
    ...(grade.correctOrder ? { correctOrder: [...grade.correctOrder] } : {}),
    ...(grade.correctIndexes ? { correctIndexes: [...grade.correctIndexes] } : {}),
    ...(grade.correctSign ? { correctSign: grade.correctSign } : {}),
    ...(grade.correctSigns ? { correctSigns: grade.correctSigns.map((s) => ({ ...s })) } : {}),
    ...(grade.correctNotes ? { correctNotes: grade.correctNotes.map((n) => ({ ...n })) } : {}),
    finished,
    correctCount,
  };
}

/** True when two answers are the same (the same fields, the same values, in the same order). */
export const sameAnswer = (a: TrailAnswer, b: TrailAnswer): boolean => canonical(a) === canonical(b);

const canonical = (answer: TrailAnswer) =>
  JSON.stringify(Object.entries(answer).sort(([x], [y]) => x.localeCompare(y)));

/** What the API expects as the answer to a question, for whoever sent something else. */
export function answerHelp(question: TrailQuestion): string {
  if (question.kind === 'find' && (question.prompt.type === 'path' || question.prompt.type === 'scalePath'))
    return `send keys: ${question.taps} key(s) of the keyboard, one per step, a key may come again`;
  if (question.kind === 'scaleSequence') {
    const places = question.slots.filter((s) => s === null).length;
    return question.reusable
      ? `send order: ${places} item(s) of the bank, by position, any of them many times`
      : `send order: ${places} item(s) of the bank, by position, each one once`;
  }
  if (question.kind === 'find' && question.multiSelect) return 'send keys: every key selected, each once';
  if (question.kind === 'find') return `send keys: ${question.taps} key(s)`;
  if (question.kind === 'keySignature')
    return 'send keySigns: the signs written after the given one, in order (sign and step); [] for an empty key signature';
  if (question.kind === 'keyPairs') return 'send pairs: the position of a different card for each card';
  if (question.kind === 'place' && question.prompt.type === 'row')
    return `send steps: ${question.targets.length} place(s), from ${question.minStep} to ${question.maxStep}, in order`;
  if (question.kind === 'pitch' && question.correctSet) return 'send optionIndexes: one or more different options';
  if (question.kind === 'place' && question.prompt.type === 'chord')
    return `send notes: ${question.targets.length} different places (from ${question.minStep} to ${question.maxStep}), each with its sign`;
  if (question.kind === 'place' && question.signs)
    return `send step (from ${question.minStep} to ${question.maxStep}) and sign: none, sharp, flat or natural`;
  if (question.kind === 'place') return `send step: from ${question.minStep} to ${question.maxStep}`;
  if (question.kind === 'notePairs') return 'send pairs: the position of a different name for each name';
  if (question.kind === 'pathSequence') return `send order: ${question.steps.length} card(s), each one once`;
  if (question.kind === 'pairs') return 'send pairs: the position of a different name for each card';
  if (question.kind === 'rhythmPairs') return 'send pairs: the position of a different partner for each card';
  if (question.kind === 'fill')
    return `send order: ${question.pieces} piece(s) of the bank, by position, any of them many times`;
  if (question.kind === 'rhythmSequence')
    return `send order: ${question.places} card(s) of the bank, by position, any of them many times`;
  if (question.kind === 'sequence') return `send names: ${question.notes.length} of the cards, each one once`;
  if (question.kind === 'keySequence') return `send keys: ${question.notes.length} key(s), in order`;
  if (question.kind === 'soundSequence') {
    return question.ask === 'path'
      ? `send order: ${question.places} arrow(s), each one of the arrows by its position`
      : `send order: the ${question.places} cards, each one once`;
  }
  if (question.kind === 'listen' && question.correctSet) {
    return `send optionIndexes: ${question.correctSet.length} different options`;
  }
  return 'send optionIndex: one of the options';
}

/** The note a question asks to read or to write on the staff, if it does. With several notes, the first one missed. */
function noteRead(q: TrailQuestion, answer: TrailAnswer): PitchedNote | undefined {
  if (q.kind === 'staff' || q.kind === 'sameNote') return q.note;
  // T12: a chord is not one note read
  if (q.kind === 'place' && q.prompt.type === 'chord') return undefined;
  if (q.kind === 'place' && q.prompt.type === 'spelled') {
    // T7 (P4): the note asked for, with its sign
    const at = noteAtStep(q.targets[0]!, q.clefSign ?? 'treble');
    return pitchedNote(at.note.letter, at.octave, accidentalOfSign(q.prompt.sign) ?? 0);
  }
  if (q.kind === 'place' && q.targetSign) {
    // T8 (EM40, EM46): the degree asked for, with the sign of its spelling
    const at = noteAtStep(q.targets[0]!, q.clefSign ?? 'treble');
    return pitchedNote(at.note.letter, at.octave, accidentalOfSign(q.targetSign) ?? 0);
  }
  if (q.kind === 'place') return noteAtStep(q.targets[0]!, q.clefSign ?? 'treble');
  if (q.kind === 'pairs') return q.cards[missedCard(q.matches, answer)]!.note;
  if (q.kind === 'sequence') return q.notes[missedNote(q.answer, answer)];
  if (q.kind === 'keySequence') {
    const keys = 'keys' in answer ? answer.keys : [];
    return q.notes[
      Math.max(
        0,
        q.targets.findIndex((key, i) => keys[i] !== key),
      )
    ];
  }
  if (q.kind === 'spot') return q.options[q.correctIndex]?.note;
  if (q.kind === 'staffText' && (q.ask === 'isNote' || q.ask === 'isG' || q.ask === 'whichLedger')) return q.notes[0];
  if (q.kind === 'staffText' && q.ask === 'whichNote') return q.notes[q.correctIndex];
  if (q.kind === 'find' && q.prompt.type === 'staff') return q.prompt.note;
  return undefined;
}

/** A note as the weekly report counts it (flat: letter, accidental, octave). */
const pitched = (p: PitchedNote) => ({ letter: p.note.letter, accidental: p.note.accidental, octave: p.octave });

/**
 * What is stored in `answers.question`: the whole question with its answer. Questions that
 * read a note on the staff keep it at the top as `note`, which the weekly report counts; on the
 * bass clef the note says so (without `clef`, treble).
 */
export function questionJson(q: TrailQuestion, answer: TrailAnswer) {
  const note = noteRead(q, answer);
  const on = q.kind === 'pairs' ? q.cards[missedCard(q.matches, answer)]! : q.kind === 'find' ? q.prompt : q;
  const clef = 'clefSign' in on && on.clefSign ? { clef: on.clefSign } : {};
  return JSON.parse(JSON.stringify(note ? { ...q, note: { ...pitched(note), ...clef } } : q)) as object;
}

/**
 * The parts of an answer, kept for the diagnosis: in a sequence on the keys, the exact keys and
 * the keys of the right name at their place, apart (a ✓ in every competency is never assumed).
 */
export function componentsOf(question: TrailQuestion, answer: TrailAnswer) {
  // T5 v2.0 (FILL): the length built and its rests, against those asked for (~ is near, never ✓)
  if (question.kind === 'fill' && 'order' in answer) {
    const pieces = answer.order.map((i) => question.bank[i]!);
    return {
      components: {
        units: totalUnits(pieces),
        total: question.units,
        rests: pieces.filter((p) => p.rest).length,
        restsAsked: question.rests,
        // T6.7: the dotted figures, against those asked for
        ...(question.dotted === undefined
          ? {}
          : { dotted: pieces.filter((p) => p.dotted).length, dottedAsked: question.dotted }),
      },
    };
  }
  // T5 v2.0 (RS) and T6 (O6): the cards right in their place, out of all
  if (question.kind === 'rhythmSequence' && 'order' in answer) {
    return {
      components: {
        right: question.answer.filter((card, i) => answer.order[i] === card).length,
        total: question.places,
      },
    };
  }
  // T5 v2.0 (EP, RP): the links right, out of 3
  if (question.kind === 'rhythmPairs' && 'pairs' in answer) {
    return {
      components: {
        right: question.matches.filter((m, i) => answer.pairs[i] === m).length,
        total: question.matches.length,
      },
    };
  }
  // T7.10 (Q2, Q5): the places right, out of all
  if (question.kind === 'pathSequence' && 'order' in answer) {
    return {
      components: {
        right: question.answer.filter((card, i) => answer.order[i] === card).length,
        total: question.answer.length,
      },
    };
  }
  // T7 (E2, E5): the links right, out of 3
  if (question.kind === 'notePairs' && 'pairs' in answer) {
    return {
      components: {
        right: question.matches.filter((m, i) => answer.pairs[i] === m).length,
        total: question.matches.length,
      },
    };
  }
  // T7.10 (Q1, Q4, pitch_path): the steps right, each from the key chosen before, out of all
  // T8 (EM14–EM16, EM26, EM27, EM33, EM34): the same, the steps of the scale never told
  if (
    question.kind === 'find' &&
    (question.prompt.type === 'path' || question.prompt.type === 'scalePath') &&
    'keys' in answer
  ) {
    return { components: { right: pathStepsRightOf(question, answer.keys), total: question.taps } };
  }
  // T8 (Monte a sequência): the empty places right, out of all (EM61: by their conditions)
  if (question.kind === 'scaleSequence' && 'order' in answer) {
    return {
      components: {
        right: scaleSequenceRight(question, answer.order),
        total: question.slots.filter((s) => s === null).length,
      },
    };
  }
  // T12 (TR43): the notes with their exact place and sign, out of two
  if (question.kind === 'place' && question.prompt.type === 'chord' && 'notes' in answer) {
    return { components: { right: writtenNotesRight(question, answer.notes), total: question.targets.length } };
  }
  // T7 (P4) and T8 (EM40, EM46): the place and the sign, apart
  if (question.kind === 'place' && question.signs && 'step' in answer) {
    const sign = question.prompt.type === 'spelled' ? question.prompt.sign : question.targetSign;
    return {
      components: {
        place: answer.step === question.targets[0],
        sign: 'sign' in answer && answer.sign === sign,
      },
    };
  }
  // T1 v2.0 (ATO, TO, DO): the places right, out of all (DO: the moves, x/n)
  if (question.kind === 'soundSequence' && 'order' in answer) {
    return { components: { right: soundSequenceRight(question, answer.order), total: question.places } };
  }
  // T1 v2.0 (X2): the properties right, out of two
  if (question.kind === 'listen' && question.correctSet && 'optionIndexes' in answer) {
    return {
      components: {
        right: optionSetRight(question.correctSet, answer.optionIndexes),
        total: question.correctSet.length,
      },
    };
  }
  // T3 v2.0 (SN): the names right in their place, out of all (a name has no octave to count apart)
  // T2 v2.0 (V5): the places after the given name, right in their place, out of those
  if (question.kind === 'sequence' && 'given' in question && 'names' in answer) {
    const right = question.answer.filter((name, i) => i > 0 && answer.names[i] === name).length;
    return { components: { right, total: question.answer.length - 1 } };
  }
  if (question.kind === 'sequence' && 'reusableCards' in question && question.reusableCards && 'names' in answer) {
    const right = question.answer.filter((name, i) => answer.names[i] === name).length;
    return { components: { right, total: question.answer.length } };
  }
  // T12 (TR54): the notes of the chord found, whatever their octave, and the keys that are not of it
  if (question.kind === 'find' && question.prompt.type === 'chord' && question.prompt.anyOctave && 'keys' in answer) {
    const { right, total } = chordKeysRight(question.targets, answer.keys);
    return { components: { right, missed: total - right, wrong: answer.keys.length - right, total } };
  }
  // T2 v2.0 (R3): the keys right, the ones missed and the wrong ones, apart (never more score)
  if (question.kind === 'find' && question.multiSelect && 'keys' in answer) {
    const targets = new Set(question.targets);
    const right = answer.keys.filter((k) => targets.has(k)).length;
    return {
      components: { right, missed: targets.size - right, wrong: answer.keys.length - right, total: targets.size },
    };
  }
  if (question.kind !== 'keySequence' || !('keys' in answer)) return {};
  const { exact, named } = keySequenceCounts(question.targets, answer.keys);
  return { components: { right: exact, named, total: question.targets.length } };
}

/**
 * The evidence columns of an answer, from what the question was drawn as (`planned.evidence`).
 * A question drawn without evidence (Treino livre of older parts) records none.
 */
export function evidenceOf(planned: StoredQuestion, answer: TrailAnswer): Partial<Prisma.AnswerUncheckedCreateInput> {
  const { evidence, question } = planned;
  if (!evidence) return {};
  return {
    objectiveId: evidence.objective,
    family: evidence.family,
    originObjectiveId: evidence.origin ?? null,
    competencies: [...evidence.competencies],
    modality: evidence.modality ?? 'visual',
    preparatory: evidence.preparatory ?? false,
    ...componentsOf(question, answer),
  };
}
