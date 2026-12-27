import {
  type PrintedSign,
  accidentalOfSign,
  diatonicDistance,
  midiOf,
  noteAtStep,
  otherClef,
  pitchedNote,
  whiteKeyNote,
} from '@clube/theory';
import type { KeyboardView } from '@clube/games';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { playNote } from '../audio/piano';
import { KeyboardMinimap, PianoKeyboard, Staff, useStaffWriter } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName } from '../game-text/clef-text';
import { MIDDLE_C } from '../game-text/staff-text';
import { noteName } from '../game-text/note-name';
import { nearestStep, writeFeedback, writeQuestionText } from '../game-text/write-text';
import { referenceName } from '../game-text/keyboard-text';
import { writeSpelledFeedback } from '../game-text/pitch-text';
import { isT8Place, t8PlaceFeedback, t8PlaceHint } from '../game-text/scale-text';
import { type QuestionViewProps, highlightNote, resultOf } from './question-view';

/** Ponha na pauta: the student moves a note on the staff. The right note sounds after "Pronto". */
/** The words for a screen reader: where the Dó central is, on the keys or past one end. */
function keyboardLabel({ first, minimap }: KeyboardView) {
  if (!minimap) return 'staff.write.keyboardLabel';
  return diatonicDistance(first, MIDDLE_C) < 0 ? 'staff.write.keyboardLabelAbove' : 'staff.write.keyboardLabelBelow';
}

export function PlaceView(props: QuestionViewProps<'place'>) {
  // the place of the note starts again at every question
  return <PlaceQuestionView key={props.game.current} {...props} />;
}

function PlaceQuestionView({ question, game, paused, frame }: QuestionViewProps<'place'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { prompt } = question;
  const clef = question.clefSign ?? 'treble';
  const step = grade && 'step' in grade.answer ? grade.answer.step : undefined;
  const right = grade && step !== undefined ? nearestStep(grade.result.correctSteps ?? [step], step) : undefined;
  // T7 (P4): the sign written and the one asked for
  const sign = grade && 'sign' in grade.answer ? grade.answer.sign : undefined;
  const rightSign = grade?.result.correctSign as PrintedSign | undefined;
  const result =
    step !== undefined && right !== undefined
      ? { step, right, ...(question.signs ? { sign, rightSign } : {}) }
      : undefined;
  /** The pitch of a written note with its sign; no sign keeps the one written before at that place (P4 with ♮). */
  const sounding = (at: number, printed: PrintedSign | undefined) => {
    const note = noteAtStep(at, clef);
    const held =
      printed === 'none' && question.context?.step === at ? (accidentalOfSign(question.context.sign) ?? 0) : 0;
    const accidental = printed === undefined ? 0 : (accidentalOfSign(printed) ?? held);
    return pitchedNote(note.note.letter, note.octave, accidental);
  };
  const rightNote = right !== undefined ? sounding(right, question.signs ? rightSign : undefined) : undefined;

  useEffect(() => {
    if (rightNote !== undefined) void playNote(rightNote);
    // the right note, once per answer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [right, rightSign, clef, current]);

  const { staff, controls } = useStaffWriter({
    clef,
    start: question.start,
    minStep: question.minStep,
    maxStep: question.maxStep,
    reference: prompt.type === 'step' ? prompt.reference : undefined,
    disabled: game.pending !== undefined,
    keyboard: !paused,
    result,
    signs: Boolean(question.signs),
    context: question.context,
    // T8: the tonic is written; EM46 starts on the wrong note, with its sign
    contextLabel: isT8Place(prompt) ? t('scale.write.tonic') : undefined,
    startSign: prompt.type === 'fixWritten' ? prompt.written.sign : undefined,
    onReady: (at, chosen) => game.answer(chosen !== undefined ? { step: at, sign: chosen } : { step: at }),
  });
  // under the question; with a keyboard or another staff there, it goes with the buttons
  let stimulus: ReactNode;
  if (prompt.type === 'key') {
    const { first, whiteKeys, lit } = prompt.keyboard;
    const keys = (
      <PianoKeyboard
        view={prompt.keyboard}
        fit
        middleC={prompt.keyboard.reference === undefined}
        dot={prompt.keyboard.reference}
        label={t(keyboardLabel(prompt.keyboard), {
          count: whiteKeys,
          middle: diatonicDistance(first, MIDDLE_C) + 1,
          lit: diatonicDistance(first, whiteKeyNote(lit[0]!)!) + 1,
        })}
        noteName={(n) => noteName(n.note)}
      />
    );
    // a stretch without the Dó central: a map of the keyboard tells where it is
    stimulus = prompt.keyboard.minimap ? (
      <div className="flex flex-col gap-2">
        <KeyboardMinimap first={first} whiteKeys={whiteKeys} />
        {keys}
      </div>
    ) : (
      keys
    );
  } else if (prompt.type === 'otherClef') {
    stimulus = (
      // smaller than the staff to write on
      <div className="mx-auto max-w-[250px]">
        <Staff
          notes={[{ note: prompt.reference }]}
          clef={otherClef(clef)}
          label={t('lightning.staffLabel', { clef: clefName(t, otherClef(clef)) })}
        />
      </div>
    );
  }
  const title = writeQuestionText(t, prompt);
  const feedback =
    grade &&
    result &&
    (isT8Place(prompt) && rightSign
      ? t8PlaceFeedback(
          t,
          prompt,
          { letter: noteAtStep(result.right, clef).note.letter, sign: rightSign },
          { step: result.step, sign: sign ?? 'none' },
          result.right,
          resultOf(grade.result),
        )
      : question.signs && prompt.type === 'spelled' && rightSign
        ? writeSpelledFeedback(
            t,
            { letter: prompt.letter, sign: prompt.sign },
            { step: result.step, sign: sign ?? 'none' },
            { step: result.right, sign: rightSign },
            resultOf(grade.result),
            midiOf(sounding(result.step, sign)) === midiOf(sounding(result.right, rightSign)),
          )
        : writeFeedback(t, question, result, resultOf(grade.result)));

  return (
    <RoundTemplate
      {...frame}
      question={prompt.type === 'note' ? highlightNote(title, prompt.letter) : title}
      questionHint={
        isT8Place(prompt) && !grade
          ? t8PlaceHint(t, prompt)
          : prompt.type === 'key' && !grade
            ? prompt.keyboard.reference !== undefined
              ? t('keyboard.dotIs', { reference: referenceName(t, prompt.keyboard.reference) })
              : t(prompt.keyboard.minimap ? 'staff.write.keyHintMap' : 'staff.write.keyHint')
            : undefined
      }
      stimulus={stimulus ?? staff}
      tight={Boolean(grade)}
      answers={
        <>
          {stimulus && staff}
          {controls}
        </>
      }
      answersHint={grade ? undefined : t(question.signs ? 'pitch.write.hint' : 'staff.write.shortcuts')}
      feedback={
        feedback &&
        grade &&
        result && (
          <Feedback
            key={current}
            result={resultOf(grade.result)}
            title={feedback.title}
            line={feedback.line}
            onListen={() => void playNote(rightNote ?? noteAtStep(result.right, clef))}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
