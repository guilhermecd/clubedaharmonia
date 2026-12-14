import { useTranslation } from 'react-i18next';
import { useDailyChallenge, useGetTrail, useSummary } from '../api/generated';
import { useAuth } from '../auth/AuthProvider';
import { Alert, Heading, Icon } from '../components/atoms';
import { PathCard, SoundCredits } from '../components/molecules';
import { ChallengeHomeCard, TrailHomeCard } from '../components/organisms';
import { StudentTemplate } from '../components/templates';

/**
 * Student's start screen ("Início"): the Desafio do dia on top, then the other paths, all
 * leading to the same kind of round: the trail, Treino livre and Revisão dos erros.
 */
export function StudentHomePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const trail = useGetTrail();
  const challenge = useDailyChallenge();
  const summary = useSummary();
  const streak = summary.data?.streakDays ?? 0;
  const reviewCount = summary.data?.reviewCount ?? 0;

  return (
    <StudentTemplate>
      {streak > 0 && (
        <span className="flex w-fit items-center gap-2 rounded-full bg-superficie px-3 py-1.5 text-base leading-6 font-bold">
          <Icon name="calendar" size={20} />
          {t('modes.home.streak', { count: streak })}
        </span>
      )}
      <div className="flex flex-col gap-1">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">
          {t('trail.greeting', { nickname: user?.nickname ?? '' })}
        </h1>
        <p className="text-lg leading-7 font-medium text-texto-secundario">{t('trail.greetingLine')}</p>
      </div>
      {challenge.data && <ChallengeHomeCard challenge={challenge.data} />}
      <Heading level={2} size="section">
        {t('modes.home.otherPaths')}
      </Heading>
      {trail.isPending && <p className="text-texto-secundario">{t('common.loading')}</p>}
      {trail.isError && <Alert>{t('trail.loadError')}</Alert>}
      {trail.data && <TrailHomeCard current={trail.data.current} assignment={trail.data.assignment} />}
      <PathCard
        to="/student/practice"
        icon="practice"
        title={t('modes.home.practiceTitle')}
        line={t('modes.home.practiceLine')}
      />
      <PathCard
        to="/student/review"
        icon="review"
        title={t('modes.home.reviewTitle')}
        line={reviewCount > 0 ? t('modes.home.reviewLine', { count: reviewCount }) : t('modes.home.reviewEmpty')}
      />
      <SoundCredits className="mt-2 text-center" />
    </StudentTemplate>
  );
}
