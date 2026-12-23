import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import type { DailyChallengeDto } from '../../api/generated';
import { dayMonth } from '../../game-text/date-text';
import { substageTitle } from '../../game-text/trail-text';
import { Button } from '../atoms';

/**
 * The Desafio do dia on the start screen, after the trail: today's subject and how many
 * classmates played. After the try, the student's own result (no ranking). A card like the other
 * paths (surface and border), with the outlined button: the trail is the screen's main action.
 */
export function ChallengeHomeCard({ challenge }: { challenge: DailyChallengeDto }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  if (!challenge.substage) return null;
  const played = challenge.played;
  return (
    <section
      aria-labelledby="challenge-title"
      className="flex flex-col gap-3 rounded-3xl border border-borda bg-superficie px-5 py-5 text-texto"
    >
      <span className="text-base leading-6 font-bold tracking-wide text-texto-secundario uppercase">
        {t('modes.challenge.label', { date: dayMonth(challenge.date) })}
      </span>
      <h3 id="challenge-title" className="text-2xl leading-8 font-extrabold">
        {substageTitle(t, challenge.substage)}
      </h3>
      {played?.canResume ? (
        <>
          <p className="text-lg leading-7">{t('modes.challenge.inProgress')}</p>
          <Button variant="secondary" fullWidth onClick={() => void navigate('/student/challenge/play')}>
            {t('modes.challenge.resume')}
          </Button>
        </>
      ) : played ? (
        <p className="text-lg leading-7">
          {played.finished
            ? t('modes.challenge.played', { correct: played.correctCount, total: played.total })
            : t('modes.challenge.left')}{' '}
          {t('modes.challenge.tomorrow')}
        </p>
      ) : (
        <>
          <p className="text-lg leading-7">
            {t('modes.challenge.cardLine')} {t('modes.challenge.classmates', { count: challenge.classmatesPlayed })}
          </p>
          <Button variant="secondary" fullWidth onClick={() => void navigate('/student/challenge')}>
            {t('modes.challenge.play')}
          </Button>
        </>
      )}
    </section>
  );
}
