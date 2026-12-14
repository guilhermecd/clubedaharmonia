import { type TrebleReadingQuestion, explainAnswer } from '@clube/games';
import type { Accidental, Letter, Note } from '@clube/theory';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  type AnswerResultDto,
  type LightningRoundDto,
  useCreateLightningRound,
  useSubmitAnswer,
} from '../api/generated';
import { playNote, preloadPiano } from '../audio/piano';
import { useAuth } from '../auth/AuthProvider';
import { Alert, Button } from '../components/atoms';
import { AnswerGrid, RoundBar, Staff } from '../components/molecules';
import { ExitDialog, Feedback, RoundResult } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { noteName, trebleReadingFeedback } from '../game-text/treble-reading-text';
import { useRound } from '../hooks';

/** A question as the device gets it: the note and the options, never the right one. */
type OpenQuestion = Omit<TrebleReadingQuestion, 'correctIndex'>;

/** The API sends plain notes; the game rules work with theory types. */
function toQuestions(round: LightningRoundDto): OpenQuestion[] {
  const toNote = (n: { letter: string; accidental: number }): Note => ({
    letter: n.letter as Letter,
    accidental: n.accidental as Accidental,
  });
  return round.questions.map((q) => ({
    index: q.index,
    note: { note: toNote(q.note), octave: q.note.octave },
    options: q.options.map(toNote),
  }));
}

/**
 * Lightning round, stage T3: read the note on the treble clef. 10 questions, no clock.
 * The API opens the round and grades each answer; the screen builds the feedback
 * (colors and explanation) from the grade, with the shared game rules.
 */
export function LightningRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const draw = useCreateLightningRound();
  const submit = useSubmitAnswer();
  const [exitOpen, setExitOpen] = useState(false);
  const game = useRound<OpenQuestion, number, AnswerResultDto>({
    open: async () => {
      preloadPiano();
      const dto = await draw.mutateAsync({ data: { stage: 'T3' } });
      return { sessionId: dto.sessionId, questions: toQuestions(dto) };
    },
    submit: ({ sessionId, position, answer, timeMs }) =>
      submit.mutateAsync({ sessionId, data: { position, optionIndex: answer, timeMs } }),
  });
  const { round, question, grade, current, finished } = game;
  const home = user?.kind === 'teacher' ? '/teacher' : '/student';

  const choose = (index: number) => {
    if (question && !grade && game.pending === undefined) void playNote(question.note);
    game.answer(index);
  };

  // with no answers yet, leave at once; otherwise ask first
  const exit = () => {
    if (game.graded.length === 0) void navigate(home);
    else setExitOpen(true);
  };

  if (finished && round) {
    return (
      <RoundResult
        correct={game.correctCount}
        total={round.questions.length}
        onPlayAgain={game.restart}
        onBack={() => void navigate(home)}
      />
    );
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
          </>
        ) : (
          <p className="text-lg text-texto-secundario">{t('round.loading')}</p>
        )}
      </main>
    );
  }

  const explanation = grade
    ? explainAnswer({ ...question, correctIndex: grade.result.correctIndex }, question.options[grade.answer]!)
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
      stageLabel={t('lightning.stageTrebleReading')}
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
            onLeave={() => void navigate(home)}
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
