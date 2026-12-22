import { type PublicQuestion, type TrailAnswer, findSubstage, gameOf } from '@clube/games';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { type AnswerResultDto, type RoundStateDto, roundState, useSubmitAnswer } from '../api/generated';
import { preloadPiano } from '../audio/piano';
import { Alert, Button, Heading } from '../components/atoms';
import { RoundBar } from '../components/molecules';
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
  // offline, TanStack Query would hold the answer in silence (the buttons locked, no message):
  // it fails at once instead, and the round says it was not sent and tries again (useRound)
  const submit = useSubmitAnswer({ mutation: { networkMode: 'always' } });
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
    submit: ({ sessionId, position, answer, timeMs }) =>
      submit.mutateAsync({
        sessionId,
        data: { position, timeMs, ...toAnswerDto(answer) },
      }),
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
  const errorLine = game.unsent ? (
    <div role="alert" className="mt-3 flex flex-col items-center gap-2 text-center">
      <p className="text-base leading-6 font-semibold text-texto">
        {t(game.unsent.problem === 'offline' ? 'round.offline' : 'round.sendFailed')}
      </p>
      <Button variant="primary" onClick={game.retry} disabled={game.pending !== undefined}>
        {t('round.sendAgain')}
      </Button>
    </div>
  ) : (
    game.gradeError && (
      <p role="alert" className="mt-3 text-center text-base leading-6 font-semibold text-texto">
        {t('round.gradeError')}
      </p>
    )
  );
  const dialog = exitOpen && (
    <ExitDialog answered={game.graded.length} onStay={() => setExitOpen(false)} onLeave={() => void navigate(exitTo)} />
  );
  const shared = { game, part, paused: exitOpen, errorLine, frame: { bar, note, stageLabel, dialog } };
  return <QuestionScreen question={question} {...shared} />;
}
