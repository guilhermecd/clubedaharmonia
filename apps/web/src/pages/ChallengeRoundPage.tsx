import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { resumableRound, useDailyChallenge, useOpenDailyChallenge, useSummary } from '../api/generated';
import { ModeResult, SoundGate } from '../components/organisms';
import { mixedRound } from '../games/opened-round';
import { TrailRound } from '../games/TrailRound';
import { dayMonth, minutesSeconds } from '../game-text/date-text';
import { weekText } from '../game-text/week-text';
import { LoadingText } from '../components/atoms';
import { mayNeedListening } from './trail-paths';

/** The Desafio do dia round, and its result (time, days in a row, classmates; no ranking). */
export function ChallengeRoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const open = useOpenDailyChallenge();
  const challenge = useDailyChallenge();
  const summary = useSummary();
  // the part decides whether it needs sound: wait for it, so the round never opens twice (1 try a day)
  if (challenge.isPending) return <LoadingText className="p-6" text={t('round.loading')} />;
  const label = challenge.data
    ? t('modes.challenge.label', { date: dayMonth(challenge.data.date) })
    : t('modes.challenge.name');

  return (
    <SoundGate needsSound={!!challenge.data?.substage && mayNeedListening(challenge.data.substage)} exitTo="/student">
      <TrailRound
        open={() => open.mutateAsync().then(mixedRound)}
        // 1 try a day: an interrupted try goes on, never drawn again
        resume={async () => (await resumableRound({ flow: 'daily_challenge' })).round}
        canStartOver={false}
        stageLabel={label}
        exitTo="/student"
        renderEnd={(end) => {
          const played = challenge.data?.played;
          // the same number as the start screen; an older API without the 7 days shows nothing
          const daysThisWeek = summary.data ? (weekText(t, summary.data.weekDays)?.played ?? 0) : 0;
          return (
            <ModeResult
              label={label}
              correct={end.correct}
              results={end.results}
              time={played?.durationSeconds ? minutesSeconds(played.durationSeconds) : undefined}
              stats={[
                ...(daysThisWeek > 0
                  ? [{ value: daysThisWeek, label: t('modes.result.weekStat', { count: daysThisWeek }) }]
                  : []),
                ...(challenge.data
                  ? [{ value: challenge.data.classmatesPlayed, label: t('modes.challenge.classmatesStat') }]
                  : []),
              ]}
              mistakes={end.mistakes}
              secondary={{ label: t('modes.result.backHome'), onClick: () => void navigate('/student') }}
            />
          );
        }}
      />
    </SoundGate>
  );
}
