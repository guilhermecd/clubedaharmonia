import { type PublicQuestion, type TrailAnswer, findSubstage, gameOf } from '@clube/games';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { type AnswerResultDto, type RoundStateDto, roundState, submitAnswer } from '../api/generated';
import { preloadPiano } from '../audio/piano';
import { useSoundLifecycle } from '../audio/useSoundLifecycle';
import { Alert, Button, Heading } from '../components/atoms';
import { RoundBar, SendStatus } from '../components/molecules';
import { ExitDialog } from '../components/organisms';
import { gameName } from '../game-text/trail-text';
import { useRound } from '../hooks';
import { QuestionScreen } from './question-views';
import type { RoundEnd } from './round-end';
import { roundMistakes } from './round-mistakes';
import { toAnswerDto } from './to-answer-dto';
import { type OpenedRound, keptRound } from './opened-round';

/**
 * A round of the trail, whatever the part asks: a note on the staff, a lit key or a text
 * with 4 names (Relâmpago), or a keyboard to tap (Ache no instrumento). A review part mixes
 * them in the same round. The API opens the round and grades each answer; this screen
 * explains the grade. Every key tapped sounds.
 */
export function TrailRound({
  open,
  resume,
  canStartOver = true,
  note,
  stageLabel,
  substage,
  exitTo,
  renderEnd,
}: {
  open: () => Promise<OpenedRound>;
  /** The interrupted round of this flow the API keeps (`GET /games/sessions/resumable`), or null. */
  resume?: (() => Promise<RoundStateDto | null>) | undefined;
  /** False: an interrupted round is always continued (Desafio do dia, 1 try a day). */
  canStartOver?: boolean;
  /** A small line above the question ("Modo professor..."). */
  note?: string;
  stageLabel: string;
  /** The trail part played; mixed rounds (practice, challenge, review) say it per question. */
  substage?: string;
  exitTo: string;
  renderEnd: (end: RoundEnd) => ReactNode;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [exitOpen, setExitOpen] = useState(false);
  // the part of each question (mixed rounds), to tell sound errors by part
  const [parts, setParts] = useState<readonly (string | undefined)[]>([]);
  const game = useRound<PublicQuestion, TrailAnswer, AnswerResultDto>({
    open: async () => {
      preloadPiano();
      const opened = await open();
      setParts(opened.parts ?? []);
      return { sessionId: opened.sessionId, questions: [...opened.questions] };
    },
    // straight to the API, not through TanStack Query: offline it would hold the answer in silence;
    // here it fails at once, or after ANSWER_TIMEOUT_MS, and the round says so and tries again
    submit: ({ sessionId, position, answer, timeMs, signal }) =>
      submitAnswer(sessionId, { position, timeMs, ...toAnswerDto(answer) }, { signal }),
    resume:
      resume &&
      (async () => {
        const state = await resume();
        if (!state) return null;
        preloadPiano();
        const kept = keptRound(state);
        setParts(kept.parts);
        return kept;
      }),
    reload: async (sessionId) => {
      const kept = keptRound(await roundState(sessionId));
      setParts(kept.parts);
      return kept;
    },
    canStartOver,
  });
  const { round, question, current } = game;
  // every game, every way out: the next question, the end, leaving, and the exit dialog open
  useSoundLifecycle(`${round?.sessionId ?? ''}:${current}:${game.finished || game.closed}`, exitOpen);

  const exit = () => {
    if (game.graded.length === 0) void navigate(exitTo);
    else setExitOpen(true);
  };

  if (game.finished && round) {
    const mistakes = roundMistakes(t, round.questions, game.graded, parts, substage);
    return renderEnd({
      correct: game.correctCount,
      total: round.questions.length,
      results: game.results,
      mistakes,
      last: game.lastResult,
      restart: game.restart,
    });
  }

  if (!question || game.closed) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        {game.offer ? (
          <>
            <Heading level={1} size="section">
              {t('round.resumeTitle')}
            </Heading>
            <p className="text-lg leading-7">
              {t('round.resumeAnswered', { count: game.offer.answered, total: game.offer.total })}
            </p>
            <Button variant="accent" fullWidth onClick={game.continueRound}>
              {t('round.resumeContinue')}
            </Button>
            <Button variant="ghost" fullWidth onClick={game.startOver}>
              {t('round.resumeNew')}
            </Button>
            <p className="text-base leading-6 text-texto-secundario">{t('round.resumeNewNote')}</p>
          </>
        ) : game.closed ? (
          <>
            <Alert>{t('round.closed')}</Alert>
            <Button variant="accent" onClick={() => void navigate(exitTo)}>
              {t('round.back')}
            </Button>
          </>
        ) : game.loadConflict ? (
          <>
            <Alert>{t('round.waitingUpdate')}</Alert>
            <Button variant="accent" onClick={() => void navigate(exitTo)}>
              {t('round.back')}
            </Button>
          </>
        ) : game.loadError ? (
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

  // the game of the part; a review part mixes games, and other parts bring an extra one now and then
  const part = parts[current] ?? substage;
  const partGame = part ? findSubstage(part)?.substage.game : undefined;
  const kindGame = gameOf(question);
  const extra = part !== undefined && findSubstage(part)?.substage.extraGames?.includes(kindGame);
  const bar = (
    <RoundBar
      title={gameName(t, partGame && partGame !== 'mixed' && !extra ? partGame : kindGame)}
      results={game.results}
      current={current}
      total={round?.questions.length ?? 0}
      onExit={exit}
    />
  );
  // how the answer on its way is doing, in one place for every game: under the answers' region,
  // where the feedback comes (RoundTemplate)
  const status = (
    <SendStatus
      wait={game.wait}
      problem={game.unsent?.problem}
      refused={game.gradeError}
      sending={game.sending}
      onRetry={game.retry}
    />
  );
  const dialog = exitOpen && (
    <ExitDialog answered={game.graded.length} onStay={() => setExitOpen(false)} onLeave={() => void navigate(exitTo)} />
  );
  const shared = { game, part, paused: exitOpen, frame: { bar, note, stageLabel, dialog, status, busy: game.sending } };
  return <QuestionScreen question={question} {...shared} />;
}
