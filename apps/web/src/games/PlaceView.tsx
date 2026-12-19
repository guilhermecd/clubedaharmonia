import { diatonicDistance, noteAtStep, otherClef, whiteKeyNote } from '@clube/theory';
import type { KeyboardView } from '@clube/games';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { playNote } from '../audio/piano';
import { KeyboardMinimap, PianoKeyboard, Staff, useStaffWriter } from '../components/molecules';
import { Feedback } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { clefName } from '../game-text/clef-text';
import { MIDDLE_C } from '../game-text/staff-text';
import { noteName } from '../game-text/treble-reading-text';
import { nearestStep, writeFeedback, writeQuestionText } from '../game-text/write-text';
import { referenceName } from '../game-text/keyboard-text';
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

function PlaceQuestionView({ question, game, paused, errorLine, frame }: QuestionViewProps<'place'>) {
  const { t } = useTranslation();
  const { grade, current } = game;
  const { prompt } = question;
  const clef = question.clefSign ?? 'treble';
  const step = grade && 'step' in grade.answer ? grade.answer.step : undefined;
  const right = grade && step !== undefined ? nearestStep(grade.result.correctSteps ?? [step], step) : undefined;
  const result = step !== undefined && right !== undefined ? { step, right } : undefined;

  useEffect(() => {
    if (right !== undefined) void playNote(noteAtStep(right, clef));
  }, [right, clef, current]);

  const { staff, controls } = useStaffWriter({
    clef,
    start: question.start,
    minStep: question.minStep,
    maxStep: question.maxStep,
    reference: prompt.type === 'step' ? prompt.reference : undefined,
    disabled: game.pending !== undefined,
    keyboard: !paused,
    result,
    onReady: (at) => game.answer({ step: at }),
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
  const feedback = grade && result && writeFeedback(t, question, result, resultOf(grade.result));

  return (
    <RoundTemplate
      {...frame}
      question={prompt.type === 'note' ? highlightNote(title, prompt.letter) : title}
      questionHint={
        prompt.type === 'key' && !grade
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
          {errorLine}
        </>
      }
      answersHint={grade ? undefined : t('staff.write.shortcuts')}
      feedback={
        feedback &&
        grade &&
        result && (
          <Feedback
            key={current}
            result={resultOf(grade.result)}
            title={feedback.title}
            line={feedback.line}
            onListen={() => void playNote(noteAtStep(result.right, clef))}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
