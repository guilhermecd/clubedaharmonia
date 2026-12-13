import { type TrebleReadingQuestion, countCorrect, explainAnswer, isCorrectAnswer } from '@clube/games';
import type { Accidental, Letter, Note } from '@clube/theory';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { type LightningRoundDto, useCreateLightningRound } from '../api/generated';
import { playNote, preloadPiano } from '../audio/piano';
import { useAuth } from '../auth/AuthProvider';
import { Alert, Button } from '../components/atoms';
import { AnswerGrid, type QuestionResult, RoundBar, Staff } from '../components/molecules';
import { ExitDialog, Feedback, RoundResult } from '../components/organisms';
import { RoundTemplate } from '../components/templates';
import { noteName, trebleReadingFeedback } from '../game-text/treble-reading-text';

/** The API sends plain notes; the game rules work with theory types. */
function toQuestions(round: LightningRoundDto): TrebleReadingQuestion[] {
  const toNote = (n: { letter: string; accidental: number }): Note => ({
    letter: n.letter as Letter,
    accidental: n.accidental as Accidental,
  });
  return round.questions.map((q) => ({
    index: q.index,
    note: { note: toNote(q.note), octave: q.note.octave },
    options: q.options.map(toNote),
    correctIndex: q.correctIndex,
  }));
}

/**
 * Lightning round, stage T3: read the note on the treble clef. 10 questions, no clock.
 * The API draws the round; the screen shows feedback at once with the same game rules.
 */
export function LightningRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const draw = useCreateLightningRound();
  const [questions, setQuestions] = useState<TrebleReadingQuestion[] | null>(null);
  const [current, setCurrent] = useState(0);
  const [chosen, setChosen] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);

  // `draw.mutate` keeps working across renders; the round is drawn once on mount
  const drawRound = useCallback(() => {
    draw.mutate({ data: { stage: 'T3' } }, { onSuccess: (round) => setQuestions(toQuestions(round)) });
    preloadPiano();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(drawRound, [drawRound]);

  const start = () => {
    setQuestions(null);
    setCurrent(0);
    setChosen([]);
    setFinished(false);
    drawRound();
  };

  const home = user?.kind === 'teacher' ? '/teacher' : '/student';
  const question = questions?.[current];
  const chosenIndex = chosen[current];
  const answered = chosenIndex !== undefined;

  const results = useMemo<QuestionResult[]>(
    () =>
      (questions ?? [])
        .slice(0, chosen.length)
        .map((q, i) => (isCorrectAnswer(q, q.options[chosen[i]!]!) ? 'correct' : 'wrong')),
    [questions, chosen],
  );

  const choose = useCallback(
    (index: number) => {
      if (!question || answered) return;
      setChosen((previous) => [...previous, index]);
      void playNote(question.note);
    },
    [question, answered],
  );

  const next = () => {
    if (!questions) return;
    if (current + 1 >= questions.length) setFinished(true);
    else setCurrent(current + 1);
  };

  // with no answers yet, leave at once; otherwise ask first
  const exit = () => {
    if (chosen.length === 0) void navigate(home);
    else setExitOpen(true);
  };

  if (finished && questions) {
    const answers = questions.map((q, i) => q.options[chosen[i]!]);
    return (
      <RoundResult
        correct={countCorrect(questions, answers)}
        total={questions.length}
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

  const explanation = answered ? explainAnswer(question, question.options[chosenIndex]!) : undefined;
  const feedbackText = explanation && trebleReadingFeedback(t, explanation);

  return (
    <RoundTemplate
      bar={
        <RoundBar
          title={t('lightning.name')}
          results={results}
          current={current}
          total={questions?.length ?? 0}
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
            answered
              ? t('lightning.staffLabelAnswered', { note: noteName(question.note.note) })
              : t('lightning.staffLabel')
          }
        />
      }
      answers={
        <AnswerGrid
          key={current}
          options={question.options.map(noteName)}
          correctIndex={question.correctIndex}
          chosenIndex={chosenIndex}
          onChoose={choose}
          keyboard={!exitOpen}
        />
      }
      answersHint={t('round.shortcutsHint')}
      dialog={
        exitOpen && (
          <ExitDialog answered={chosen.length} onStay={() => setExitOpen(false)} onLeave={() => void navigate(home)} />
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
