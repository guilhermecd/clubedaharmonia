import { type NameStimulus, noteInClef } from '@clube/games';
import { type Clef, type PitchedNote, otherClef, parsePitchedNote, stemOf } from '@clube/theory';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { playKey, playNote } from '../audio/piano';
import { Icon } from '../components/atoms';
import { AnswerGrid, type KeyMark, PianoKeyboard, Staff, type StaffNote, TwoStaves } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import {
  gapText,
  keyChoiceFeedback,
  keyChoiceText,
  keysAsked,
  letterName,
  nameFeedback,
  nameQuestionText,
} from '../game-text/keyboard-text';
import { clefName, countToNote, readsWithClefs } from '../game-text/clef-text';
import { optionWords } from '../game-text/option-words';
import { stemStaffText } from '../game-text/stem-text';
import {
  countFromSol,
  staffNameFeedback,
  staffNoteName,
  neighbourFeedback,
  staffTextFeedback,
  staffTextQuestion,
} from '../game-text/staff-game-text';
import { noteName } from '../game-text/treble-reading-text';
import { type QuestionViewProps, highlightNote, shortcutsHint } from './question-view';
import { useStaffPlayer } from './staff-player';
import { textAnswerKeys } from './text-keyboard';

const SOL = parsePitchedNote('G4');

