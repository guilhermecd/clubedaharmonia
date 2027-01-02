import { useTranslation } from 'react-i18next';
import { useDailyChallenge, useGetTrail, useSummary } from '../api/generated';
import { nothingOpen } from '../api/open-trail';
import { useAuth } from '../auth/AuthProvider';
import { Alert, Heading, LoadingText } from '../components/atoms';
import { DayDots, PathCard, SoundCredits } from '../components/molecules';
import { ChallengeHomeCard, TrailHomeCard } from '../components/organisms';
import { StudentTemplate } from '../components/templates';
import { LAB_ENABLED, LAB_PATH } from '../lab/enabled';
import { weekText } from '../game-text/week-text';

/**
 * Student's start screen ("Início"): the greeting and the days of this week, then the trail as
 * the main action, then the other paths (Desafio do dia, Treino livre and Revisão dos erros),
 * all leading to the same kind of round, and the Laboratório, which has none. If the trail fails to load, the other paths still work.
 */
export function StudentHomePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const trail = useGetTrail();
  const challenge = useDailyChallenge();
  const summary = useSummary();
  // an older API without the 7 days: the week is left out, never "undefined"
  const week = summary.data ? weekText(t, summary.data.weekDays) : null;
  const reviewCount = summary.data?.reviewCount ?? 0;

  return (
    <StudentTemplate>
      <div className="flex flex-col gap-1">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">
          {t('trail.greeting', { nickname: user?.nickname ?? '' })}
        </h1>
        <p className="text-lg leading-7 font-medium text-texto-secundario">{t('trail.greetingLine')}</p>
      </div>
      {week && <DayDots days={week.days} label={week.label} count={week.count} initials={week.initials} />}
      {trail.isPending && <LoadingText />}
      {trail.isError && <Alert>{t('trail.loadError')}</Alert>}
      {trail.data && (
        <TrailHomeCard
          current={trail.data.current}
          assignment={trail.data.assignment}
          noneOpen={nothingOpen(trail.data.stages)}
        />
      )}
      <Heading level={2} size="section">
        {t('modes.home.otherPaths')}
      </Heading>
      {challenge.data && <ChallengeHomeCard challenge={challenge.data} />}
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
      {LAB_ENABLED && <PathCard to={LAB_PATH} icon="lab" title={t('lab.title')} line={t('lab.cardLine')} />}
      <SoundCredits className="mt-2 text-center" />
    </StudentTemplate>
  );
}
