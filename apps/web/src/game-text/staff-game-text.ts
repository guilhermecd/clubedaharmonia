import type { Movement3, StaffAnswer, StaffTextQuestion } from '@clube/games';
import {
  type Clef,
  type Letter,
  type PitchedNote,
  diatonicDistance,
  diatonicShift,
  midiOf,
  parsePitchedNote,
  samePitchedNote,
  staffPosition,
  whiteKeyNote,
} from '@clube/theory';
import type { TFunction } from 'i18next';
import { clefName, placeInClef, readReason, readsWithClefs, sitsText, whichClefFeedback } from './clef-text';
import { stemFeedback } from './stem-text';
import { MIDDLE_C, positionText, staffNoteName } from './staff-text';
import { noteName } from './treble-reading-text';

export { staffNoteName } from './staff-text';

/** Texts of the staff questions of T3 and T4 (sheets in `docs/trilha`). */
interface FeedbackText {
  title: string;
  line: string;
}

const SOL = parsePitchedNote('G4');

/** "Sol da 2ª linha", "Sol em cima da pauta": the name alone fits two notes of the staff. */
export function staffNoteWithPlace(t: TFunction, pitched: PitchedNote): string {
  const { kind, region, number } = staffPosition(pitched);
  const note = noteName(pitched.note);
  if (samePitchedNote(pitched, MIDDLE_C)) return staffNoteName(t, pitched);
  if (region === 'inside') return t(kind === 'line' ? 'staff.names.ofLine' : 'staff.names.ofSpace', { note, number });
  return t(region === 'below' ? 'staff.names.ofBelow' : 'staff.names.ofAbove', { note });
}

/** The words of an answer: "Linha", "3ª linha", "2º espaço", "Nota 1", "Sim". */
export function staffAnswerText(t: TFunction, answer: StaffAnswer): string {
  const place = /^(line|space|above|below)(\d)$/.exec(answer);
  if (place) {
    const number = Number(place[2]);
    if (place[1] === 'above' || place[1] === 'below') return t(`staff.answers.${place[1]}`, { number });
    return place[1] === 'line' ? t('staff.answers.lineNumber', { number }) : t('staff.answers.spaceNumber', { number });
  }
  // the three moves of four notes (T3 v2.0), one by one: "Subiu, repetiu, desceu"
  const moves = /^(up|same|down)(Up|Same|Down)(Up|Same|Down)$/.exec(answer);
  if (moves) {
    const words = moves
      .slice(1)
      .map((m) => t(`staff.movement.moves.${m.toLowerCase() as 'up' | 'same' | 'down'}`))
      .join(', ');
    return words[0]!.toUpperCase() + words.slice(1);
  }
  return t(
    `staff.answers.${answer as Exclude<StaffAnswer, `${'line' | 'space' | 'above' | 'below'}${number}` | Movement3>}`,
  );
}

/** "na 2ª linha", "no 3º espaço", for the place a question asks about. */
function placeText(t: TFunction, place: StaffAnswer | undefined): string {
  const number = Number(place?.slice(-1));
  return place?.startsWith('line') ? t('staff.line', { number }) : t('staff.space', { number });
}

/** The question of a staff answered with words: "Qual delas é o Ré?", "Qual está na 2ª linha?" */
export function staffTextQuestion(t: TFunction, q: Omit<StaffTextQuestion, 'correctIndex'>): string {
  if (q.ask === 'stemSide') return t(`staff.questions.stemSide.${q.direction ?? 'up'}`);
  if (q.ask === 'whichRegister') {
    return t(`staff.questions.whichRegister.${q.register ?? 'higher'}`, {
      note: noteName({ letter: q.letter ?? 'C', accidental: 0 }),
    });
  }
  const letter = q.ask === 'isG' ? 'G' : q.letter;
  return t(`staff.questions.${q.ask === 'isG' ? 'isNote' : (q.ask as Exclude<typeof q.ask, 'whichRegister'>)}`, {
    note: letter ? noteName({ letter, accidental: 0 }) : '',
    place: placeText(t, q.place),
  });
}

/** The note a staff question with words is about: the one asked for, or the one shown. */
export const noteOfStaffText = (q: Omit<StaffTextQuestion, 'correctIndex'>, right: number): PitchedNote =>
  q.notes[q.options[right] === 'note2' ? 1 : 0]!;