/** Relâmpago: up to 4 answers under a staff, a lit key or a text. */
export function LightningView({
  question,
  game,
  part,
  paused,
  errorLine,
  frame,
}: QuestionViewProps<'staff' | 'staffText' | 'keyChoice' | 'name'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const wrong = grade ? !grade.result.isCorrect : false;

  // Relâmpago with a lit key: the key sounds when the question shows up. Browsers block sound
  // before the first tap, so the 1st question stays silent (the "Ouvir" of the feedback plays it).
  const litToPlay =
    question.kind === 'name' && question.stimulus.type === 'key'
      ? question.stimulus.keyboard.lit[0]
      : question.kind === 'keyChoice' && question.ask === 'isKey'
        ? question.keyboard.lit[0]
        : undefined;
  useEffect(() => {
    if (litToPlay === undefined) return;
    const activated = (navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
    if (activated ?? current > 0) void playKey(litToPlay);
  }, [litToPlay, current]);

  // after a mistake on the staff: count up to the note, lighting one by one
  const clef = ('clefSign' in question && question.clefSign) || 'treble';
  const path =
    question.kind !== 'staff' || question.neighbour
      ? []
      : readsWithClefs(part)
        ? countToNote(question.note, clef)
        : countFromSol(question.note);
  const { litEvent, playStaffNotes } = useStaffPlayer(wrong ? path : [], current);

  const chosenIndex = grade && 'optionIndex' in grade.answer ? grade.answer.optionIndex : undefined;
  const pendingIndex = game.pending && 'optionIndex' in game.pending ? game.pending.optionIndex : undefined;
  /** One note, or the two of T3.2 in order, lighting as they sound. */
  const playShown = (notes: readonly PitchedNote[]) => (notes.length > 1 ? playStaffNotes(notes) : playNote(notes[0]!));
  const choose = (index: number) => {
    if (!grade && game.pending === undefined) {
      // "Toda tecla tocada soa": choosing Tecla 2 plays it
      if (question.kind === 'keyChoice' && question.ask === 'whichKey') void playKey(question.keyboard.lit[index]!);
      if (question.kind === 'staff') void playNote(question.note);
      // a staff without a clef (T3 v2.0) shows places, not pitches: nothing sounds
      if (question.kind === 'staffText' && question.ask === 'clefLine') void playNote(SOL);
      else if (question.kind === 'staffText' && question.ask !== 'whichClef' && !question.silent)
        void playShown(question.notes);
    }
    game.answer({ optionIndex: index });
  };

  // "Qual é a clave?": the note sounds only once the clef, and so its octave, is known
  const clefAnswer =
    question.kind === 'staffText' && question.ask === 'whichClef' && grade
      ? (question.options[grade.result.correctIndex ?? 0] as Clef)
      : undefined;
  useEffect(() => {
    if (clefAnswer && question.kind === 'staffText') void playNote(noteInClef(question, clefAnswer));
    // once per answer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clefAnswer, current]);

  const answerWords = question.options.map((_, i) => optionWords(t, question, i) ?? '');
  // notes far from the staff come in these parts: the same height in every question
  const tall = part === 'T4.3' || part === 'T4.4';
  // 3 narrow answers: ✓ and ✗ go over the words
  const threeWords = question.options.length === 3;
  // T3 v2.0 (CT): each option is the keyboard with the keys of the two notes marked "1" and "2",
  // the two side by side; the words stay for screen readers
  const keyOrder = question.kind === 'staffText' && question.ask === 'keyOrder' ? question.keyboard : undefined;
  const keyOrderOption = (i: number) => {
    if (!keyOrder || question.kind !== 'staffText') return null;
    const [low, high] = keyOrder.lit as [number, number];
    const left = question.options[i] === 'note1Left';
    return (
      <span className="flex w-full flex-col pt-8 pb-2" aria-hidden="true">
        <PianoKeyboard
          view={keyOrder}
          fit
          mini
          numbers={left ? [low, high] : [high, low]}
          label={t('staff.keyOrder.label', {
            side: t(left ? 'staff.keyOrder.left' : 'staff.keyOrder.right'),
            other: t(left ? 'staff.keyOrder.right' : 'staff.keyOrder.left'),
          })}
          noteName={(n) => noteName(n.note)}
        />
      </span>
    );
  };
  let title: ReactNode;
  let stimulus: ReactNode;
  let feedbackText: { title: string; line: string } | undefined;
  let listen: (() => void) | undefined = () => {};
  if (question.kind === 'staff') {
    const { note, neighbour } = question;
    title = t(
      neighbour === 'above'
        ? 'lightning.questionNeighbourAbove'
        : neighbour === 'below'
          ? 'lightning.questionNeighbourBelow'
          : 'lightning.questionTrebleReading',
    );
    // after a mistake, the notes from the Sol to this one, lighting one by one
    const counting = wrong && path.length > 0;
    const notes: StaffNote[] = counting
      ? path.map((n, i) => ({
          note: n,
          tone: litEvent === i ? 'lit' : i === path.length - 1 ? 'correct' : 'plain',
        }))
      : [{ note, tone: grade?.result.isCorrect ? 'correct' : undefined }];
    const name = staffNoteName(t, note);
    stimulus = (
      <Staff
        notes={notes}
        clef={clef}
        tall={tall}
        label={
          counting
            ? t('staff.countLabel', { note: name })
            : grade
              ? t('lightning.staffLabelAnswered', { note: name, clef: clefName(t, clef) })
              : t('lightning.staffLabel', { clef: clefName(t, clef) })
        }
      />
    );
    if (grade && neighbour) feedbackText = neighbourFeedback(t, note, neighbour, grade.result.isCorrect);
    else if (grade)
      feedbackText = staffNameFeedback(t, note, grade.result.isCorrect, part, {
        clef,
        chosen: question.options[chosenIndex ?? -1],
      });
    listen = () => void (counting ? playStaffNotes(path) : playNote(note));
  } else if (question.kind === 'staffText') {
    const answer = grade ? question.options[grade.result.correctIndex ?? 0] : undefined;
    // "Qual é a clave?": the staff has no clef until the answer, and its note no octave
    const rightClef = question.ask === 'whichClef' ? (answer as Clef | undefined) : clef;
    // "Em que linha a clave de sol marca o Sol?": a staff without notes; the Sol comes with the answer
    const clefLine = question.ask === 'clefLine';
    const notes =
      question.ask === 'whichClef' && rightClef
        ? [noteInClef(question, rightClef)]
        : clefLine
          ? grade
            ? [SOL]
            : []
          : question.notes;
    title =
      question.letter && question.ask !== 'whichClef'
        ? highlightNote(staffTextQuestion(t, question), question.letter)
        : staffTextQuestion(t, question);
    const two = notes.length > 1;
    const writtenName = question.ask === 'whichClef' && question.letter ? letterName(question.letter) : undefined;
    // the missing stem comes with the answer; two stems are there from the start
    const asksStem = question.ask === 'stemDirection' || question.ask === 'stemSide';
    const stems = question.stems ?? (asksStem ? [grade ? stemOf(question.notes[0]!, 'treble') : null] : undefined);
    const twoClefs = question.ask === 'compareClefs';
    stimulus = twoClefs ? (
      <TwoStaves notes={notes.map((note, i) => ({ note, clef: i ? otherClef(clef) : clef }))} sounding={litEvent} />
    ) : (
      <Staff
        clef={question.clef || (writtenName && rightClef) ? (rightClef ?? null) : null}
        tall={tall}
        notes={notes.map((note, i) => ({
          note,
          tone:
            two && litEvent === i
              ? 'lit'
              : grade?.result.isCorrect && (!two || answer === `note${i + 1}`)
                ? 'correct'
                : undefined,
          label: two ? String(i + 1) : writtenName,
          ...(stems ? { stem: stems[i] } : {}),
        }))}
        label={
          clefLine
            ? t(grade ? 'staff.clefLine.answeredLabel' : 'staff.clefLine.label')
            : stems
              ? stemStaffText(t, question, Boolean(grade))
              : two
                ? t('staff.twoNotesLabel')
                : writtenName && !grade
                  ? t('staff.namedNoClefLabel', { note: writtenName })
                  : question.clef || writtenName
                    ? t('lightning.staffLabel', { clef: clefName(t, rightClef ?? 'treble') })
                    : t('staff.noClefLabel')
        }
      />
    );
    if (answer && grade) feedbackText = staffTextFeedback(t, question, answer, grade.result.isCorrect, part);
    listen = question.silent ? undefined : () => void (clefLine ? playNote(SOL) : playShown(notes));
  } else if (question.kind === 'keyChoice') {
    const { lit } = question.keyboard;
    const two = question.ask === 'whichKey';
    const counting = question.ask === 'countNotes';
    title = question.letter ? highlightNote(keyChoiceText(t, question), question.letter) : keyChoiceText(t, question);
    const rightAt = grade?.result.correctIndex ?? 0;
    const marks: Record<number, KeyMark> = {};
    if (grade) {
      if (two) {
        marks[lit[rightAt]!] = 'correct';
        if (!grade.result.isCorrect) marks[lit[1 - rightAt]!] = 'wrong';
      } else if (counting) for (const key of keysAsked(question)) marks[key] = 'correct';
      else if (grade.result.isCorrect) for (const key of lit) marks[key] = 'correct';
      feedbackText = keyChoiceFeedback(t, question, question.options[rightAt]!, grade.result.isCorrect);
    }
    const count = question.keyboard.whiteKeys;
    stimulus = (
      <PianoKeyboard
        view={question.keyboard}
        marks={marks}
        numbers={two ? lit : undefined}
        // only to look at: two octaves fit the screen, so the Dós can be counted
        fit={counting}
        label={
          two
            ? t('keyboard.twoLitLabel', { count })
            : question.ask === 'countBlacks'
              ? t('keyboard.groupLitLabel', { count })
              : undefined
        }
        noteName={(n) => noteName(n.note)}
      />
    );
    listen = () => void playKey(two ? lit[rightAt]! : counting ? keysAsked(question)[0]! : lit[0]!);
  } else {
    const st = question.stimulus;
    const right = grade ? question.options[grade.result.correctIndex ?? 0]! : undefined;
    title = nameQuestionText(t, st);
    if (st.type === 'key') {
      const lit = st.keyboard.lit[0]!;
      stimulus = (
        <PianoKeyboard
          view={st.keyboard}
          marks={grade?.result.isCorrect ? { [lit]: 'correct' } : {}}
          noteName={(n) => noteName(n.note)}
        />
      );
      listen = () => void playKey(lit);
    } else if (grade && right) {
      // after the answer, the names are shown on the keyboard
      const keys = textAnswerKeys(st, right);
      stimulus = (
        <PianoKeyboard
          view={keys.view}
          marks={{ [keys.answer]: 'correct' }}
          label={t('names.answeredKeys', {
            given: letterName(st.type === 'gap' ? right : st.type === 'between' ? st.low : st.letter),
            note: letterName(right),
          })}
          noteName={(n) => noteName(n.note)}
        />
      );
      listen = () => void playKey(keys.answer);
    } else if (st.type === 'gap') {
      stimulus = (
        <p aria-label={t('names.gapLabel')} className="text-[32px] leading-10 font-extrabold tracking-tight">
          {gapText(st.sequence)}
        </p>
      );
    }
    if (grade && right) feedbackText = nameFeedback(t, st, right, grade.result.isCorrect);
  }

  return (
    <RoundTemplate
      {...frame}
      question={title}
      stimulus={stimulus}
      // notes far from the staff need a taller drawing; so do the keyboards of CT and the 4
      // movements of TR (T3 v2.0)
      // T2.5 v2.0: the longer questions about the order of the names, and the keyboard after them
      tight={
        (readsWithClefs(part) ||
          Boolean(keyOrder) ||
          (question.kind === 'staffText' && question.ask === 'movement') ||
          (question.kind === 'name' && saysTheWay(question.stimulus))) &&
        Boolean(grade)
      }
      answers={
        <>
          <AnswerGrid
            key={current}
            options={answerWords}
            compact={
              answerWords.some((w) => w.length > 8) || (question.kind === 'staffText' && question.ask === 'stemSide')
            }
            correctIndex={grade?.result.correctIndex}
            chosenIndex={chosenIndex}
            pendingIndex={pendingIndex}
            onChoose={choose}
            columns={threeWords ? 3 : 2}
            cornerMark={(question.kind === 'staffText' && question.ask === 'whichClef') || Boolean(keyOrder)}
            plain={threeWords}
            renderOption={
              keyOrder
                ? keyOrderOption
                : question.kind === 'staffText' && question.ask === 'stemDirection'
                  ? (i) => (
                      <span className="flex items-center gap-2" aria-hidden="true">
                        {/* after the answer, ✓ and ✗ take the place of the arrow */}
                        {!grade && <Icon name={question.options[i] === 'up' ? 'arrow-up' : 'arrow-down'} />}
                        {answerWords[i]}
                      </span>
                    )
                  : threeWords && grade
                    ? (i) => (
                        <span className="flex flex-col items-center" aria-hidden="true">
                          {i === grade.result.correctIndex && <Icon name="check" />}
                          {i === chosenIndex && !grade.result.isCorrect && <Icon name="cross" />}
                          {answerWords[i]}
                        </span>
                      )
                    : question.kind === 'staffText' && question.ask === 'whichClef'
                      ? (i) => (
                          <span className="flex flex-col items-center" aria-hidden="true">
                            <Staff option clefOnly notes={[]} clef={question.options[i] as Clef} label="" />
                            {answerWords[i]}
                          </span>
                        )
                      : undefined
            }
            keyboard={!paused}
          />
          {errorLine}
        </>
      }
      answersHint={shortcutsHint(t, question.options.length)}
      feedback={
        // JSX, not feedbackPanel(): the listen button reaches a ref, so it is only passed, never run here
        feedbackText &&
        grade && (
          <Feedback
            key={current}
            result={grade.result.isCorrect ? 'correct' : 'wrong'}
            title={feedbackText.title}
            line={feedbackText.line}
            onListen={listen}
            onContinue={game.next}
          />
        )
      }
    />
  );
}

/** T2.5 v2.0: a question that says the order of the names or the way they go. */
function saysTheWay(stimulus: NameStimulus): boolean {
  return (
    ('inOrder' in stimulus && Boolean(stimulus.inOrder)) || ('direction' in stimulus && Boolean(stimulus.direction))
  );
}
