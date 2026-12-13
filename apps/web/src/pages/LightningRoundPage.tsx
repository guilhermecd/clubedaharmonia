import { type TrebleReadingQuestion, explainAnswer } from '@clube/games';
import type { Accidental, Letter, Note } from '@clube/theory';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { type LightningRoundDto, useCreateLightningRound, useSubmitAnswer } from '../api/generated';
import { playNote, preloadPiano } from '../audio/piano';
import { useAuth } from '../auth/AuthProvider';
import { Alert, Button } from '../components/atoms';
import { AnswerGrid, type QuestionResult, RoundBar, Staff } from '../components/molecules';
import { ExitDialog, Feedback, RoundResult } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { noteName, trebleReadingFeedback } from '../game-text/treble-reading-text';

/** A question as the device gets it: the note and the options, never the right one. */
type OpenQuestion = Omit<TrebleReadingQuestion, 'correctIndex'>;

/** An answer graded by the API. */
interface Graded {
  chosenIndex: number;
  correctIndex: number;
  isCorrect: boolean;
}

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
  const [round, setRound] = useState<{ sessionId: string; questions: OpenQuestion[] } | null>(null);
  const [current, setCurrent] = useState(0);
  const [graded, setGraded] = useState<Graded[]>([]);
  const [pending, setPending] = useState<number | undefined>(undefined);
  const [gradeError, setGradeError] = useState(false);
  const [finished, setFinished] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  // time on the question, from when it shows until the answer
  const shownAt = useRef(0);

  // `draw.mutate` keeps working across renders; the round is drawn once on mount
  const drawRound = useCallback(() => {
    draw.mutate(
      { data: { stage: 'T3' } },
      {
        onSuccess: (dto) => {
          shownAt.current = performance.now();
          setRound({ sessionId: dto.sessionId, questions: toQuestions(dto) });
        },
      },
    );
    preloadPiano();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(drawRound, [drawRound]);

  const start = () => {
    setRound(null);
    setCurrent(0);
    setGraded([]);
    setPending(undefined);
    setGradeError(false);
    setFinished(false);
    drawRound();
  };

  const home = user?.kind === 'teacher' ? '/teacher' : '/student';
  const question = round?.questions[current];
  const grade = graded[current];

  const results = useMemo<QuestionResult[]>(() => graded.map((g) => (g.isCorrect ? 'correct' : 'wrong')), [graded]);

  const choose = useCallback(
    (index: number) => {
      if (!round || !question || grade || pending !== undefined) return;
      setPending(index);
      setGradeError(false);
      void playNote(question.note);
      submit.mutate(
        {
          sessionId: round.sessionId,
          data: { position: current, optionIndex: index, timeMs: Math.round(performance.now() - shownAt.current) },
        },
        {
          onSuccess: (result) =>
            setGraded((previous) => [
              ...previous,
              { chosenIndex: index, correctIndex: result.correctIndex, isCorrect: result.isCorrect },
            ]),
          // no red: a calm message, and the keys open again to try once more
          onError: () => setGradeError(true),
          onSettled: () => setPending(undefined),
        },
      );
    },
    [round, question, grade, pending, current, submit],
  );

  const next = () => {
    if (!round) return;
    if (current + 1 >= round.questions.length) {
      setFinished(true);
      return;
    }
    shownAt.current = performance.now();
    setCurrent(current + 1);
  };

  // with no answers yet, leave at once; otherwise ask first
  const exit = () => {
    if (graded.length === 0) void navigate(home);
    else setExitOpen(true);
  };

  if (finished && round) {
    return (
      <RoundResult
        correct={graded.filter((g) => g.isCorrect).length}
        total={round.questions.length}
        onPlayAgain={start}
        onBack={() => void navigate(home)}
      />
    );
  }

  if (!question) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        {draw.isError ? (
          <>
            <Alert>{t('round.loadError')}</Alert>
            <Button variant="accent" onClick={start}>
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
    ? explainAnswer({ ...question, correctIndex: grade.correctIndex }, question.options[grade.chosenIndex]!)
    : undefined;
  const feedbackText = explanation && trebleReadingFeedback(t, explanation);

  return (
    <RoundTemplate
      bar={
        <RoundBar
          title={t('lightning.name')}
          results={results}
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
            correctIndex={grade?.correctIndex}
            chosenIndex={grade?.chosenIndex}
            pendingIndex={pending}
            onChoose={choose}
            keyboard={!exitOpen}
          />
          {gradeError && (
            <p role="alert" className="mt-3 text-center text-base leading-6 font-semibold text-texto">
              {t('round.gradeError')}
            </p>
          )}
        </>
      }
      answersHint={t('round.shortcutsHint')}
      dialog={
        exitOpen && (
          <ExitDialog answered={graded.length} onStay={() => setExitOpen(false)} onLeave={() => void navigate(home)} />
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
            onContinue={next}
          />
        )
      }
    />
  );
}