/** Where a note sits, as a full sentence about it. */
function sitsLine(t: TFunction, note: PitchedNote, substage?: string, clef: Clef = 'treble'): string {
  if (readsWithClefs(substage)) return sitsText(t, note, clef);
  const { region, kind } = staffPosition(note);
  if (samePitchedNote(note, MIDDLE_C)) return t('staff.names.middleCLine');
  if (samePitchedNote(note, SOL)) return t('staff.names.solLine');
  if (region === 'below' && kind === 'space') return t('staff.names.lowD');
  if (region === 'above' && kind === 'space') return t('staff.names.highG');
  return t('staff.names.sits', { note: noteName(note.note), position: positionText(t, staffPosition(note)) });
}

/**
 * Notes to light one by one after a mistake, from the Sol of the clef to the right note
 * ("Sol, Lá, Si"). Empty when there is nothing to count: the Sol itself and the notes outside
 * the staff, which have their own explanation.
 */
export function countFromSol(note: PitchedNote): PitchedNote[] {
  if (staffPosition(note).region !== 'inside') return [];
  const steps = diatonicDistance(SOL, note);
  if (steps === 0) return [];
  return Array.from({ length: Math.abs(steps) + 1 }, (_, i) => diatonicShift(SOL, i * Math.sign(steps)));
}

/** Feedback of "Que nota é esta?" on the staff. In T3.3 the neighbours are told from the Sol. */
export function staffNameFeedback(
  t: TFunction,
  note: PitchedNote,
  correct: boolean,
  substage: string | undefined,
  /** T4: the clef of the staff and the name the student chose. */
  { clef = 'treble', chosen }: { clef?: Clef | undefined; chosen?: Letter | undefined } = {},
): FeedbackText {
  const name = staffNoteName(t, note);
  if (correct) return { title: t('staff.names.right', { note: name }), line: sitsLine(t, note, substage, clef) };
  return { title: t('staff.names.wrong', { note: name }), line: staffNameReason(t, note, substage, clef, chosen) };
}

function staffNameReason(
  t: TFunction,
  note: PitchedNote,
  substage: string | undefined,
  clef: Clef = 'treble',
  chosen?: Letter,
): string {
  if (readsWithClefs(substage)) return readReason(t, note, clef, { substage, chosen });
  const steps = diatonicDistance(SOL, note);
  if (substage === 'T3.3' && Math.abs(steps) === 1) {
    return t(steps > 0 ? 'staff.names.aboveSol' : 'staff.names.belowSol');
  }
  const path = countFromSol(note);
  if (path.length === 0) return sitsLine(t, note);
  const { kind, number } = staffPosition(note);
  return t(kind === 'line' ? 'staff.names.countLine' : 'staff.names.countSpace', {
    names: path.map((n) => noteName(n.note)).join(', '),
    number,
    note: noteName(note.note),
  });
}

