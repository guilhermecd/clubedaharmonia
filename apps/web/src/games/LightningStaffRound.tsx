import { type TrebleReadingQuestion, explainAnswer } from '@clube/games';
import type { Accidental, Letter, Note } from '@clube/theory';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { type AnswerResultDto, type LightningQuestionDto, useSubmitAnswer } from '../api/generated';
import { playNote, preloadPiano } from '../audio/piano';
import { Alert, Button } from '../components/atoms';
import { AnswerGrid, type QuestionResult, RoundBar, Staff } from '../components/molecules';
import { ExitDialog, Feedback, type Mistake } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { noteName, trebleReadingFeedback } from '../game-text/treble-reading-text';
import { useRound } from '../hooks';

/** A question as the device gets it: the note and the options, never the right one. */
type OpenQuestion = Omit<TrebleReadingQuestion, 'correctIndex'>;

/** The API sends plain notes; the game rules work with theory types. */
function toQuestions(questions: readonly LightningQuestionDto[]): OpenQuestion[] {
  const toNote = (n: { letter: string; accidental: number }): Note => ({
    letter: n.letter as Letter,
    accidental: n.accidental as Accidental,
  });
  return questions.map((q) => ({
    index: q.index,
    note: { note: toNote(q.note), octave: q.note.octave },
    options: q.options.map(toNote),
  }));
}

/** What the end of a round gets to draw its screen. */
export interface RoundEnd {
  correct: number;
  total: number;
  results: QuestionResult[];
  mistakes: Mistake[];
  /** Grade of the last answer (carries the trail outcome on trail rounds). */
  last: AnswerResultDto | undefined;
  restart: () => void;
}

/**
 * Lightning round on the treble clef: 10 questions, no clock. Used by the trail (T3) and by
 * the temporary entry. The API opens the round and grades each answer; this screen builds
 * the feedback from the grade with the shared game rules. The end screen is the caller's.
 */
export function LightningStaffRound({
  open,
  stageLabel,
  exitTo,
  renderEnd,
}: {
  open: () => Promise<{ sessionId: string; questions: LightningQuestionDto[] }>;
  stageLabel: string;
  /** Where "Sair" goes. */
  exitTo: string;
  renderEnd: (end: RoundEnd) => ReactNode;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const submit = useSubmitAnswer();
  const [exitOpen, setExitOpen] = useState(false);
  const game = useRound<OpenQuestion, number, AnswerResultDto>({
    open: async () => {
      preloadPiano();
      const opened = await open();
      return { sessionId: opened.sessionId, questions: toQuestions(opened.questions) };
    },
    submit: ({ sessionId, position, answer, timeMs }) =>
      submit.mutateAsync({ sessionId, data: { position, optionIndex: answer, timeMs } }),
  });
  const { round, question, grade, current } = game;

  const choose = (index: number) => {
    if (question && !grade && game.pending === undefined) void playNote(question.note);
    game.answer(index);
  };

  // with no answers yet, leave at once; otherwise ask first
  const exit = () => {
    if (game.graded.length === 0) void navigate(exitTo);
    else setExitOpen(true);
  };

  if (game.finished && round) {
    const mistakes = game.graded.flatMap((g, i) => {
      const q = round.questions[i]!;
      return g.result.isCorrect
        ? []
        : [{ right: noteName(q.options[g.result.correctIndex!]!), chosen: noteName(q.options[g.answer]!) }];
    });
    return renderEnd({
      correct: game.correctCount,
      total: round.questions.length,
      results: game.results,
      mistakes,
      last: game.lastResult,
      restart: game.restart,
    });
  }

  if (!question) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        {game.loadError ? (
          <>
            <Alert>{t('round.loadError')}</Alert>
            <Button variant="accent" onClick={game.restart}>
              {t('round.tryAgain')}
            </Button>
            <Button variant="ghost" onClick={() => void navigate(exitTo)}>
              {t('round.back')}
            </Button>
          </>
        ) : (
          <p className="text-lg text-texto-secundario">{t('round.loading')}</p>
        )}
      </main>
    );
  }

  const explanation = grade
    ? explainAnswer({ ...question, correctIndex: grade.result.correctIndex! }, question.options[grade.answer]!)
    : undefined;
  const feedbackText = explanation && trebleReadingFeedback(t, explanation);

  return (
    <RoundTemplate
      bar={
        <RoundBar
          title={t('lightning.name')}
          results={game.results}
          current={current}
          total={round?.questions.length ?? 0}
          onExit={exit}
        />
      }
      stageLabel={stageLabel}
      question={t('lightning.questionTrebleReading')}
      stimulus={
        <Staff
          note={question.note}
          highlight={explanation?.result === 'correct' ? 'correct' : undefined}
          label={
            grade
              ? t('lightning.staffLabelAnswered', { note: noteName(question.note.note) })
              : t('lightning.staffLabel')
          }
        />
      }
      answers={
        <>
          <AnswerGrid
            key={current}
            options={question.options.map(noteName)}
            correctIndex={grade?.result.correctIndex}
            chosenIndex={grade?.answer}
            pendingIndex={game.pending}
            onChoose={choose}
            keyboard={!exitOpen}
          />
          {game.gradeError && (
            <p role="alert" className="mt-3 text-center text-base leading-6 font-semibold text-texto">
              {t('round.gradeError')}
            </p>
          )}
        </>
      }
      answersHint={t('round.shortcutsHint')}
      dialog={
        exitOpen && (
          <ExitDialog
            answered={game.graded.length}
            onStay={() => setExitOpen(false)}
            onLeave={() => void navigate(exitTo)}
          />
        )
      }
      feedback={
        explanation &&
        feedbackText && (
          <Feedback
            key={current}
            result={explanation.result}
            title={feedbackText.title}
            line={feedbackText.line}
            onListen={() => void playNote(question.note)}
            onContinue={game.next}
          />
        )
      }
    />
  );
}