/** Feedback of a question answered with words (T3.1 to T3.5). */
export function staffTextFeedback(
  t: TFunction,
  q: Omit<StaffTextQuestion, 'correctIndex'>,
  right: StaffAnswer,
  correct: boolean,
  substage?: string,
): FeedbackText {
  const note = q.notes[right === 'note2' ? 1 : 0]!;
  switch (q.ask) {
    case 'lineOrSpace': {
      const kind = right === 'line' ? 'line' : 'space';
      const title = correct
        ? t('staff.correct')
        : t(kind === 'line' ? 'staff.kind.lineTitle' : 'staff.kind.spaceTitle');
      return { title, line: t(`staff.kind.${kind}`) };
    }
    case 'whichLine':
    case 'whichSpace':
    case 'whichPlace':
    case 'noteAt': {
      const { kind, number } = staffPosition(note);
      const line = kind === 'line';
      const numbers = Array.from({ length: number }, (_, i) => i + 1).join(', ');
      const count = t(line ? 'staff.place.countLines' : 'staff.place.countSpaces', { numbers });
      const first = t(line ? 'staff.place.firstLine' : 'staff.place.firstSpace');
      if (q.ask === 'noteAt') {
        const note = right === 'note1' ? 1 : 2;
        return correct
          ? { title: t('staff.correct'), line: t('staff.place.noteIs', { number: note, place: placeText(t, q.place) }) }
          : { title: t('staff.pair.wrong', { number: note }), line: number === 1 ? first : count };
      }
      if (!correct) {
        return {
          title: t(line ? 'staff.place.lineWrong' : 'staff.place.spaceWrong', { number }),
          line: number === 1 ? first : count,
        };
      }
      return {
        title: t(line ? 'staff.place.lineRight' : 'staff.place.spaceRight', { number }),
        line: number === 1 ? first : line && number === 3 ? t('staff.place.middle') : count,
      };
    }
    case 'higher':
    case 'lower': {
      const number = right === 'note1' ? 1 : 2;
      const high = q.ask === 'higher';
      return correct
        ? { title: t('staff.correct'), line: t(high ? 'staff.pair.higher' : 'staff.pair.lower', { number }) }
        : {
            title: t('staff.pair.wrong', { number }),
            line: t(high ? 'staff.pair.higherWrong' : 'staff.pair.lowerWrong'),
          };
    }
    case 'compare': {
      const high = right === 'higher';
      return correct
        ? { title: t('staff.correct'), line: t(high ? 'staff.pair.higher' : 'staff.pair.lower', { number: 2 }) }
        : {
            title: t(high ? 'staff.pair.isHigher' : 'staff.pair.isLower'),
            line: t(high ? 'staff.pair.secondHigher' : 'staff.pair.secondLower'),
          };
    }
    case 'whichNote': {
      const number = right === 'note1' ? 1 : 2;
      return correct
        ? { title: t('staff.names.whichRight', { number }), line: sitsLine(t, note, substage, q.clefSign) }
        : { title: t('staff.pair.wrong', { number }), line: staffNameReason(t, note, substage, q.clefSign) };
    }
    case 'isNote':
    case 'isG': {
      const name = staffNoteName(t, note);
      const title = t(correct ? 'staff.names.right' : 'staff.names.isNote', { note: name });
      return {
        title,
        line:
          right === 'yes' ? sitsLine(t, note, substage, q.clefSign) : staffNameReason(t, note, substage, q.clefSign),
      };
    }
    case 'compareClefs': {
      const first = staffNoteName(t, q.notes[0]!);
      const second = staffNoteName(t, q.notes[1]!);
      if (right === 'same') {
        const line = t('staff.sameNote.sameKey', { note: first });
        return { title: t(correct ? 'staff.correct' : 'staff.sameNote.isSame'), line };
      }
      const high = right === 'higher';
      return {
        title: correct ? t('staff.correct') : t(high ? 'staff.pair.isHigher' : 'staff.pair.isLower'),
        line: t(high ? 'staff.sameNote.higher' : 'staff.sameNote.lower', { first, second }),
      };
    }
    case 'direction': {
      const up = right === 'ascending';
      return {
        title: correct ? t('staff.correct') : t(up ? 'staff.direction.up' : 'staff.direction.down'),
        line: t(up ? 'staff.direction.upLine' : 'staff.direction.downLine'),
      };
    }
    case 'compareSame': {
      if (right === 'same') {
        return { title: t(correct ? 'staff.correct' : 'staff.sameNote.isSame'), line: t('staff.sameClef.same') };
      }
      const high = right === 'higher';
      return {
        title: correct ? t('staff.correct') : t(high ? 'staff.pair.isHigher' : 'staff.pair.isLower'),
        line: t(high ? 'staff.pair.secondHigher' : 'staff.pair.secondLower'),
      };
    }
    case 'clefLine':
      return { title: correct ? t('staff.correct') : t('staff.clefLine.wrong'), line: t('staff.clefLine.line') };
    case 'whichRegister': {
      const number = right === 'note1' ? 1 : 2;
      const line = t(`staff.register.${q.register ?? 'higher'}`, { note: noteName(note.note), number });
      return { title: correct ? t('staff.names.whichRight', { number }) : t('staff.pair.wrong', { number }), line };
    }
    case 'keyOrder': {
      const left = right === 'note1Left';
      return {
        title: correct ? t('staff.correct') : t(left ? 'staff.keyOrder.wrongLeft' : 'staff.keyOrder.wrongRight'),
        line: t(left ? 'staff.keyOrder.lowFirst' : 'staff.keyOrder.highFirst'),
      };
    }
    case 'stemDirection':
    case 'stemSide':
    case 'whichStem':
      return stemFeedback(t, q, right, correct);
    case 'whichClef':
      return whichClefFeedback(t, q, right as Clef, correct);
    case 'whichOutside': {
      const place = staffAnswerText(t, right);
      const line = right.includes('Line');
      return correct
        ? { title: t('staff.correct'), line: t(line ? 'staff.outside.isLine' : 'staff.outside.is', { place }) }
        : {
            title: t(line ? 'staff.outside.wrongLine' : 'staff.outside.wrong', { place }),
            line: t('staff.outside.count'),
          };
    }
    case 'movement': {
      const answer = staffAnswerText(t, right).toLowerCase();
      const names = q.notes.map((n) => noteName(n.note)).join(', ');
      // T3.2: the names are taught only in T3.3
      if (substage === 'T3.2') {
        return correct
          ? { title: t('staff.correct'), line: t('staff.movement.wrong', { answer }) }
          : { title: t('staff.movement.wrong', { answer }), line: t('staff.movement.look') };
      }
      return correct
        ? {
            title: t('staff.correct'),
            line: `${t('staff.movement.notes', { names })} ${t('staff.movement.wrong', { answer })}`,
          }
        : { title: t('staff.movement.wrong', { answer }), line: t('staff.movement.notes', { names }) };
    }
    case 'whichLedger': {
      const answer = staffAnswerText(t, right);
      return correct
        ? {
            title: t('staff.correct'),
            line: t('staff.read.ledgerAt', { place: placeInClef(t, note, q.clefSign ?? 'treble') }),
          }
        : { title: t('staff.read.ledgerWrong', { answer }), line: t('staff.read.ledgerCount') };
    }
  }
}

/** Feedback of "Qual nota fica logo acima desta?" (T4 v2.0, VIZ): the name, and where it comes from. */
export function neighbourFeedback(
  t: TFunction,
  shown: PitchedNote,
  neighbour: 'above' | 'below',
  correct: boolean,
): FeedbackText {
  const right = diatonicShift(shown, neighbour === 'above' ? 1 : -1);
  const note = noteName(right.note);
  return {
    title: t(correct ? 'staff.names.right' : 'staff.names.wrong', { note }),
    line: t(neighbour === 'above' ? 'staff.neighbour.above' : 'staff.neighbour.below', {
      shown: noteName(shown.note),
      note,
    }),
  };
}

/** "A 1ª linha", "O 2º espaço", "A linha a mais": the place of a note, starting a sentence. */
function placeStart(t: TFunction, note: PitchedNote): string {
  const { kind, region, number } = staffPosition(note);
  if (region === 'inside') return t(kind === 'line' ? 'staff.touch.line' : 'staff.touch.space', { number });
  if (kind === 'line') return t('staff.touch.ledger');
  return t(region === 'below' ? 'staff.touch.below' : 'staff.touch.above');
}

/** Names of the note asked and the key tapped; with the same name, "Mi de baixo" and "Mi de cima". */
export function touchNames(
  t: TFunction,
  asked: PitchedNote,
  tapped: number,
): { note: string; chosen: string | undefined } {
  const key = whiteKeyNote(tapped);
  const note = staffNoteName(t, asked);
  if (!key) return { note, chosen: undefined };
  const name = noteName(key.note);
  if (key.note.letter !== asked.note.letter || tapped === midiOf(asked)) return { note, chosen: name };
  const upper = t('staff.touch.upper', { note: name });
  const lower = t('staff.touch.lower', { note: name });
  return tapped > midiOf(asked) ? { note: lower, chosen: upper } : { note: upper, chosen: lower };
}

/**
 * Feedback of T3.6: "Você tocou o Mi de cima. A 1ª linha é o Mi de baixo." With a `clef` (T4.7),
 * it says which one: "A 3ª linha da clave de fá é o Ré."
 */
export function staffTouchFeedback(
  t: TFunction,
  asked: PitchedNote,
  tapped: number,
  correct: boolean,
  clef?: Clef,
): FeedbackText {
  const name = staffNoteName(t, asked);
  if (correct)
    return {
      title: t('staff.names.right', { note: name }),
      line: clef ? sitsText(t, asked, clef) : sitsLine(t, asked),
    };
  const { note, chosen } = touchNames(t, asked, tapped);
  if (clef && chosen) {
    const { kind, region, number } = staffPosition(asked, clef);
    const line =
      region === 'inside'
        ? t(kind === 'line' ? 'staff.touch.clefLine' : 'staff.touch.clefSpace', {
            chosen,
            note,
            number,
            clef: clefName(t, clef),
          })
        : t('staff.touch.otherSits', { chosen, note, position: placeInClef(t, asked, clef) });
    return { title: t('staff.names.wrong', { note }), line };
  }
  return {
    title: t('staff.names.wrong', { note }),
    line: chosen ? t('staff.touch.other', { chosen, note, place: placeStart(t, asked) }) : t('staff.touch.black'),
  };
}

/** The API's plain note as a theory note. */
export function pitchedFrom(n: { letter: string; octave: number }): PitchedNote {
  return { note: { letter: n.letter as Letter, accidental: 0 }, octave: n.octave };
}
